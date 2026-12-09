import { adjustmentsEqual } from './adjust'
import { IDENTITY_ADJUSTMENTS, type Adjustments } from './types'

export const PRESETS: Record<string, Adjustments> = {
  morning: {
    exposure: 15,
    contrast: -18,
    saturation: -5,
    warmth: 22,
    tint: 8,
    highlights: 12,
    shadows: 30,
    sharpness: 6,
    vignette: 14,
  },
  golden: {
    exposure: 8,
    contrast: 10,
    saturation: 16,
    warmth: 55,
    tint: 2,
    highlights: -6,
    shadows: 20,
    sharpness: 8,
    vignette: 24,
  },
  film: {
    exposure: -6,
    contrast: 18,
    saturation: -24,
    warmth: 16,
    tint: -8,
    highlights: -14,
    shadows: 24,
    sharpness: 5,
    vignette: 30,
  },
  cinema: {
    exposure: -10,
    contrast: 26,
    saturation: -8,
    warmth: -38,
    tint: 16,
    highlights: -18,
    shadows: -10,
    sharpness: 14,
    vignette: 32,
  },
  fresh: {
    exposure: 18,
    contrast: -24,
    saturation: -4,
    warmth: -8,
    tint: 12,
    highlights: 22,
    shadows: 26,
    sharpness: 6,
    vignette: 8,
  },
  bw: {
    exposure: 4,
    contrast: 20,
    saturation: -100,
    warmth: 0,
    tint: 0,
    highlights: -8,
    shadows: 10,
    sharpness: 16,
    vignette: 20,
  },
}

export const PRESET_ORDER = ['identity', 'morning', 'golden', 'film', 'cinema', 'fresh', 'bw'] as const

export function presetById(id: string): Adjustments | null {
  if (id === 'identity') return { ...IDENTITY_ADJUSTMENTS }
  const preset = PRESETS[id]
  return preset ? { ...preset } : null
}

export function matchingPreset(adjustments: Adjustments): string {
  for (const [id, preset] of Object.entries(PRESETS)) {
    if (adjustmentsEqual(adjustments, preset)) return id
  }
  return adjustmentsEqual(adjustments, IDENTITY_ADJUSTMENTS) ? 'identity' : ''
}
