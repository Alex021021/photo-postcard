import {
  AiError,
  callUntilParsed,
  DEFAULT_POEM_FALLBACKS,
  DEFAULT_POEM_MODEL,
  extractJsonObject,
  modelChain,
  userMessage,
} from './ai'
import { cyrillicToTraditionalMongolian, hasMongolianScript } from './mongolianScript'
import { normalizePoemKey, type Poem } from './poems'
import { POEM_LANGS, type PoemLang } from './types'

export const MYMEMORY_URL = 'https://api.mymemory.translated.net/get'
export const MYMEMORY_MAX_BYTES = 450
export const TRANSLATE_CACHE_KEY = 'photo-postcard-translate-v1'
const CACHE_LIMIT = 300

/**
 * MyMemory language codes. Traditional Mongolian is absent: translate to
 * Cyrillic `mn`, then convert the script locally.
 * Checked against the live API on 10 Dec 2026, including bo, sa, and mn.
 */
export const MYMEMORY_CODE: Partial<Record<PoemLang, string>> = {
  zh: 'zh-CN',
  en: 'en',
  ko: 'ko',
  ja: 'ja',
  fr: 'fr',
  de: 'de',
  es: 'es',
  ru: 'ru',
  bo: 'bo',
  mn: 'mn',
  it: 'it',
  pt: 'pt',
  ar: 'ar',
  th: 'th',
  vi: 'vi',
  hi: 'hi',
  la: 'la',
  sa: 'sa',
  tr: 'tr',
  fa: 'fa',
  sw: 'sw',
  ga: 'ga',
  el: 'el',
  he: 'he',
}

const LANG_NAME: Record<PoemLang, string> = {
  zh: 'Chinese',
  en: 'English',
  ko: 'Korean',
  ja: 'Japanese',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  ru: 'Russian',
  bo: 'Tibetan',
  'mn-mong': 'traditional Mongolian script',
  mn: 'Mongolian in Cyrillic',
  it: 'Italian',
  pt: 'Portuguese',
  ar: 'Arabic',
  th: 'Thai',
  vi: 'Vietnamese',
  hi: 'Hindi',
  la: 'Latin',
  sa: 'Sanskrit',
  tr: 'Turkish',
  fa: 'Persian',
  sw: 'Swahili',
  ga: 'Irish',
  el: 'Greek',
  he: 'Hebrew',
}

export type TranslateOrigin = 'library' | 'cache' | 'mymemory' | 'openrouter' | 'mongolian-script'
export type TranslateGapReason = 'unsupported' | 'quota' | 'failed' | 'script'
export type TranslateErrorCode = 'unsupported' | 'quota' | 'empty' | 'network' | 'bad-response' | 'cancelled'

export class TranslateError extends Error {
  readonly code: TranslateErrorCode

  constructor(message: string, code: TranslateErrorCode) {
    super(message)
    this.name = 'TranslateError'
    this.code = code
  }
}

export interface TranslationCache {
  get(key: string): string | undefined
  set(key: string, value: string): void
}

export interface TranslatedLine {
  lang: PoemLang
  text: string
  origin: TranslateOrigin
}

export interface TranslateGap {
  lang: PoemLang
  reason: TranslateGapReason
}

export interface TranslateResult {
  source: PoemLang
  lines: TranslatedLine[]
  gaps: TranslateGap[]
}

export interface TranslateOptions {
  text: string
  from: PoemLang
  targets: readonly PoemLang[]
  poem?: Poem | null
  literary?: boolean
  apiKey?: string
  model?: string
  fallbacks?: readonly string[]
  signal?: AbortSignal
  fetchImpl?: typeof fetch
  cache?: TranslationCache
  machine?: (text: string, from: PoemLang, to: PoemLang) => Promise<string>
  literaryTranslate?: (
    text: string,
    from: PoemLang,
    targets: readonly PoemLang[],
  ) => Promise<Partial<Record<PoemLang, string>>>
  toTraditionalMongolian?: (cyrillic: string) => Promise<string>
}

export function cacheKey(provider: string, from: string, to: string, text: string): string {
  return `${provider}\n${from}\n${to}\n${text}`
}

