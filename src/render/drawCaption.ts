import { cjkRatio, type ContentBox } from '../core/postcard'
import type { Align, BorderSide } from '../core/types'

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
}

export function drawCaption(
  ctx: CanvasRenderingContext2D,
  box: ContentBox,
  lines: CaptionLine[],
  style: CaptionStyle,
): void {
  const visible = lines.map((line) => ({ ...line, text: line.text.trim() })).filter((line) => line.text)
  if (!visible.length) return
  const horizontal = style.side === 'top' || style.side === 'bottom'
  let size = Math.max(10, style.fontSize)
  const min = 11
  while (size > min && !fits(ctx, box, visible, style, size, horizontal)) size *= 0.92
  ctx.save()
  ctx.fillStyle = style.color
  ctx.textBaseline = 'middle'
  if (horizontal) paintHorizontal(ctx, box, visible, style, size)
  else paintSide(ctx, box, visible, style, size)
  ctx.restore()
}

function fits(
  ctx: CanvasRenderingContext2D,
  box: ContentBox,
  lines: CaptionLine[],
  style: CaptionStyle,
  size: number,
  horizontal: boolean,
): boolean {
  if (horizontal) {
    const lineHeight = size * 1.36
    if (lines.length * lineHeight > box.height + 1) return false
    return lines.every((line) => measure(ctx, line.text, size, style) <= box.width + 1)
  }
  const colW = size * 1.4
  if (lines.length * colW > box.width + 1) return false
  return lines.every((line) => {
    if (cjkRatio(line.text) >= 0.45) return Array.from(line.text).length * size * 1.12 <= box.height + 1
    return measure(ctx, line.text, size, style) <= box.height + 1
  })
}

function measure(ctx: CanvasRenderingContext2D, text: string, size: number, style: CaptionStyle): number {
  ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`
  setSpacing(ctx, cjkRatio(text) >= 0.5 ? size * 0.08 : 0)
  return ctx.measureText(text).width
}

function paintHorizontal(
  ctx: CanvasRenderingContext2D,
  box: ContentBox,
  lines: CaptionLine[],
  style: CaptionStyle,
  size: number,
): void {
  ctx.textAlign = style.align === 'start' ? 'left' : style.align === 'end' ? 'right' : 'center'
  const x = style.align === 'start' ? box.x : style.align === 'end' ? box.x + box.width : box.x + box.width / 2
  const lineHeight = size * 1.36
  const block = lines.length * lineHeight
  let y = box.y + (box.height - block) / 2 + lineHeight / 2
  for (const line of lines) {
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`
    setSpacing(ctx, cjkRatio(line.text) >= 0.5 ? size * 0.08 : 0)
    ctx.fillText(line.text, x, y)
    y += lineHeight
  }
}

function paintSide(
  ctx: CanvasRenderingContext2D,
  box: ContentBox,
  lines: CaptionLine[],
  style: CaptionStyle,
  size: number,
): void {
  const colW = size * 1.4
  const totalW = lines.length * colW
  let x = box.x + (box.width - totalW) / 2 + colW / 2
  for (const line of lines) {
    ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`
    setSpacing(ctx, 0)
    if (cjkRatio(line.text) >= 0.45) {
      const chars = Array.from(line.text)
      const step = size * 1.12
      const total = chars.length * step
      let y =
        style.align === 'start'
          ? box.y + step / 2
          : style.align === 'end'
            ? box.y + box.height - total + step / 2
            : box.y + (box.height - total) / 2 + step / 2
      ctx.textAlign = 'center'
      for (const ch of chars) {
        ctx.fillText(ch, x, y)
        y += step
      }
    } else {
      const textW = measure(ctx, line.text, size, style)
      const pivot =
        style.align === 'start'
          ? box.y + textW / 2
          : style.align === 'end'
            ? box.y + box.height - textW / 2
            : box.y + box.height / 2
      ctx.save()
      ctx.translate(x, pivot)
      ctx.rotate(style.side === 'left' ? -Math.PI / 2 : Math.PI / 2)
      ctx.textAlign = 'center'
      ctx.fillText(line.text, 0, 0)
      ctx.restore()
    }
    x += colW
  }
}

function setSpacing(ctx: CanvasRenderingContext2D, px: number): void {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`
}
