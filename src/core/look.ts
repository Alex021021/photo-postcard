import { clamp } from './color'
import { pixelStride } from './raster'
import { clampAdjustments } from './adjust'
import type { Adjustments, Raster } from './types'

export interface LocalLook {
  exposure: number
  contrast: number
  saturation: number
  warmth: number
}

export type TintHint = 'green' | 'magenta' | 'neutral'
export type HighlightHint = 'bright' | 'neutral' | 'subdued'
export type ShadowHint = 'lifted' | 'neutral' | 'deep'
export type SharpnessHint = 'soft' | 'neutral' | 'crisp'
export type VignetteHint = 'none' | 'light' | 'strong'

/** Qualitative hints only. Brightness, contrast, saturation, and warmth are measured locally. */
export interface StyleHints {
  lookZh: string
  lookEn: string
  tint?: TintHint
  highlights?: HighlightHint
  shadows?: ShadowHint
  sharpness?: SharpnessHint
  vignette?: VignetteHint
}

const MID_LUMA = 0.46
const MID_STD = 0.2
const MID_SAT = 0.32

/**
 * Slider estimates from pixels. Exposure ±100 is ±2 stops around a mid gray of 0.46.
 * Warmth is mean(red − blue), because vision models consistently miss it.
 */
export function measureLook(raster: Raster): LocalLook {
  const stride = pixelStride(raster.width, raster.height)
  const { width, height, data } = raster
  let n = 0
  let sumY = 0
  let sumY2 = 0
  let sumSat = 0
  let sumWarm = 0
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const i = (y * width + x) * 4
      const r = data[i] / 255
      const g = data[i + 1] / 255
      const b = data[i + 2] / 255
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
      sumY += luma
      sumY2 += luma * luma
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      sumSat += max === 0 ? 0 : (max - min) / max
      sumWarm += r - b
      n++
    }
  }
  if (n === 0) return { exposure: 0, contrast: 0, saturation: 0, warmth: 0 }
  const meanY = sumY / n
  const std = Math.sqrt(Math.max(0, sumY2 / n - meanY * meanY))
  const meanSat = sumSat / n
  const meanWarm = sumWarm / n
  const ev = clamp(Math.log2((meanY + 0.02) / MID_LUMA), -2, 2)
  const exposure = Math.round((ev / 2) * 100)
  const contrast = Math.round(clamp((std / MID_STD - 1) / 0.75, -1, 1) * 100)
  const saturation = Math.round(clamp(meanSat / MID_SAT - 1, -1, 1) * 100)
  const warmth = Math.round(clamp(meanWarm / 0.18, -1, 1) * 100)
  return { exposure, contrast, saturation, warmth }
}

export function describeLocalLook(look: LocalLook, lang: 'zh' | 'en'): string {
  const bits: string[] = []
  if (lang === 'zh') {
    if (look.exposure > 18) bits.push('偏亮')
    else if (look.exposure < -18) bits.push('偏暗')
    if (look.contrast > 18) bits.push('对比偏高')
    else if (look.contrast < -18) bits.push('对比柔和')
    if (look.saturation > 18) bits.push('颜色较浓')
    else if (look.saturation < -18) bits.push('颜色较淡')
    if (look.warmth > 18) bits.push('偏暖')
    else if (look.warmth < -18) bits.push('偏冷')
    return bits.length ? bits.join('，') : '接近自然'
  }
  if (look.exposure > 18) bits.push('bright')
  else if (look.exposure < -18) bits.push('dark')
  if (look.contrast > 18) bits.push('high contrast')
  else if (look.contrast < -18) bits.push('soft contrast')
  if (look.saturation > 18) bits.push('vivid')
  else if (look.saturation < -18) bits.push('muted')
  if (look.warmth > 18) bits.push('warm')
  else if (look.warmth < -18) bits.push('cool')
  return bits.length ? bits.join(', ') : 'close to natural'
}

export function mergeLook(local: LocalLook, hints: StyleHints | null): Adjustments {
  return clampAdjustments({
    exposure: local.exposure,
    contrast: local.contrast,
    saturation: local.saturation,
    warmth: local.warmth,
    tint: hints?.tint === 'green' ? 28 : hints?.tint === 'magenta' ? -28 : 0,
    highlights: hints?.highlights === 'bright' ? 26 : hints?.highlights === 'subdued' ? -26 : 0,
    shadows: hints?.shadows === 'lifted' ? 30 : hints?.shadows === 'deep' ? -28 : 0,
    sharpness: hints?.sharpness === 'crisp' ? 32 : hints?.sharpness === 'soft' ? 4 : hints?.sharpness === 'neutral' ? 12 : 0,
    vignette: hints?.vignette === 'strong' ? 42 : hints?.vignette === 'light' ? 18 : 0,
  })
}
