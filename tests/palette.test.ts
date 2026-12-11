import { describe, expect, it } from 'vitest'
import {
  INK_DARK,
  INK_LIGHT,
  POSTCARD_SWATCHES,
  contrastRatio,
  ensureLegible,
  readableInk,
} from '../src/core/palette'

describe('postcard palette', () => {
  it('offers at least twenty distinct papers and inks', () => {
    expect(POSTCARD_SWATCHES.length).toBeGreaterThanOrEqual(20)
    expect(new Set(POSTCARD_SWATCHES.map((swatch) => swatch.hex)).size).toBe(POSTCARD_SWATCHES.length)
    expect(new Set(POSTCARD_SWATCHES.map((swatch) => swatch.id)).size).toBe(POSTCARD_SWATCHES.length)
    for (const swatch of POSTCARD_SWATCHES) {
      expect(swatch.hex).toMatch(/^#[0-9a-f]{6}$/)
      expect(swatch.zh.length).toBeGreaterThan(0)
      expect(swatch.en.length).toBeGreaterThan(0)
    }
  })

  it('picks an ink that stays readable on every swatch', () => {
    for (const swatch of POSTCARD_SWATCHES) {
      const ink = readableInk(swatch.hex)
      expect([INK_DARK, INK_LIGHT]).toContain(ink)
      expect(contrastRatio(swatch.hex, ink)).toBeGreaterThanOrEqual(4.5)
    }
    expect(readableInk('#ffffff')).toBe(INK_DARK)
    expect(readableInk('#243044')).toBe(INK_LIGHT)
    expect(readableInk('#f6f1e7')).toBe(INK_DARK)
  })

  it('keeps a readable text color and replaces one that disappears into the border', () => {
    expect(ensureLegible('#ffffff', '#241c17')).toBe('#241c17')
    expect(ensureLegible('#ffffff', '#ffffff')).toBe(INK_DARK)
    expect(ensureLegible('#1c1916', '#241c17')).toBe(INK_LIGHT)
    expect(ensureLegible('#f3e6d0', '#a33b32')).toBe('#a33b32')
  })
})
