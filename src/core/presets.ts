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
  /** Warm red and a green cast, heavy vignette. Inspired by Wong Kar-wai, not a film still. */
  wong: {
    exposure: -4,
    contrast: 22,
    saturation: 18,
    warmth: 36,
    tint: 18,
    highlights: -16,
    shadows: 8,
    sharpness: 8,
    vignette: 36,
  },
  /** Flat pastel, lifted shadows. Inspired by Wes Anderson. */
  anderson: {
    exposure: 14,
    contrast: -32,
    saturation: -18,
    warmth: 20,
    tint: 10,
    highlights: 18,
    shadows: 34,
    sharpness: 2,
    vignette: 6,
  },
  /** Cool teal grade. Inspired by the orange-and-teal look of Blade Runner 2049. */
  blade: {
    exposure: -8,
    contrast: 24,
    saturation: -4,
    warmth: -28,
    tint: -8,
    highlights: -10,
    shadows: -6,
    sharpness: 12,
    vignette: 30,
  },
  /** Green cast, crushed shadows. Inspired by The Matrix. */
  matrix: {
    exposure: -12,
    contrast: 28,
    saturation: 8,
    warmth: -8,
    tint: 36,
    highlights: -20,
    shadows: -16,
    sharpness: 10,
    vignette: 34,
  },
  /** Warm, green-red, gentle contrast. Inspired by Amélie. */
  amelie: {
    exposure: 10,
    contrast: 8,
    saturation: 22,
    warmth: 28,
    tint: 16,
    highlights: 6,
    shadows: 18,
    sharpness: 6,
    vignette: 16,
  },
  /** Soft, slightly cool, open shadows. Inspired by Hirokazu Kore-eda. */
  koreeda: {
    exposure: 12,
    contrast: -16,
    saturation: -12,
    warmth: 8,
    tint: 4,
    highlights: 16,
    shadows: 28,
    sharpness: 4,
    vignette: 10,
  },
  /** Saturated warm red. Inspired by Zhang Yimou. */
  zhang: {
    exposure: 4,
    contrast: 20,
    saturation: 40,
    warmth: 48,
    tint: -6,
    highlights: -8,
    shadows: 6,
    sharpness: 10,
    vignette: 18,
  },
  /** Soft portrait film. Inspired by Kodak Portra. */
  portra: {
    exposure: 8,
    contrast: -8,
    saturation: -6,
    warmth: 18,
    tint: 6,
    highlights: 8,
    shadows: 22,
    sharpness: 5,
    vignette: 12,
  },
  /** Vivid slide film. Inspired by Fuji Velvia. */
  velvia: {
    exposure: 2,
    contrast: 18,
    saturation: 42,
    warmth: 8,
    tint: 6,
    highlights: -12,
    shadows: 8,
    sharpness: 14,
    vignette: 8,
  },
  /** Crisp and saturated. Inspired by National Geographic color stories. */
  natgeo: {
    exposure: 6,
    contrast: 16,
    saturation: 28,
    warmth: 6,
    tint: 2,
    highlights: -4,
    shadows: 12,
    sharpness: 18,
    vignette: 6,
  },
  /** Hard black and white. Inspired by Magnum documentary work. */
  magnum: {
    exposure: 2,
    contrast: 28,
    saturation: -100,
    warmth: 0,
    tint: 0,
    highlights: -16,
    shadows: 6,
    sharpness: 18,
    vignette: 22,
  },
  /** Clear color, held highlights. Inspired by award landscape photography. */
  landscape: {
    exposure: 6,
    contrast: 14,
    saturation: 20,
    warmth: 12,
    tint: 4,
    highlights: -8,
    shadows: 16,
    sharpness: 16,
    vignette: 14,
  },
}

export type PresetGroupId = 'classic' | 'film' | 'magazine'

export const PRESET_GROUPS: readonly { id: PresetGroupId; presets: readonly string[] }[] = [
  { id: 'classic', presets: ['identity', 'morning', 'golden', 'film', 'cinema', 'fresh', 'bw'] },
  { id: 'film', presets: ['wong', 'anderson', 'blade', 'matrix', 'amelie', 'koreeda', 'zhang'] },
  { id: 'magazine', presets: ['portra', 'velvia', 'natgeo', 'magnum', 'landscape'] },
]

export const PRESET_ORDER = PRESET_GROUPS.flatMap((group) => group.presets)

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
