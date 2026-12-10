export type PoemLang =
  | 'zh'
  | 'en'
  | 'ko'
  | 'ja'
  | 'fr'
  | 'de'
  | 'es'
  | 'ru'
  | 'bo'
  | 'mn-mong'
  | 'mn'
  | 'it'
  | 'pt'
  | 'ar'
  | 'th'
  | 'vi'
  | 'hi'
  | 'la'
  | 'sa'
  | 'tr'
  | 'fa'
  | 'sw'
  | 'ga'
  | 'el'
  | 'he'
export type Writing = 'horizontal' | 'vertical'
export const POEM_LANGS: readonly PoemLang[] = [
  'zh',
  'en',
  'ko',
  'ja',
  'fr',
  'de',
  'es',
  'ru',
  'bo',
  'mn-mong',
  'mn',
  'it',
  'pt',
  'ar',
  'th',
  'vi',
  'hi',
  'la',
  'sa',
  'tr',
  'fa',
  'sw',
  'ga',
  'el',
  'he',
]

export interface Raster {
  width: number
  height: number
  data: Uint8ClampedArray
}

export interface Adjustments {
  exposure: number
  contrast: number
  saturation: number
  warmth: number
  tint: number
  highlights: number
  shadows: number
  sharpness: number
  vignette: number
}

export type StyleMethod = 'lab-stats' | 'histogram'

export interface Borders {
  top: number
  right: number
  bottom: number
  left: number
}

export type BorderSide = 'top' | 'right' | 'bottom' | 'left'
export type Align = 'start' | 'center' | 'end'

export const IDENTITY_ADJUSTMENTS: Adjustments = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  tint: 0,
  highlights: 0,
  shadows: 0,
  sharpness: 0,
  vignette: 0,
}

export const ADJUSTMENT_RANGES: Record<keyof Adjustments, readonly [number, number]> = {
  exposure: [-100, 100],
  contrast: [-100, 100],
  saturation: [-100, 100],
  warmth: [-100, 100],
  tint: [-100, 100],
  highlights: [-100, 100],
  shadows: [-100, 100],
  sharpness: [0, 100],
  vignette: [0, 100],
}

export const ADJUSTMENT_KEYS = Object.keys(IDENTITY_ADJUSTMENTS) as (keyof Adjustments)[]
