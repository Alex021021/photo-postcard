import { useEditor } from '../editor'

export function SaveSheet() {
  const editor = useEditor()
  const sheet = editor.saveSheet
  if (!sheet) return null
  const { c } = editor

  return (
    <div className="modal-back" onClick={editor.closeSaveSheet}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-title"
        data-testid="save-sheet"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="modal-head">
          <h2 id="save-title">{c.saveTitle}</h2>
          <button type="button" className="ghost" onClick={editor.closeSaveSheet}>
            {c.close}
          </button>
        </header>
        <p className="hint">{sheet.mode === 'ios' ? c.saveIos : c.saveAndroid}</p>
        <img className="save-preview" src={sheet.url} alt={c.saveTitle} />
        <div className="button-row">
          <button type="button" data-testid="share-save" onClick={() => void editor.shareSave()}>
            {c.shareSave}
          </button>
          <a className="ghost" href={sheet.url} target="_blank" rel="noopener noreferrer">
            {c.openTab}
          </a>
        </div>
      </div>
    </div>
  )
}
