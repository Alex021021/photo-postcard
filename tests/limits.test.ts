import { describe, expect, it } from 'vitest'
import { exportFit, photoDecodeScale, readImageSize, MAX_EXPORT_EDGE, MAX_EXPORT_PIXELS } from '../src/core/limits'

describe('export canvas cap', () => {
  it('counts the outer border in the export size', () => {
    const inner = { top: 10, right: 10, bottom: 20, left: 10 }
    const outer = { top: 8, right: 8, bottom: 8, left: 8 }
    const fit = exportFit(100, 80, inner, outer)
    expect(fit.capped).toBe(false)
    expect(fit.width).toBe(100 + 10 + 10 + 8 + 8)
    expect(fit.height).toBe(80 + 10 + 20 + 8 + 8)
    expect(fit.outer).toEqual(outer)
  })

  it('keeps a 12MP photo when the card fits', () => {
    const fit = exportFit(4032, 3024, { top: 0, right: 0, bottom: 0, left: 0 })
    expect(fit.capped).toBe(false)
    expect(fit.photoWidth).toBe(4032)
    expect(fit.photoHeight).toBe(3024)
    expect(fit.width).toBe(4032)
    expect(fit.height).toBe(3024)
  })

  it('scales a 12MP photo only enough for the default postcard border', () => {
    const short = 3024
    const margin = Math.round(short * 0.05)
    const bottom = Math.round(short * 0.16)
    const fit = exportFit(4032, 3024, { top: margin, right: margin, bottom, left: margin })
    expect(fit.capped).toBe(true)
    expect(fit.width).toBeLessThanOrEqual(MAX_EXPORT_EDGE)
    expect(fit.height).toBeLessThanOrEqual(MAX_EXPORT_EDGE)
    expect(fit.width * fit.height).toBeLessThanOrEqual(MAX_EXPORT_PIXELS)
    expect(fit.photoWidth * fit.photoHeight).toBeGreaterThan(10_000_000)
    expect(fit.width).toBe(4094)
    expect(fit.height).toBe(3456)
  })

  it('reduces a 48MP decode to the long-edge cap', () => {
    const scale = photoDecodeScale(8064, 6048)
    expect(scale).toBeCloseTo(4096 / 8064, 10)
    const width = Math.floor(8064 * scale)
    const height = Math.floor(6048 * scale)
    expect(width).toBeLessThanOrEqual(MAX_EXPORT_EDGE)
    expect(height).toBeLessThanOrEqual(MAX_EXPORT_EDGE)
    expect(width * height).toBeLessThanOrEqual(MAX_EXPORT_PIXELS)
    expect(photoDecodeScale(4032, 3024)).toBe(1)
  })

  it('reads JPEG and PNG sizes from the header', () => {
    const jpeg = Uint8Array.from([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0xff, 0xc0, 0x00, 0x0b, 0x08, 0x0b, 0xd0, 0x0f, 0xc0, 0x01, 0x01, 0x11, 0x00,
      0xff, 0xd9,
    ])
    expect(readImageSize(jpeg)).toEqual({ width: 4032, height: 3024 })

    const png = new Uint8Array(24)
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52], 0)
    png[16] = 0
    png[17] = 0
    png[18] = 0x0f
    png[19] = 0xc0
    png[20] = 0
    png[21] = 0
    png[22] = 0x0b
    png[23] = 0xd0
    expect(readImageSize(png)).toEqual({ width: 4032, height: 3024 })
    expect(readImageSize(Uint8Array.from([0, 1, 2, 3]))).toBeNull()
  })
})
