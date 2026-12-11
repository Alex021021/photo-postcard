import { useRef, useState } from 'react'
import { POEMS, filterLibrary, type LibraryCategory } from '../core/poems'
import { PRESET_GROUPS, type PresetGroupId } from '../core/presets'
import { langLabel, LANG_INFO } from '../core/langInfo'
import { POSTCARD_SWATCHES, normalizeHex, type Swatch } from '../core/palette'
import { ADJUSTMENT_KEYS, ADJUSTMENT_RANGES, type BorderSide, type PoemLang, type Writing } from '../core/types'
import { PresetThumb } from './PresetThumb'
import { useEditor } from '../editor'
import type { Copy } from '../i18n'
import type { TranslateOrigin } from '../core/translate'
import { FONT_CHOICES } from '../fonts'
import { formatSlider, SliderField } from './SliderField'

const SIDES: BorderSide[] = ['top', 'right', 'bottom', 'left']
const GROUP_LABEL = {
  classic: 'groupClassic',
  film: 'groupFilm',
  magazine: 'groupMagazine',
} as const

const PRESET_LABEL = {
  identity: 'presetIdentity',
  morning: 'presetMorning',
  golden: 'presetGolden',
  film: 'presetFilm',
  cinema: 'presetCinema',
  fresh: 'presetFresh',
  bw: 'presetBw',
  wong: 'presetWong',
  anderson: 'presetAnderson',
  blade: 'presetBlade',
  matrix: 'presetMatrix',
  amelie: 'presetAmelie',
  koreeda: 'presetKoreeda',
  zhang: 'presetZhang',
  portra: 'presetPortra',
  velvia: 'presetVelvia',
  natgeo: 'presetNatgeo',
  magnum: 'presetMagnum',
  landscape: 'presetLandscape',
} as const

const SIDE_LABEL = {
  top: 'sideTop',
  right: 'sideRight',
  bottom: 'sideBottom',
  left: 'sideLeft',
} as const

const FONT_LABEL = { serif: 'fontSerif', sans: 'fontSans', brush: 'fontBrush' } as const
const CATEGORY_ORDER = [
  'poem',
  'classical-poem',
  'modern-poem',
  'haiku',
  'sijo',
  'western-poem',
  'proverb',
  'travel',
  'film',
  'lyric',
] as const

