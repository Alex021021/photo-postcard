import { POEM_LANGS, type PoemLang } from './types'
import { loadLibraryEntries, type LibraryEntry } from './library'

export type LibraryCategory = string

export interface PoemLines {
  zh: string
  en: string
  ko: string
  ja: string
  fr?: string
  [lang: string]: string | undefined
}

export interface Poem {
  id: string
  category?: LibraryCategory
  year?: number
  authorZh: string
  authorEn: string
  titleZh: string
  titleEn: string
  /** Language of `text`, used to show the original line in the browser. */
  lang?: string
  speakerZh?: string
  speakerEn?: string
  lines: PoemLines
  also?: readonly string[]
}

function poemFromEntry(entry: LibraryEntry): Poem {
  const lines: PoemLines = { zh: '', en: '', ko: '', ja: '' }
  for (const lang of POEM_LANGS) lines[lang] = ''
  for (const [lang, value] of Object.entries(entry.translations ?? {})) {
    if (value) lines[lang] = value
  }
  if (entry.text) lines[entry.lang] = entry.text
  return {
    id: entry.id,
    category: entry.category || 'poem',
    year: typeof entry.year === 'number' ? entry.year : undefined,
    authorZh: entry.author,
    authorEn: entry.authorEn || entry.author,
    titleZh: entry.source,
    titleEn: entry.sourceEn || entry.source,
    lang: entry.lang,
    lines,
    also: entry.also,
  }
}

export const LIBRARY: readonly LibraryEntry[] = loadLibraryEntries()
export const POEMS: readonly Poem[] = LIBRARY.map(poemFromEntry)

