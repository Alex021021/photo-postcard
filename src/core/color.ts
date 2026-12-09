export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min
  if (value > max) return max
  return value
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1)
}

export function clampByte(value: number): number {
  return clamp(Math.round(value), 0, 255)
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

export function srgbChannelToLinear(channel: number): number {
  const c = clamp01(channel)
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export function linearChannelToSrgb(channel: number): number {
  const c = Math.max(0, channel)
  const clipped = Math.min(1, c)
  return clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * clipped ** (1 / 2.4) - 0.055
}

export interface Lab {
  L: number
  a: number
  b: number
}

const XN = 0.95047
const YN = 1
const ZN = 1.08883
const DELTA = 6 / 29

function labF(t: number): number {
  return t > DELTA ** 3 ? Math.cbrt(t) : t / (3 * DELTA * DELTA) + 4 / 29
}

function labFInv(t: number): number {
  return t > DELTA ? t ** 3 : 3 * DELTA * DELTA * (t - 4 / 29)
}

export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = srgbChannelToLinear(r / 255)
  const G = srgbChannelToLinear(g / 255)
  const B = srgbChannelToLinear(b / 255)
  const x = R * 0.4124564 + G * 0.3575761 + B * 0.1804375
  const y = R * 0.2126729 + G * 0.7151522 + B * 0.072175
  const z = R * 0.0193339 + G * 0.119192 + B * 0.9503041
  const fx = labF(x / XN)
  const fy = labF(y / YN)
  const fz = labF(z / ZN)
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) }
}

export function labToRgb(L: number, a: number, b: number): [number, number, number] {
  const fy = (clamp(L, 0, 100) + 16) / 116
  const fx = fy + clamp(a, -128, 127) / 500
  const fz = fy - clamp(b, -128, 127) / 200
  const x = XN * labFInv(fx)
  const y = YN * labFInv(fy)
  const z = ZN * labFInv(fz)
  const R = linearChannelToSrgb(3.2404542 * x - 1.5371385 * y - 0.4985314 * z)
  const G = linearChannelToSrgb(-0.969266 * x + 1.8760108 * y + 0.041556 * z)
  const B = linearChannelToSrgb(0.0556434 * x - 0.2040259 * y + 1.0572252 * z)
  return [clampByte(R * 255), clampByte(G * 255), clampByte(B * 255)]
}

export function parseHex(hex: string): [number, number, number] {
  const raw = hex.trim().replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [255, 255, 255]
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ]
}

export function lumaByte(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
