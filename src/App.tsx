import { Panels } from './components/Panels'
import { PreviewPane } from './components/PreviewPane'
import { SaveSheet } from './components/SaveSheet'
import { SettingsDialog } from './components/SettingsDialog'
import { EditorProvider, useEditor } from './editor'

export function App() {
  return (
    <EditorProvider>
      <Shell />
    </EditorProvider>
  )
}

function Shell() {
  const editor = useEditor()
  const { c, aiJob, now } = editor
  const elapsed = aiJob ? Math.max(0, Math.round((now - aiJob.started) / 1000)) : 0
  const phase =
    aiJob?.phase === 'see' ? c.phaseSee : aiJob?.phase === 'grade' ? c.phaseGrade : aiJob?.phase === 'translate' ? c.phaseTranslate : c.phaseWrite

  return (
    <div className="app" data-testid="app">
      <header className="topbar">
        <div className="brand">
          <span className="seal" aria-hidden="true">
            笺
          </span>
          <div>
            <h1>{c.title}</h1>
            <p>{editor.lang === 'zh' ? 'Photo Postcard' : '照片明信片'}</p>
          </div>
        </div>
        <div className="top-actions">
          <div className="lang-switch">
            <button type="button" className={editor.lang === 'zh' ? 'chip active' : 'chip'} data-testid="lang-zh" onClick={() => editor.setLang('zh')}>
              中文
            </button>
            <button type="button" className={editor.lang === 'en' ? 'chip active' : 'chip'} data-testid="lang-en" onClick={() => editor.setLang('en')}>
              English
            </button>
          </div>
          <button type="button" className="ghost" data-testid="open-settings" onClick={() => editor.setSettingsOpen(true)}>
            {c.settings}
          </button>
        </div>
      </header>
      {aiJob ? (
        <div className="jobbar" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>
            {phase}. {c.waiting} {elapsed} {c.seconds}
          </span>
          <button type="button" className="ghost" onClick={editor.cancelAi}>
            {c.cancel}
          </button>
        </div>
      ) : null}
      <main className="layout">
        <PreviewPane />
        <Panels />
      </main>
      <SettingsDialog />
      <SaveSheet />
    </div>
  )
}
