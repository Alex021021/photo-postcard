import { describe, expect, it } from 'vitest'
import { POEMS, entryCategory, filterLibrary, formatAttribution, resolveSuggestion } from '../src/core/poems'

describe('poem library', () => {
  it('loads the json library, with Chinese and English for every entry', () => {
    const ids = new Set<string>()
    for (const poem of POEMS) {
      expect(ids.has(poem.id)).toBe(false)
      ids.add(poem.id)
      expect((poem.lines.zh || '').trim().length).toBeGreaterThan(0)
      expect((poem.lines.en || '').trim().length).toBeGreaterThan(0)
    }
    const cjk = POEMS.filter((poem) => poem.lines.ko && poem.lines.ja && poem.id === 'wang-yue-home')
    expect(cjk[0].lines.zh).toMatch(/\p{Script=Han}/u)
    expect(cjk[0].lines.ko).toMatch(/\p{Script=Hangul}/u)
    expect(cjk[0].lines.ja).toMatch(/[\p{Script=Hiragana}\p{Script=Katakana}]/u)
    for (const lang of ['de', 'es', 'ru', 'bo', 'mn-mong', 'mn', 'it', 'pt', 'ar', 'th', 'vi', 'hi'] as const) {
      expect(POEMS.some((poem) => (poem.lines[lang] ?? '').trim().length > 0)).toBe(true)
    }
    expect(POEMS.length).toBeGreaterThanOrEqual(16)
    const quoted = POEMS.filter((poem) => poem.category === 'film' || poem.category === 'lyric')
    expect(quoted.some((poem) => poem.category === 'film')).toBe(true)
    expect(quoted.some((poem) => poem.category === 'lyric')).toBe(true)
    for (const poem of quoted) {
      expect(poem.authorEn.length).toBeGreaterThan(0)
      expect(poem.titleEn.length).toBeGreaterThan(0)
      if (typeof poem.year === 'number') {
        expect(poem.year).toBeGreaterThan(0)
        expect(formatAttribution(poem, true)).toContain(String(poem.year))
      } else {
        expect(formatAttribution(poem, true)).not.toContain('null')
      }
    }
    expect(filterLibrary(POEMS, { category: 'film' }).every((poem) => entryCategory(poem) === 'film')).toBe(true)
    expect(filterLibrary(POEMS, { lang: 'fr' }).every((poem) => (poem.lines.fr ?? '').length > 0)).toBe(true)
    expect(filterLibrary(POEMS, { category: 'lyric', query: 'imagine' }).map((poem) => poem.id)).toContain('imagine')
  })

  it('replaces a wrong poet with the library poet and the library translations', () => {
    const result = resolveSuggestion({
      zh: '举头望明月，低头思故乡。',
      en: 'wrong translation',
      ko: '틀림',
      ja: '違う',
      author: '杜甫',
      title: '春望',
    })
    expect(result.poemId).toBe('wang-yue-home')
    expect(result.author).toBe('李白')
    expect(result.title).toBe('静夜思')
    expect(result.corrected).toBe(true)
    expect(result.verified).toBe(true)
    expect(result.lines.en).toContain('moon')
    expect(result.lines.ko).toContain('달')
  })

  it('corrects a line that belongs to a different poet than the one named', () => {
    const result = resolveSuggestion({
      zh: '海内存知己，天涯若比邻',
      en: '',
      ko: '',
      ja: '',
      author: '李白',
      title: '静夜思',
    })
    expect(result.poemId).toBe('hai-nei')
    expect(result.author).toBe('王勃')
    expect(result.corrected).toBe(true)
  })

  it('drops a library poet when the line is not that poem', () => {
    const result = resolveSuggestion({
      zh: '今天的风很轻',
      en: 'The wind is light today.',
      ko: '오늘 바람은 가볍다.',
      ja: '今日の風は軽い。',
      author: '李白',
      title: '静夜思',
    })
    expect(result.poemId).toBeNull()
    expect(result.author).toBe('')
    expect(result.title).toBe('')
    expect(result.attributionCleared).toBe(true)
    expect(result.lines.zh).toBe('今天的风很轻')
  })

  it('keeps an unverified original phrase when the poet is not in the library', () => {
    const result = resolveSuggestion({
      zh: '今天的风很轻',
      en: 'The wind is light today.',
      ko: '오늘 바람은 가볍다.',
      ja: '今日の風は軽い。',
      author: '某诗人',
      title: '无此篇',
    })
    expect(result.note).toBe('original')
    expect(result.verified).toBe(false)
    expect(result.author).toBe('某诗人')
    expect(result.attributionCleared).toBe(false)
  })
})
