import { describe, expect, it } from 'vitest'
import {
  estimateWidth,
  layoutCaption,
  verticalBehavior,
  verticalGlyph,
  verticalScript,
  widenForVertical,
} from '../src/core/captionLayout'

const box = { x: 10, y: 20, width: 200, height: 400 }

describe('caption layout', () => {
  it('turns punctuation into vertical forms', () => {
    expect(verticalGlyph('。')).toBe('︒')
    expect(verticalGlyph('，')).toBe('︐')
    expect(verticalGlyph('「')).toBe('﹁')
    expect(verticalGlyph('》')).toBe('︾')
    expect(verticalGlyph('明')).toBe('明')
  })

  it('stacks CJK and rotates Latin, French, and Korean', () => {
    expect(verticalScript('举头望明月。')).toBe('stack')
    expect(verticalScript('頭を上げて')).toBe('stack')
    expect(verticalScript("Here's looking at you")).toBe('rotate')
    expect(verticalScript('Les temps sont durs')).toBe('rotate')
    expect(verticalScript('포스가 함께하기를')).toBe('rotate')
  })

  it('places horizontal lines in order and uses the leading', () => {
    const tight = layoutCaption(
      box,
      [
        { text: '明月', lang: 'zh' },
        { text: 'moon', lang: 'en' },
      ],
      { fontSize: 20, align: 'start', writing: 'horizontal', leading: 1, side: 'bottom' },
    )
    const loose = layoutCaption(
      box,
      [
        { text: '明月', lang: 'zh' },
        { text: 'moon', lang: 'en' },
      ],
      { fontSize: 20, align: 'start', writing: 'horizontal', leading: 2, side: 'bottom' },
    )
    expect(tight.placements[0].x).toBe(box.x)
    expect(tight.placements[0].align).toBe('left')
    expect(tight.placements[1].y - tight.placements[0].y).toBe(20)
    expect(loose.placements[1].y - loose.placements[0].y).toBe(40)
    expect(tight.placements[0].text).toBe('明月')
    expect(tight.placements[1].text).toBe('moon')
  })

  it('sets vertical CJK in right-to-left columns, top to bottom, with vertical punctuation', () => {
    const layout = layoutCaption(
      box,
      [
        { text: '明月。', lang: 'zh' },
        { text: '故乡', lang: 'zh' },
      ],
      { fontSize: 20, align: 'center', writing: 'vertical', leading: 1.2, side: 'right' },
    )
    const first = layout.placements.filter((item) => item.text === '明' || item.text === '月' || item.text === '︒')
    const second = layout.placements.filter((item) => item.text === '故' || item.text === '乡')
    expect(first[0].text).toBe('明')
    expect(first[2].text).toBe('︒')
    expect(first[0].x).toBeGreaterThan(second[0].x)
    expect(first[0].y).toBeLessThan(first[1].y)
    expect(first.every((item) => item.rotation === 0)).toBe(true)
    expect(first[1].y - first[0].y).toBeCloseTo(24)
  })

  it('rotates a Latin or Korean line instead of stacking it', () => {
    const layout = layoutCaption(
      box,
      [
        { text: 'Hello', lang: 'en' },
        { text: '사랑', lang: 'ko' },
      ],
      { fontSize: 20, align: 'center', writing: 'vertical', leading: 1.2, side: 'left' },
    )
    expect(layout.placements).toHaveLength(2)
    expect(layout.placements[0].rotation).toBeCloseTo(-Math.PI / 2)
    expect(layout.placements[1].rotation).toBeCloseTo(-Math.PI / 2)
    expect(layout.placements[0].x).toBeGreaterThan(layout.placements[1].x)
    expect(layout.placements[0].text).toBe('Hello')
  })

  it('keeps the chosen language order', () => {
    const layout = layoutCaption(
      box,
      [
        { text: 'only english', lang: 'en' },
        { text: '只有中文', lang: 'zh' },
      ],
      { fontSize: 16, align: 'start', writing: 'horizontal', leading: 1.3, side: 'bottom' },
    )
    expect(layout.placements.map((item) => item.text)).toEqual(['only english', '只有中文'])
    expect(estimateWidth('只有中文', 16)).toBeGreaterThan(estimateWidth('only', 16))
  })

  it('keeps traditional Mongolian vertical and left to right, and rotates Arabic', () => {
    expect(verticalBehavior('mn-mong', 'ᠮᠥᠩᠬᠡ')).toBe('native-ltr')
    expect(verticalBehavior('ar', 'نور')).toBe('rotate')
    expect(verticalBehavior('bo', 'ཆོས')).toBe('rotate')
    const layout = layoutCaption(
      box,
      [
        { text: 'ᠮᠥᠩᠬᠡ', lang: 'mn-mong' },
        { text: 'ᠲᠩᠷᠢ', lang: 'mn-mong' },
      ],
      { fontSize: 20, align: 'center', writing: 'vertical', leading: 1.2, side: 'left' },
    )
    expect(layout.placements).toHaveLength(2)
    expect(layout.placements[0].run).toBe('mongolian')
    expect(layout.placements[0].x).toBeLessThan(layout.placements[1].x)
    const arabic = layoutCaption(
      box,
      [{ text: 'العلم نور', lang: 'ar' }],
      { fontSize: 20, align: 'start', writing: 'horizontal', leading: 1.2, side: 'bottom' },
    )
    expect(arabic.placements[0].direction).toBe('rtl')
    expect(arabic.placements[0].x).toBe(box.x + box.width)
  })

  it('splits sijo line breaks into separate rows', () => {
    const layout = layoutCaption(
      box,
      [{ text: '동짓달 기나긴 밤을\n춘풍 이불 아래', lang: 'ko' }],
      { fontSize: 16, align: 'center', writing: 'horizontal', leading: 1.2, side: 'bottom' },
    )
    expect(layout.placements.map((item) => item.text)).toEqual(['동짓달 기나긴 밤을', '춘풍 이불 아래'])
    expect(layout.placements[1].y).toBeGreaterThan(layout.placements[0].y)
  })

  it('widens the side used for vertical type', () => {
    const frame = widenForVertical({ top: 10, right: 10, bottom: 10, left: 10 }, 'right', 1000, 800)
    expect(frame.right).toBeGreaterThan(frame.left)
    expect(frame.right).toBeGreaterThan(frame.top)
    expect(frame.left).toBe(frame.top)
    const left = widenForVertical(frame, 'left', 1000, 800)
    expect(left.left).toBeGreaterThan(left.right)
  })
})
