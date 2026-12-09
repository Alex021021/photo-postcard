import { describe, expect, it } from 'vitest'
import { rgbToLab, labToRgb } from '../src/core/color'
import {
  applyAdjustments,
  applyColor,
  applySharpness,
  applyVignette,
  meanLuma,
} from '../src/core/adjust'
import { boxBlurRGBA } from '../src/core/raster'
import { processPhoto } from '../src/core/pipeline'
import { IDENTITY_ADJUSTMENTS } from '../src/core/types'
import { meanChannel, pixel, solid } from './helpers'

describe('color and adjustments', () => {
  it('round-trips a color through Lab', () => {
    const [r, g, b] = labToRgb(...Object.values(rgbToLab(120, 80, 40)) as [number, number, number])
    expect(Math.abs(r - 120)).toBeLessThanOrEqual(2)
    expect(Math.abs(g - 80)).toBeLessThanOrEqual(2)
    expect(Math.abs(b - 40)).toBeLessThanOrEqual(2)
  })

  it('returns an unchanged copy when every control is neutral', () => {
    const source = solid(6, 4, 40, 90, 140)
    const out = processPhoto(source, { adjustments: { ...IDENTITY_ADJUSTMENTS } })
    expect(out.data).toEqual(source.data)
    expect(out.data).not.toBe(source.data)
  })

  it('raises exposure and lowers it', () => {
    const source = solid(8, 8, 128, 128, 128)
    const bright = applyColor(source, { ...IDENTITY_ADJUSTMENTS, exposure: 100 })
    const dark = applyColor(source, { ...IDENTITY_ADJUSTMENTS, exposure: -100 })
    expect(meanLuma(bright)).toBeGreaterThan(190)
    expect(meanLuma(dark)).toBeLessThan(80)
  })

  it('makes saturation −100 gray and warmth shift red against blue', () => {
    const source = solid(4, 4, 200, 80, 40)
    const gray = applyColor(source, { ...IDENTITY_ADJUSTMENTS, saturation: -100 })
    const [r, g, b] = pixel(gray, 0, 0)
    expect(r).toBe(g)
    expect(g).toBe(b)
    const warm = applyColor(source, { ...IDENTITY_ADJUSTMENTS, warmth: 100 })
    const warmGap = meanChannel(warm, 0) - meanChannel(warm, 2)
    const sourceGap = meanChannel(source, 0) - meanChannel(source, 2)
    expect(warmGap).toBeGreaterThan(sourceGap)
  })

  it('moves contrast apart and lifts shadows', () => {
    const source = solid(2, 1, 30, 30, 30)
    source.data[4] = 220
    source.data[5] = 220
    source.data[6] = 220
    const contrasted = applyColor(source, { ...IDENTITY_ADJUSTMENTS, contrast: 100 })
    expect(contrasted.data[0]).toBeLessThan(source.data[0])
    expect(contrasted.data[4]).toBeGreaterThan(source.data[4])
    const lifted = applyColor(solid(4, 4, 28, 28, 28), { ...IDENTITY_ADJUSTMENTS, shadows: 100 })
    expect(meanLuma(lifted)).toBeGreaterThan(28)
  })

  it('sharpens a peak and darkens vignette corners only', () => {
    const source = solid(5, 5, 100, 100, 100)
    const center = (2 * 5 + 2) * 4
    source.data[center] = 180
    source.data[center + 1] = 180
    source.data[center + 2] = 180
    const sharp = applySharpness(source, 100)
    expect(sharp.data[center]).toBeGreaterThan(180)
    const photo = solid(9, 9, 200, 200, 200)
    const vignette = applyVignette(photo, 100)
    expect(pixel(vignette, 4, 4)[0]).toBe(200)
    expect(pixel(vignette, 0, 0)[0]).toBeLessThan(120)
  })

  it('blurs a spike into its neighbors', () => {
    const image = solid(5, 1, 0, 0, 0)
    image.data[8] = 255
    image.data[9] = 255
    image.data[10] = 255
    const blurred = boxBlurRGBA(image.data, 5, 1, 1)
    expect(blurred[8]).toBeLessThan(255)
    expect(blurred[4]).toBeGreaterThan(0)
  })

  it('keeps adjustment application from mutating the source', () => {
    const source = solid(3, 3, 10, 20, 30)
    const before = source.data[0]
    applyAdjustments(source, { ...IDENTITY_ADJUSTMENTS, exposure: 40, vignette: 20 })
    expect(source.data[0]).toBe(before)
  })
})
