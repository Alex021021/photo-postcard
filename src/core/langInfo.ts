import type { PoemLang } from './types'

export const LANG_INFO: readonly { id: PoemLang; zh: string; en: string }[] = [
  { id: 'zh', zh: '中文', en: '中文' },
  { id: 'en', zh: 'English', en: 'English' },
  { id: 'ko', zh: '한국어', en: '한국어' },
  { id: 'ja', zh: '日本語', en: '日本語' },
  { id: 'fr', zh: 'Français', en: 'Français' },
  { id: 'de', zh: '德语', en: 'German' },
  { id: 'es', zh: '西班牙语', en: 'Spanish' },
  { id: 'it', zh: '意大利语', en: 'Italian' },
  { id: 'pt', zh: '葡萄牙语', en: 'Portuguese' },
  { id: 'ru', zh: '俄语', en: 'Russian' },
  { id: 'bo', zh: '藏语', en: 'Tibetan' },
  { id: 'mn-mong', zh: '传统蒙古文', en: 'Mongolian script' },
  { id: 'mn', zh: '蒙古语', en: 'Mongolian' },
  { id: 'ar', zh: '阿拉伯语', en: 'Arabic' },
  { id: 'th', zh: '泰语', en: 'Thai' },
  { id: 'vi', zh: '越南语', en: 'Vietnamese' },
  { id: 'hi', zh: '印地语', en: 'Hindi' },
  { id: 'la', zh: '拉丁语', en: 'Latin' },
  { id: 'sa', zh: '梵语', en: 'Sanskrit' },
  { id: 'tr', zh: '土耳其语', en: 'Turkish' },
  { id: 'fa', zh: '波斯语', en: 'Persian' },
  { id: 'sw', zh: '斯瓦希里语', en: 'Swahili' },
  { id: 'ga', zh: '爱尔兰语', en: 'Irish' },
  { id: 'el', zh: '希腊语', en: 'Greek' },
  { id: 'he', zh: '希伯来语', en: 'Hebrew' },
]

export function langLabel(id: PoemLang, ui: 'zh' | 'en'): string {
  const found = LANG_INFO.find((item) => item.id === id)
  if (!found) return id
  return ui === 'zh' ? found.zh : found.en
}