export function memoryTranslationCache(): TranslationCache {
  const map = new Map<string, string>()
  return {
    get: (key) => map.get(key),
    set: (key, value) => {
      map.set(key, value)
    },
  }
}

export function browserTranslationCache(
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = typeof localStorage === 'undefined' ? undefined : localStorage,
): TranslationCache {
  const read = (): { order: string[]; values: Record<string, string> } => {
    if (!storage) return { order: [], values: {} }
    try {
      const raw = storage.getItem(TRANSLATE_CACHE_KEY)
      if (!raw) return { order: [], values: {} }
      const parsed = JSON.parse(raw) as { order?: unknown; values?: unknown }
      const values =
        parsed.values && typeof parsed.values === 'object' && !Array.isArray(parsed.values)
          ? (parsed.values as Record<string, string>)
          : {}
      const order = Array.isArray(parsed.order) ? parsed.order.filter((item): item is string => typeof item === 'string') : []
      return { order, values }
    } catch {
      return { order: [], values: {} }
    }
  }
  return {
    get(key) {
      const value = read().values[key]
      return typeof value === 'string' && value ? value : undefined
    },
    set(key, value) {
      if (!storage || !value || value.length > 4000) return
      const current = read()
      current.order = current.order.filter((item) => item !== key)
      current.order.push(key)
      current.values[key] = value
      while (current.order.length > CACHE_LIMIT) {
        const drop = current.order.shift()
        if (drop) delete current.values[drop]
      }
      try {
        storage.setItem(TRANSLATE_CACHE_KEY, JSON.stringify(current))
      } catch {
        // The phone is out of room. This translation still shows.
      }
    },
  }
}

function isPoemLang(value: string): value is PoemLang {
  return (POEM_LANGS as readonly string[]).includes(value)
}

export function captionSource(
  texts: Partial<Record<PoemLang, string>>,
  langs: readonly PoemLang[],
  poem?: Poem | null,
): { lang: PoemLang; text: string } | null {
  if (poem?.lang && isPoemLang(poem.lang)) {
    const edited = (texts[poem.lang] ?? '').trim()
    if (edited) return { lang: poem.lang, text: edited }
  }
  for (const lang of langs) {
    const line = (texts[lang] ?? '').trim()
    if (line) return { lang, text: line }
  }
  for (const lang of POEM_LANGS) {
    const line = (texts[lang] ?? '').trim()
    if (line) return { lang, text: line }
  }
  return null
}

function libraryLine(poem: Poem | null | undefined, from: PoemLang, text: string, target: PoemLang): string | null {
  if (!poem) return null
  const original = (poem.lines[from] ?? '').trim()
  if (!original || normalizePoemKey(original) !== normalizePoemKey(text)) return null
  const line = (poem.lines[target] ?? '').trim()
  return line || null
}

export function splitForMyMemory(text: string, maxBytes = MYMEMORY_MAX_BYTES): string[] {
  const encoder = new TextEncoder()
  if (encoder.encode(text).length <= maxBytes) return [text]
  const parts: string[] = []
  let buf = ''
  const flush = () => {
    if (!buf) return
    parts.push(buf)
    buf = ''
  }
  for (const word of text.split(/(\s+)/)) {
    if (encoder.encode(word).length > maxBytes) {
      flush()
      let piece = ''
      for (const ch of word) {
        if (encoder.encode(piece + ch).length > maxBytes && piece) {
          parts.push(piece)
          piece = ''
        }
        piece += ch
      }
      buf = piece
      continue
    }
    if (buf && encoder.encode(buf + word).length > maxBytes) flush()
    buf += word
  }
  flush()
  return parts
}

function isQuotaMessage(text: string): boolean {
  return /MYMEMORY WARNING/i.test(text) || /USED ALL AVAILABLE/i.test(text)
}

