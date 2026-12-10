import { useRef, useState } from 'react'
import { ADJUSTMENT_KEYS, ADJUSTMENT_RANGES } from '../core/types'
import type { BorderSide, PoemLang } from '../core/types'
import { POEMS } from '../core/poems'
import { PRESET_ORDER } from '../core/presets'
import { useEditor } from '../editor'
import { FONT_CHOICES } from '../fonts'
import { formatSlider, SliderField } from './SliderField'

const SWATCHES = ['#ffffff', '#f6f1e7', '#241c17', '#a33b32', '#243044', '#3e5c4a']
const SIDES: BorderSide[] = ['top', 'right', 'bottom', 'left']
const POEM_LANGS: PoemLang[] = ['zh', 'en', 'ko', 'ja']

const PRESET_LABEL = {
  identity: 'presetIdentity',
  morning: 'presetMorning',
  golden: 'presetGolden',
  film: 'presetFilm',
  cinema: 'presetCinema',
  fresh: 'presetFresh',
  bw: 'presetBw',
} as const

const SIDE_LABEL = {
  top: 'sideTop',
  right: 'sideRight',
  bottom: 'sideBottom',
  left: 'sideLeft',
} as const

const FONT_LABEL = { serif: 'fontSerif', sans: 'fontSans', brush: 'fontBrush' } as const
const LANG_LABEL = { zh: 'langNameZh', en: 'langNameEn', ko: 'langNameKo', ja: 'langNameJa' } as const

export function Panels() {
  const editor = useEditor()
  const { c } = editor
  const photoInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)
  const referenceInput = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const poems = POEMS.filter((poem) => {
    if (!needle) return true
    return [poem.lines.zh, poem.lines.en, poem.lines.ko, poem.lines.ja, poem.authorZh, poem.authorEn, poem.titleZh, poem.titleEn]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })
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
        <div className="presets">
          {PRESET_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              data-testid={`preset-${id}`}
              className={editor.activePreset === id ? 'preset active' : 'preset'}
              onClick={() => editor.applyPreset(id)}
            >
              <span className={`swatch swatch-${id}`} />
              {c[PRESET_LABEL[id]]}
            </button>
          ))}
        </div>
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
        <ColorRow label={c.borderColor} value={editor.borderColor} onChange={editor.setBorderColor} />
      </section>

      <section className="card">
        <h2>{c.wordsTitle}</h2>
        <p className="hint">{c.wordsBody}</p>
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
              <strong>{poem.lines.zh}</strong>
              <small>{poem.lines.en}</small>
              {poem.authorZh ? (
                <em>
                  {poem.authorZh} · {poem.titleZh}
                </em>
              ) : null}
            </button>
          ))}
        </div>
        <div className="lang-switch">
          {POEM_LANGS.map((lang) => (
            <label key={lang} className="check">
              <input
                type="checkbox"
                data-lang={lang}
                checked={editor.langs.includes(lang)}
                onChange={() => editor.toggleLang(lang)}
              />
              {c[LANG_LABEL[lang]]}
            </label>
          ))}
        </div>
        {POEM_LANGS.map((lang) => (
          <label key={lang} className="field">
            <span>{c[LANG_LABEL[lang]]}</span>
            <textarea rows={2} value={editor.texts[lang]} onChange={(event) => editor.setText(lang, event.target.value)} />
          </label>
        ))}
        <div className="segmented">
          {FONT_CHOICES.map((font) => (
            <button key={font.id} type="button" className={editor.fontId === font.id ? 'chip active' : 'chip'} onClick={() => editor.setFontId(font.id)}>
              {c[FONT_LABEL[font.id]]}
            </button>
          ))}
        </div>
        <SliderField label={c.fontSize} min={18} max={220} value={editor.fontSize} display={`${editor.fontSize} px`} onChange={editor.setFontSize} />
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
        <ColorRow label={c.textColor} value={editor.textColor} onChange={editor.setTextColor} />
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

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="color-row">
      <label className="field grow">
        <span>{label}</span>
        <input type="color" value={safeColor(value)} onChange={(event) => onChange(event.target.value)} />
      </label>
      <div className="swatches">
        {SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            className="dot"
            style={{ background: swatch }}
            aria-label={swatch}
            onClick={() => onChange(swatch)}
          />
        ))}
      </div>
    </div>
  )
}

function safeColor(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#ffffff'
}
