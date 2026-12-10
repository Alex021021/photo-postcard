import { layoutCaption, type CaptionLineInput } from '../core/captionLayout'
import { mongolianRunCanvas } from './verticalRun'
import type { ContentBox } from '../core/postcard'
import type { Align, BorderSide, Writing } from '../core/types'

export interface CaptionLine {
  text: string
  lang: string
}

export interface CaptionStyle {
  fontFamily: string
  fontWeight: number
  fontSize: number
  color: string
  align: Align
  side: BorderSide
  writing: Writing
  leading: number
}

export function drawCaption(
  ctx: CanvasRenderingContext2D,
  box: ContentBox,
  lines: CaptionLine[],
  style: CaptionStyle,
): void {
  const visible: CaptionLineInput[] = lines.map((line) => ({ text: line.text.trim(), lang: line.lang })).filter((line) => line.text)
  if (!visible.length) return
  let size = Math.max(10, style.fontSize)
  const min = 11
  let layout = layoutCaption(box, visible, { ...style, fontSize: size })
  while (size > min && !layout.fits) {
    size *= 0.92
    layout = layoutCaption(box, visible, { ...style, fontSize: size })
  }
  ctx.save()
  ctx.fillStyle = style.color
  ctx.textBaseline = 'middle'
  for (const place of layout.placements) {
    ctx.save()
    ctx.translate(place.x, place.y)
    ctx.rotate(place.rotation)
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`
    ctx.textAlign = place.align
    ctx.direction = place.direction ?? 'ltr'
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'
    if (place.run === 'mongolian') {
      const run = mongolianRunCanvas(place.text, size, style.color)
      if (run) {
        ctx.drawImage(run, -run.width / 2, 0)
        ctx.restore()
        continue
      }
    }
    ctx.fillText(place.text, 0, 0)
    ctx.restore()
  }
  ctx.restore()
}
