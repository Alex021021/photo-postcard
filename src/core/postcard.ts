import { createRaster } from './raster'
import type { Borders, BorderSide, Raster } from './types'

export interface ContentBox {
  x: number
  y: number
  width: number
  height: number
  side: BorderSide
}

export function clampBorder(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.round(value))
}

export function equalizeBorders(value: number): Borders {
  const side = clampBorder(value)
  return { top: side, right: side, bottom: side, left: side }
}

export function normalizeBorders(borders: Borders): Borders {
  return {
    top: clampBorder(borders.top),
    right: clampBorder(borders.right),
    bottom: clampBorder(borders.bottom),
    left: clampBorder(borders.left),
  }
}

export function scaleBorders(borders: Borders, scale: number): Borders {
  return normalizeBorders({
    top: borders.top * scale,
    right: borders.right * scale,
    bottom: borders.bottom * scale,
    left: borders.left * scale,
  })
}

export function composeBorders(
  image: Raster,
  borders: Borders,
  color: [number, number, number],
): Raster {
  const frame = normalizeBorders(borders)
  const width = image.width + frame.left + frame.right
  const height = image.height + frame.top + frame.bottom
  const out = createRaster(width, height, [color[0], color[1], color[2], 255])
  const rowBytes = image.width * 4
  for (let y = 0; y < image.height; y++) {
    const srcStart = y * rowBytes
    const dstStart = ((y + frame.top) * width + frame.left) * 4
    out.data.set(image.data.subarray(srcStart, srcStart + rowBytes), dstStart)
  }
  return out
}

/** Inner border around the photo, then an outer border around that. */
export function composeFrame(
  image: Raster,
  inner: Borders,
  innerColor: [number, number, number],
  outer: Borders,
  outerColor: [number, number, number],
): Raster {
  const framed = composeBorders(image, inner, innerColor)
  return composeBorders(framed, outer, outerColor)
}

/**
 * Caption box inside one side of the inner border, after the outer border
 * has been added around it.
 */
export function frameContentBox(
  outputWidth: number,
  outputHeight: number,
  inner: Borders,
  outer: Borders,
  side: BorderSide,
  padding: number,
): ContentBox | null {
  const shell = normalizeBorders(outer)
  const innerWidth = outputWidth - shell.left - shell.right
  const innerHeight = outputHeight - shell.top - shell.bottom
  const box = contentBox(innerWidth, innerHeight, inner, side, padding)
  if (!box) return null
  return { ...box, x: box.x + shell.left, y: box.y + shell.top }
}

/** Inner rectangle of one border band, inset by padding. Null when the band is too thin. */
export function contentBox(
  outputWidth: number,
  outputHeight: number,
  borders: Borders,
  side: BorderSide,
  padding: number,
): ContentBox | null {
  const pad = Math.max(0, padding)
  const frame = normalizeBorders(borders)
  let x = 0
  let y = 0
  let width = 0
  let height = 0
  if (side === 'top') {
    x = pad
    y = pad
    width = outputWidth - pad * 2
    height = frame.top - pad * 2
  } else if (side === 'bottom') {
    x = pad
    y = outputHeight - frame.bottom + pad
    width = outputWidth - pad * 2
    height = frame.bottom - pad * 2
  } else if (side === 'left') {
    x = pad
    y = pad
    width = frame.left - pad * 2
    height = outputHeight - pad * 2
  } else {
    x = outputWidth - frame.right + pad
    y = pad
    width = frame.right - pad * 2
    height = outputHeight - pad * 2
  }
  if (width < 8 || height < 8) return null
  return { x, y, width, height, side }
}

export function isWideChar(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return (
    (code >= 0x1100 && code <= 0x11ff) ||
    (code >= 0x2e80 && code <= 0x9fff) ||
    (code >= 0xac00 && code <= 0xd7af) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xff01 && code <= 0xff60) ||
    (code >= 0x3000 && code <= 0x303f)
  )
}

export function cjkRatio(text: string): number {
  let wide = 0
  let count = 0
  for (const ch of text) {
    if (ch.trim() === '') continue
    count++
    if (isWideChar(ch)) wide++
  }
  if (count === 0) return 1
  return wide / count
}
