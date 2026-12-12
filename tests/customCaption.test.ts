import { describe, expect, it } from 'vitest'
import {
  CUSTOM_CAPTION_LIMIT,
  parseCustomCaptions,
  preferredCustomLang,
  rememberCaption,
  serializeCustomCaptions,
  type CustomCaption,
} from '../src/core/customCaption'

describe('custom captions', () => {
  it('keeps the newest line first and drops duplicates and blanks', () => {
    const once = rememberCaption([], { text: '  hello   there ', lang: 'en' })
    expect(once).toEqual([{ text: 'hello there', lang: 'en' }])
    const again = rememberCaption(
      [
        { text: 'older', lang: 'zh' },
        { text: 'hello there', lang: 'en' },
      ],
      { text: 'hello there', lang: 'fr' },
    )
    expect(again.map((item) => item.lang)).toEqual(['fr', 'zh'])
    expect(rememberCaption(once, { text: '   ', lang: 'en' })).toEqual(once)
    const many = Array.from({ length: 10 }, (_, index) => ({ text: `line ${index}`, lang: 'zh' as const }))
    const capped = many.reduce<CustomCaption[]>((list, item) => rememberCaption(list, item), [])
    expect(capped).toHaveLength(CUSTOM_CAPTION_LIMIT)
    expect(capped[0].text).toBe('line 9')
    expect(capped.at(-1)?.text).toBe('line 2')
  })

  it('round-trips recent lines and ignores junk', () => {
    const stored = serializeCustomCaptions([
      { text: '独自写的一句', lang: 'zh' },
      { text: 'a second line', lang: 'en' },
    ])
    expect(parseCustomCaptions(stored)).toEqual([
      { text: '独自写的一句', lang: 'zh' },
      { text: 'a second line', lang: 'en' },
    ])
    expect(parseCustomCaptions(null)).toEqual([])
    expect(parseCustomCaptions('not json')).toEqual([])
    expect(parseCustomCaptions(JSON.stringify([{ text: '', lang: 'en' }, { text: 'ok', lang: 'nope' }, 'x']))).toEqual([])
  })

  it('types into the interface language when that language is on the card', () => {
    expect(preferredCustomLang(['zh', 'en'], 'en')).toBe('en')
    expect(preferredCustomLang(['zh', 'en'], 'zh')).toBe('zh')
    expect(preferredCustomLang(['fr'], 'zh')).toBe('fr')
    expect(preferredCustomLang([], 'en')).toBe('en')
  })
})