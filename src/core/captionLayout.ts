import type { Align, BorderSide, Borders, Writing } from './types'

/** Vertical presentation forms so 。，「」 and friends sit correctly in a column. */
const VERTICAL_PUNCT: Record<string, string> = {
  '，': '︐',
  ',': '︐',
  '。': '︒',
  '.': '︒',
  '、': '︑',
  '！': '︕',
  '!': '︕',
  '？': '︖',
  '?': '︖',
  '：': '︓',
  ':': '︓',
  '；': '︔',
  ';': '︔',
  '…': '︙',
  '—': '︱',
  '–': '︱',
  '（': '︵',
  '）': '︶',
  '(': '︵',
  ')': '︶',
  '「': '﹁',
  '」': '﹂',
  '『': '﹃',
  '』': '﹄',
  '《': '︽',
  '》': '︾',
  '“': '﹃',
  '”': '﹄',
  '‘': '﹁',
  '’': '﹂',
  '"': '﹄',
  "'": '﹂',
}

export function verticalGlyph(ch: string): string {
  return VERTICAL_PUNCT[ch] ?? ch
}

function isHangul(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return code >= 0xac00 && code <= 0xd7af
}

function isHanOrKana(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return (
    (code >= 0x3040 && code <= 0x30ff) ||
    (code >= 0x3400 && code <= 0x9fff) ||
    (code >= 0xf900 && code <= 0xfaff)
  )
}

function isLatinLetter(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a) || (code >= 0xc0 && code <= 0x24f)
}

/**
 * CJK columns stay upright. Korean and Latin (including French) rotate as a line,
 * which is the readable fallback when the script has no vertical tradition here.
 */
export type VerticalBehavior = 'stack-rtl' | 'native-ltr' | 'rotate'

function isMongolianLetter(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return code >= 0x1800 && code <= 0x18af
}

function isArabicLetter(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return (code >= 0x0600 && code <= 0x06ff) || (code >= 0x0750 && code <= 0x077f) || (code >= 0x08a0 && code <= 0x08ff)
}

/**
 * Traditional Mongolian is already vertical, top to bottom, columns left to right.
 * CJK stacks in right-to-left columns. Arabic and other scripts rotate as one line.
 */
export function verticalBehavior(lang: string, text: string): VerticalBehavior {
  if (lang === 'mn-mong' || [...text].some(isMongolianLetter)) return 'native-ltr'
  if (lang === 'zh' || lang === 'ja') return 'stack-rtl'
  if (lang) return 'rotate'
  if ([...text].some(isHanOrKana) && verticalScript(text) === 'stack') return 'stack-rtl'
  return 'rotate'
}

function isHebrewLetter(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0
  return code >= 0x0590 && code <= 0x05ff
}

export function isRtlLang(lang: string, text: string): boolean {
  if (lang === 'ar' || lang === 'fa' || lang === 'he') return true
  return [...text].some((ch) => isArabicLetter(ch) || isHebrewLetter(ch))
}

export function verticalScript(text: string): 'stack' | 'rotate' {
  let hangul = 0
  let han = 0
  let latin = 0
  for (const ch of text) {
    if (isHangul(ch)) hangul++
    else if (isHanOrKana(ch)) han++
    else if (isLatinLetter(ch)) latin++
  }
  if (hangul + han + latin === 0) return 'stack'
  if (hangul > han && hangul >= latin) return 'rotate'
  if (latin > han) return 'rotate'
  return 'stack'
}

export interface CaptionBox {
  x: number
  y: number
  width: number
  height: number
}

export interface CaptionLineInput {
  text: string
  lang: string
}

export interface CaptionLayoutStyle {
  fontSize: number
  align: Align
  writing: Writing
  /** Multiplier on the font size. 1.36 is the horizontal default. */
  leading: number
  side: BorderSide
}

export interface GlyphPlacement {
  text: string
  x: number
  y: number
  rotation: number
  align: CanvasTextAlign
  direction?: 'ltr' | 'rtl'
  /** Whole-line vertical run. Traditional Mongolian is shaped by the font, not split into letters. */
  run?: 'mongolian'
}

export interface CaptionLayout {
  placements: GlyphPlacement[]
  fits: boolean
}

export function layoutCaption(box: CaptionBox, lines: CaptionLineInput[], style: CaptionLayoutStyle): CaptionLayout {
  const visible: CaptionLineInput[] = []
  for (const line of lines) {
    for (const part of line.text.split(/\r?\n/)) {
      const text = part.trim()
      if (text) visible.push({ ...line, text })
    }
  }
  if (!visible.length) return { placements: [], fits: true }
  const size = Math.max(1, style.fontSize)
  const leading = style.leading > 0 ? style.leading : 1
  if (style.writing === 'horizontal') return layoutHorizontal(box, visible, style.align, size, leading)
  return layoutVertical(box, visible, style, size, leading)
}

