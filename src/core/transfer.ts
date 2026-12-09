import { labToRgb, rgbToLab } from './color'
import { cloneRaster, createRaster, pixelStride } from './raster'
import type { Raster, StyleMethod } from './types'

interface LabStats {
  mean: [number, number, number]
  std: [number, number, number]
}

interface LabCdf {
  L: Float64Array
  a: Float64Array
  b: Float64Array
}

const BINS = 64
const labCache = new WeakMap<Raster, LabStats>()
const cdfCache = new WeakMap<Raster, LabCdf>()

export function transferColor(
  source: Raster,
  reference: Raster,
  method: StyleMethod,
  strength: number,
): Raster {
  if (strength <= 0) return cloneRaster(source)
  const amount = Math.min(1, strength / 100)
  if (method === 'histogram') return matchHistogram(source, reference, amount)
  return transferLabStats(source, reference, amount)
}

function statsOf(raster: Raster): LabStats {
  const cached = labCache.get(raster)
  if (cached) return cached
  const stats = computeLabStats(raster)
  labCache.set(raster, stats)
  return stats
}

function computeLabStats(raster: Raster): LabStats {
  const stride = pixelStride(raster.width, raster.height)
  let n = 0
  let sL = 0
  let sa = 0
  let sb = 0
  visitLab(raster, stride, (L, a, b) => {
    sL += L
    sa += a
    sb += b
    n++
  })
  const mean: [number, number, number] = n ? [sL / n, sa / n, sb / n] : [0, 0, 0]
  let vL = 0
  let va = 0
  let vb = 0
  visitLab(raster, stride, (L, a, b) => {
    vL += (L - mean[0]) ** 2
    va += (a - mean[1]) ** 2
    vb += (b - mean[2]) ** 2
  })
  const std: [number, number, number] = n
    ? [Math.sqrt(vL / n), Math.sqrt(va / n), Math.sqrt(vb / n)]
    : [0, 0, 0]
  return { mean, std }
}

function transferLabStats(source: Raster, reference: Raster, amount: number): Raster {
  const src = statsOf(source)
  const ref = statsOf(reference)
  const scale = [0, 1, 2].map((i) => (src.std[i] < 1e-3 ? 1 : ref.std[i] / src.std[i]))
  const out = createRaster(source.width, source.height)
  const data = source.data
  const dst = out.data
  for (let i = 0; i < data.length; i += 4) {
    const lab = rgbToLab(data[i], data[i + 1], data[i + 2])
    let L = (lab.L - src.mean[0]) * scale[0] + ref.mean[0]
    let a = (lab.a - src.mean[1]) * scale[1] + ref.mean[1]
    let b = (lab.b - src.mean[2]) * scale[2] + ref.mean[2]
    if (amount < 1) {
      L = lab.L + (L - lab.L) * amount
      a = lab.a + (a - lab.a) * amount
      b = lab.b + (b - lab.b) * amount
    }
    const rgb = labToRgb(L, a, b)
    dst[i] = rgb[0]
    dst[i + 1] = rgb[1]
    dst[i + 2] = rgb[2]
    dst[i + 3] = data[i + 3]
  }
  return out
}

function cdfOf(raster: Raster): LabCdf {
  const cached = cdfCache.get(raster)
  if (cached) return cached
  const hL = new Float64Array(BINS)
  const ha = new Float64Array(BINS)
  const hb = new Float64Array(BINS)
  const stride = pixelStride(raster.width, raster.height)
  let n = 0
  visitLab(raster, stride, (L, a, b) => {
    hL[binIndex(L, 0, 100)]++
    ha[binIndex(a, -128, 127)]++
    hb[binIndex(b, -128, 127)]++
    n++
  })
  const cdf = { L: toCdf(hL, n), a: toCdf(ha, n), b: toCdf(hb, n) }
  cdfCache.set(raster, cdf)
  return cdf
}

function toCdf(hist: Float64Array, total: number): Float64Array {
  const cdf = new Float64Array(hist.length)
  let acc = 0
  const denom = total || 1
  for (let i = 0; i < hist.length; i++) {
    acc += hist[i]
    cdf[i] = acc / denom
  }
  return cdf
}

function binIndex(value: number, min: number, max: number): number {
  const t = (value - min) / (max - min)
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t
  return Math.round(clamped * (BINS - 1))
}

function mapChannel(
  value: number,
  src: Float64Array,
  ref: Float64Array,
  min: number,
  max: number,
): number {
  const target = src[binIndex(value, min, max)]
  let lo = 0
  let hi = BINS - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ref[mid] < target) lo = mid + 1
    else hi = mid
  }
  return min + (lo / (BINS - 1)) * (max - min)
}

function matchHistogram(source: Raster, reference: Raster, amount: number): Raster {
  const srcCdf = cdfOf(source)
  const refCdf = cdfOf(reference)
  const out = createRaster(source.width, source.height)
  const data = source.data
  const dst = out.data
  for (let i = 0; i < data.length; i += 4) {
    const lab = rgbToLab(data[i], data[i + 1], data[i + 2])
    let L = mapChannel(lab.L, srcCdf.L, refCdf.L, 0, 100)
    let a = mapChannel(lab.a, srcCdf.a, refCdf.a, -128, 127)
    let b = mapChannel(lab.b, srcCdf.b, refCdf.b, -128, 127)
    if (amount < 1) {
      L = lab.L + (L - lab.L) * amount
      a = lab.a + (a - lab.a) * amount
      b = lab.b + (b - lab.b) * amount
    }
    const rgb = labToRgb(L, a, b)
    dst[i] = rgb[0]
    dst[i + 1] = rgb[1]
    dst[i + 2] = rgb[2]
    dst[i + 3] = data[i + 3]
  }
  return out
}

function visitLab(
  raster: Raster,
  stride: number,
  fn: (L: number, a: number, b: number) => void,
): void {
  const { width, height, data } = raster
  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const i = (y * width + x) * 4
      const lab = rgbToLab(data[i], data[i + 1], data[i + 2])
      fn(lab.L, lab.a, lab.b)
    }
  }
}
