import { useEffect } from 'react'
import { isFreeModelId } from '../core/ai'
import { useEditor } from '../editor'

export function SettingsDialog() {
  const editor = useEditor()
  const { c, settingsOpen, setSettingsOpen } = editor

  useEffect(() => {
    if (!settingsOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen, setSettingsOpen])

  if (!settingsOpen) return null

  return (
    <div className="modal-back" onClick={() => setSettingsOpen(false)}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(event) => event.stopPropagation()}>
        <header className="modal-head">
          <h2 id="settings-title">{c.settings}</h2>
          <button type="button" className="ghost" onClick={() => setSettingsOpen(false)}>
            {c.close}
          </button>
        </header>
        <p className="hint">{c.settingsBody}</p>
        <label className="field">
          <span>{c.uiLanguage}</span>
          <span className="lang-switch">
            <button type="button" className={editor.lang === 'zh' ? 'chip active' : 'chip'} onClick={() => editor.setLang('zh')}>
              中文
            </button>
            <button type="button" className={editor.lang === 'en' ? 'chip active' : 'chip'} onClick={() => editor.setLang('en')}>
              English
            </button>
          </span>
        </label>
        <label className="field">
          <span>{c.apiKey}</span>
          <input
            type={editor.showKey ? 'text' : 'password'}
            autoComplete="off"
            value={editor.apiKey}
            onChange={(event) => editor.setApiKey(event.target.value)}
            placeholder="sk-or-..."
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={editor.showKey} onChange={(event) => editor.setShowKey(event.target.checked)} />
          {c.showKey}
        </label>
        <p className="hint">{c.apiKeyBody}</p>
        <label className="field">
          <span>{c.visionModel}</span>
          <input value={editor.visionModel} onChange={(event) => editor.setVisionModel(event.target.value)} spellCheck={false} />
        </label>
        {!isFreeModelId(editor.visionModel) && editor.visionModel.trim() ? <p className="warn">{c.freeModelWarn}</p> : null}
        <label className="field">
          <span>{c.fallbacks}</span>
          <textarea rows={3} value={editor.visionFallbacks} onChange={(event) => editor.setVisionFallbacks(event.target.value)} spellCheck={false} />
        </label>
        <label className="field">
          <span>{c.poemModel}</span>
          <input value={editor.poemModel} onChange={(event) => editor.setPoemModel(event.target.value)} spellCheck={false} />
        </label>
        {!isFreeModelId(editor.poemModel) && editor.poemModel.trim() ? <p className="warn">{c.freeModelWarn}</p> : null}
        <label className="field">
          <span>{c.fallbacks}</span>
          <textarea rows={3} value={editor.poemFallbacks} onChange={(event) => editor.setPoemFallbacks(event.target.value)} spellCheck={false} />
        </label>
        <p className="hint">{c.fallbacksHint}</p>
      </div>
    </div>
  )
}
