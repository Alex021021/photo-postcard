import { parseHex } from '../core/color'
import { exportFit, type ExportFit } from '../core/limits'
import { processPhoto } from '../core/pipeline'
import { composeFrame, formatAttribution, frameContentBox, poemById, scaleBorders } from '../core'
import type { Adjustments, Align, BorderSide, Borders, PoemLang, Raster, StyleMethod, Writing } from '../core/types'
import { ensureFonts, ensureLangFonts, fontChoice, type FontId } from '../fonts'
import { prepareCaptionRuns } from './verticalRun'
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
  outerBorders: Borders
  outerColor: string
  texts: Record<PoemLang, string>
  poemId: string | null
  langs: PoemLang[]
  fontId: FontId
  fontSize: number
  textColor: string
  side: BorderSide
  align: Align
  writing: Writing
  leading: number
  showAuthor: boolean
  /** When set, the photo is already this raster and borders/font are already scaled. */
  framed?: Raster
  scale?: number
}

export interface ExportedPostcard {
  blob: Blob
  fit: ExportFit
}

async function renderExport(request: ExportRequest, mime: 'image/jpeg' | 'image/png'): Promise<ExportedPostcard> {
  const fit = exportFit(request.bitmap.width, request.bitmap.height, request.borders, request.outerBorders)
  let source: Raster | null = rasterFromSource(request.bitmap, fit.photoWidth, fit.photoHeight)
  let processed: Raster | null = request.compare
    ? source
    : processPhoto(source, {
        adjustments: request.adjustments,
        beauty: request.beauty,
        reference: request.reference,
        styleMethod: request.styleMethod,
        styleStrength: request.styleStrength,
      })
  if (processed !== source) source = null
  let framed: Raster | null = composeFrame(
    processed,
    fit.borders,
    parseHex(request.borderColor),
    fit.outer,
    parseHex(request.outerColor),
  )
  if (framed !== processed) processed = null
  const fontScale = request.bitmap.width > 0 ? fit.photoWidth / request.bitmap.width : 1
  const fontSize = request.fontSize * fontScale
  await ensureFonts(fontSize)
  await ensureLangFonts(request.langs, fontSize)
  await prepareCaptionRuns(captionLines(request), fontSize, request.textColor)
  const canvas = document.createElement('canvas')
  paintFramed(
    canvas,
    framed,
    { ...request, borders: fit.borders, outerBorders: fit.outer, fontSize },
    1,
  )
  framed = null
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => (value ? resolve(value) : reject(new Error('export'))), mime, 0.92)
  })
  canvas.width = 0
  canvas.height = 0
  return { blob, fit }
}

export async function exportPostcard(request: ExportRequest): Promise<Blob> {
  return (await renderExport(request, 'image/jpeg')).blob
}

export async function exportPostcardAs(
  request: ExportRequest,
  mime: 'image/jpeg' | 'image/png',
): Promise<ExportedPostcard> {
  return renderExport(request, mime)
}

export function paintFramed(
  canvas: HTMLCanvasElement,
  framed: Raster,
  request: Pick<
    ExportRequest,
    | 'borders'
    | 'outerBorders'
    | 'texts'
    | 'poemId'
    | 'langs'
    | 'fontId'
    | 'fontSize'
    | 'textColor'
    | 'side'
    | 'align'
    | 'writing'
    | 'leading'
    | 'showAuthor'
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
  const outer = scale === 1 ? request.outerBorders : scaleBorders(request.outerBorders, scale)
  const band =
    request.side === 'top'
      ? borders.top
      : request.side === 'bottom'
        ? borders.bottom
        : request.side === 'left'
          ? borders.left
          : borders.right
  const box = frameContentBox(
    framed.width,
    framed.height,
    borders,
    outer,
    request.side,
    Math.max(6, Math.round(band * 0.12)),
  )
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
    writing: request.writing,
    leading: request.leading,
  })
}

export function captionLines(
  request: Pick<ExportRequest, 'texts' | 'langs' | 'poemId' | 'showAuthor'>,
): { text: string; lang: string }[] {
  const lines = request.langs
    .filter((lang) => (request.texts[lang] ?? '').trim())
    .map((lang) => ({ text: request.texts[lang].trim(), lang }))
  if (request.showAuthor && request.poemId) {
    const poem = poemById(request.poemId)
    const primary = request.langs.find((lang) => (request.texts[lang] ?? '').trim())
    const credit = poem ? formatAttribution(poem, primary !== 'zh') : ''
    if (credit) lines.push({ text: credit, lang: primary === 'zh' ? 'zh' : 'en' })
  }
  return lines
}
