import { clamp, clampByte, lumaByte } from './color'
import { boxBlurRGBA, createRaster } from './raster'
import type { Raster } from './types'

/** 1 when the pixel is in a common skin-tone range, otherwise 0. */
export function skinScore(r: number, g: number, b: number): number {
  const y = 0.299 * r + 0.587 * g + 0.114 * b
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
  if (y < 50 || y > 245) return 0
  if (cr < 133 || cr > 173) return 0
  if (cb < 77 || cb > 127) return 0
  if (r <= g || r <= b) return 0
  return 1
}

/**
 * Gentle skin smoother. Only skin-toned pixels are blended toward a blur,
 * and hard edges (eyes, hair, lips) keep more of the original.
 * `amount` is 0–100. Non-skin pixels stay untouched.
 */
export function smoothSkin(source: Raster, amount: number): Raster {
  if (amount <= 0) return {
    width: source.width,
    height: source.height,
    data: new Uint8ClampedArray(source.data),
  }
  const { width, height, data } = source
  const radius = Math.max(1, Math.round(Math.min(width, height) / 220))
  const blurred = boxBlurRGBA(data, width, height, radius)
  const mask = new Float32Array(width * height)
  for (let p = 0, i = 0; p < mask.length; p++, i += 4) {
    mask[p] = skinScore(data[i], data[i + 1], data[i + 2])
  }
  const soft = blurMask(mask, width, height, Math.max(1, radius))
  const out = createRaster(width, height)
  const dst = out.data
  const strength = (clamp(amount, 0, 100) / 100) * 0.72
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x
      const i = p * 4
      const edge = edgeStrength(data, width, height, x, y)
      const blend = soft[p] * strength * (1 - edge * 0.85)
      dst[i] = clampByte(data[i] * (1 - blend) + blurred[i] * blend)
      dst[i + 1] = clampByte(data[i + 1] * (1 - blend) + blurred[i + 1] * blend)
      dst[i + 2] = clampByte(data[i + 2] * (1 - blend) + blurred[i + 2] * blend)
      dst[i + 3] = data[i + 3]
    }
  }
  return out
}

function edgeStrength(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
): number {
  const at = (px: number, py: number) => {
    const xx = clamp(px, 0, width - 1)
    const yy = clamp(py, 0, height - 1)
    const i = (yy * width + xx) * 4
    return lumaByte(data[i], data[i + 1], data[i + 2])
  }
  const gx = at(x + 1, y) - at(x - 1, y)
  const gy = at(x, y + 1) - at(x, y - 1)
  return clamp(Math.hypot(gx, gy) / 2 / 48, 0, 1)
}

function blurMask(mask: Float32Array, width: number, height: number, radius: number): Float32Array {
  const tmp = new Float32Array(mask.length)
  const out = new Float32Array(mask.length)
  const prefix = new Float64Array(Math.max(width, height) + 1)
  for (let y = 0; y < height; y++) {
    prefix[0] = 0
    for (let x = 0; x < width; x++) prefix[x + 1] = prefix[x] + mask[y * width + x]
    for (let x = 0; x < width; x++) {
      const a = Math.max(0, x - radius)
      const b = Math.min(width - 1, x + radius)
      tmp[y * width + x] = (prefix[b + 1] - prefix[a]) / (b - a + 1)
    }
  }
  for (let x = 0; x < width; x++) {
    prefix[0] = 0
    for (let y = 0; y < height; y++) prefix[y + 1] = prefix[y] + tmp[y * width + x]
    for (let y = 0; y < height; y++) {
      const a = Math.max(0, y - radius)
      const b = Math.min(height - 1, y + radius)
      out[y * width + x] = (prefix[b + 1] - prefix[a]) / (b - a + 1)
    }
  }
  return out
}