function layoutHorizontal(
  box: CaptionBox,
  lines: CaptionLineInput[],
  align: Align,
  size: number,
  leading: number,
): CaptionLayout {
  const lineHeight = size * leading
  const block = lines.length * lineHeight
  const anchor = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center'
  const x = align === 'start' ? box.x : align === 'end' ? box.x + box.width : box.x + box.width / 2
  let y = box.y + (box.height - block) / 2 + lineHeight / 2
  const placements: GlyphPlacement[] = []
  let fits = block <= box.height + 1
  for (const line of lines) {
    const width = estimateWidth(line.text, size)
    if (width > box.width + 1) fits = false
    const rtl = isRtlLang(line.lang, line.text)
    const lineAlign: CanvasTextAlign = rtl ? (align === 'start' ? 'right' : align === 'end' ? 'left' : 'center') : anchor
    const lineX = rtl
      ? align === 'start'
        ? box.x + box.width
        : align === 'end'
          ? box.x
          : x
      : x
    placements.push({ text: line.text, x: lineX, y, rotation: 0, align: lineAlign, direction: rtl ? 'rtl' : 'ltr' })
    y += lineHeight
  }
  return { placements, fits }
}

function layoutVertical(
  box: CaptionBox,
  lines: CaptionLineInput[],
  style: CaptionLayoutStyle,
  size: number,
  leading: number,
): CaptionLayout {
  const colW = size * Math.max(leading, 1.05)
  const totalW = lines.length * colW
  const order = lines.every((line) => verticalBehavior(line.lang, line.text) === 'native-ltr') ? 'ltr' : 'rtl'
  const placements: GlyphPlacement[] = []
  let fits = totalW <= box.width + 1
  lines.forEach((line, index) => {
    const x = columnCenter(box, colW, lines.length, index, order)
    const behavior = verticalBehavior(line.lang, line.text)
    if (behavior === 'native-ltr') {
      const length = Math.max(size, estimateWidth(line.text, size))
      if (length > box.height + 1) fits = false
      const top =
        style.align === 'start'
          ? box.y
          : style.align === 'end'
            ? box.y + box.height - length
            : box.y + (box.height - length) / 2
      placements.push({ text: line.text, x, y: top, rotation: 0, align: 'center', run: 'mongolian' })
      return
    }
    if (behavior === 'rotate') {
      const length = estimateWidth(line.text, size)
      if (length > box.height + 1) fits = false
      const pivot =
        style.align === 'start'
          ? box.y + length / 2
          : style.align === 'end'
            ? box.y + box.height - length / 2
            : box.y + box.height / 2
      const rotation = style.side === 'left' || style.side === 'top' ? -Math.PI / 2 : Math.PI / 2
      placements.push({ text: line.text, x, y: pivot, rotation, align: 'center' })
      return
    }
    const chars = Array.from(line.text).map(verticalGlyph)
    const step = size * leading
    const total = chars.length * step
    if (total > box.height + 1) fits = false
    let y =
      style.align === 'start'
        ? box.y + step / 2
        : style.align === 'end'
          ? box.y + box.height - total + step / 2
          : box.y + (box.height - total) / 2 + step / 2
    for (const ch of chars) {
      placements.push({ text: ch, x, y, rotation: 0, align: 'center' })
      y += step
    }
  })
  return { placements, fits }
}

/** Rough advance width so the drawer can shrink type before measuring a font. */
export function estimateWidth(text: string, size: number): number {
  let width = 0
  for (const ch of text) {
    if (ch.trim() === '') width += size * 0.33
    else if (isHanOrKana(ch) || isHangul(ch)) width += size
    else width += size * 0.55
  }
  return width
}

function columnCenter(box: CaptionBox, colW: number, count: number, index: number, order: 'ltr' | 'rtl'): number {
  const totalW = count * colW
  if (order === 'ltr') return box.x + (box.width - totalW) / 2 + colW / 2 + index * colW
  const rightEdge = box.x + (box.width + totalW) / 2 - colW / 2
  return rightEdge - index * colW
}

/**
 * A vertical caption needs a wide side margin. Other sides stay a thin frame.
 * Used only before the user has edited the border by hand.
 */
export function widenForVertical(
  _borders: Borders,
  side: BorderSide,
  photoWidth: number,
  photoHeight: number,
): Borders {
  const short = Math.max(1, Math.min(photoWidth, photoHeight))
  const wide = Math.round(short * 0.22)
  const thin = Math.round(short * 0.045)
  return {
    top: side === 'top' ? wide : thin,
    right: side === 'right' ? wide : thin,
    bottom: side === 'bottom' ? wide : thin,
    left: side === 'left' ? wide : thin,
  }
}
