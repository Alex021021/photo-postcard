import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  AiError,
  analyzeReferenceStyle,
  modelAcceptsImage,
  suggestCaption,
  type StyleAnalysis,
  type SuggestResult,
} from './core/ai'
import { widenForVertical } from './core/captionLayout'
import { IDENTITY_ADJUSTMENTS, type Adjustments, type Align, type BorderSide, type Borders, type PoemLang, type Raster, type StyleMethod, type Writing } from './core/types'
import { matchingPreset, presetById } from './core/presets'
import { equalizeBorders, normalizeBorders } from './core/postcard'
import {
  CUSTOM_CAPTION_KEY,
  parseCustomCaptions,
  preferredCustomLang,
  rememberCaption,
  serializeCustomCaptions,
  type CustomCaption,
} from './core/customCaption'
import { ensureLegible, normalizeHex } from './core/palette'
import { emptyLines, linesOfPoem, matchPoemLine, normalizePoemKey, poemById, POEMS } from './core/poems'
import {
  browserTranslationCache,
  captionSource,
  TranslateError,
  translateCaption as translateCaptionCore,
  type TranslateOrigin,
  type TranslateResult,
} from './core/translate'
import { copy, formatCopy, type Copy, type UiLang } from './i18n'
import type { FontId } from './fonts'
import { publicUrl } from './publicUrl'
import { exportPostcardAs } from './render/exportPostcard'
import { bitmapFromFile, bitmapFromUrl, fitSize, jpegDataUrl, rasterFromSource, type LoadedBitmap } from './render/images'
import { currentClientEnv, savePlan, shareOrOpen, triggerDownload } from './render/saveImage'

const STORAGE_KEY = 'photo-postcard-settings-v1'
const translationCache = browserTranslationCache()
const START_POEM = poemById('xing-yuan') ?? POEMS[0]

export interface EditorApi {
  lang: UiLang
  c: Copy
  bitmap: ImageBitmap | null
  photoName: string
  preview: Raster | null
  photoScale: number
  photoWidth: number
  photoHeight: number
  reference: Raster | null
  referenceName: string
  adjustments: Adjustments
  styleMethod: StyleMethod
  styleStrength: number
  beautyOn: boolean
  beautyAmount: number
  borders: Borders
  linked: boolean
  borderColor: string
  outerBorders: Borders
  outerColor: string
  inkAdjusted: boolean
  texts: Record<PoemLang, string>
  poemId: string | null
  customCaption: boolean
  customLang: PoemLang
  recentCaptions: CustomCaption[]
  langs: PoemLang[]
  fontId: FontId
  fontSize: number
  textColor: string
  side: BorderSide
  align: Align
  writing: Writing
  leading: number
  showAuthor: boolean
  compare: boolean
  settingsOpen: boolean
  apiKey: string
  showKey: boolean
  visionModel: string
  visionFallbacks: string
  poemModel: string
  poemFallbacks: string
  loadError: string
  resolutionNote: string
  saveSheet: SaveSheetState | null
  styleMessage: string
  poemMessage: string
  translateMessage: string
  origins: Partial<Record<PoemLang, TranslateOrigin | 'source' | 'unsupported' | 'error'>>
  literary: boolean
  exporting: boolean
  aiJob: { kind: 'poem' | 'style' | 'translate'; phase: 'see' | 'write' | 'grade' | 'translate'; started: number } | null
  now: number
  activePreset: string
  setLang: (lang: UiLang) => void
  loadFile: (file: File, target?: 'photo' | 'reference') => Promise<void>
  loadSample: (kind: 'landscape' | 'golden' | 'portrait', target?: 'photo' | 'reference') => Promise<void>
  setAdjustment: (key: keyof Adjustments, value: number) => void
  applyPreset: (id: string) => void
  resetAdjustments: () => void
  setCompare: (value: boolean) => void
  setStyleMethod: (method: StyleMethod) => void
  setStyleStrength: (value: number) => void
  clearReference: () => void
  setBeautyOn: (value: boolean) => void
  setBeautyAmount: (value: number) => void
  setBorder: (side: BorderSide, value: number) => void
  setLinked: (value: boolean) => void
  setBorderColor: (value: string) => void
  setOuterWidth: (value: number) => void
  setOuterColor: (value: string) => void
  startCustomCaption: () => void
  rememberCustomCaption: () => void
  useRecentCaption: (caption: CustomCaption) => void
  setText: (lang: PoemLang, value: string) => void
  selectPoem: (id: string) => void
  toggleLang: (lang: PoemLang) => void
  setFontId: (id: FontId) => void
  setFontSize: (value: number) => void
  setTextColor: (value: string) => void
  setSide: (side: BorderSide) => void
  setAlign: (align: Align) => void
  setWriting: (writing: Writing) => void
  setLeading: (value: number) => void
  setShowAuthor: (value: boolean) => void
  clearWords: () => void
  setLiterary: (value: boolean) => void
  translateSelected: () => Promise<void>
  suggestPoem: () => Promise<void>
  readStyle: () => Promise<void>
  cancelAi: () => void
  exportImage: (type: 'jpeg' | 'png') => Promise<void>
  closeSaveSheet: () => void
  shareSave: () => Promise<void>
  setSettingsOpen: (value: boolean) => void
  setApiKey: (value: string) => void
  setShowKey: (value: boolean) => void
  setVisionModel: (value: string) => void
  setVisionFallbacks: (value: string) => void
  setPoemModel: (value: string) => void
  setPoemFallbacks: (value: string) => void
}

