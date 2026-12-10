import { describe, expect, it } from 'vitest'
import { PRESET_GROUPS, PRESET_ORDER, PRESETS, matchingPreset } from '../src/core/presets'
import { ADJUSTMENT_KEYS, ADJUSTMENT_RANGES, IDENTITY_ADJUSTMENTS } from '../src/core/types'
import {
  clampBorder,
  composeBorders,
  composeFrame,
  frameContentBox,
  contentBox,
  cjkRatio,
  equalizeBorders,
  isWideChar,
  scaleBorders,
} from '../src/core/postcard'
import { pixel, solid } from './helpers'

describe('postcard frame', () => {
  it('adds an outer border around the inner border', () => {
    const photo = solid(4, 4, 10, 20, 30)
    const framed = composeFrame(photo, { top: 1, right: 1, bottom: 1, left: 1 }, [255, 255, 255], { top: 2, right: 2, bottom: 2, left: 2 }, [40, 20, 10])
    expect(framed.width).toBe(10)
    expect(framed.height).toBe(10)
    expect(pixel(framed, 0, 0).slice(0, 3)).toEqual([40, 20, 10])
    expect(pixel(framed, 2, 2).slice(0, 3)).toEqual([255, 255, 255])
    expect(pixel(framed, 3, 3).slice(0, 3)).toEqual([10, 20, 30])
    const box = frameContentBox(
      200,
      160,
      { top: 20, right: 20, bottom: 40, left: 20 },
      { top: 10, right: 10, bottom: 10, left: 10 },
      'bottom',
      4,
    )
    expect(box).not.toBeNull()
    expect(box!.y).toBeGreaterThanOrEqual(10 + 20 + 80)
    expect(box!.x).toBeGreaterThanOrEqual(10)
    expect(box!.y + box!.height).toBeLessThanOrEqual(160)
  })

  it('adds a colored margin without changing the photo', () => {
    const photo = solid(10, 8, 200, 10, 10)
    const framed = composeBorders(photo, { top: 2, right: 3, bottom: 4, left: 5 }, [255, 255, 255])
    expect(framed.width).toBe(18)
    expect(framed.height).toBe(14)
    expect(pixel(framed, 0, 0).slice(0, 3)).toEqual([255, 255, 255])
    expect(pixel(framed, 5, 2).slice(0, 3)).toEqual([200, 10, 10])
  })

  it('keeps caption boxes inside the requested border', () => {
    const box = contentBox(500, 400, { top: 20, right: 30, bottom: 80, left: 40 }, 'bottom', 8)
    expect(box).not.toBeNull()
    const photoBottom = 20 + (400 - 20 - 80)
    expect(box!.y).toBeGreaterThanOrEqual(photoBottom)
    expect(box!.y + box!.height).toBeLessThanOrEqual(400)
    expect(contentBox(100, 100, { top: 2, right: 2, bottom: 2, left: 2 }, 'top', 8)).toBeNull()
  })

  it('links and scales border sizes', () => {
    expect(equalizeBorders(12.4)).toEqual({ top: 12, right: 12, bottom: 12, left: 12 })
    expect(clampBorder(-4)).toBe(0)
    expect(scaleBorders({ top: 10, right: 20, bottom: 30, left: 40 }, 0.5)).toEqual({
      top: 5,
      right: 10,
      bottom: 15,
      left: 20,
    })
  })

  it('recognizes CJK and Korean characters', () => {
    expect(isWideChar('明')).toBe(true)
    expect(isWideChar('あ')).toBe(true)
    expect(isWideChar('한')).toBe(true)
    expect(isWideChar('A')).toBe(false)
    expect(cjkRatio('举头望明月')).toBe(1)
    expect(cjkRatio('hello')).toBe(0)
  })

  it('keeps presets inside slider ranges', () => {
    expect(PRESETS.bw.saturation).toBe(-100)
    expect(PRESETS.golden.warmth).toBeGreaterThan(0)
    expect(PRESETS.cinema.warmth).toBeLessThan(0)
    for (const preset of Object.values(PRESETS)) {
      for (const key of ADJUSTMENT_KEYS) {
        const [min, max] = ADJUSTMENT_RANGES[key]
        expect(preset[key]).toBeGreaterThanOrEqual(min)
        expect(preset[key]).toBeLessThanOrEqual(max)
      }
    }
    expect(matchingPreset({ ...PRESETS.film })).toBe('film')
    expect(matchingPreset({ ...PRESETS.wong })).toBe('wong')
    expect(matchingPreset({ ...IDENTITY_ADJUSTMENTS })).toBe('identity')
    const seen = new Set<string>()
    for (const group of PRESET_GROUPS) {
      expect(group.presets.length).toBeGreaterThan(0)
      for (const id of group.presets) {
        expect(seen.has(id)).toBe(false)
        seen.add(id)
      }
    }
    expect([...seen]).toEqual([...PRESET_ORDER])
    expect(PRESET_GROUPS.map((group) => group.id)).toEqual(['classic', 'film', 'magazine'])
    const signatures = new Set(Object.values(PRESETS).map((preset) => JSON.stringify(preset)))
    expect(signatures.size).toBe(Object.keys(PRESETS).length)
  })
})
