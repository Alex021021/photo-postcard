import { parseHex } from '../core/color'
import { processPhoto } from '../core/pipeline'
import { composeBorders, contentBox, formatAttribution, poemById, scaleBorders } from '../core'
import type { Adjustments, Align, BorderSide, Borders, PoemLang, Raster, StyleMethod } from '../core/types'
import { ensureFonts, fontChoice, type FontId } from '../fonts'
import { drawCaption } from './drawCaption'
import { rasterFromSource } from './images'

export interface ExportRequest {
  bitmap: ImageBitmap
  adjustments: Adjustments
  beauty: number
  reference: Raster | null
  styleMethod: StyleMethod
  styleStrength: number
  compare: boolean
  borders: Borders
  borderColor: string
  texts: Record<PoemLang, string>
  poemId: string | null
  langs: PoemLang[]
  fontId: FontId
  fontSize: number
  textColor: string
  side: BorderSide
  align: Align
  showAuthor: boolean
  /** When set, the photo is already this raster and borders/font are already scaled. */
  framed?: Raster
  scale?: number
}

export async function exportPostcard(request: ExportRequest): Promise<Blob> {
  const full = rasterFromSource(request.bitmap, request.bitmap.width, request.bitmap.height)
  const processed = request.compare
    ? full
    : processPhoto(full, {
        adjustments: request.adjustments,
        beauty: request.beauty,
        reference: request.reference,
        styleMethod: request.styleMethod,
        styleStrength: request.styleStrength,
      })
  const framed = composeBorders(processed, request.borders, parseHex(request.borderColor))
  await ensureFonts(request.fontSize)
  const canvas = document.createElement('canvas')
  paintFramed(canvas, framed, request, 1)
  const type = 'image/jpeg'
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('export'))), type, 0.92)
  })
  return blob
}

export async function exportPostcardAs(request: ExportRequest, mime: 'image/jpeg' | 'image/png'): Promise<Blob> {
  const full = rasterFromSource(request.bitmap, request.bitmap.width, request.bitmap.height)
  const processed = request.compare
    ? full
    : processPhoto(full, {
        adjustments: request.adjustments,
        beauty: request.beauty,
        reference: request.reference,
        styleMethod: request.styleMethod,
        styleStrength: request.styleStrength,
      })
  const framed = composeBorders(processed, request.borders, parseHex(request.borderColor))
  await ensureFonts(request.fontSize)
  const canvas = document.createElement('canvas')
  paintFramed(canvas, framed, request, 1)
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('export'))), mime, 0.92)
  })
}

export function paintFramed(
  canvas: HTMLCanvasElement,
  framed: Raster,
  request: Pick<
    ExportRequest,
    'borders' | 'texts' | 'poemId' | 'langs' | 'fontId' | 'fontSize' | 'textColor' | 'side' | 'align' | 'showAuthor'
  >,
  scale: number,
): void {
  canvas.width = framed.width
  canvas.height = framed.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const copy = new Uint8ClampedArray(framed.data)
  ctx.putImageData(new ImageData(copy, framed.width, framed.height), 0, 0)
  const borders = scale === 1 ? request.borders : scaleBorders(request.borders, scale)
  const band =
    request.side === 'top'
      ? borders.top
      : request.side === 'bottom'
        ? borders.bottom
        : request.side === 'left'
          ? borders.left
          : borders.right
  const box = contentBox(framed.width, framed.height, borders, request.side, Math.max(6, Math.round(band * 0.12)))
  if (!box) return
  const font = fontChoice(request.fontId)
  const lines = captionLines(request)
  drawCaption(ctx, box, lines, {
    fontFamily: font.family,
    fontWeight: font.weight,
    fontSize: Math.max(10, request.fontSize * scale),
    color: request.textColor,
    align: request.align,
    side: request.side,
  })
}

export function captionLines(
  request: Pick<ExportRequest, 'texts' | 'langs' | 'poemId' | 'showAuthor'>,
): { text: string; lang: string }[] {
  const order: PoemLang[] = ['zh', 'en', 'ko', 'ja']
  const lines = order
    .filter((lang) => request.langs.includes(lang) && request.texts[lang].trim())
    .map((lang) => ({ text: request.texts[lang].trim(), lang }))
  if (request.showAuthor && request.poemId) {
    const poem = poemById(request.poemId)
    const english = !request.langs.includes('zh') && request.langs.includes('en')
    const credit = poem ? formatAttribution(poem, english) : ''
    if (credit) lines.push({ text: credit, lang: english ? 'en' : 'zh' })
  }
  return lines
}