const EditorContext = createContext<EditorApi | null>(null)

export interface SaveSheetState {
  url: string
  filename: string
  mode: 'ios' | 'android'
}

interface Stored {
  lang?: UiLang
  apiKey?: string
  visionModel?: string
  visionFallbacks?: string
  poemModel?: string
  poemFallbacks?: string
  literary?: boolean
}

function loadStored(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Stored) : {}
  } catch {
    return {}
  }
}

function linesOf(value: string): string[] {
  return value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean)
}

function aiText(error: unknown, c: Copy): string {
  if (!(error instanceof AiError) || error.code === 'cancelled') return ''
  if (error.code === 'missing-key') return c.missingKey
  if (error.code === 'bad-key') return c.badKey
  if (error.code === 'rate-limit') return c.rateLimit
  if (error.code === 'timeout') return c.timeout
  if (error.code === 'network') return c.network
  return `${c.aiFailed} ${error.message}`.trim()
}

export function EditorProvider({ children }: { children: ReactNode }) {
  const stored = useState(loadStored)[0]
  const [lang, setLangState] = useState<UiLang>(stored.lang === 'en' ? 'en' : 'zh')
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null)
  const [photoName, setPhotoName] = useState('')
  const [preview, setPreview] = useState<Raster | null>(null)
  const [photoScale, setPhotoScale] = useState(1)
  const [photoWidth, setPhotoWidth] = useState(0)
  const [photoHeight, setPhotoHeight] = useState(0)
  const [reference, setReference] = useState<Raster | null>(null)
  const [referenceName, setReferenceName] = useState('')
  const [adjustments, setAdjustments] = useState<Adjustments>({ ...IDENTITY_ADJUSTMENTS })
  const [styleMethod, setStyleMethod] = useState<StyleMethod>('lab-stats')
  const [styleStrength, setStyleStrength] = useState(70)
  const [beautyOn, setBeautyOn] = useState(false)
  const [beautyAmount, setBeautyAmount] = useState(35)
  const [borders, setBorders] = useState<Borders>({ top: 72, right: 72, bottom: 200, left: 72 })
  const [linked, setLinkedState] = useState(false)
  const [borderColor, setBorderColorState] = useState('#ffffff')
  const [outerWidth, setOuterWidth] = useState(48)
  const [outerColor, setOuterColor] = useState('#a67c52')
  const [inkAdjusted, setInkAdjusted] = useState(false)
  const [customCaption, setCustomCaption] = useState(false)
  const [recentCaptions, setRecentCaptions] = useState<CustomCaption[]>(() => {
    try {
      return parseCustomCaptions(localStorage.getItem(CUSTOM_CAPTION_KEY))
    } catch {
      return []
    }
  })
  const [texts, setTexts] = useState<Record<PoemLang, string>>({ ...linesOfPoem(START_POEM) })
  const [poemId, setPoemId] = useState<string | null>(START_POEM.id)
  const [langs, setLangs] = useState<PoemLang[]>(['zh', 'en'])
  const [fontId, setFontId] = useState<FontId>('serif')
  const [fontSize, setFontSizeState] = useState(64)
  const [textColor, setTextColorState] = useState('#241c17')
  const [side, setSide] = useState<BorderSide>('bottom')
  const [align, setAlign] = useState<Align>('center')
  const [writing, setWritingState] = useState<Writing>('horizontal')
  const [leading, setLeading] = useState(1.36)
  const [showAuthor, setShowAuthor] = useState(true)
  const [compare, setCompare] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [apiKey, setApiKey] = useState(stored.apiKey ?? '')
  const [showKey, setShowKey] = useState(false)
  const [visionModel, setVisionModel] = useState(stored.visionModel || 'meta/muse-ember-1.1:free')
  const [visionFallbacks, setVisionFallbacks] = useState(
    stored.visionFallbacks ?? 'nvidia/nemotron-3.5-super-vl:free\nparticle-ai/particle-1:free',
  )
  const [poemModel, setPoemModel] = useState(stored.poemModel || 'nvidia/nemotron-3-ultra-550b-a55b:free')
  const [poemFallbacks, setPoemFallbacks] = useState(
    stored.poemFallbacks ?? 'meta/muse-ember-1.1:free\nnvidia/nemotron-3.5-lightning:free',
  )
  const [loadError, setLoadError] = useState('')
  const [scaledTo, setScaledTo] = useState<{ w: number; h: number } | null>(null)
  const [saveSheet, setSaveSheet] = useState<SaveSheetState | null>(null)
  const saveBlob = useRef<Blob | null>(null)
  const [styleMessage, setStyleMessage] = useState('')
  const [poemMessage, setPoemMessage] = useState('')
  const [translateMessage, setTranslateMessage] = useState('')
  const [origins, setOrigins] = useState<EditorApi['origins']>({})
  const [literary, setLiterary] = useState(Boolean(stored.literary))
  const [exporting, setExporting] = useState(false)
  const [aiJob, setAiJob] = useState<EditorApi['aiJob']>(null)
  const [now, setNow] = useState(() => Date.now())
  const frameTouched = useRef(false)
  const fontTouched = useRef(false)
  const jobSeq = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const langRef = useRef(lang)
  langRef.current = lang

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ lang, apiKey, visionModel, visionFallbacks, poemModel, poemFallbacks, literary }),
    )
  }, [lang, apiKey, visionModel, visionFallbacks, poemModel, poemFallbacks, literary])

  useEffect(() => {
    if (!aiJob) return
    const id = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [aiJob])

  const c = copy[lang]
  const activePreset = useMemo(() => matchingPreset(adjustments), [adjustments])

  function adoptPhoto(loaded: LoadedBitmap, name: string) {
    const next = loaded.bitmap
    setBitmap((prev) => {
      prev?.close()
      return next
    })
    setPhotoName(name)
    setPhotoWidth(next.width)
    setPhotoHeight(next.height)
    const reduced = loaded.originalWidth * loaded.originalHeight > next.width * next.height * 1.02
    setScaledTo(reduced ? { w: next.width, h: next.height } : null)
    const fit = fitSize(next.width, next.height, 1200)
    setPreview(rasterFromSource(next, fit.width, fit.height))
    setPhotoScale(fit.width / next.width)
    setLoadError('')
    if (!frameTouched.current) {
      const short = Math.min(next.width, next.height)
      if (writing === 'vertical') {
        const nextSide: BorderSide = side === 'top' || side === 'bottom' ? 'right' : side
        setSide(nextSide)
        setBorders(widenForVertical({ top: 0, right: 0, bottom: 0, left: 0 }, nextSide, next.width, next.height))
      } else {
        const margin = Math.round(short * 0.05)
        setBorders({
          top: margin,
          left: margin,
          right: margin,
          bottom: Math.round(short * 0.16),
        })
      }
    }
    if (!fontTouched.current) setFontSizeState(Math.round(Math.min(next.width, next.height) * 0.042))
  }

  function adoptReference(next: ImageBitmap, name: string) {
    const fit = fitSize(next.width, next.height, 800)
    setReference(rasterFromSource(next, fit.width, fit.height))
    setReferenceName(name)
    next.close()
    setLoadError('')
  }

  async function loadFile(file: File, target: 'photo' | 'reference' = 'photo') {
    try {
      const loaded = await bitmapFromFile(file)
      if (target === 'reference') adoptReference(loaded.bitmap, file.name)
      else adoptPhoto(loaded, file.name)
    } catch {
      setLoadError(copy[langRef.current].loadFailed)
    }
  }

  async function loadSample(kind: 'landscape' | 'golden' | 'portrait', target: 'photo' | 'reference' = 'photo') {
    try {
      const loaded = await bitmapFromUrl(publicUrl(`samples/${kind}.jpg`))
      if (target === 'reference') adoptReference(loaded.bitmap, `${kind}.jpg`)
      else adoptPhoto(loaded, `${kind}.jpg`)
    } catch {
      setLoadError(copy[langRef.current].loadFailed)
    }
  }

  function setAdjustment(key: keyof Adjustments, value: number) {
    setAdjustments((prev) => ({ ...prev, [key]: value }))
  }

  function applyPreset(id: string) {
    const preset = presetById(id)
    if (preset) setAdjustments(preset)
  }

  function setWriting(value: Writing) {
    setWritingState(value)
    if (value !== 'vertical' || photoWidth <= 0) return
    const nextSide: BorderSide = side === 'top' || side === 'bottom' ? 'right' : side
    setSide(nextSide)
    if (!frameTouched.current) setBorders(widenForVertical(borders, nextSide, photoWidth, photoHeight))
  }

  function setBorder(edge: BorderSide, value: number) {
    frameTouched.current = true
    const next = normalizeBorders({ top: value, right: value, bottom: value, left: value })[edge]
    setBorders((prev) => (linked ? equalizeBorders(next) : normalizeBorders({ ...prev, [edge]: next })))
  }

  function setLinked(value: boolean) {
    frameTouched.current = true
    setLinkedState(value)
    if (value) setBorders((prev) => equalizeBorders(prev.top))
  }

  function setBorderColor(value: string) {
    setBorderColorState(value)
    const next = ensureLegible(value, textColor)
    setInkAdjusted(next.toLowerCase() !== textColor.toLowerCase())
    setTextColorState(next)
  }

  function setTextColor(value: string) {
    const next = ensureLegible(borderColor, value)
    setTextColorState(next)
    setInkAdjusted(next !== normalizeHex(value))
  }

  const customLang = preferredCustomLang(langs, lang)

  function storeRecent(list: CustomCaption[]) {
    setRecentCaptions(list)
    try {
      localStorage.setItem(CUSTOM_CAPTION_KEY, serializeCustomCaptions(list))
    } catch {
      // The phone is out of room. The line still stays on the card.
    }
  }

  function rememberCustomCaption() {
    const text = texts[customLang] ?? ''
    storeRecent(rememberCaption(recentCaptions, { text, lang: customLang }))
  }

  function startCustomCaption() {
    const poem = poemId ? poemById(poemId) : null
    const libraryLang = poem?.lang && texts[poem.lang as PoemLang] !== undefined ? (poem.lang as PoemLang) : 'zh'
    const stillLibrary = Boolean(
      poem &&
        normalizePoemKey(texts[libraryLang] || '') &&
        normalizePoemKey(texts[libraryLang] || '') === normalizePoemKey(poem.lines[libraryLang] || ''),
    )
    setCustomCaption(true)
    setPoemId(null)
    setOrigins({})
    setTranslateMessage('')
    setShowAuthor(false)
    if (stillLibrary) setTexts(emptyLines())
    if (langs.length === 0) setLangs([lang === 'en' ? 'en' : 'zh'])
  }

  function useRecentCaption(caption: CustomCaption) {
    setCustomCaption(true)
    setPoemId(null)
    setOrigins({})
    setTranslateMessage('')
    setShowAuthor(false)
    setTexts(() => {
      const next = emptyLines()
      next[caption.lang] = caption.text
      return next
    })
    setLangs((prev) => (prev.includes(caption.lang) ? prev : [caption.lang, ...prev]))
    storeRecent(rememberCaption(recentCaptions, caption))
  }

  function setText(language: PoemLang, value: string) {
    setTexts((prev) => ({ ...prev, [language]: value }))
    setOrigins((prev) => {
      if (!prev[language]) return prev
      const next = { ...prev }
      delete next[language]
      return next
    })
    if (language === 'zh') {
      const match = matchPoemLine(value)
      const matched = Boolean(match && normalizePoemKey(match.lines.zh) === normalizePoemKey(value))
      setPoemId(matched && match ? match.id : null)
      if (matched) setCustomCaption(false)
    }
  }

  function selectPoem(id: string) {
    const poem = poemById(id)
    if (!poem) return
    setPoemId(poem.id)
    setCustomCaption(false)
    setTexts(linesOfPoem(poem))
    setOrigins({})
    setTranslateMessage('')
    if (poem.authorZh) setShowAuthor(true)
  }

  function toggleLang(language: PoemLang) {
    setLangs((prev) => (prev.includes(language) ? prev.filter((item) => item !== language) : [...prev, language]))
  }

  function cancelAi() {
    jobSeq.current += 1
    abortRef.current?.abort()
    setAiJob(null)
  }

  function describeTranslation(result: TranslateResult): string {
    const text = copy[langRef.current]
    const bits: string[] = []
    if (result.lines.length && result.gaps.length === 0) bits.push(text.translateDone)
    if (result.lines.some((line) => line.origin === 'library')) bits.push(text.libraryUsed)
    if (result.lines.some((line) => line.origin === 'mymemory')) bits.push(text.machineUsed)
    if (result.lines.some((line) => line.origin === 'cache')) bits.push(text.cacheUsed)
    if (result.lines.some((line) => line.origin === 'openrouter')) bits.push(text.literaryUsed)
    if (result.lines.some((line) => line.origin === 'mongolian-script')) bits.push(text.mongolianApprox)
    if (result.gaps.some((gap) => gap.reason === 'quota')) bits.push(text.translateQuota)
    if (result.gaps.some((gap) => gap.reason !== 'quota')) bits.push(text.translateGap)
    return bits.join(' ')
  }

  async function translateSelected() {
    const text = copy[langRef.current]
    if (customCaption) rememberCustomCaption()
    const poem = poemId ? poemById(poemId) ?? null : null
    const source = captionSource(texts, langs, poem)
    if (!source) {
      setTranslateMessage(text.translateNeedsText)
      return
    }
    const targets = langs.filter((language) => language !== source.lang)
    if (targets.length === 0) {
      setTranslateMessage(text.translateNeedsLang)
      return
    }
    const id = ++jobSeq.current
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const started = Date.now()
    setAiJob({ kind: 'translate', phase: 'translate', started })
    setTranslateMessage('')
    try {
      const result = await translateCaptionCore({
        text: source.text,
        from: source.lang,
        targets,
        poem,
        literary: literary && Boolean(apiKey.trim()),
        apiKey,
        model: poemModel,
        fallbacks: linesOf(poemFallbacks),
        signal: ctrl.signal,
        cache: translationCache,
      })
      if (jobSeq.current !== id) return
      setTexts((prev) => {
        const next = { ...prev }
        for (const line of result.lines) next[line.lang] = line.text
        return next
      })
      setOrigins((prev) => {
        const next = { ...prev }
        next[source.lang] = 'source'
        for (const line of result.lines) next[line.lang] = line.origin
        for (const gap of result.gaps) next[gap.lang] = gap.reason === 'failed' ? 'error' : 'unsupported'
        return next
      })
      setTranslateMessage(describeTranslation(result))
    } catch (error) {
      if (jobSeq.current !== id) return
      if (error instanceof TranslateError && error.code === 'cancelled') return
      if (error instanceof AiError && error.code === 'cancelled') return
      const message = error instanceof TranslateError || error instanceof AiError ? aiText(error, copy[langRef.current]) : ''
      setTranslateMessage(message || copy[langRef.current].translateFailed)
    } finally {
      if (jobSeq.current === id) setAiJob(null)
    }
  }

  async function suggestPoem() {
    const text = copy[langRef.current]
    if (!bitmap) {
      setPoemMessage(text.suggestNeedsPhoto)
      return
    }
    if (!apiKey.trim()) {
      setSettingsOpen(true)
      setPoemMessage(text.missingKey)
      return
    }
    const id = ++jobSeq.current
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const started = Date.now()
    const seesImage = modelAcceptsImage(poemModel)
    setAiJob({ kind: 'poem', phase: seesImage ? 'write' : 'see', started })
    setPoemMessage('')
    try {
      const fit = fitSize(bitmap.width, bitmap.height, 768)
      const small = rasterFromSource(bitmap, fit.width, fit.height)
      const result = await suggestCaption({
        apiKey,
        poemModel,
        poemFallbacks: linesOf(poemFallbacks),
        visionModel,
        visionFallbacks: linesOf(visionFallbacks),
        langs: langs.length ? langs : ['zh'],
        imageDataUrl: jpegDataUrl(small, 0.8),
        signal: ctrl.signal,
        onPhase: (phase) => {
          if (jobSeq.current === id) setAiJob({ kind: 'poem', phase, started })
        },
      })
      if (jobSeq.current !== id) return
      applySuggestion(result)
    } catch (error) {
      if (jobSeq.current !== id) return
      const message = aiText(error, copy[langRef.current])
      if (message) setPoemMessage(message)
    } finally {
      if (jobSeq.current === id) setAiJob(null)
    }
  }

  function applySuggestion(result: SuggestResult) {
    const text = copy[langRef.current]
    const suggestion = result.suggestion
    setTexts(() => {
      const next = emptyLines()
      const chosen = langs.length ? langs : (['zh'] as PoemLang[])
      for (const lang of chosen) next[lang] = suggestion.lines[lang] ?? ''
      return next
    })
    setPoemId(suggestion.poemId)
    if (suggestion.author) setShowAuthor(true)
    const bits: string[] = []
    if (suggestion.note === 'library' && suggestion.corrected) bits.push(text.corrected)
    else if (suggestion.attributionCleared) bits.push(text.clearedAttribution)
    else if (!suggestion.verified) bits.push(text.unverified)
    else if (suggestion.poemId) bits.push(text.libraryMatch)
    bits.push(`${text.modelLine} ${result.model}`)
    if (result.describedBy) bits.push(`${text.describedBy} ${result.describedBy}`)
    if (result.fellBack) bits.push(text.fellBackFrom)
    if (result.rateLimited) bits.push(text.rateLimit)
    setPoemMessage(bits.join(' '))
  }

  async function readStyle() {
    const text = copy[langRef.current]
    if (!reference) {
      setStyleMessage(text.styleNeedsReference)
      return
    }
    const id = ++jobSeq.current
    const ctrl = new AbortController()
    abortRef.current = ctrl
    const started = Date.now()
    if (apiKey.trim()) setAiJob({ kind: 'style', phase: 'grade', started })
    setStyleMessage('')
    try {
      const result: StyleAnalysis = await analyzeReferenceStyle({
        apiKey,
        visionModel,
        visionFallbacks: linesOf(visionFallbacks),
        raster: reference,
        imageDataUrl: apiKey.trim() ? jpegDataUrl(reference, 0.8) : undefined,
        signal: ctrl.signal,
        onPhase: () => {
          if (jobSeq.current === id) setAiJob({ kind: 'style', phase: 'grade', started })
        },
      })
      if (jobSeq.current !== id) return
      setAdjustments(result.adjustments)
      setStyleStrength(0)
      const bits = [text.lookMeasured, text.transferOff]
      if (result.source === 'local+model') {
        bits.splice(1, 0, text.lookHints)
        const look = langRef.current === 'zh' ? result.lookZh : result.lookEn
        if (look) bits.push(look)
        if (result.model) bits.push(`${text.modelLine} ${result.model}`)
        if (result.fellBack) bits.push(text.fellBackFrom)
      } else if (!apiKey.trim()) bits.push(text.localOnly)
      if (result.warning) {
        const warning = aiText(result.warning, text)
        if (warning) bits.push(warning)
      }
      setStyleMessage(bits.join(' '))
    } catch (error) {
      if (jobSeq.current !== id) return
      const message = aiText(error, copy[langRef.current])
      if (message) setStyleMessage(message)
    } finally {
      if (jobSeq.current === id) setAiJob(null)
    }
  }

  async function exportImage(type: 'jpeg' | 'png') {
    if (!bitmap || !preview) return
    setExporting(true)
    try {
      const { blob } = await exportPostcardAs({
        bitmap,
        adjustments,
        beauty: beautyOn ? beautyAmount : 0,
        reference,
        styleMethod,
        styleStrength,
        compare,
        borders,
        borderColor,
        outerBorders: equalizeBorders(outerWidth),
        outerColor,
        texts,
        poemId,
        langs,
        fontId,
        fontSize,
        textColor,
        side,
        align,
        writing,
        leading,
        showAuthor,
      }, type === 'jpeg' ? 'image/jpeg' : 'image/png')
      const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')
      const filename = `postcard-${stamp}.${type === 'jpeg' ? 'jpg' : 'png'}`
      const plan = savePlan(currentClientEnv())
      if (plan !== 'ios-sheet') triggerDownload(blob, filename)
      if (plan === 'download') return
      const url = URL.createObjectURL(blob)
      saveBlob.current = blob
      setSaveSheet((current) => {
        if (current) URL.revokeObjectURL(current.url)
        return {
          url,
          filename,
          mode: plan === 'ios-sheet' ? 'ios' : 'android',
        }
      })
    } catch {
      setLoadError(copy[langRef.current].aiFailed)
    } finally {
      setExporting(false)
    }
  }

  function closeSaveSheet() {
    setSaveSheet((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return null
    })
    saveBlob.current = null
  }

  async function shareSave() {
    const blob = saveBlob.current
    if (!blob || !saveSheet) return
    await shareOrOpen(blob, saveSheet.filename, saveSheet.url)
  }

  const api: EditorApi = {
    lang,
    c,
    bitmap,
    photoName,
    preview,
    photoScale,
    photoWidth,
    photoHeight,
    reference,
    referenceName,
    adjustments,
    styleMethod,
    styleStrength,
    beautyOn,
    beautyAmount,
    borders,
    linked,
    borderColor,
    outerBorders: equalizeBorders(outerWidth),
    outerColor,
    inkAdjusted,
    texts,
    poemId,
    customCaption,
    customLang,
    recentCaptions,
    langs,
    fontId,
    fontSize,
    textColor,
    side,
    align,
    writing,
    leading,
    showAuthor,
    compare,
    settingsOpen,
    apiKey,
    showKey,
    visionModel,
    visionFallbacks,
    poemModel,
    poemFallbacks,
    loadError,
    resolutionNote: scaledTo ? formatCopy(c.scaledPhoto, scaledTo) : '',
    saveSheet,
    styleMessage,
    poemMessage,
    translateMessage,
    origins,
    literary,
    exporting,
    aiJob,
    now,
    activePreset,
    setLang: setLangState,
    loadFile,
    loadSample,
    setAdjustment,
    applyPreset,
    resetAdjustments: () => setAdjustments({ ...IDENTITY_ADJUSTMENTS }),
    setCompare,
    setStyleMethod,
    setStyleStrength,
    clearReference: () => {
      setReference(null)
      setReferenceName('')
    },
    setBeautyOn,
    setBeautyAmount,
    setBorder,
    setLinked,
    setBorderColor,
    setOuterWidth,
    setOuterColor,
    startCustomCaption,
    rememberCustomCaption,
    useRecentCaption,
    setText,
    selectPoem,
    toggleLang,
    setFontId,
    setFontSize: (value: number) => {
      fontTouched.current = true
      setFontSizeState(value)
    },
    setTextColor,
    setSide,
    setAlign,
    setWriting,
    setLeading,
    setShowAuthor,
    clearWords: () => {
      setTexts(emptyLines())
      setPoemId(null)
      setOrigins({})
      setTranslateMessage('')
    },
    setLiterary,
    translateSelected,
    suggestPoem,
    readStyle,
    cancelAi,
    exportImage,
    closeSaveSheet,
    shareSave,
    setSettingsOpen,
    setApiKey,
    setShowKey,
    setVisionModel,
    setVisionFallbacks,
    setPoemModel,
    setPoemFallbacks,
  }

  return <EditorContext.Provider value={api}>{children}</EditorContext.Provider>
}

export function useEditor(): EditorApi {
  const value = useContext(EditorContext)
  if (!value) throw new Error('Editor missing')
  return value
}
