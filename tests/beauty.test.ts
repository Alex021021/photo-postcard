import { describe, expect, it } from 'vitest'
import { skinScore, smoothSkin } from '../src/core/beauty'
import { solid } from './helpers'

describe('skin smoothing', () => {
  it('detects a skin tone and rejects blue', () => {
    expect(skinScore(210, 160, 140)).toBe(1)
    expect(skinScore(20, 40, 180)).toBe(0)
  })

  it('softens noisy skin and leaves distant non-skin pixels identical', () => {
    const width = 16
    const height = 12
    const source = solid(width, height, 20, 40, 180)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width / 2; x++) {
        const n = ((x * 3 + y * 5) % 5) - 2
        const i = (y * width + x) * 4
        source.data[i] = 200 + n * 6
        source.data[i + 1] = 150
        source.data[i + 2] = 130
      }
    }
    const before = stdDev(source.data, width, height, 0, width / 2)
    const out = smoothSkin(source, 100)
    const after = stdDev(out.data, width, height, 0, width / 2)
    expect(after).toBeLessThan(before)
    const far = ((height - 1) * width + (width - 1)) * 4
    expect(out.data[far]).toBe(source.data[far])
    expect(out.data[far + 1]).toBe(source.data[far + 1])
    expect(out.data[far + 2]).toBe(source.data[far + 2])
  })
})

function stdDev(data: Uint8ClampedArray, width: number, height: number, x0: number, x1: number): number {
  let n = 0
  let sum = 0
  let sum2 = 0
  for (let y = 0; y < height; y++) {
    for (let x = x0; x < x1; x++) {
      const value = data[(y * width + x) * 4]
      sum += value
      sum2 += value * value
      n++
    }
  }
  const mean = sum / n
  return Math.sqrt(sum2 / n - mean * mean)
}
