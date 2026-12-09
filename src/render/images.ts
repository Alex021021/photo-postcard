import type { Raster } from '../core/types'

export async function bitmapFromFile(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: 'from-image' })
}

export async function bitmapFromUrl(url: string): Promise<ImageBitmap> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(String(response.status))
  const blob = await response.blob()
  return createImageBitmap(blob, { imageOrientation: 'from-image' })
}

export function fitSize(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number; scale: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    scale,
  }
}

export function rasterFromSource(source: CanvasImageSource, width: number, height: number): Raster {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('canvas')
  ctx.drawImage(source, 0, 0, width, height)
  const image = ctx.getImageData(0, 0, width, height)
  return { width, height, data: image.data }
}

export function jpegDataUrl(raster: Raster, quality = 0.82): string {
  const canvas = document.createElement('canvas')
  canvas.width = raster.width
  canvas.height = raster.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  const copy = new Uint8ClampedArray(raster.data)
  ctx.putImageData(new ImageData(copy, raster.width, raster.height), 0, 0)
  return canvas.toDataURL('image/jpeg', quality)
}