const PUNCT = /[\s，。、！？；：,.!?;:·—…「」『』《》"'“”‘’（）()[\]【】\-]/g

export function normalizePoemKey(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(PUNCT, '')
}

export function poemById(id: string): Poem | undefined {
  return POEMS.find((poem) => poem.id === id)
}

export function entryCategory(poem: Poem): LibraryCategory {
  return poem.category ?? 'poem'
}

export function formatAttribution(poem: Poem, english: boolean): string {
  const year = poem.year ? String(poem.year) : ''
  if (entryCategory(poem) !== 'poem') {
    if (english) {
      const who = poem.speakerEn || poem.authorEn
      if (!who && !poem.titleEn) return ''
      const title = poem.titleEn ? `${poem.titleEn}${year ? ` (${year})` : ''}` : year
      return who ? `— ${who}, ${title}` : `— ${title}`
    }
    const who = poem.speakerZh || poem.authorZh
    if (!who && !poem.titleZh) return ''
    const title = poem.titleZh ? `《${poem.titleZh}》${year}` : year
    return who ? `——${who}${title}` : `——${title}`
  }
  if (english) {
    if (!poem.authorEn) return ''
    return poem.titleEn ? `— ${poem.authorEn}, ${poem.titleEn}` : `— ${poem.authorEn}`
  }
  if (!poem.authorZh) return ''
  return poem.titleZh ? `——${poem.authorZh}《${poem.titleZh}》` : `——${poem.authorZh}`
}

export function filterLibrary(
  entries: readonly Poem[],
  options: { category?: LibraryCategory | 'all'; lang?: PoemLang | 'all'; query?: string },
): Poem[] {
  const needle = options.query?.trim().toLowerCase() ?? ''
  return entries.filter((poem) => {
    if (options.category && options.category !== 'all' && entryCategory(poem) !== options.category) return false
    if (options.lang && options.lang !== 'all' && !(poem.lines[options.lang] ?? '').trim()) return false
    if (!needle) return true
    const haystack = [
      poem.lines.zh,
      poem.lines.en,
      poem.lines.ko,
      poem.lines.ja,
      ...Object.values(poem.lines),
      poem.authorZh,
      poem.authorEn,
      poem.titleZh,
      poem.titleEn,
      poem.speakerZh ?? '',
      poem.speakerEn ?? '',
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(needle)
  })
}

export interface RawCaption {
  zh: string
  en: string
  ko: string
  ja: string
  fr?: string
  extra?: Record<string, string>
  author: string
  title: string
}

export function emptyLines(): Record<PoemLang, string> {
  return Object.fromEntries(POEM_LANGS.map((lang) => [lang, ''])) as Record<PoemLang, string>
}

export interface PoemSuggestion {
  lines: Record<PoemLang, string>
  author: string
  title: string
  poemId: string | null
  corrected: boolean
  attributionCleared: boolean
  verified: boolean
  note: 'library' | 'original'
}

export function linesOfPoem(poem: Poem): Record<PoemLang, string> {
  const lines = emptyLines()
  for (const lang of POEM_LANGS) lines[lang] = poem.lines[lang] ?? ''
  return lines
}

export function resolveSuggestion(raw: RawCaption): PoemSuggestion {
  const lines = emptyLines()
  lines.zh = raw.zh.trim()
  lines.en = raw.en.trim()
  lines.ko = raw.ko.trim()
  lines.ja = raw.ja.trim()
  lines.fr = (raw.fr ?? '').trim()
  for (const [lang, value] of Object.entries(raw.extra ?? {})) {
    if ((POEM_LANGS as readonly string[]).includes(lang) && value.trim()) lines[lang as PoemLang] = value.trim()
  }
  const matched = matchPoemLine(lines.zh)
  if (matched) {
    const sameText = textMatches(matched, raw)
    const sameAuthor = attributionMatches(matched, raw.author, raw.title)
    return {
      lines: linesOfPoem(matched),
      author: matched.authorZh,
      title: matched.titleZh,
      poemId: matched.id,
      corrected: !sameText || !sameAuthor,
      attributionCleared: false,
      verified: true,
      note: 'library',
    }
  }

  const known = citedPoem(raw.author, raw.title) || poetInLibrary(raw.author)
  if (known) {
    return {
      lines,
      author: '',
      title: '',
      poemId: null,
      corrected: false,
      attributionCleared: true,
      verified: false,
      note: 'original',
    }
  }

  const author = raw.author.trim()
  const title = raw.title.trim()
  return {
    lines,
    author,
    title,
    poemId: null,
    corrected: false,
    attributionCleared: false,
    verified: !author && !title,
    note: 'original',
  }
}

export function matchPoemLine(zh: string): Poem | null {
  const query = normalizePoemKey(zh)
  if (query.length < 4) return null
  let best: Poem | null = null
  let bestScore = 0
  for (const poem of POEMS) {
    const fields = [poem.lines.zh, ...(poem.also ?? [])]
    for (const field of fields) {
      const score = scoreLine(query, normalizePoemKey(field))
      if (score > bestScore + 1e-9) {
        best = poem
        bestScore = score
      } else if (best && Math.abs(score - bestScore) < 1e-9 && score >= 0.72) {
        const next = Math.abs(normalizePoemKey(poem.lines.zh).length - query.length)
        const prev = Math.abs(normalizePoemKey(best.lines.zh).length - query.length)
        if (next < prev) best = poem
      }
    }
  }
  return bestScore >= 0.72 ? best : null
}

function scoreLine(query: string, line: string): number {
  if (!query || !line) return 0
  if (query === line) return 1
  const shorter = query.length <= line.length ? query : line
  const longer = query.length <= line.length ? line : query
  if (shorter.length >= 4 && longer.includes(shorter)) {
    const ratio = shorter.length / longer.length
    if (ratio >= 0.6) return 0.9
    if (shorter.length >= 6 && ratio >= 0.4) return 0.8
  }
  if (query.length < 6 || line.length < 6) return 0
  const a = bigrams(query)
  const b = bigrams(line)
  let inter = 0
  for (const gram of a) if (b.has(gram)) inter++
  return inter / Math.max(a.size, b.size)
}

function bigrams(text: string): Set<string> {
  const set = new Set<string>()
  for (let i = 0; i < text.length - 1; i++) set.add(text.slice(i, i + 2))
  return set
}

function textMatches(poem: Poem, raw: RawCaption): boolean {
  if (normalizePoemKey(raw.zh) !== normalizePoemKey(poem.lines.zh)) return false
  for (const lang of ['en', 'ko', 'ja', 'fr'] as const) {
    const got = normalizePoemKey(raw[lang] || '')
    const expected = normalizePoemKey(poem.lines[lang] || '')
    if (got && got !== expected) return false
  }
  return true
}

function attributionMatches(poem: Poem, author: string, title: string): boolean {
  const a = normalizePoemKey(author)
  const t = normalizePoemKey(title)
  if (!poem.authorZh) return !a && !t
  const authorOk = includesName(a, poem.authorZh) || includesName(a, poem.authorEn)
  const titleOk = !poem.titleZh || includesName(t, poem.titleZh)
  return authorOk && titleOk
}

function includesName(haystack: string, name: string): boolean {
  const needle = normalizePoemKey(name)
  if (!haystack || !needle) return false
  if (needle.length <= 3 && haystack !== needle) return haystack.includes(needle) && needle.length >= 2
  return haystack.includes(needle) || needle.includes(haystack)
}

function poetInLibrary(author: string): boolean {
  const a = normalizePoemKey(author)
  if (a.length < 2) return false
  return POEMS.some((poem) => includesName(a, poem.authorZh) || includesName(a, poem.authorEn))
}

function citedPoem(author: string, title: string): Poem | null {
  const a = normalizePoemKey(author)
  const t = normalizePoemKey(title)
  if (t.length < 2) return null
  for (const poem of POEMS) {
    if (!poem.titleZh) continue
    const titleHit = includesName(t, poem.titleZh) || includesName(t, poem.titleEn)
    if (!titleHit) continue
    if (!a) return poem
    if (includesName(a, poem.authorZh) || includesName(a, poem.authorEn)) return poem
  }
  return null
}
