import { applyColor, applySharpness, applyVignette, isColorNeutral } from './adjust'
import { smoothSkin } from './beauty'
import { cloneRaster } from './raster'
import { transferColor } from './transfer'
import type { Adjustments, Raster, StyleMethod } from './types'

export interface ProcessOptions {
  adjustments: Adjustments
  /** 0–100. Zero leaves skin texture unchanged. */
  beauty?: number
  reference?: Raster | null
  styleMethod?: StyleMethod
  /** 0–100. Zero skips color transfer. */
  styleStrength?: number
}

/**
 * Full local grade: optional Lab / histogram style match, then sliders,
 * then gentle skin smoothing, sharpness, and vignette.
 * The input raster is never mutated.
 */
export function processPhoto(source: Raster, options: ProcessOptions): Raster {
  const strength = options.styleStrength ?? 0
  const beauty = options.beauty ?? 0
  const adj = options.adjustments
  let image = source
  let copied = false

  if (options.reference && strength > 0) {
    image = transferColor(source, options.reference, options.styleMethod ?? 'lab-stats', strength)
    copied = true
  }
  if (!isColorNeutral(adj)) {
    image = applyColor(image, adj)
    copied = true
  }
  if (beauty > 0) {
    image = smoothSkin(image, beauty)
    copied = true
  }
  if (adj.sharpness > 0) {
    image = applySharpness(image, adj.sharpness)
    copied = true
  }
  if (adj.vignette > 0) {
    image = applyVignette(image, adj.vignette)
    copied = true
  }
  return copied ? image : cloneRaster(source)
}
