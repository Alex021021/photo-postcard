import '@fontsource/noto-sans-sc/chinese-simplified-400.css'
import '@fontsource/noto-sans-sc/chinese-simplified-500.css'
import '@fontsource/noto-serif-sc/chinese-simplified-500.css'
import '@fontsource/noto-serif-sc/chinese-simplified-600.css'
import '@fontsource/noto-serif-jp/japanese-500.css'
import '@fontsource/noto-sans-kr/korean-400.css'
import '@fontsource/noto-serif/latin-500.css'
import '@fontsource/ma-shan-zheng/chinese-simplified-400.css'

export type FontId = 'serif' | 'sans' | 'brush'

export const FONT_CHOICES: { id: FontId; weight: number; family: string }[] = [
  {
    id: 'serif',
    weight: 500,
    family: '"Noto Serif SC", "Noto Serif JP", "Noto Sans KR", "Noto Serif", "Songti SC", serif',
  },
  {
    id: 'sans',
    weight: 500,
    family: '"Noto Sans SC", "Noto Sans KR", "Noto Serif JP", "Noto Sans", "WenQuanYi Micro Hei", sans-serif',
  },
  {
    id: 'brush',
    weight: 400,
    family: '"Ma Shan Zheng", "Noto Serif SC", "Noto Serif JP", "Noto Sans KR", cursive',
  },
]

export function fontChoice(id: FontId): { id: FontId; weight: number; family: string } {
  return FONT_CHOICES.find((item) => item.id === id) ?? FONT_CHOICES[0]
}

export async function ensureFonts(size: number): Promise<void> {
  const px = Math.max(12, Math.round(size))
  const faces = [
    `500 ${px}px "Noto Serif SC"`,
    `600 ${px}px "Noto Serif SC"`,
    `500 ${px}px "Noto Sans SC"`,
    `500 ${px}px "Noto Serif JP"`,
    `400 ${px}px "Noto Sans KR"`,
    `500 ${px}px "Noto Serif"`,
    `400 ${px}px "Ma Shan Zheng"`,
  ]
  await Promise.all(faces.map((face) => document.fonts.load(face).catch(() => [])))
  await document.fonts.ready
}
