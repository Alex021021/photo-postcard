const cache = new Map<string, HTMLCanvasElement>()

/**
 * Noto Sans Mongolian stores the vertical column on its side. Rotating that
 * drawing a quarter turn stands the column up, and stays on the same canvas
 * so the postcard export is not tainted.
 */
export function mongolianRunCanvas(text: string, size: number, color: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null
  const key = `${size}|${color}|${text}`
  const cached = cache.get(key)
  if (cached) return cached
  const probe = document.createElement('canvas').getContext('2d')
  if (!probe) return null
  const font = `${size}px "Noto Sans Mongolian", sans-serif`
  probe.font = font
  const length = Math.max(size, Math.ceil(probe.measureText(text).width))
  const column = Math.max(size, Math.ceil(size * 1.35))
  const canvas = document.createElement('canvas')
  canvas.width = column
  canvas.height = length + 4
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.font = font
  ctx.fillStyle = color
  ctx.translate(column, 0)
  ctx.rotate(Math.PI / 2)
  ctx.textBaseline = 'top'
  ctx.fillText(text, 0, -column)
  cache.set(key, canvas)
  return canvas
}

export async function prepareCaptionRuns(
  lines: { text: string; lang: string }[],
  size: number,
  color: string,
): Promise<void> {
  if (typeof document === 'undefined') return
  const needs = lines.some((line) => line.lang === 'mn-mong' && line.text.trim())
  if (!needs) return
  await document.fonts.load(`${Math.max(12, Math.round(size))}px "Noto Sans Mongolian"`).catch(() => [])
  for (const line of lines) {
    if (line.lang === 'mn-mong' && line.text.trim()) mongolianRunCanvas(line.text.trim(), size, color)
  }
}
