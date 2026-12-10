import { photoDecodeScale, readImageSize } from '../core/limits'
import type { Raster } from '../core/types'

export interface LoadedBitmap {
  bitmap: ImageBitmap
  originalWidth: number
  originalHeight: number
}

export async function bitmapFromFile(file: Blob): Promise<LoadedBitmap> {
  const head = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer())
  const raw = readImageSize(head)
  const scale = raw ? photoDecodeScale(raw.width, raw.height) : 1
  const options: ImageBitmapOptions = { imageOrientation: 'from-image' }
  if (raw && scale < 1) {
    // One dimension only, so the decoder keeps the aspect ratio. EXIF rotation
    // can swap the axes; limitBitmap() fits the oriented result afterwards.
    options.resizeWidth = Math.max(1, Math.floor(Math.max(raw.width, raw.height) * scale))
    options.resizeQuality = 'high'
  }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, options)
  } catch {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  }
  const decodedWidth = bitmap.width
  const decodedHeight = bitmap.height
  const limited = await limitBitmap(bitmap)
  return {
    bitmap: limited,
    originalWidth: raw?.width ?? decodedWidth,
    originalHeight: raw?.height ?? decodedHeight,
  }
}

export async function bitmapFromUrl(url: string): Promise<LoadedBitmap> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(String(response.status))
  return bitmapFromFile(await response.blob())
}

/** Shrink an already-decoded bitmap that is still outside the canvas cap, then free the large one. */
export async function limitBitmap(bitmap: ImageBitmap): Promise<ImageBitmap> {
  const scale = photoDecodeScale(bitmap.width, bitmap.height)
  if (scale >= 1) return bitmap
  const width = Math.max(1, Math.floor(bitmap.width * scale))
  const height = Math.max(1, Math.floor(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return bitmap
  ctx.drawImage(bitmap, 0, 0, width, height)
  const next = await createImageBitmap(canvas)
  bitmap.close()
  canvas.width = 0
  canvas.height = 0
  return next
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
  // Drop the canvas backing store. The pixels live in `image.data`.
  canvas.width = 0
  canvas.height = 0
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
  const url = canvas.toDataURL('image/jpeg', quality)
  canvas.width = 0
  canvas.height = 0
  return url
}
