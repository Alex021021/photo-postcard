/** Postcard inks and papers. The same set is offered for the inner border, the outer border, and the type. */
export interface Swatch {
  id: string
  hex: string
  zh: string
  en: string
}

export const POSTCARD_SWATCHES: readonly Swatch[] = [
  { id: 'white', hex: '#ffffff', zh: '白', en: 'White' },
  { id: 'ivory', hex: '#f7f3e8', zh: '象牙', en: 'Ivory' },
  { id: 'cream', hex: '#f6f1e7', zh: '奶油', en: 'Cream' },
  { id: 'paper', hex: '#f3e6d0', zh: '暖纸', en: 'Warm paper' },
  { id: 'blush', hex: '#e7cfc8', zh: '浅粉', en: 'Blush' },
  { id: 'mist', hex: '#e4ebe6', zh: '薄雾', en: 'Mist' },
  { id: 'kraft-light', hex: '#d7c4a3', zh: '浅牛皮', en: 'Light kraft' },
  { id: 'kraft', hex: '#b08a60', zh: '牛皮', en: 'Kraft' },
  { id: 'mustard', hex: '#b8924a', zh: '芥末', en: 'Mustard' },
  { id: 'terracotta', hex: '#9a4a30', zh: '赤陶', en: 'Terracotta' },
  { id: 'dusty-rose', hex: '#c98b78', zh: '灰玫瑰', en: 'Dusty rose' },
  { id: 'cinnabar', hex: '#a33b32', zh: '朱红', en: 'Cinnabar' },
  { id: 'burgundy', hex: '#6e2b3a', zh: '酒红', en: 'Burgundy' },
  { id: 'lavender', hex: '#8e84a3', zh: '薰衣草', en: 'Lavender' },
  { id: 'sage', hex: '#7d8b6a', zh: '鼠尾草', en: 'Sage' },
  { id: 'olive', hex: '#4e5a32', zh: '橄榄', en: 'Olive' },
  { id: 'forest', hex: '#1f3d32', zh: '森绿', en: 'Forest' },
  { id: 'slate', hex: '#4d6274', zh: '石板蓝', en: 'Slate blue' },
  { id: 'navy', hex: '#243044', zh: '海军蓝', en: 'Navy' },
  { id: 'sepia', hex: '#6b4423', zh: '棕褐', en: 'Sepia' },
  { id: 'charcoal', hex: '#241c17', zh: '炭黑', en: 'Charcoal' },
  { id: 'ink', hex: '#1c1916', zh: '墨', en: 'Ink' },
]

export const INK_DARK = '#241c17'
export const INK_LIGHT = '#f7f3e8'

export function normalizeHex(value: string): string {
  const raw = value.trim().toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(raw)) return raw
  if (/^#[0-9a-f]{3}$/.test(raw)) return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`
  return '#ffffff'
}

function channel(hex: string, index: number): number {
  const value = Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex: string): number {
  const normalized = normalizeHex(hex)
  return 0.2126 * channel(normalized, 0) + 0.7152 * channel(normalized, 1) + 0.0722 * channel(normalized, 2)
}

/** WCAG contrast ratio. 1 means the two colors are the same. */
export function contrastRatio(background: string, foreground: string): number {
  const lighter = Math.max(relativeLuminance(background), relativeLuminance(foreground))
  const darker = Math.min(relativeLuminance(background), relativeLuminance(foreground))
  return (lighter + 0.05) / (darker + 0.05)
}

/** Charcoal or ivory, whichever reads more clearly on this paper. */
export function readableInk(background: string): string {
  const dark = contrastRatio(background, INK_DARK)
  const light = contrastRatio(background, INK_LIGHT)
  return dark >= light ? INK_DARK : INK_LIGHT
}

/**
 * Keep the chosen type color when it already clears the inner border.
 * Otherwise switch to the readable ink. Words sit on the inner border, not the outer one.
 */
export function ensureLegible(background: string, text: string, minimum = 3): string {
  if (contrastRatio(background, text) >= minimum) return normalizeHex(text)
  return readableInk(background)
}
