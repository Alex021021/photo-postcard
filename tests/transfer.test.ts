import { describe, expect, it } from 'vitest'
import { transferColor } from '../src/core/transfer'
import { meanChannel, solid } from './helpers'

describe('style transfer', () => {
  it('leaves the photo unchanged at strength 0', () => {
    const source = solid(4, 4, 180, 40, 40)
    const reference = solid(4, 4, 40, 40, 180)
    const out = transferColor(source, reference, 'lab-stats', 0)
    expect(out.data).toEqual(source.data)
  })

  it('moves a flat red field toward a blue reference in Lab', () => {
    const source = solid(6, 6, 180, 30, 30)
    const reference = solid(6, 6, 30, 30, 180)
    const full = transferColor(source, reference, 'lab-stats', 100)
    const half = transferColor(source, reference, 'lab-stats', 45)
    expect(meanChannel(full, 2)).toBeGreaterThan(meanChannel(full, 0) + 20)
    expect(meanChannel(half, 2)).toBeLessThan(meanChannel(full, 2))
  })

  it('matches a histogram toward the reference and nearly preserves a self-match', () => {
    const source = solid(6, 6, 180, 30, 30)
    const reference = solid(6, 6, 30, 40, 170)
    const moved = transferColor(source, reference, 'histogram', 100)
    expect(meanChannel(moved, 2)).toBeGreaterThan(meanChannel(moved, 0))
    const same = transferColor(source, source, 'lab-stats', 100)
    let err = 0
    for (let i = 0; i < source.data.length; i += 4) {
      err += Math.abs(same.data[i] - source.data[i])
      err += Math.abs(same.data[i + 1] - source.data[i + 1])
      err += Math.abs(same.data[i + 2] - source.data[i + 2])
    }
    expect(err / (source.width * source.height)).toBeLessThan(8)
  })
})
