import { normalizeBorders } from './postcard'
import type { Borders } from './types'

/**
 * Largest canvas iOS Safari will reliably paint: 4096px on a side and
 * 16,777,216 pixels (4096×4096). Android Chrome can go bigger, but a postcard
 * has to save on an iPhone too. A typical 12MP photo (4032×3024) is inside
 * this limit; the white border can push the long side past 4096, and then the
 * whole card is scaled down just enough to fit.
 */
export const MAX_EXPORT_EDGE = 4096
export const MAX_EXPORT_PIXELS = 16_777_216

const ZERO_BORDERS: Borders = { top: 0, right: 0, bottom: 0, left: 0 }

export interface ExportFit {
  scale: number
  photoWidth: number
  photoHeight: number
  borders: Borders
  outer: Borders
  width: number
  height: number
  capped: boolean
}

/** Scale that fits a photo inside the export canvas before borders are added. */
export function photoDecodeScale(width: number, height: number): number {
  if (!(width > 0) || !(height > 0)) return 1
  const edge = MAX_EXPORT_EDGE / Math.max(width, height)
  const pixels = width * height
  const area = pixels > MAX_EXPORT_PIXELS ? Math.sqrt(MAX_EXPORT_PIXELS / pixels) : 1
  return Math.min(1, edge, area)
}

/**
 * Photo size and border, in pixels, for an export that stays inside the canvas cap.
 * When `capped` is false the photo is unchanged and the border is only normalized.
 */
function fitBorders(borders: Borders, scale: number): Borders {
  return {
    top: Math.floor(borders.top * scale),
    right: Math.floor(borders.right * scale),
    bottom: Math.floor(borders.bottom * scale),
    left: Math.floor(borders.left * scale),
  }
}

/**
 * Photo size plus the inner border and the outer border, kept inside the canvas cap.
 * Omit `outer` for a single border. When `capped` is false the photo is unchanged.
 */
export function exportFit(
  photoWidth: number,
  photoHeight: number,
  borders: Borders,
  outer: Borders = ZERO_BORDERS,
): ExportFit {
  const frame = normalizeBorders(borders)
  const shell = normalizeBorders(outer)
  const fullW = Math.max(0, Math.round(photoWidth)) + frame.left + frame.right + shell.left + shell.right
  const fullH = Math.max(0, Math.round(photoHeight)) + frame.top + frame.bottom + shell.top + shell.bottom
  if (!(photoWidth > 0) || !(photoHeight > 0) || fullW === 0 || fullH === 0) {
    return {
      scale: 1,
      photoWidth: Math.max(0, Math.round(photoWidth)),
      photoHeight: Math.max(0, Math.round(photoHeight)),
      borders: frame,
      outer: shell,
      width: fullW,
      height: fullH,
      capped: false,
    }
  }
  const scale = Math.min(
    1,
    MAX_EXPORT_EDGE / fullW,
    MAX_EXPORT_EDGE / fullH,
    Math.sqrt(MAX_EXPORT_PIXELS / (fullW * fullH)),
  )
  if (scale >= 1) {
    return {
      scale: 1,
      photoWidth: Math.round(photoWidth),
      photoHeight: Math.round(photoHeight),
      borders: frame,
      outer: shell,
      width: fullW,
      height: fullH,
      capped: false,
    }
  }
  const fitted = fitBorders(frame, scale)
  const fittedOuter = fitBorders(shell, scale)
  const pw = Math.max(1, Math.floor(photoWidth * scale))
  const ph = Math.max(1, Math.floor(photoHeight * scale))
  return {
    scale: pw / photoWidth,
    photoWidth: pw,
    photoHeight: ph,
    borders: fitted,
    outer: fittedOuter,
    width: pw + fitted.left + fitted.right + fittedOuter.left + fittedOuter.right,
    height: ph + fitted.top + fitted.bottom + fittedOuter.top + fittedOuter.bottom,
    capped: true,
  }
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0
  )
}

function isJpegSof(marker: number): boolean {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  )
}

/** Width and height from a JPEG or PNG header, without decoding the pixels. */
export function readImageSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    const width = readU32(bytes, 16)
    const height = readU32(bytes, 20)
    return width > 0 && height > 0 ? { width, height } : null
  }
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  let offset = 2
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = bytes[offset + 1]
    if (marker === 0xff) {
      offset += 1
      continue
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      offset += 2
      continue
    }
    if (offset + 4 > bytes.length) return null
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3]
    if (length < 2) return null
    if (isJpegSof(marker)) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6]
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8]
      return width > 0 && height > 0 ? { width, height } : null
    }
    const next = offset + 2 + length
    if (next <= offset) return null
    offset = next
  }
  return null
}
