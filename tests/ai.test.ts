import { describe, expect, it } from 'vitest'
import {
  AiError,
  DEFAULT_POEM_FALLBACKS,
  DEFAULT_POEM_MODEL,
  DEFAULT_VISION_FALLBACKS,
  DEFAULT_VISION_MODEL,
  MIN_MAX_TOKENS,
  OPENROUTER_URL,
  STYLE_HINT_PROMPT,
  buildChatBody,
  buildPoemPrompt,
  callUntilParsed,
  modelAcceptsImage,
  modelChain,
  openRouterHeaders,
  suggestCaption,
} from '../src/core/ai'

describe('OpenRouter client', () => {
  it('pins the checked free models and a large max_tokens budget', () => {
    expect(DEFAULT_VISION_MODEL).toBe('meta/muse-ember-1.1:free')
    expect([...DEFAULT_VISION_FALLBACKS]).toEqual([
      'nvidia/nemotron-3.5-super-vl:free',
      'particle-ai/particle-1:free',
    ])
    expect(DEFAULT_POEM_MODEL).toBe('nvidia/nemotron-3-ultra-550b-a55b:free')
    expect([...DEFAULT_POEM_FALLBACKS]).toEqual([
      'meta/muse-ember-1.1:free',
      'nvidia/nemotron-3.5-lightning:free',
    ])
    expect(MIN_MAX_TOKENS).toBeGreaterThanOrEqual(6000)
    expect(modelAcceptsImage(DEFAULT_VISION_MODEL)).toBe(true)
    expect(modelAcceptsImage(DEFAULT_POEM_MODEL)).toBe(false)
    expect(modelAcceptsImage('nvidia/nemotron-3.5-lightning:free')).toBe(false)
    expect(buildChatBody('m', [], 100).max_tokens).toBeGreaterThanOrEqual(6000)
    expect(STYLE_HINT_PROMPT.toLowerCase()).toContain('warmth')
    expect(buildPoemPrompt('a river at dawn')).toContain('a river at dawn')
    const chineseOnly = buildPoemPrompt('a river at dawn', ['zh'])
    expect(chineseOnly).toContain('Chinese')
    expect(chineseOnly).not.toContain('Korean')
    expect(chineseOnly).not.toContain('"en"')
    expect(buildPoemPrompt('a river at dawn', ['en', 'fr'])).toContain('French')
    expect(modelChain('a', [' b ', 'a', ''])).toEqual(['a', 'b'])
    expect(openRouterHeaders('test-key').Authorization).toBe('Bearer test-key')
  })

  it('describes with a vision model, then asks the text poem model', async () => {
    const calls: { model: string; content: unknown; max_tokens: number }[] = []
    const fetchImpl: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as {
        model: string
        max_tokens: number
        messages: { content: unknown }[]
      }
      expect(String(_url)).toBe(OPENROUTER_URL)
      calls.push({ model: body.model, content: body.messages[0].content, max_tokens: body.max_tokens })
      if (body.model === DEFAULT_POEM_MODEL) {
        expect(typeof body.messages[0].content).toBe('string')
        return json({
          zh: '举头望明月，低头思故乡。',
          en: 'bad',
          ko: 'bad',
          ja: 'bad',
          author: '杜甫',
          title: '春望',
        })
      }
      expect(Array.isArray(body.messages[0].content)).toBe(true)
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: 'A quiet river under mist, early morning.' } }],
        }),
        { status: 200 },
      )
    }
    const result = await suggestCaption({
      apiKey: 'test-key',
      poemModel: DEFAULT_POEM_MODEL,
      poemFallbacks: DEFAULT_POEM_FALLBACKS,
      visionModel: DEFAULT_VISION_MODEL,
      visionFallbacks: DEFAULT_VISION_FALLBACKS,
      imageDataUrl: 'data:image/jpeg;base64,aaaa',
      fetchImpl,
    })
    expect(calls.map((call) => call.model)).toEqual([DEFAULT_VISION_MODEL, DEFAULT_POEM_MODEL])
    expect(calls.every((call) => call.max_tokens >= 6000)).toBe(true)
    expect(result.suggestion.author).toBe('李白')
    expect(result.suggestion.poemId).toBe('wang-yue-home')
    expect(result.describedBy).toBe(DEFAULT_VISION_MODEL)
    expect(result.model).toBe(DEFAULT_POEM_MODEL)
  })

  it('falls through a 429 and an empty answer to the next model', async () => {
    let n = 0
    const fetchImpl: typeof fetch = async (_url, init) => {
      n++
      const body = JSON.parse(String(init?.body)) as { model: string }
      if (n === 1) return new Response(JSON.stringify({ error: { message: 'slow down' } }), { status: 429 })
      if (n === 2) return new Response(JSON.stringify({ choices: [{ message: { content: '' } }] }), { status: 200 })
      return new Response(JSON.stringify({ choices: [{ message: { content: `ok ${body.model}` } }] }), { status: 200 })
    }
    const result = await callUntilParsed({
      apiKey: 'test-key',
      models: ['first:free', 'second:free', 'third:free'],
      messagesFor: () => [{ role: 'user', content: 'hi' }],
      parse: (text) => text,
      fetchImpl,
    })
    expect(result.model).toBe('third:free')
    expect(result.fellBack).toBe(true)
    expect(result.rateLimited).toBe(true)
    expect(n).toBe(3)
  })

  it('stops on a bad key and reports a rate limit when every model is limited', async () => {
    let calls = 0
    const fetchImpl: typeof fetch = async () => {
      calls++
      return new Response(JSON.stringify({ error: { message: 'invalid' } }), { status: 401 })
    }
    await expect(
      callUntilParsed({
        apiKey: 'bad',
        models: ['a:free', 'b:free'],
        messagesFor: () => [{ role: 'user', content: 'hi' }],
        parse: (text) => text,
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: 'bad-key' })
    expect(calls).toBe(1)

    const limited: typeof fetch = async () => new Response('{}', { status: 429 })
    await expect(
      callUntilParsed({
        apiKey: 'key',
        models: ['a:free', 'b:free'],
        messagesFor: () => [{ role: 'user', content: 'hi' }],
        parse: (text) => text,
        fetchImpl: limited,
      }),
    ).rejects.toBeInstanceOf(AiError)
    await expect(
      callUntilParsed({
        apiKey: 'key',
        models: ['a:free', 'b:free'],
        messagesFor: () => [{ role: 'user', content: 'hi' }],
        parse: (text) => text,
        fetchImpl: limited,
      }),
    ).rejects.toMatchObject({ code: 'rate-limit', status: 429 })
  })

  it('sends the photo straight to a vision poem model', async () => {
    const fetchImpl: typeof fetch = async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { model: string; messages: { content: unknown }[] }
      expect(body.model).toBe(DEFAULT_VISION_MODEL)
      expect(Array.isArray(body.messages[0].content)).toBe(true)
      return json({
        zh: '岁月静好。',
        en: 'other',
        ko: 'other',
        ja: 'other',
        author: '',
        title: '',
      })
    }
    const result = await suggestCaption({
      apiKey: 'test-key',
      poemModel: DEFAULT_VISION_MODEL,
      poemFallbacks: [],
      visionModel: DEFAULT_VISION_MODEL,
      visionFallbacks: [],
      imageDataUrl: 'data:image/jpeg;base64,aaaa',
      fetchImpl,
    })
    expect(result.describedBy).toBeUndefined()
    expect(result.suggestion.poemId).toBe('sui-yue')
    expect(result.suggestion.lines.en).toContain('years')
  })
})

function json(value: unknown): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(value) } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}
