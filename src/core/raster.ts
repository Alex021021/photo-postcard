import type { Raster } from './types'

export function createRaster(
  width: number,
  height: number,
  fill?: [number, number, number, number],
): Raster {
  const data = new Uint8ClampedArray(width * height * 4)
  if (fill) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = fill[0]
      data[i + 1] = fill[1]
      data[i + 2] = fill[2]
      data[i + 3] = fill[3]
    }
  }
  return { width, height, data }
}

export function cloneRaster(raster: Raster): Raster {
  return {
    width: raster.width,
    height: raster.height,
    data: new Uint8ClampedArray(raster.data),
  }
}

export function pixelStride(width: number, height: number): number {
  const count = width * height
  if (count <= 350_000) return 1
  return Math.max(1, Math.round(Math.sqrt(count / 350_000)))
}

/** Separable box blur. Edge pixels use a smaller window instead of wrapping. */
export function boxBlurRGBA(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
): Uint8ClampedArray {
  if (radius < 1) return new Uint8ClampedArray(src)
  const horizontal = blurAxis(src, width, height, radius, true)
  return blurAxis(horizontal, width, height, radius, false)
}

function blurAxis(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number,
  horizontal: boolean,
): Uint8ClampedArray {
  const dst = new Uint8ClampedArray(src.length)
  const bins = (horizontal ? width : height) + 1
  const prefixR = new Float64Array(bins)
  const prefixG = new Float64Array(bins)
  const prefixB = new Float64Array(bins)
  const lines = horizontal ? height : width
  const length = horizontal ? width : height

  for (let line = 0; line < lines; line++) {
    prefixR[0] = 0
    prefixG[0] = 0
    prefixB[0] = 0
    for (let i = 0; i < length; i++) {
      const index = horizontal ? (line * width + i) * 4 : (i * width + line) * 4
      prefixR[i + 1] = prefixR[i] + src[index]
      prefixG[i + 1] = prefixG[i] + src[index + 1]
      prefixB[i + 1] = prefixB[i] + src[index + 2]
    }
    for (let i = 0; i < length; i++) {
      const start = Math.max(0, i - radius)
      const end = Math.min(length - 1, i + radius)
      const count = end - start + 1
      const index = horizontal ? (line * width + i) * 4 : (i * width + line) * 4
      dst[index] = Math.round((prefixR[end + 1] - prefixR[start]) / count)
      dst[index + 1] = Math.round((prefixG[end + 1] - prefixG[start]) / count)
      dst[index + 2] = Math.round((prefixB[end + 1] - prefixB[start]) / count)
      dst[index + 3] = src[index + 3]
    }
  }
  return dst
}
