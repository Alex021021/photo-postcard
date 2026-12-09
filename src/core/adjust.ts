import { clamp, clamp01, clampByte, lumaByte, smoothstep, srgbChannelToLinear, linearChannelToSrgb } from './color'
import { cloneRaster, createRaster, boxBlurRGBA } from './raster'
import {
  ADJUSTMENT_KEYS,
  ADJUSTMENT_RANGES,
  IDENTITY_ADJUSTMENTS,
  type Adjustments,
  type Raster,
} from './types'

export function clampAdjustments(partial: Partial<Adjustments> = {}): Adjustments {
  const next = { ...IDENTITY_ADJUSTMENTS }
  for (const key of ADJUSTMENT_KEYS) {
    const value = partial[key]
    if (typeof value !== 'number' || !Number.isFinite(value)) continue
    const [min, max] = ADJUSTMENT_RANGES[key]
    next[key] = clamp(Math.round(value), min, max)
  }
  return next
}

export function adjustmentsEqual(a: Adjustments, b: Adjustments): boolean {
  return ADJUSTMENT_KEYS.every((key) => a[key] === b[key])
}

export function isColorNeutral(adj: Adjustments): boolean {
  return (
    adj.exposure === 0 &&
    adj.contrast === 0 &&
    adj.saturation === 0 &&
    adj.warmth === 0 &&
    adj.tint === 0 &&
    adj.highlights === 0 &&
    adj.shadows === 0
  )
}

/**
 * Exposure ±100 is ±2 stops. Contrast, warmth, tint, highlights, shadows,
 * and saturation use the same −100…100 slider language. Sharpness and vignette
 * are applied by the callers after optional skin smoothing.
 */
export function applyColor(source: Raster, adjustments: Adjustments): Raster {
  const adj = clampAdjustments(adjustments)
  const out = createRaster(source.width, source.height)
  const src = source.data
  const dst = out.data
  const ev = (adj.exposure / 100) * 2
  const gain = ev === 0 ? 1 : 2 ** ev
  const contrast = 1 + (adj.contrast / 100) * 0.75
  const warmth = adj.warmth / 100
  const tint = adj.tint / 100
  const saturation = 1 + adj.saturation / 100

  for (let i = 0; i < src.length; i += 4) {
    let r = src[i] / 255
    let g = src[i + 1] / 255
    let b = src[i + 2] / 255

    if (ev !== 0) {
      r = linearChannelToSrgb(srgbChannelToLinear(r) * gain)
      g = linearChannelToSrgb(srgbChannelToLinear(g) * gain)
      b = linearChannelToSrgb(srgbChannelToLinear(b) * gain)
    }

    if (contrast !== 1) {
      r = (r - 0.5) * contrast + 0.5
      g = (g - 0.5) * contrast + 0.5
      b = (b - 0.5) * contrast + 0.5
    }

    r = clamp01(r)
    g = clamp01(g)
    b = clamp01(b)

    if (adj.highlights !== 0 || adj.shadows !== 0) {
      const y0 = 0.2126 * r + 0.7152 * g + 0.0722 * b
      const shadowW = 1 - smoothstep(0.15, 0.6, y0)
      const highW = smoothstep(0.4, 0.95, y0)
      let y = y0 + (adj.shadows / 100) * 0.45 * shadowW + (adj.highlights / 100) * 0.35 * highW
      y = clamp01(y)
      if (y0 > 1e-4) {
        const scale = y / y0
        r *= scale
        g *= scale
        b *= scale
      } else if (y > 0) {
        r = y
        g = y
        b = y
      }
    }

    if (warmth !== 0 || tint !== 0) {
      r *= 1 + warmth * 0.32 - tint * 0.08
      g *= 1 + warmth * 0.05 + tint * 0.22
      b *= 1 - warmth * 0.32 - tint * 0.08
    }

    if (saturation !== 1) {
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b
      r = y + (r - y) * saturation
      g = y + (g - y) * saturation
      b = y + (b - y) * saturation
    }

    dst[i] = clampByte(r * 255)
    dst[i + 1] = clampByte(g * 255)
    dst[i + 2] = clampByte(b * 255)
    dst[i + 3] = src[i + 3]
  }
  return out
}

export function applySharpness(source: Raster, amount: number): Raster {
  if (amount <= 0) return cloneRaster(source)
  const radius = Math.max(1, Math.round(Math.min(source.width, source.height) / 900))
  const blurred = boxBlurRGBA(source.data, source.width, source.height, radius)
  const out = createRaster(source.width, source.height)
  const strength = (clamp(amount, 0, 100) / 100) * 1.35
  const src = source.data
  const dst = out.data
  for (let i = 0; i < src.length; i += 4) {
    dst[i] = clampByte(src[i] + strength * (src[i] - blurred[i]))
    dst[i + 1] = clampByte(src[i + 1] + strength * (src[i + 1] - blurred[i + 1]))
    dst[i + 2] = clampByte(src[i + 2] + strength * (src[i + 2] - blurred[i + 2]))
    dst[i + 3] = src[i + 3]
  }
  return out
}

export function applyVignette(source: Raster, amount: number): Raster {
  if (amount <= 0) return cloneRaster(source)
  const out = createRaster(source.width, source.height)
  const { width, height, data } = source
  const cx = (width - 1) / 2
  const cy = (height - 1) / 2
  const maxDist = Math.hypot(cx, cy) || 1
  const strength = (clamp(amount, 0, 100) / 100) * 0.85
  const dst = out.data
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x - cx, y - cy) / maxDist
      const factor = 1 - strength * smoothstep(0.45, 1, d)
      const i = (y * width + x) * 4
      dst[i] = clampByte(data[i] * factor)
      dst[i + 1] = clampByte(data[i + 1] * factor)
      dst[i + 2] = clampByte(data[i + 2] * factor)
      dst[i + 3] = data[i + 3]
    }
  }
  return out
}

export function applyAdjustments(source: Raster, adjustments: Adjustments): Raster {
  const adj = clampAdjustments(adjustments)
  const colored = isColorNeutral(adj) ? cloneRaster(source) : applyColor(source, adj)
  const sharp = adj.sharpness > 0 ? applySharpness(colored, adj.sharpness) : colored
  return adj.vignette > 0 ? applyVignette(sharp, adj.vignette) : sharp
}

export function meanLuma(raster: Raster): number {
  let sum = 0
  const data = raster.data
  const pixels = data.length / 4
  for (let i = 0; i < data.length; i += 4) sum += lumaByte(data[i], data[i + 1], data[i + 2])
  return pixels === 0 ? 0 : sum / pixels
}
