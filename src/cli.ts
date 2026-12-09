import fs from 'node:fs'
import { decode, encode } from 'jpeg-js'
import { PNG } from 'pngjs'
import { clampAdjustments } from './core/adjust'
import { measureLook } from './core/look'
import { composeBorders } from './core/postcard'
import { parseHex } from './core/color'
import { processPhoto } from './core/pipeline'
import { presetById } from './core/presets'
import { IDENTITY_ADJUSTMENTS, type Raster, type StyleMethod } from './core/types'

const help = `照片明信片 CLI / photo-postcard

用法 / usage:
  npm run cli -- --input photo.jpg --output postcard.jpg [options]

选项 / options:
  --preset morning|golden|film|cinema|fresh|bw|identity
  --exposure --contrast --saturation --warmth --tint
  --highlights --shadows --sharpness --vignette   (slider units)
  --beauty 0-100
  --reference other.jpg --method lab-stats|histogram --strength 0-100
  --top --right --bottom --left     border pixels
  --color ffffff
  --measure                     print local brightness/contrast/saturation/warmth JSON

Reads JPEG or PNG. Writes JPEG unless the output path ends in .png.
Text and fonts stay in the browser app; this command grades and frames only.
`

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`)
  if (index < 0 || index + 1 >= process.argv.length) return undefined
  return process.argv[index + 1]
}

function readRaster(path: string): Raster {
  const buffer = fs.readFileSync(path)
  if (path.toLowerCase().endsWith('.png')) {
    const png = PNG.sync.read(buffer)
    return { width: png.width, height: png.height, data: new Uint8ClampedArray(png.data) }
  }
  const decoded = decode(buffer, { useTArray: true, formatAsRGBA: true })
  return { width: decoded.width, height: decoded.height, data: new Uint8ClampedArray(decoded.data) }
}

function writeRaster(path: string, raster: Raster): void {
  if (path.toLowerCase().endsWith('.png')) {
    const png = new PNG({ width: raster.width, height: raster.height })
    png.data = Buffer.from(raster.data)
    fs.writeFileSync(path, PNG.sync.write(png))
    return
  }
  const encoded = encode({ data: new Uint8Array(raster.data), width: raster.width, height: raster.height }, 92)
  fs.writeFileSync(path, Buffer.from(encoded.data))
}

function main(): void {
  if (process.argv.includes('--help') || process.argv.includes('-h') || !arg('input')) {
    console.log(help)
    process.exit(process.argv.includes('--help') || process.argv.includes('-h') ? 0 : 1)
  }
  const input = arg('input')
  if (!input) return
  const raster = readRaster(input)
  const preset = arg('preset')
  const base = (preset && presetById(preset)) || { ...IDENTITY_ADJUSTMENTS }
  const adjustments = clampAdjustments({
    ...base,
    exposure: num('exposure', base.exposure),
    contrast: num('contrast', base.contrast),
    saturation: num('saturation', base.saturation),
    warmth: num('warmth', base.warmth),
    tint: num('tint', base.tint),
    highlights: num('highlights', base.highlights),
    shadows: num('shadows', base.shadows),
    sharpness: num('sharpness', base.sharpness),
    vignette: num('vignette', base.vignette),
  })
  if (process.argv.includes('--measure')) {
    console.log(JSON.stringify(measureLook(raster), null, 2))
  }
  const referencePath = arg('reference')
  const processed = processPhoto(raster, {
    adjustments,
    beauty: num('beauty', 0),
    reference: referencePath ? readRaster(referencePath) : null,
    styleMethod: (arg('method') as StyleMethod) || 'lab-stats',
    styleStrength: num('strength', referencePath ? 80 : 0),
  })
  const framed = composeBorders(
    processed,
    {
      top: num('top', 0),
      right: num('right', 0),
      bottom: num('bottom', 0),
      left: num('left', 0),
    },
    parseHex(`#${(arg('color') || 'ffffff').replace('#', '')}`),
  )
  const output = arg('output')
  if (!output) {
    console.log(`${framed.width}x${framed.height}`)
    return
  }
  writeRaster(output, framed)
  console.log(`${output} ${framed.width}x${framed.height}`)
}

function num(name: string, fallback: number): number {
  const value = arg(name)
  if (value === undefined) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

main()
