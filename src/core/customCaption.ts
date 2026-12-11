import { POEM_LANGS, type PoemLang } from './types'

export const CUSTOM_CAPTION_KEY = 'photo-postcard-custom-captions-v1'
export const CUSTOM_CAPTION_LIMIT = 8

export interface CustomCaption {
  text: string
  lang: PoemLang
}

function isLang(value: string): value is PoemLang {
  return (POEM_LANGS as readonly string[]).includes(value)
}

export function captionKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

/** Newest first. A repeated line replaces the older copy. Blank lines are ignored. */
export function rememberCaption(
  list: readonly CustomCaption[],
  next: CustomCaption,
  limit = CUSTOM_CAPTION_LIMIT,
): CustomCaption[] {
  const text = captionKey(next.text)
  if (!text || !isLang(next.lang)) return [...list]
  const entry: CustomCaption = { text, lang: next.lang }
  const rest = list.filter((item) => captionKey(item.text) !== text)
  return [entry, ...rest].slice(0, Math.max(1, limit))
}

export function parseCustomCaptions(raw: string | null): CustomCaption[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const out: CustomCaption[] = []
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue
      const text = captionKey(String((item as { text?: unknown }).text ?? ''))
      const lang = String((item as { lang?: unknown }).lang ?? '')
      if (!text || !isLang(lang)) continue
      out.push({ text, lang })
    }
    return out.slice(0, CUSTOM_CAPTION_LIMIT)
  } catch {
    return []
  }
}

export function serializeCustomCaptions(list: readonly CustomCaption[]): string {
  return JSON.stringify(list.slice(0, CUSTOM_CAPTION_LIMIT))
}

/** The language of a caption the user is typing: the interface language when it is selected, otherwise the first checked language. */
export function preferredCustomLang(langs: readonly PoemLang[], ui: 'zh' | 'en'): PoemLang {
  const preferred: PoemLang = ui === 'en' ? 'en' : 'zh'
  if (langs.includes(preferred)) return preferred
  return langs[0] ?? preferred
}
