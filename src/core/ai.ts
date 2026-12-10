import { describeLocalLook, measureLook, mergeLook, type StyleHints } from './look'
import { resolveSuggestion, type PoemSuggestion, type RawCaption } from './poems'
import { POEM_LANGS, type Adjustments, type Raster } from './types'

/**
 * Free OpenRouter models checked on 9 Dec 2026.
 * Vision models misjudge warmth, so brightness / contrast / saturation / warmth
 * are measured from pixels. The vision model only contributes style words.
 * The accurate poem model is text-only and slow (often ~90s), so a vision model
 * describes the photo first. There is no free image-editing model; retouch stays local.
 * Reasoning models return empty text unless max_tokens is at least 6000.
 * Free tier is about 20 requests/minute and 50/day; 429s fall through to the next model.
 */
export const DEFAULT_VISION_MODEL = 'meta/muse-ember-1.1:free'
export const DEFAULT_VISION_FALLBACKS = [
  'nvidia/nemotron-3.5-super-vl:free',
  'particle-ai/particle-1:free',
] as const
export const DEFAULT_POEM_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free'
export const DEFAULT_POEM_FALLBACKS = [
  'meta/muse-ember-1.1:free',
  'nvidia/nemotron-3.5-lightning:free',
] as const

export const MIN_MAX_TOKENS = 6000
export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

const TEXT_ONLY_MODELS = new Set<string>([
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-lightning:free',
])

export function modelAcceptsImage(modelId: string): boolean {
  return !TEXT_ONLY_MODELS.has(modelId.trim())
}

export function modelChain(primary: string, fallbacks: readonly string[]): string[] {
  const out: string[] = []
  for (const raw of [primary, ...fallbacks]) {
    const id = raw.trim()
    if (!id || out.includes(id)) continue
    out.push(id)
  }
  return out
}

export function isFreeModelId(modelId: string): boolean {
  return modelId.trim().endsWith(':free')
}

export type AiErrorCode =
  | 'missing-key'
  | 'bad-key'
  | 'rate-limit'
  | 'timeout'
  | 'network'
  | 'empty'
  | 'bad-response'
  | 'cancelled'

export class AiError extends Error {
  readonly code: AiErrorCode
  readonly status?: number

  constructor(message: string, code: AiErrorCode, status?: number) {
    super(message)
    this.name = 'AiError'
    this.code = code
    this.status = status
  }
}

export interface TextPart {
  type: 'text'
  text: string
}
export interface ImagePart {
  type: 'image_url'
  image_url: { url: string }
}
export type ORMessage = {
  role: 'user'
  content: string | Array<TextPart | ImagePart>
}

export function userMessage(text: string, imageDataUrl?: string): ORMessage {
  if (!imageDataUrl) return { role: 'user', content: text }
  return {
    role: 'user',
    content: [
      { type: 'text', text },
      { type: 'image_url', image_url: { url: imageDataUrl } },
    ],
  }
}

export function openRouterHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': 'http://127.0.0.1:5173',
    'X-Title': 'Photo Postcard',
  }
}

export function buildChatBody(
  model: string,
  messages: ORMessage[],
  maxTokens = MIN_MAX_TOKENS,
  temperature = 0.3,
): { model: string; messages: ORMessage[]; max_tokens: number; temperature: number } {
  return { model, messages, max_tokens: Math.max(MIN_MAX_TOKENS, maxTokens), temperature }
}

export const DESCRIBE_PROMPT = `Describe this photograph in two short sentences for someone choosing a line of classical Chinese poetry. Include the subject, the light, the season or time of day if visible, and the mood. Plain text only. Do not write a poem.`

export const STYLE_HINT_PROMPT = `Look at this photograph as a color grade.
Do not estimate brightness, exposure, contrast, saturation, or warmth. Those are measured from pixels because models misjudge warmth. Numbers for them will be ignored.
Reply with JSON only:
{"lookZh":"","lookEn":"","tint":"green|magenta|neutral","highlights":"bright|neutral|subdued","shadows":"lifted|neutral|deep","sharpness":"soft|neutral|crisp","vignette":"none|light|strong"}
lookZh is a short Chinese style phrase. lookEn is a short English style phrase. Use only the listed words for the other fields.`

