import { describe, expect, it } from 'vitest'
import { loadLibraryEntries } from '../src/core/library'
import { POEMS, formatAttribution } from '../src/core/poems'

describe('caption library files', () => {
  const entries = loadLibraryEntries()

  it('validates every entry', () => {
    const ids = new Set<string>()
    const texts = new Set<string>()
    expect(entries.length).toBeGreaterThan(350)
    for (const entry of entries) {
      expect(typeof entry.id).toBe('string')
      expect(entry.id.trim().length).toBeGreaterThan(0)
      expect(ids.has(entry.id)).toBe(false)
      ids.add(entry.id)
      expect(entry.category.trim().length).toBeGreaterThan(0)
      expect(entry.lang.trim().length).toBeGreaterThan(0)
      expect(entry.text.trim().length).toBeGreaterThan(0)
      expect(entry.translations && typeof entry.translations).toBe('object')
      expect((entry.translations.zh ?? '').trim().length).toBeGreaterThan(0)
      expect((entry.translations.en ?? '').trim().length).toBeGreaterThan(0)
      expect(typeof entry.author).toBe('string')
      expect(typeof entry.source).toBe('string')
      expect(entry.year === undefined || entry.year === null || typeof entry.year === 'number').toBe(true)
      if (entry.tags !== undefined) expect(Array.isArray(entry.tags)).toBe(true)
      if (entry.category === 'film' || entry.category === 'lyric') {
        expect(entry.text.split(/\r?\n/).length).toBeLessThanOrEqual(2)
      }
      const key = entry.text.replace(/\s+/g, '')
      expect(texts.has(key)).toBe(false)
      texts.add(key)
    }
    expect(POEMS.length).toBe(entries.length)
  })

  it('leaves a missing year off the attribution', () => {
    const folk = POEMS.find((poem) => poem.id === 'ly-015')
    expect(folk).toBeTruthy()
    expect(folk?.year).toBeUndefined()
    expect(formatAttribution(folk!, false)).not.toContain('null')
    expect(formatAttribution(folk!, true)).not.toContain('null')
  })

  it('keeps the corrected classical lines', () => {
    const plum = POEMS.find((poem) => poem.id === 'cp-034')
    const lotus = POEMS.find((poem) => poem.id === 'cp-040')
    expect(plum?.lines.zh).toContain('不销魂')
    expect(lotus?.titleZh).toBe('小池')
  })
})
