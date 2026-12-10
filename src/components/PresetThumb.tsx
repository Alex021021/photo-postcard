import { useEffect, useState } from 'react'
import { processPhoto } from '../core/pipeline'
import { PRESET_ORDER, presetById } from '../core/presets'
import { IDENTITY_ADJUSTMENTS, type Raster } from '../core/types'
import { publicUrl } from '../publicUrl'
import { bitmapFromUrl, fitSize, rasterFromSource } from '../render/images'

const FALLBACK: Record<string, string> = {
  identity: 'linear-gradient(135deg, #d7d2cb, #f7f4ef)',
  morning: 'linear-gradient(135deg, #f3d7b0, #d5e2ea)',
  golden: 'linear-gradient(135deg, #e7a04a, #c46b3a)',
  film: 'linear-gradient(135deg, #c9b39a, #8d7b68)',
  cinema: 'linear-gradient(135deg, #1d3c4e, #c9856a)',
  fresh: 'linear-gradient(135deg, #f7fbf8, #f3d5cf)',
  bw: 'linear-gradient(135deg, #111, #f2f2f2)',
  wong: 'linear-gradient(135deg, #6b1d2a, #c4a15a)',
  anderson: 'linear-gradient(135deg, #f4d7c4, #8fb8c9)',
  blade: 'linear-gradient(135deg, #c4622d, #1f6f78)',
  matrix: 'linear-gradient(135deg, #0c1f12, #3d8f4a)',
  amelie: 'linear-gradient(135deg, #d85a4a, #7f9a62)',
  koreeda: 'linear-gradient(135deg, #f3efe6, #d7cfc2)',
  zhang: 'linear-gradient(135deg, #8f1d1d, #e07040)',
  portra: 'linear-gradient(135deg, #f0d2b0, #e7c3b0)',
  velvia: 'linear-gradient(135deg, #1f6b4a, #e23b2f)',
  natgeo: 'linear-gradient(135deg, #f0b429, #2f6f4e)',
  magnum: 'linear-gradient(135deg, #1a1a1a, #bdbdbd)',
  landscape: 'linear-gradient(135deg, #3d7ea6, #e6c27a)',
}

const ready = new Map<string, string>()
let loading: Promise<void> | null = null

function thumbUrl(raster: Raster): string {
  const canvas = document.createElement('canvas')
  canvas.width = raster.width
  canvas.height = raster.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const copy = new Uint8ClampedArray(raster.data)
  ctx.putImageData(new ImageData(copy, raster.width, raster.height), 0, 0)
  const url = canvas.toDataURL('image/jpeg', 0.72)
  canvas.width = 0
  canvas.height = 0
  return url
}

function ensureThumbs(): Promise<void> {
  if (ready.size > 0) return Promise.resolve()
  if (loading) return loading
  loading = (async () => {
    try {
      const loaded = await bitmapFromUrl(publicUrl('samples/landscape.jpg'))
      const fit = fitSize(loaded.bitmap.width, loaded.bitmap.height, 72)
      const base = rasterFromSource(loaded.bitmap, fit.width, fit.height)
      loaded.bitmap.close()
      for (const id of PRESET_ORDER) {
        const adjustments = presetById(id) ?? { ...IDENTITY_ADJUSTMENTS }
        const graded =
          id === 'identity' ? base : processPhoto(base, { adjustments, beauty: 0, styleStrength: 0 })
        ready.set(id, thumbUrl(graded))
      }
    } catch {
      loading = null
    }
  })()
  return loading
}

export function PresetThumb({ id }: { id: string }) {
  const [url, setUrl] = useState(ready.get(id) ?? '')
  useEffect(() => {
    let alive = true
    ensureThumbs().then(() => {
      if (alive) setUrl(ready.get(id) ?? '')
    })
    return () => {
      alive = false
    }
  }, [id])
  if (url) return <img className="swatch" src={url} alt="" />
  return <span className="swatch" style={{ background: FALLBACK[id] ?? FALLBACK.identity }} />
}
