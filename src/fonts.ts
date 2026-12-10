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
    family:
      '"Noto Serif SC", "Noto Serif Tibetan", "Noto Sans Mongolian", "Noto Naskh Arabic", "Noto Sans Thai", "Noto Sans Devanagari", "Noto Serif Hebrew", "Noto Serif JP", "Noto Sans KR", "Noto Serif", "Songti SC", serif',
  },
  {
    id: 'sans',
    weight: 500,
    family:
      '"Noto Sans SC", "Noto Serif Tibetan", "Noto Sans Mongolian", "Noto Naskh Arabic", "Noto Sans Thai", "Noto Sans Devanagari", "Noto Serif Hebrew", "Noto Sans KR", "Noto Serif JP", "Noto Sans", "WenQuanYi Micro Hei", sans-serif',
  },
  {
    id: 'brush',
    weight: 400,
    family:
      '"Ma Shan Zheng", "Noto Serif SC", "Noto Serif Tibetan", "Noto Sans Mongolian", "Noto Naskh Arabic", "Noto Sans Thai", "Noto Sans Devanagari", "Noto Serif Hebrew", "Noto Serif JP", "Noto Sans KR", cursive',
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

const loaded = new Set<string>()

/** Load a script's font file only after the user turns that language on. */
export async function ensureLangFonts(langs: readonly string[], size: number): Promise<void> {
  const jobs: Promise<unknown>[] = []
  const want = new Set(langs)
  const load = async (key: string, run: () => Promise<unknown>, face: string) => {
    if (loaded.has(key)) {
      await document.fonts.load(face).catch(() => [])
      return
    }
    loaded.add(key)
    await run()
    await document.fonts.load(face).catch(() => [])
  }
  const px = Math.max(12, Math.round(size))
  if ([...want].some((lang) => ['de', 'es', 'it', 'pt', 'fr', 'vi', 'la', 'tr', 'sw', 'ga'].includes(lang))) {
    jobs.push(
      load('latin-ext', () => import('@fontsource/noto-serif/latin-ext-500.css'), `500 ${px}px "Noto Serif"`),
    )
  }
  if (want.has('vi')) {
    jobs.push(
      load('vietnamese', () => import('@fontsource/noto-serif/vietnamese-500.css'), `500 ${px}px "Noto Serif"`),
    )
  }
  if (want.has('ru') || want.has('mn')) {
    jobs.push(load('cyrillic', () => import('@fontsource/noto-serif/cyrillic-500.css'), `500 ${px}px "Noto Serif"`))
  }
  if (want.has('bo')) {
    jobs.push(
      load(
        'tibetan',
        () => import('@fontsource/noto-serif-tibetan/tibetan-400.css'),
        `400 ${px}px "Noto Serif Tibetan"`,
      ),
    )
  }
  if (want.has('mn-mong')) {
    jobs.push(
      load(
        'mongolian',
        () => import('@fontsource/noto-sans-mongolian/mongolian-400.css'),
        `400 ${px}px "Noto Sans Mongolian"`,
      ),
    )
  }
  if (want.has('el')) {
    jobs.push(load('greek', () => import('@fontsource/noto-serif/greek-500.css'), `500 ${px}px "Noto Serif"`))
  }
  if (want.has('he')) {
    jobs.push(
      load('hebrew', () => import('@fontsource/noto-serif-hebrew/hebrew-400.css'), `400 ${px}px "Noto Serif Hebrew"`),
    )
  }
  if (want.has('ar') || want.has('fa')) {
    jobs.push(
      load('arabic', () => import('@fontsource/noto-naskh-arabic/arabic-400.css'), `400 ${px}px "Noto Naskh Arabic"`),
    )
  }
  if (want.has('th')) {
    jobs.push(load('thai', () => import('@fontsource/noto-sans-thai/thai-400.css'), `400 ${px}px "Noto Sans Thai"`))
  }
  if (want.has('hi') || want.has('sa')) {
    jobs.push(
      load(
        'devanagari',
        () => import('@fontsource/noto-sans-devanagari/devanagari-400.css'),
        `400 ${px}px "Noto Sans Devanagari"`,
      ),
    )
  }
  await Promise.all(jobs)
  await document.fonts.ready
}