export function Panels() {
  const editor = useEditor()
  const { c } = editor
  const photoInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const referenceInput = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [presetGroup, setPresetGroup] = useState<PresetGroupId>('classic')
  const [category, setCategory] = useState<LibraryCategory | 'all'>('all')
  const [langFilter, setLangFilter] = useState<PoemLang | 'all'>('all')
  const poems = filterLibrary(POEMS, { category, lang: langFilter, query })
  const elapsed = editor.aiJob ? Math.max(0, Math.round((editor.now - editor.aiJob.started) / 1000)) : 0

  return (
    <div className="panel">
      <section className="card">
        <h2>{c.uploadTitle}</h2>
        <p className="hint">{c.uploadBody}</p>
        <div className="button-row">
          <button type="button" data-testid="choose-photo" onClick={() => photoInput.current?.click()}>
            {c.choosePhoto}
          </button>
          <button type="button" className="ghost" data-testid="take-photo" onClick={() => cameraInput.current?.click()}>
            {c.takePhoto}
          </button>
          <button type="button" className="ghost" data-testid="load-landscape" onClick={() => void editor.loadSample('landscape')}>
            {c.sampleRiver}
          </button>
          <button type="button" className="ghost" data-testid="load-portrait" onClick={() => void editor.loadSample('portrait')}>
            {c.samplePortrait}
          </button>
        </div>
        <input
          ref={photoInput}
          className="sr-only"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void editor.loadFile(file, 'photo')
            event.target.value = ''
          }}
        />
        <input
          ref={cameraInput}
          className="sr-only"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void editor.loadFile(file, 'photo')
            event.target.value = ''
          }}
        />
        {editor.photoName ? <p className="meta">{editor.photoName}</p> : null}
        {editor.resolutionNote ? <p className="hint">{editor.resolutionNote}</p> : null}
        {editor.loadError ? <p className="warn">{editor.loadError}</p> : null}
      </section>

      <section className="card">
        <h2>{c.retouchTitle}</h2>
        <p className="hint">{c.retouchBody}</p>
        <p className="hint">{c.presetInspired}</p>
        <div className="group-tabs" data-preset-tabs role="tablist">
          {PRESET_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              role="tab"
              data-testid={`preset-group-${group.id}`}
              aria-selected={presetGroup === group.id}
              className={presetGroup === group.id ? 'chip active' : 'chip'}
              onClick={() => setPresetGroup(group.id)}
            >
              {c[GROUP_LABEL[group.id]]}
            </button>
          ))}
        </div>
        {PRESET_GROUPS.map((group) => (
          <div key={group.id} className={presetGroup === group.id ? 'preset-group active' : 'preset-group'} hidden={presetGroup !== group.id}>
            <p className="preset-heading">{c[GROUP_LABEL[group.id]]}</p>
            <div className="presets">
              {group.presets.map((id) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`preset-${id}`}
                  className={editor.activePreset === id ? 'preset active' : 'preset'}
                  onClick={() => editor.applyPreset(id)}
                >
                  <PresetThumb id={id} />
                  {c[PRESET_LABEL[id as keyof typeof PRESET_LABEL]]}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="slider-grid">
          {ADJUSTMENT_KEYS.map((key) => (
            <SliderField
              key={key}
              label={c[key]}
              min={ADJUSTMENT_RANGES[key][0]}
              max={ADJUSTMENT_RANGES[key][1]}
              value={editor.adjustments[key]}
              display={formatSlider(key, editor.adjustments[key])}
              onChange={(value) => editor.setAdjustment(key, value)}
            />
          ))}
        </div>
        <p className="hint">{c.presetNote}</p>
        <button type="button" className="ghost" onClick={editor.resetAdjustments}>
          {c.reset}
        </button>
      </section>

      <section className="card">
        <h2>{c.styleTitle}</h2>
        <p className="hint">{c.styleBody}</p>
        <p className="hint">{c.referenceStill}</p>
        <div className="button-row">
          <button type="button" onClick={() => referenceInput.current?.click()}>
            {c.chooseReference}
          </button>
          <button type="button" className="ghost" data-testid="load-golden" onClick={() => void editor.loadSample('golden', 'reference')}>
            {c.useGolden}
          </button>
          <button type="button" className="ghost" onClick={editor.clearReference} disabled={!editor.reference}>
            {c.clearReference}
          </button>
        </div>
        <input
          ref={referenceInput}
          className="sr-only"
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void editor.loadFile(file, 'reference')
            event.target.value = ''
          }}
        />
        <p className="meta">{editor.referenceName || c.noReference}</p>
        <div className="segmented" role="radiogroup" aria-label={c.styleTitle}>
          <button type="button" className={editor.styleMethod === 'lab-stats' ? 'chip active' : 'chip'} onClick={() => editor.setStyleMethod('lab-stats')}>
            {c.methodLab}
          </button>
          <button type="button" className={editor.styleMethod === 'histogram' ? 'chip active' : 'chip'} onClick={() => editor.setStyleMethod('histogram')}>
            {c.methodHist}
          </button>
        </div>
        <SliderField
          label={c.strength}
          min={0}
          max={100}
          value={editor.styleStrength}
          display={String(editor.styleStrength)}
          onChange={editor.setStyleStrength}
        />
        <p className="hint">{c.readSlidersBody}</p>
        <button type="button" data-testid="read-style" onClick={() => void editor.readStyle()} disabled={!editor.reference || Boolean(editor.aiJob)}>
          {c.readSliders}
        </button>
        {editor.styleMessage ? <p className="status" role="status">{editor.styleMessage}</p> : null}
      </section>

      <section className="card">
        <h2>{c.beautyTitle}</h2>
        <p className="hint">{c.beautyBody}</p>
        <label className="check">
          <input type="checkbox" checked={editor.beautyOn} onChange={(event) => editor.setBeautyOn(event.target.checked)} />
          {c.beautyTitle}
        </label>
        {editor.beautyOn ? (
          <SliderField
            label={c.beautyAmount}
            min={1}
            max={100}
            value={editor.beautyAmount}
            display={String(editor.beautyAmount)}
            onChange={editor.setBeautyAmount}
          />
        ) : null}
      </section>

      <section className="card">
        <h2>{c.frameTitle}</h2>
        <p className="hint">{c.frameBody}</p>
        <label className="check">
          <input data-testid="link-sides" type="checkbox" checked={editor.linked} onChange={(event) => editor.setLinked(event.target.checked)} />
          {c.linkSides}
        </label>
        <div className="border-grid">
          {SIDES.map((side) => (
            <label key={side} className="field">
              <span>{c[SIDE_LABEL[side]]}</span>
              <input
                type="number"
                min={0}
                max={800}
                value={editor.borders[side]}
                onChange={(event) => editor.setBorder(side, Number(event.target.value))}
              />
              <input
                type="range"
                min={0}
                max={400}
                value={Math.min(400, editor.borders[side])}
                onChange={(event) => editor.setBorder(side, Number(event.target.value))}
              />
            </label>
          ))}
        </div>
        <ColorRow kind="inner" label={c.borderColor} value={editor.borderColor} ui={editor.lang} onChange={editor.setBorderColor} />
        {editor.inkAdjusted ? <p className="hint">{c.inkAdjusted}</p> : null}
        <p className="hint">{c.outerHint}</p>
        <SliderField
          label={c.outerWidth}
          min={0}
          max={240}
          value={editor.outerBorders.top}
          display={`${editor.outerBorders.top} px`}
          onChange={editor.setOuterWidth}
        />
        <ColorRow kind="outer" label={c.outerColor} value={editor.outerColor} ui={editor.lang} onChange={editor.setOuterColor} />
      </section>

      <section className="card" data-testid="writing-section">
        <h2>{c.writing}</h2>
        <div className="segmented">
          {(['horizontal', 'vertical'] as const satisfies readonly Writing[]).map((item) => (
            <button
              key={item}
              type="button"
              data-testid={`writing-${item}`}
              className={editor.writing === item ? 'chip active' : 'chip'}
              onClick={() => editor.setWriting(item)}
            >
              {item === 'horizontal' ? c.writingHorizontal : c.writingVertical}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>{c.wordsTitle}</h2>
        <p className="hint">{c.wordsBody}</p>
        <div className="button-row">
          <button
            type="button"
            data-testid="write-own"
            className={editor.customCaption ? 'chip active' : 'chip'}
            onClick={editor.startCustomCaption}
          >
            {c.writeOwn}
          </button>
        </div>
        {editor.customCaption ? (
          <div data-testid="custom-caption">
            <p className="hint">{c.writeOwnBody}</p>
            <label className="field">
              <span>{langLabel(editor.customLang, editor.lang)}</span>
              <textarea
                data-testid="custom-caption-input"
                rows={3}
                value={editor.texts[editor.customLang] ?? ''}
                placeholder={c.writeOwn}
                onChange={(event) => editor.setText(editor.customLang, event.target.value)}
                onBlur={() => editor.rememberCustomCaption()}
              />
            </label>
            {editor.recentCaptions.length > 0 ? (
              <div className="recent-captions" data-testid="recent-captions">
                <p className="hint">{c.recentCaptions}</p>
                {editor.recentCaptions.map((item) => (
                  <button
                    key={`${item.lang}:${item.text}`}
                    type="button"
                    className="poem-item"
                    data-testid="recent-caption"
                    onClick={() => editor.useRecentCaption(item)}
                  >
                    <strong className="poem-original">{item.text}</strong>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="group-tabs" data-testid="category-filters">
          {libraryCategories().map((item) => (
            <button
              key={item}
              type="button"
              data-testid={`category-${item}`}
              className={category === item ? 'chip active' : 'chip'}
              onClick={() => setCategory(item)}
            >
              {categoryName(item, c)}
            </button>
          ))}
        </div>
        <div className="group-tabs">
          <button type="button" className={langFilter === 'all' ? 'chip active' : 'chip'} onClick={() => setLangFilter('all')}>
            {c.categoryAll}
          </button>
          {LANG_INFO.map((lang) => (
            <button
              key={lang.id}
              type="button"
              className={langFilter === lang.id ? 'chip active' : 'chip'}
              onClick={() => setLangFilter(lang.id)}
            >
              {langLabel(lang.id, editor.lang)}
            </button>
          ))}
        </div>
        <input
          className="search"
          type="search"
          placeholder={c.searchPoems}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="poem-list">
          {poems.map((poem) => (
            <button
              key={poem.id}
              type="button"
              data-poem-id={poem.id}
              className={editor.poemId === poem.id ? 'poem-item active' : 'poem-item'}
              onClick={() => editor.selectPoem(poem.id)}
            >
              <strong className="poem-original">{originalLine(poem)}</strong>
              <small>{poem.lines.en}</small>
              <em>
                {categoryName(poem.category, c)}
                {poem.authorZh ? ` · ${poem.speakerZh || poem.authorZh}` : ''}
                {poem.titleZh ? ` · ${poem.titleZh}` : ''}
                {poem.year ? ` · ${poem.year}` : ''}
              </em>
            </button>
          ))}
        </div>
        <div className="lang-switch">
          {LANG_INFO.map((lang) => (
            <label key={lang.id} className="check">
              <input
                type="checkbox"
                data-lang={lang.id}
                checked={editor.langs.includes(lang.id)}
                onChange={() => editor.toggleLang(lang.id)}
              />
              {langLabel(lang.id, editor.lang)}
            </label>
          ))}
        </div>
        <p className="hint">{c.translateHint}</p>
        <div className="button-row">
          <button
            type="button"
            data-testid="translate-caption"
            onClick={() => void editor.translateSelected()}
            disabled={Boolean(editor.aiJob)}
          >
            {c.translate}
          </button>
        </div>
        <label className="check">
          <input
            type="checkbox"
            data-testid="literary-translate"
            checked={editor.literary && Boolean(editor.apiKey.trim())}
            disabled={!editor.apiKey.trim()}
            onChange={(event) => editor.setLiterary(event.target.checked)}
          />
          {c.literary}
        </label>
        <p className="hint">{editor.apiKey.trim() ? c.literaryHint : c.literaryNeedsKey}</p>
        {editor.langs.filter((lang) => !(editor.customCaption && lang === editor.customLang)).map((lang) => (
          <div key={lang} className="caption-line" data-testid={`caption-${lang}`}>
            <label className="check">
              <input
                type="checkbox"
                data-testid={`on-card-${lang}`}
                checked
                onChange={() => editor.toggleLang(lang)}
              />
              <span>{langLabel(lang, editor.lang)}</span>
              <em className="origin" data-origin={editor.origins[lang] || 'none'}>
                {c.onCard}
                {originName(editor.origins[lang], c) ? ` · ${originName(editor.origins[lang], c)}` : ''}
              </em>
            </label>
            <textarea rows={2} value={editor.texts[lang] ?? ''} onChange={(event) => editor.setText(lang, event.target.value)} />
          </div>
        ))}
        {editor.langs.length === 0 ? <p className="hint">{c.noLang}</p> : null}
        {editor.translateMessage ? (
          <p className="status" role="status" data-testid="translate-status">
            {editor.translateMessage}
          </p>
        ) : null}
        <div className="segmented">
          {FONT_CHOICES.map((font) => (
            <button key={font.id} type="button" className={editor.fontId === font.id ? 'chip active' : 'chip'} onClick={() => editor.setFontId(font.id)}>
              {c[FONT_LABEL[font.id]]}
            </button>
          ))}
        </div>
        <SliderField label={c.fontSize} min={18} max={220} value={editor.fontSize} display={`${editor.fontSize} px`} onChange={editor.setFontSize} />
        <SliderField
          label={c.leading}
          min={80}
          max={200}
          value={Math.round(editor.leading * 100)}
          display={editor.leading.toFixed(2)}
          onChange={(value) => editor.setLeading(value / 100)}
        />
        <p className="hint">{c.placement}</p>
        <div className="segmented">
          {SIDES.map((item) => (
            <button key={item} type="button" className={editor.side === item ? 'chip active' : 'chip'} onClick={() => editor.setSide(item)}>
              {c[SIDE_LABEL[item]]}
            </button>
          ))}
        </div>
        <div className="segmented">
          {(['start', 'center', 'end'] as const).map((item) => (
            <button key={item} type="button" className={editor.align === item ? 'chip active' : 'chip'} onClick={() => editor.setAlign(item)}>
              {item === 'start' ? c.alignStart : item === 'end' ? c.alignEnd : c.alignCenter}
            </button>
          ))}
        </div>
        <ColorRow kind="text" label={c.textColor} value={editor.textColor} ui={editor.lang} onChange={editor.setTextColor} />
        <label className="check">
          <input type="checkbox" checked={editor.showAuthor} onChange={(event) => editor.setShowAuthor(event.target.checked)} />
          {c.showAuthor}
        </label>
        <div className="button-row">
          <button type="button" data-testid="suggest-poem" onClick={() => void editor.suggestPoem()} disabled={Boolean(editor.aiJob)}>
            {c.suggest}
          </button>
          <button type="button" className="ghost" onClick={editor.clearWords}>
            {c.clearWords}
          </button>
        </div>
        {editor.aiJob?.kind === 'poem' ? (
          <p className="status" role="status">
            {editor.aiJob.phase === 'see' ? c.phaseSee : c.phaseWrite}. {c.waiting} {elapsed} {c.seconds}
          </p>
        ) : null}
        {editor.poemMessage ? <p className="status" role="status">{editor.poemMessage}</p> : null}
      </section>
    </div>
  )
}

function libraryCategories(): string[] {
  const present = new Set(POEMS.map((poem) => poem.category || 'poem'))
  const ordered = CATEGORY_ORDER.filter((item) => present.has(item))
  const rest = [...present].filter((item) => !CATEGORY_ORDER.includes(item as (typeof CATEGORY_ORDER)[number])).sort()
  return ['all', ...ordered, ...rest]
}

function originName(origin: TranslateOrigin | 'source' | 'unsupported' | 'error' | undefined, c: Copy): string {
  if (origin === 'source') return c.originSource
  if (origin === 'library') return c.originLibrary
  if (origin === 'cache') return c.originCache
  if (origin === 'mymemory') return c.originMachine
  if (origin === 'openrouter') return c.originLiterary
  if (origin === 'mongolian-script') return c.originScript
  if (origin === 'unsupported') return c.originUnsupported
  if (origin === 'error') return c.originError
  return ''
}

function originalLine(poem: { lang?: string; lines: { zh?: string; en?: string; [lang: string]: string | undefined } }): string {
  const primary = poem.lang ? poem.lines[poem.lang] : ''
  return (primary || poem.lines.zh || poem.lines.en || '').trim()
}

function categoryName(category: string | undefined, c: Copy): string {
  if (!category || category === 'all') return c.categoryAll
  if (category === 'poem') return c.categoryPoem
  if (category === 'classical-poem') return c.categoryClassical
  if (category === 'modern-poem') return c.categoryModern
  if (category === 'haiku') return c.categoryHaiku
  if (category === 'sijo') return c.categorySijo
  if (category === 'western-poem') return c.categoryWestern
  if (category === 'proverb') return c.categoryProverb
  if (category === 'travel') return c.categoryTravel
  if (category === 'film') return c.categoryFilm
  if (category === 'lyric') return c.categoryLyric
  return category
}

function ColorRow({
  kind,
  label,
  value,
  ui,
  onChange,
}: {
  kind: 'inner' | 'outer' | 'text'
  label: string
  value: string
  ui: 'zh' | 'en'
  onChange: (value: string) => void
}) {
  const current = normalizeHex(value)
  return (
    <div className="color-row" data-testid={`colors-${kind}`}>
      <label className="field grow">
        <span>{label}</span>
        <input data-testid={`picker-${kind}`} type="color" value={safeColor(value)} onChange={(event) => onChange(event.target.value)} />
      </label>
      <div className="swatches">
        {POSTCARD_SWATCHES.map((swatch) => (
          <button
            key={swatch.id}
            type="button"
            data-testid={`swatch-${kind}-${swatch.id}`}
            className={current === swatch.hex ? 'dot active' : 'dot'}
            style={{ background: swatch.hex }}
            aria-label={swatchLabel(swatch, ui)}
            aria-pressed={current === swatch.hex}
            onClick={() => onChange(swatch.hex)}
          />
        ))}
      </div>
    </div>
  )
}

function swatchLabel(swatch: Swatch, ui: 'zh' | 'en'): string {
  return ui === 'zh' ? swatch.zh : swatch.en
}

function safeColor(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#ffffff'
}
