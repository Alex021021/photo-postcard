/**
 * Caption library records. A later file can be dropped in src/data/library/
 * with this shape and it will be picked up on the next build:
 * id, category, lang, text, translations {zh, en, ...}, author, source, year, tags.
 * Extra translation languages and authorEn / sourceEn / also are optional.
 */
export interface LibraryEntry {
  id: string
  category: string
  lang: string
  text: string
  translations: Record<string, string>
  author: string
  source: string
  year?: number | null
  tags?: string[]
  authorEn?: string
  sourceEn?: string
  also?: string[]
}

const files = import.meta.glob('../data/library/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, LibraryEntry[]>

export function loadLibraryEntries(): LibraryEntry[] {
  const entries: LibraryEntry[] = []
  const paths = Object.keys(files).sort()
  for (const path of paths) {
    const list = files[path]
    if (!Array.isArray(list)) continue
    for (const entry of list) {
      if (!entry || typeof entry.id !== 'string' || typeof entry.text !== 'string') continue
      entries.push({
        ...entry,
        category: entry.category || 'poem',
        lang: entry.lang || 'zh',
        translations: entry.translations ?? {},
        author: entry.author ?? '',
        source: entry.source ?? '',
      })
    }
  }
  return entries
}

export function libraryLangs(entry: LibraryEntry): string[] {
  const langs = new Set<string>()
  if (entry.lang && entry.text.trim()) langs.add(entry.lang)
  for (const [lang, value] of Object.entries(entry.translations ?? {})) {
    if (value?.trim()) langs.add(lang)
  }
  return [...langs]
}