const LANG_NAME: Record<string, string> = {
  zh: 'Chinese',
  en: 'English',
  ko: 'Korean',
  ja: 'Japanese',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  it: 'Italian',
  pt: 'Portuguese',
  ru: 'Russian',
  bo: 'Tibetan',
  'mn-mong': 'traditional Mongolian script',
  mn: 'Mongolian in Cyrillic',
  ar: 'Arabic',
  th: 'Thai',
  vi: 'Vietnamese',
  hi: 'Hindi',
}

export function buildPoemPrompt(description: string, langs: readonly string[] = ['zh', 'en', 'ko', 'ja']): string {
  const subject = description.trim() || 'Use the attached photograph as the only subject.'
  const wanted = langs.length ? langs : ['zh']
  const names = wanted.map((lang) => LANG_NAME[lang] ?? lang)
  const keys = [...wanted, 'author', 'title']
  const sample = `{${keys.map((key) => `"${key}":""`).join(',')}}`
  const only = names.join(', ')
  return `You write a single line for a photo postcard.
Subject:
${subject}

Write that line only in these languages: ${only}. Do not add any other language.
Prefer one well-known short line that fits the subject. If you know the real author and title, set them. If you are not sure, leave author and title empty rather than guessing.
If nothing famous fits, write an original short phrase, leave author and title empty, and do not invent a source.

Reply with JSON only:
${sample}
Each language value must be the line itself, not the author and not the title.`
}

interface ORPayload {
  choices?: { message?: { content?: unknown } }[]
  error?: { message?: string }
}

export async function callModel(options: {
  apiKey: string
  model: string
  messages: ORMessage[]
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  timeoutMs?: number
  temperature?: number
}): Promise<string> {
  const apiKey = options.apiKey.trim()
  if (!apiKey) throw new AiError('An OpenRouter API key is required, including for free models.', 'missing-key')
  if (options.signal?.aborted) throw new AiError('cancelled', 'cancelled')
  const timeoutMs = options.timeoutMs ?? 180_000
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const onUserAbort = () => ctrl.abort()
  options.signal?.addEventListener('abort', onUserAbort)
  const doFetch = options.fetchImpl ?? fetch
  try {
    const response = await doFetch(OPENROUTER_URL, {
      method: 'POST',
      headers: openRouterHeaders(apiKey),
      body: JSON.stringify(
        buildChatBody(options.model, options.messages, MIN_MAX_TOKENS, options.temperature ?? 0.3),
      ),
      signal: ctrl.signal,
    })
    const raw = await response.text()
    let payload: ORPayload | null = null
    try {
      payload = raw ? (JSON.parse(raw) as ORPayload) : null
    } catch {
      payload = null
    }
    if (!response.ok) {
      const message = payload?.error?.message || raw.slice(0, 300) || response.statusText
      if (response.status === 401) throw new AiError(message, 'bad-key', 401)
      if (response.status === 429) throw new AiError(message, 'rate-limit', 429)
      throw new AiError(message || `HTTP ${response.status}`, 'bad-response', response.status)
    }
    const content = readContent(payload)
    if (!content) throw new AiError('The model returned an empty answer.', 'empty', 200)
    return content
  } catch (error) {
    if (options.signal?.aborted) throw new AiError('cancelled', 'cancelled')
    if (error instanceof AiError) throw error
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AiError('The model took too long.', 'timeout')
    }
    throw new AiError(error instanceof Error ? error.message : 'network', 'network')
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', onUserAbort)
  }
}

export async function callUntilParsed<T>(options: {
  apiKey: string
  models: readonly string[]
  messagesFor: (model: string) => ORMessage[]
  parse: (text: string) => T
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  timeoutMs?: number
  temperature?: number
}): Promise<{ value: T; model: string; fellBack: boolean; rateLimited: boolean }> {
  const models = modelChain(options.models[0] ?? '', options.models.slice(1))
  if (models.length === 0) throw new AiError('No model id is set.', 'bad-response')
  let saw429 = false
  let last = new AiError('No model returned a usable answer.', 'bad-response')
  for (let index = 0; index < models.length; index++) {
    const model = models[index]
    try {
      const text = await callModel({
        apiKey: options.apiKey,
        model,
        messages: options.messagesFor(model),
        fetchImpl: options.fetchImpl,
        signal: options.signal,
        timeoutMs: options.timeoutMs,
        temperature: options.temperature,
      })
      try {
        const value = options.parse(text)
        return { value, model, fellBack: index > 0, rateLimited: saw429 }
      } catch (error) {
        last = new AiError(error instanceof Error ? error.message : 'bad json', 'bad-response')
      }
    } catch (error) {
      if (error instanceof AiError && (error.code === 'cancelled' || error.code === 'bad-key' || error.code === 'missing-key')) {
        throw error
      }
      if (error instanceof AiError && error.code === 'rate-limit') saw429 = true
      last = error instanceof AiError ? error : new AiError(String(error), 'network')
    }
  }
  if (saw429) {
    throw new AiError(
      'Free-tier rate limit reached (about 20 requests per minute and 50 per day).',
      'rate-limit',
      429,
    )
  }
  throw last
}

