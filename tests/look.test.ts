import { describe, expect, it } from 'vitest'
import { describeLocalLook, measureLook, mergeLook } from '../src/core/look'
import { parseStyleHints } from '../src/core/ai'
import { solid } from './helpers'

describe('local look measurement', () => {
  it('reads brightness, contrast, saturation, and warmth from pixels', () => {
    const bright = measureLook(solid(8, 8, 240, 240, 240))
    const dark = measureLook(solid(8, 8, 20, 20, 20))
    expect(bright.exposure).toBeGreaterThan(dark.exposure)

    const flat = measureLook(solid(8, 8, 120, 120, 120))
    const split = solid(8, 8, 0, 0, 0)
    for (let i = 0; i < split.data.length / 2; i += 4) {
      split.data[i] = 255
      split.data[i + 1] = 255
      split.data[i + 2] = 255
    }
    expect(measureLook(split).contrast).toBeGreaterThan(flat.contrast)

    const gray = measureLook(solid(6, 6, 140, 140, 140))
    const red = measureLook(solid(6, 6, 220, 20, 20))
    expect(red.saturation).toBeGreaterThan(gray.saturation)

    const warm = measureLook(solid(6, 6, 230, 120, 40))
    const cool = measureLook(solid(6, 6, 40, 80, 220))
    expect(warm.warmth).toBeGreaterThan(40)
    expect(cool.warmth).toBeLessThan(-40)
    expect(describeLocalLook(warm, 'zh')).toContain('偏暖')
    expect(describeLocalLook(cool, 'en')).toContain('cool')
  })

  it('keeps model warmth numbers from overriding the pixel measurement', () => {
    const hints = parseStyleHints(
      '```json\n{"warmth": 99, "tint": "green", "vignette": "light", "lookZh": "胶片", "lookEn": "film"}\n```',
    )
    const merged = mergeLook({ exposure: 5, contrast: 6, saturation: 7, warmth: 40 }, hints)
    expect(merged.exposure).toBe(5)
    expect(merged.contrast).toBe(6)
    expect(merged.saturation).toBe(7)
    expect(merged.warmth).toBe(40)
    expect(merged.tint).toBeGreaterThan(0)
    expect(merged.vignette).toBeGreaterThan(0)
    expect(hints.lookZh).toBe('胶片')
  })
})
