import { describe, expect, it } from 'vitest'
import { poemById } from '../src/core/poems'
import { POEM_LANGS, type PoemLang } from '../src/core/types'
import { cyrillicToTraditionalMongolian, hasMongolianScript } from '../src/core/mongolianScript'
import {
  MYMEMORY_CODE,
  MYMEMORY_MAX_BYTES,
  TranslateError,
  browserTranslationCache,
  buildTranslatePrompt,
  cacheKey,
  captionSource,
  memoryTranslationCache,
  myMemoryTranslate,
  parseTranslateJson,
  splitForMyMemory,
  translateCaption,
} from '../src/core/translate'

const poem = poemById('wang-yue-home')

describe('caption translation', () => {
  it('uses a library line before any provider', async () => {
    expect(poem).toBeTruthy()
    let calls = 0
    const result = await translateCaption({
      text: poem!.lines.zh,
      from: 'zh',
      targets: ['en', 'ko', 'ja'],
      poem,
      machine: async () => {
        calls += 1
        return 'should not run'
      },
    })
    expect(calls).toBe(0)
    expect(result.gaps).toEqual([])
    expect(result.lines.find((line) => line.lang === 'en')).toMatchObject({
      origin: 'library',
      text: poem!.lines.en,
    })
    expect(result.lines.map((line) => line.origin)).toEqual(['library', 'library', 'library'])
  })

  it('translates an edited line and keeps line breaks', async () => {
    const seen: string[] = []
    const result = await translateCaption({
      text: '春眠不觉晓\n处处闻啼鸟',
      from: 'zh',
      targets: ['en', 'ja'],
      poem,
      machine: async (text, from, to) => {
        seen.push(`${from}|${to}|${text}`)
        return to === 'en' ? 'Spring sleep\nbirds' : '春の眠り\n鳥'
      },
    })
    expect(seen).toEqual(['zh|en|春眠不觉晓\n处处闻啼鸟', 'zh|ja|春眠不觉晓\n处处闻啼鸟'])
    expect(result.lines.map((line) => line.text)).toEqual(['Spring sleep\nbirds', '春の眠り\n鳥'])
    expect(result.lines.every((line) => line.origin === 'mymemory')).toBe(true)
    expect(result.gaps).toEqual([])
  })

  it('reads a repeated translation from the cache', async () => {
    const cache = memoryTranslationCache()
    let calls = 0
    const machine = async () => {
      calls += 1
      return 'Bonjour'
    }
    const first = await translateCaption({ text: 'hello', from: 'en', targets: ['fr'], machine, cache })
    const second = await translateCaption({ text: 'hello', from: 'en', targets: ['fr'], machine, cache })
    expect(first.lines[0].origin).toBe('mymemory')
    expect(second.lines[0]).toMatchObject({ origin: 'cache', text: 'Bonjour' })
    expect(calls).toBe(1)
    expect(cache.get(cacheKey('mymemory', 'en', 'fr', 'hello'))).toBe('Bonjour')
  })

  it('prefers a literary model, then falls back to the free translator', async () => {
    const literary = await translateCaption({
      text: '明月',
      from: 'zh',
      targets: ['en', 'fr'],
      literary: true,
      apiKey: 'test-key',
      literaryTranslate: async () => ({ en: 'bright moon', fr: 'lune claire' }),
      machine: async () => {
        throw new Error('machine should not run')
      },
    })
    expect(literary.lines.map((line) => line.origin)).toEqual(['openrouter', 'openrouter'])

    let machineCalls = 0
    const fellBack = await translateCaption({
      text: '明月',
      from: 'zh',
      targets: ['en'],
      literary: true,
      apiKey: 'test-key',
      literaryTranslate: async () => {
        throw new Error('model down')
      },
      machine: async () => {
        machineCalls += 1
        return 'the moon'
      },
    })
    expect(machineCalls).toBe(1)
    expect(fellBack.lines[0]).toMatchObject({ origin: 'mymemory', text: 'the moon' })
  })

  it('uses OpenRouter for a language the free translator cannot start from, when a key is saved', async () => {
    const result = await translateCaption({
      text: 'ᠮᠣᠩᠭᠣᠯ',
      from: 'mn-mong',
      targets: ['en'],
      apiKey: 'test-key',
      machine: async () => {
        throw new TranslateError('mn-mong|en', 'unsupported')
      },
      literaryTranslate: async (_text, _from, targets) => {
        expect(targets).toEqual(['en'])
        return { en: 'Mongol' }
      },
    })
    expect(result.lines[0]).toMatchObject({ origin: 'openrouter', text: 'Mongol' })
  })

  it('converts Cyrillic Mongolian into traditional script and leaves the source alone', async () => {
    const result = await translateCaption({
      text: 'Сайн байна уу',
      from: 'en',
      targets: ['mn', 'mn-mong'],
      machine: async (_text, _from, to) => (to === 'mn' ? 'Сайн байна уу' : 'nope'),
      toTraditionalMongolian: async (cyrillic) => `ᠰᠠᠶᠢᠨ ${cyrillic}`,
    })
    expect(result.lines).toEqual([
      { lang: 'mn', text: 'Сайн байна уу', origin: 'mymemory' },
      { lang: 'mn-mong', text: 'ᠰᠠᠶᠢᠨ Сайн байна уу', origin: 'mongolian-script' },
    ])
    const direct = await translateCaption({
      text: 'Сайн',
      from: 'mn',
      targets: ['mn-mong'],
      machine: async () => {
        throw new Error('already Cyrillic')
      },
      toTraditionalMongolian: async (cyrillic) => `ᠰ${cyrillic}`,
    })
    expect(direct.lines[0].text).toBe('ᠰСайн')
  })

  it('reports a gap when traditional Mongolian cannot be formed', async () => {
    const result = await translateCaption({
      text: 'hello',
      from: 'en',
      targets: ['mn-mong'],
      machine: async () => 'Сайн',
      toTraditionalMongolian: async () => 'still cyrillic',
    })
    expect(result.lines).toEqual([])
    expect(result.gaps).toEqual([{ lang: 'mn-mong', reason: 'script' }])
  })

  it('stops after the free quota and does not overwrite a failure into text', async () => {
    const calls: PoemLang[] = []
    const result = await translateCaption({
      text: 'hello',
      from: 'en',
      targets: ['fr', 'de'],
      machine: async (_text, _from, to) => {
        calls.push(to)
        throw new TranslateError('quota', 'quota')
      },
    })
    expect(calls).toEqual(['fr'])
    expect(result.lines).toEqual([])
    expect(result.gaps).toEqual([
      { lang: 'fr', reason: 'quota' },
      { lang: 'de', reason: 'quota' },
    ])
  })

  it('asks the prompt only for the selected languages', () => {
    const prompt = buildTranslatePrompt('a quiet river', 'en', ['zh', 'bo'])
    expect(prompt).toContain('Chinese (zh)')
    expect(prompt).toContain('Tibetan (bo)')
    expect(prompt).not.toContain('Korean')
    expect(prompt).toContain('"zh":""')
    expect(parseTranslateJson('{"zh":"静河","bo":"ཆུ"}', ['zh', 'bo'])).toEqual({ zh: '静河', bo: 'ཆུ' })
  })

  it('picks the poem language as the source, then a typed line', () => {
    const texts = { zh: '举头望明月，低头思故乡。', en: 'other', fr: '' } as Partial<Record<PoemLang, string>>
    expect(captionSource(texts, ['en', 'fr'], poem)?.lang).toBe('zh')
    expect(captionSource({ en: '  my line  ', zh: '' }, ['fr', 'en'], null)).toEqual({ lang: 'en', text: 'my line' })
    expect(captionSource({}, ['en'], null)).toBeNull()
  })

  it('covers every app language on the free translator except traditional Mongolian', () => {
    const missing = POEM_LANGS.filter((lang) => !MYMEMORY_CODE[lang])
    expect(missing).toEqual(['mn-mong'])
    expect(MYMEMORY_CODE.bo).toBe('bo')
    expect(MYMEMORY_CODE.sa).toBe('sa')
    expect(MYMEMORY_CODE.zh).toBe('zh-CN')
  })

  it('splits a long line under the MyMemory byte cap and keeps short lines whole', () => {
    expect(splitForMyMemory('short line')).toEqual(['short line'])
    const long = Array.from({ length: 120 }, () => 'word').join(' ')
    const parts = splitForMyMemory(long)
    expect(parts.length).toBeGreaterThan(1)
    expect(parts.join('')).toBe(long)
    for (const part of parts) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(MYMEMORY_MAX_BYTES)
  })

  it('calls MyMemory per line and treats the quota warning as an error', async () => {
    const pairs: string[] = []
    const fetchImpl = (async (url: string) => {
      const parsed = new URL(url)
      pairs.push(`${parsed.searchParams.get('langpair')}|${parsed.searchParams.get('q')}`)
      const q = parsed.searchParams.get('q')
      if (q === 'second') {
        return {
          ok: true,
          json: async () => ({ responseStatus: 200, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS' } }),
        }
      }
      return { ok: true, json: async () => ({ responseStatus: 200, responseData: { translatedText: `tr:${q}` } }) }
    }) as unknown as typeof fetch
    await expect(myMemoryTranslate('first\n\nsecond', 'en', 'fr', fetchImpl)).rejects.toMatchObject({ code: 'quota' })
    expect(pairs[0]).toBe('en|fr|first')
    await expect(myMemoryTranslate('hello', 'mn-mong', 'en', fetchImpl)).rejects.toMatchObject({ code: 'unsupported' })
  })

  it('stores translations in the browser cache and drops the oldest', () => {
    const saved = new Map<string, string>()
    const storage = {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        saved.set(key, value)
      },
    }
    const cache = browserTranslationCache(storage)
    cache.set('a', 'one')
    expect(cache.get('a')).toBe('one')
    for (let index = 0; index < 300; index += 1) cache.set(`k${index}`, `v${index}`)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.get('k299')).toBe('v299')
    const raw = saved.get('photo-postcard-translate-v1') ?? ''
    expect(raw).toContain('v299')
  })

  it('turns a Cyrillic word into traditional Mongolian letters', async () => {
    const script = await cyrillicToTraditionalMongolian('Монгол')
    expect(hasMongolianScript(script)).toBe(true)
    expect(script.startsWith('ᠮ')).toBe(true)
  })
})
