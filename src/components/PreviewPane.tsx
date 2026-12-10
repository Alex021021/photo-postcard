import { useEffect, useMemo, useRef, useState } from 'react'
import { parseHex } from '../core/color'
import { exportFit } from '../core/limits'
import { composeBorders, scaleBorders } from '../core/postcard'
import { processPhoto } from '../core/pipeline'
import { useEditor } from '../editor'
import { ensureFonts } from '../fonts'
import { paintFramed } from '../render/exportPostcard'

export function PreviewPane() {
  const editor = useEditor()
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [fontTick, setFontTick] = useState(0)
  const {
    c,
    preview,
    photoScale,
    photoWidth,
    photoHeight,
    adjustments,
    beautyOn,
    beautyAmount,
    reference,
    styleMethod,
    styleStrength,
    compare,
    borders,
    borderColor,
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
    exporting,
    bitmap,
    setCompare,
    exportImage,
    loadFile,
  } = editor

  const framed = useMemo(() => {
    if (!preview) return null
    const photo = compare
      ? preview
      : processPhoto(preview, {
          adjustments,
          beauty: beautyOn ? beautyAmount : 0,
          reference,
          styleMethod,
          styleStrength,
        })
    return composeBorders(photo, scaleBorders(borders, photoScale), parseHex(borderColor))
  }, [
    preview,
    compare,
    adjustments,
    beautyOn,
    beautyAmount,
    reference,
    styleMethod,
    styleStrength,
    borders,
    photoScale,
    borderColor,
  ])

  useEffect(() => {
    let alive = true
    ensureFonts(48).then(() => {
      if (alive) setFontTick((value) => value + 1)
    })
    return () => {
      alive = false
    }
  }, [fontId])

  useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    if (!canvas || !stage || !framed) return
    paintFramed(
      canvas,
      framed,
      {
        borders,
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
      },
      photoScale,
    )
    const fit = () => {
      const rect = stage.getBoundingClientRect()
      const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height, 1)
      canvas.style.width = `${Math.max(1, canvas.width * scale)}px`
      canvas.style.height = `${Math.max(1, canvas.height * scale)}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [
    framed,
    borders,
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
    photoScale,
    fontTick,
  ])

  const fit = photoWidth > 0 ? exportFit(photoWidth, photoHeight, borders) : null

  return (
    <section
      className={`preview-column ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragOver(false)
        const file = event.dataTransfer.files?.[0]
        if (file) void loadFile(file, 'photo')
      }}
    >
      <div className="preview-stage" ref={stageRef}>
        {framed ? (
          <canvas ref={canvasRef} data-testid="postcard-preview" aria-label={c.title} />
        ) : (
          <div className="empty-card">
            <p className="empty-title">{c.emptyTitle}</p>
            <p>{dragOver ? c.dropHere : c.emptyBody}</p>
          </div>
        )}
      </div>
      <div className="preview-bar">
        <button
          type="button"
          className={compare ? 'chip active' : 'chip'}
          aria-pressed={compare}
          data-testid="compare"
          onClick={() => setCompare(!compare)}
          disabled={!bitmap}
        >
          {c.compare}
        </button>
        <p className="dims">
          {fit ? (
            <>
              {c.outputSize} {photoWidth}×{photoHeight} → {fit.width}×{fit.height}
              {fit.capped ? <span className="dims-note"> · {c.cappedShort}</span> : null}
            </>
          ) : (
            c.subtitle
          )}
        </p>
        <div className="download-row">
          <button type="button" data-testid="download-jpg" disabled={!bitmap || exporting} onClick={() => void exportImage('jpeg')}>
            {exporting ? c.exporting : c.downloadJpg}
          </button>
          <button type="button" className="ghost" data-testid="download-png" disabled={!bitmap || exporting} onClick={() => void exportImage('png')}>
            {c.downloadPng}
          </button>
        </div>
      </div>
    </section>
  )
}