export interface SuggestResult {
  suggestion: PoemSuggestion
  model: string
  fellBack: boolean
  describedBy?: string
  rateLimited: boolean
}

export async function suggestCaption(options: {
  apiKey: string
  poemModel: string
  poemFallbacks: readonly string[]
  visionModel: string
  visionFallbacks: readonly string[]
  langs?: readonly string[]
  imageDataUrl?: string
  description?: string
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  onPhase?: (phase: 'see' | 'write') => void
}): Promise<SuggestResult> {
  const poems = modelChain(options.poemModel, options.poemFallbacks)
  let description = options.description?.trim() ?? ''
  let describedBy: string | undefined
  let rateLimited = false
  const primarySees = modelAcceptsImage(poems[0] ?? '') && Boolean(options.imageDataUrl)
  if (!primarySees && !description) {
    if (!options.imageDataUrl) throw new AiError('A photo is required.', 'bad-response')
    options.onPhase?.('see')
    const seen = await callUntilParsed({
      apiKey: options.apiKey,
      models: modelChain(options.visionModel, options.visionFallbacks),
      messagesFor: () => [userMessage(DESCRIBE_PROMPT, options.imageDataUrl)],
      parse: (text) => {
        const cleaned = text.trim()
        if (cleaned.length < 8) throw new Error('description too short')
        return cleaned
      },
      fetchImpl: options.fetchImpl,
      signal: options.signal,
      timeoutMs: 90_000,
      temperature: 0.2,
    })
    description = seen.value
    describedBy = seen.model
    rateLimited = seen.rateLimited
  }
  options.onPhase?.('write')
  const written = await callUntilParsed({
    apiKey: options.apiKey,
    models: poems,
    messagesFor: (model) => {
      const image = modelAcceptsImage(model) ? options.imageDataUrl : undefined
      return [userMessage(buildPoemPrompt(description, options.langs), image)]
    },
    parse: parseCaptionJson,
    fetchImpl: options.fetchImpl,
    signal: options.signal,
    timeoutMs: 180_000,
    temperature: 0.4,
  })
  return {
    suggestion: resolveSuggestion(written.value),
    model: written.model,
    fellBack: written.fellBack,
    describedBy,
    rateLimited: rateLimited || written.rateLimited,
  }
}

export interface StyleAnalysis {
  adjustments: Adjustments
  lookZh: string
  lookEn: string
  source: 'local' | 'local+model'
  model?: string
  fellBack?: boolean
  warning?: AiError
}

export async function analyzeReferenceStyle(options: {
  apiKey?: string
  visionModel: string
  visionFallbacks: readonly string[]
  raster: Raster
  imageDataUrl?: string
  fetchImpl?: typeof fetch
  signal?: AbortSignal
  onPhase?: (phase: 'grade') => void
}): Promise<StyleAnalysis> {
  const local = measureLook(options.raster)
  const localOnly = (): StyleAnalysis => ({
    adjustments: mergeLook(local, null),
    lookZh: describeLocalLook(local, 'zh'),
    lookEn: describeLocalLook(local, 'en'),
    source: 'local',
  })
  const key = options.apiKey?.trim() ?? ''
  if (!key || !options.imageDataUrl) return localOnly()
  options.onPhase?.('grade')
  try {
    const result = await callUntilParsed({
      apiKey: key,
      models: modelChain(options.visionModel, options.visionFallbacks),
      messagesFor: () => [userMessage(STYLE_HINT_PROMPT, options.imageDataUrl)],
      parse: parseStyleHints,
      fetchImpl: options.fetchImpl,
      signal: options.signal,
      timeoutMs: 90_000,
      temperature: 0.2,
    })
    return {
      adjustments: mergeLook(local, result.value),
      lookZh: result.value.lookZh || describeLocalLook(local, 'zh'),
      lookEn: result.value.lookEn || describeLocalLook(local, 'en'),
      source: 'local+model',
      model: result.model,
      fellBack: result.fellBack,
    }
  } catch (error) {
    const base = localOnly()
    base.warning = error instanceof AiError ? error : new AiError(String(error), 'network')
    return base
  }
}