async function myMemoryOnce(
  text: string,
  from: string,
  to: string,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<string> {
  if (signal?.aborted) throw new TranslateError('cancelled', 'cancelled')
  const url = new URL(MYMEMORY_URL)
  url.searchParams.set('q', text)
  url.searchParams.set('langpair', `${from}|${to}`)
  let response: Response
  try {
    response = await fetchImpl(url.toString(), { signal })
  } catch (error) {
    if (signal?.aborted) throw new TranslateError('cancelled', 'cancelled')
    throw new TranslateError(error instanceof Error ? error.message : 'network', 'network')
  }
  if (!response.ok) throw new TranslateError(`HTTP ${response.status}`, 'bad-response')
  let payload: { responseData?: { translatedText?: string }; responseStatus?: number; responseDetails?: string } | null
  try {
    payload = (await response.json()) as {
      responseData?: { translatedText?: string }
      responseStatus?: number
      responseDetails?: string
    }
  } catch {
    throw new TranslateError('bad json', 'bad-response')
  }
  const details = payload?.responseDetails ?? ''
  const translated = payload?.responseData?.translatedText ?? ''
  if (isQuotaMessage(translated) || isQuotaMessage(details)) throw new TranslateError('quota', 'quota')
  if (payload?.responseStatus && payload.responseStatus !== 200) {
    throw new TranslateError(details || 'bad response', 'bad-response')
  }
  const cleaned = translated.trim()
  if (!cleaned) throw new TranslateError('empty', 'empty')
  return cleaned
}

export async function myMemoryTranslate(
  text: string,
  from: PoemLang,
  to: PoemLang,
  fetchImpl: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<string> {
  const source = MYMEMORY_CODE[from]
  const target = MYMEMORY_CODE[to]
  if (!source || !target) throw new TranslateError(`${from}|${to}`, 'unsupported')
  const lines = text.split('\n')
  const out: string[] = []
  for (const line of lines) {
    if (!line.trim()) {
      out.push(line)
      continue
    }
    const chunks = splitForMyMemory(line)
    let joined = ''
    for (const chunk of chunks) {
      joined += chunk.trim() ? await myMemoryOnce(chunk, source, target, fetchImpl, signal) : chunk
    }
    out.push(joined)
  }
  return out.join('\n')
}

export function buildTranslatePrompt(text: string, from: PoemLang, targets: readonly PoemLang[]): string {
  const wanted = targets.length ? targets : [from]
  const names = wanted.map((lang) => `${LANG_NAME[lang]} (${lang})`).join(', ')
  const sample = `{${wanted.map((lang) => `"${lang}":""`).join(',')}}`
  return `Translate this postcard line from ${LANG_NAME[from]} into only these languages: ${names}.
Keep the tone of a short poem, lyric, film line, or proverb. Do not add an author, a title, or commentary.
Preserve line breaks inside each value.
Reply with JSON only:
${sample}
Source:
${text}`
}

export function parseTranslateJson(text: string, targets: readonly PoemLang[]): Partial<Record<PoemLang, string>> {
  const obj = extractJsonObject(text)
  const out: Partial<Record<PoemLang, string>> = {}
  for (const lang of targets) {
    const value = obj[lang]
    if (typeof value === 'string' && value.trim()) out[lang] = value.trim()
  }
  if (!Object.keys(out).length) throw new Error('missing translations')
  return out
}

function throwIfCancelled(error: unknown, signal?: AbortSignal): void {
  if (signal?.aborted) throw new TranslateError('cancelled', 'cancelled')
  if (error instanceof TranslateError && error.code === 'cancelled') throw error
  if (error instanceof AiError && error.code === 'cancelled') throw new TranslateError('cancelled', 'cancelled')
}

async function defaultLiterary(
  text: string,
  from: PoemLang,
  targets: readonly PoemLang[],
  options: TranslateOptions,
): Promise<Partial<Record<PoemLang, string>>> {
  const key = options.apiKey?.trim() ?? ''
  if (!key) throw new TranslateError('missing key', 'unsupported')
  const models = modelChain(options.model || DEFAULT_POEM_MODEL, options.fallbacks ?? DEFAULT_POEM_FALLBACKS)
  const result = await callUntilParsed({
    apiKey: key,
    models,
    messagesFor: () => [userMessage(buildTranslatePrompt(text, from, targets))],
    parse: (raw) => parseTranslateJson(raw, targets),
    fetchImpl: options.fetchImpl,
    signal: options.signal,
    timeoutMs: 180_000,
    temperature: 0.3,
  })
  return result.value
}

function uniqueTargets(targets: readonly PoemLang[], from: PoemLang): PoemLang[] {
  const out: PoemLang[] = []
  for (const lang of targets) {
    if (lang === from || out.includes(lang)) continue
    out.push(lang)
  }
  return out
}

export async function translateCaption(options: TranslateOptions): Promise<TranslateResult> {
  const text = options.text
  const from = options.from
  const targets = uniqueTargets(options.targets, from)
  const cache = options.cache
  const literary = Boolean(options.literary && options.apiKey?.trim())
  const filled = new Map<PoemLang, TranslatedLine>()
  const gaps: TranslateGap[] = []
  const pending: PoemLang[] = []

  for (const target of targets) {
    const known = libraryLine(options.poem, from, text, target)
    if (known) {
      filled.set(target, { lang: target, text: known, origin: 'library' })
      continue
    }
    if (literary) {
      const cachedLiterary = cache?.get(cacheKey('openrouter', from, target, text))
      if (cachedLiterary) {
        filled.set(target, { lang: target, text: cachedLiterary, origin: 'cache' })
        continue
      }
    } else if (target !== 'mn-mong') {
      const cachedMachine = cache?.get(cacheKey('mymemory', from, target, text))
      if (cachedMachine) {
        filled.set(target, { lang: target, text: cachedMachine, origin: 'cache' })
        continue
      }
    }
    pending.push(target)
  }

  const machineTargets = pending.filter((lang) => lang !== 'mn-mong')
  const wantScript = pending.includes('mn-mong')
  const machine =
    options.machine ?? ((line, source, target) => myMemoryTranslate(line, source, target, options.fetchImpl, options.signal))
  const literaryTranslate =
    options.literaryTranslate ?? ((line, source, ask) => defaultLiterary(line, source, ask, options))

  let literaryMap: Partial<Record<PoemLang, string>> = {}
  const askLiterary = [...machineTargets]
  if (wantScript && from !== 'mn' && !filled.has('mn') && !askLiterary.includes('mn')) askLiterary.push('mn')
  if (literary && askLiterary.length) {
    try {
      literaryMap = await literaryTranslate(text, from, askLiterary)
    } catch (error) {
      throwIfCancelled(error, options.signal)
      literaryMap = {}
    }
  }

  let quota = false
  const remember = (provider: string, target: PoemLang, value: string) => {
    cache?.set(cacheKey(provider, from, target, text), value)
  }

  for (const target of machineTargets) {
    if (options.signal?.aborted) throw new TranslateError('cancelled', 'cancelled')
    const lit = (literaryMap[target] ?? '').trim()
    if (lit) {
      remember('openrouter', target, lit)
      filled.set(target, { lang: target, text: lit, origin: 'openrouter' })
      continue
    }
    const cachedMachine = cache?.get(cacheKey('mymemory', from, target, text))
    if (cachedMachine) {
      filled.set(target, { lang: target, text: cachedMachine, origin: 'cache' })
      continue
    }
    if (!MYMEMORY_CODE[from] || !MYMEMORY_CODE[target]) {
      const rescued = await rescueWithLiterary(options, literary, text, from, target, literaryTranslate)
      if (rescued) {
        remember('openrouter', target, rescued)
        filled.set(target, { lang: target, text: rescued, origin: 'openrouter' })
      } else {
        gaps.push({ lang: target, reason: 'unsupported' })
      }
      continue
    }
    if (quota) {
      gaps.push({ lang: target, reason: 'quota' })
      continue
    }
    try {
      const translated = (await machine(text, from, target)).trim()
      if (!translated) throw new TranslateError('empty', 'empty')
      remember('mymemory', target, translated)
      filled.set(target, { lang: target, text: translated, origin: 'mymemory' })
    } catch (error) {
      throwIfCancelled(error, options.signal)
      if (error instanceof TranslateError && error.code === 'quota') {
        quota = true
        gaps.push({ lang: target, reason: 'quota' })
        continue
      }
      const rescued = await rescueWithLiterary(options, literary, text, from, target, literaryTranslate)
      if (rescued) {
        remember('openrouter', target, rescued)
        filled.set(target, { lang: target, text: rescued, origin: 'openrouter' })
        continue
      }
      gaps.push({
        lang: target,
        reason: error instanceof TranslateError && error.code === 'unsupported' ? 'unsupported' : 'failed',
      })
    }
  }

  if (wantScript) {
    const script = await traditionalMongolian(options, {
      text,
      from,
      filled,
      literaryMap,
      cache,
      machine,
      quota,
      literary,
      literaryTranslate,
    })
    if (script.quota) quota = true
    if (script.text) filled.set('mn-mong', { lang: 'mn-mong', text: script.text, origin: 'mongolian-script' })
    else gaps.push({ lang: 'mn-mong', reason: script.reason })
  }

  return {
    source: from,
    lines: targets.flatMap((lang) => {
      const line = filled.get(lang)
      return line ? [line] : []
    }),
    gaps,
  }
}

async function rescueWithLiterary(
  options: TranslateOptions,
  literaryAlreadyTried: boolean,
  text: string,
  from: PoemLang,
  target: PoemLang,
  literaryTranslate: NonNullable<TranslateOptions['literaryTranslate']>,
): Promise<string | null> {
  if (literaryAlreadyTried || !options.apiKey?.trim()) return null
  try {
    const map = await literaryTranslate(text, from, [target])
    return (map[target] ?? '').trim() || null
  } catch (error) {
    throwIfCancelled(error, options.signal)
    return null
  }
}

async function traditionalMongolian(
  options: TranslateOptions,
  state: {
    text: string
    from: PoemLang
    filled: Map<PoemLang, TranslatedLine>
    literaryMap: Partial<Record<PoemLang, string>>
    cache?: TranslationCache
    machine: NonNullable<TranslateOptions['machine']>
    quota: boolean
    literary: boolean
    literaryTranslate: NonNullable<TranslateOptions['literaryTranslate']>
  },
): Promise<{ text: string; reason: TranslateGapReason; quota: boolean }> {
  let cyrillic = ''
  let quota = state.quota
  if (state.from === 'mn') cyrillic = state.text.trim()
  if (!cyrillic) cyrillic = state.filled.get('mn')?.text ?? ''
  if (!cyrillic) cyrillic = libraryLine(options.poem, state.from, state.text, 'mn') ?? ''
  if (!cyrillic) cyrillic = (state.literaryMap.mn ?? '').trim()
  if (!cyrillic) {
    cyrillic =
      state.cache?.get(cacheKey(state.literary ? 'openrouter' : 'mymemory', state.from, 'mn', state.text)) ??
      state.cache?.get(cacheKey('mymemory', state.from, 'mn', state.text)) ??
      ''
  }
  if (!cyrillic && !quota && MYMEMORY_CODE[state.from]) {
    try {
      cyrillic = (await state.machine(state.text, state.from, 'mn')).trim()
      if (cyrillic) state.cache?.set(cacheKey('mymemory', state.from, 'mn', state.text), cyrillic)
    } catch (error) {
      throwIfCancelled(error, options.signal)
      if (error instanceof TranslateError && error.code === 'quota') quota = true
      cyrillic = ''
    }
  }
  if (!cyrillic && !state.literary) {
    const rescued = await rescueWithLiterary(options, false, state.text, state.from, 'mn', state.literaryTranslate)
    if (rescued) {
      cyrillic = rescued
      state.cache?.set(cacheKey('openrouter', state.from, 'mn', state.text), rescued)
    }
  }
  if (!cyrillic) return { text: '', reason: quota ? 'quota' : MYMEMORY_CODE[state.from] ? 'failed' : 'unsupported', quota }
  try {
    const convert = options.toTraditionalMongolian ?? cyrillicToTraditionalMongolian
    const script = (await convert(cyrillic)).trim()
    if (!script || !hasMongolianScript(script)) return { text: '', reason: 'script', quota }
    return { text: script, reason: 'script', quota }
  } catch (error) {
    throwIfCancelled(error, options.signal)
    return { text: '', reason: 'script', quota }
  }
}
