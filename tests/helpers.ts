import type { Raster } from '../src/core/types'

export function solid(width: number, height: number, r: number, g: number, b: number, a = 255): Raster {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r
    data[i + 1] = g
    data[i + 2] = b
    data[i + 3] = a
  }
  return { width, height, data }
}

export function pixel(raster: Raster, x: number, y: number): [number, number, number, number] {
  const i = (y * raster.width + x) * 4
  return [raster.data[i], raster.data[i + 1], raster.data[i + 2], raster.data[i + 3]]
}

export function meanChannel(raster: Raster, channel: number): number {
  let sum = 0
  const n = raster.width * raster.height
  for (let i = channel; i < raster.data.length; i += 4) sum += raster.data[i]
  return sum / n
}