export function extractJsonObject(text: string): Record<string, unknown> {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const body = fenced ? fenced[1] : trimmed
  const start = body.indexOf('{')
  const end = body.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('no json')
  const parsed = JSON.parse(body.slice(start, end + 1)) as unknown
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
  return parsed as Record<string, unknown>
}

export function parseCaptionJson(text: string): RawCaption {
  const obj = extractJsonObject(text)
  const extra: Record<string, string> = {}
  for (const lang of POEM_LANGS) {
    const value = pickString(obj, [lang])
    if (value) extra[lang] = value
  }
  const zh = extra.zh || pickString(obj, ['chinese', 'line', 'text'])
  const en = extra.en || pickString(obj, ['english'])
  const ko = extra.ko || pickString(obj, ['korean'])
  const ja = extra.ja || pickString(obj, ['japanese'])
  const fr = extra.fr || pickString(obj, ['french'])
  if (zh) extra.zh = zh
  if (en) extra.en = en
  if (ko) extra.ko = ko
  if (ja) extra.ja = ja
  if (fr) extra.fr = fr
  if (!Object.values(extra).some((value) => value.trim())) throw new Error('missing line')
  return {
    zh,
    en,
    ko,
    ja,
    fr,
    extra,
    author: pickString(obj, ['author', 'poet', 'authorZh']),
    title: pickString(obj, ['title', 'poem', 'source']),
  }
}

export function parseStyleHints(text: string): StyleHints {
  const obj = extractJsonObject(text)
  const look = pickString(obj, ['look'])
  const lookZh = pickString(obj, ['lookZh', 'look_zh', 'styleZh']) || (hasCjk(look) ? look : '')
  const lookEn = pickString(obj, ['lookEn', 'look_en', 'styleEn']) || (!hasCjk(look) ? look : '')
  return {
    lookZh,
    lookEn,
    tint: asEnum(pickString(obj, ['tint']), {
      green: 'green',
      绿: 'green',
      青: 'green',
      magenta: 'magenta',
      pink: 'magenta',
      品红: 'magenta',
      洋红: 'magenta',
      neutral: 'neutral',
      中性: 'neutral',
    }),
    highlights: asEnum(pickString(obj, ['highlights']), {
      bright: 'bright',
      亮: 'bright',
      subdued: 'subdued',
      dark: 'subdued',
      neutral: 'neutral',
    }),
    shadows: asEnum(pickString(obj, ['shadows']), {
      lifted: 'lifted',
      提亮: 'lifted',
      deep: 'deep',
      压暗: 'deep',
      neutral: 'neutral',
    }),
    sharpness: asEnum(pickString(obj, ['sharpness']), {
      soft: 'soft',
      柔: 'soft',
      crisp: 'crisp',
      sharp: 'crisp',
      清晰: 'crisp',
      neutral: 'neutral',
    }),
    vignette: asEnum(pickString(obj, ['vignette']), {
      none: 'none',
      无: 'none',
      light: 'light',
      轻: 'light',
      strong: 'strong',
      强: 'strong',
    }),
  }
}

function pickString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = obj[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function asEnum<T extends string>(value: string, table: Record<string, T>): T | undefined {
  if (!value) return undefined
  const direct = table[value] ?? table[value.toLowerCase()]
  if (direct) return direct
  const lower = value.toLowerCase()
  for (const [key, mapped] of Object.entries(table)) {
    if (lower.includes(key.toLowerCase())) return mapped
  }
  return undefined
}

function hasCjk(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(text)
}

function readContent(payload: ORPayload | null): string {
  const content = payload?.choices?.[0]?.message?.content
  if (typeof content === 'string') return content.trim()
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (part && typeof part === 'object' && 'text' in part) return String((part as { text?: unknown }).text ?? '')
        return ''
      })
      .join('')
      .trim()
  }
  return ''
}
