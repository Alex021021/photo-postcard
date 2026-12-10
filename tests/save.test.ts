import { describe, expect, it } from 'vitest'
import { isIos, savePlan } from '../src/render/saveImage'
import { publicUrl } from '../src/publicUrl'

describe('phone save path', () => {
  it('uses a save sheet on iOS and Android, and a download elsewhere', () => {
    expect(savePlan({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', platform: 'iPhone', maxTouchPoints: 5 })).toBe('ios-sheet')
    expect(savePlan({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X)', platform: 'iPad', maxTouchPoints: 5 })).toBe('ios-sheet')
    expect(isIos({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true)
    expect(savePlan({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 })).toBe('ios-sheet')
    expect(savePlan({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)', platform: 'Linux armv8l', maxTouchPoints: 5 })).toBe('android-sheet')
    expect(savePlan({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0', platform: 'Linux x86_64', maxTouchPoints: 0 })).toBe('download')
  })
})

describe('public asset base', () => {
  it('prefixes sample photos with the Pages base path', () => {
    expect(publicUrl('samples/landscape.jpg', '/photo-postcard/')).toBe('/photo-postcard/samples/landscape.jpg')
    expect(publicUrl('/samples/portrait.jpg', '/photo-postcard')).toBe('/photo-postcard/samples/portrait.jpg')
    expect(publicUrl('samples/golden.jpg', '/')).toBe('/samples/golden.jpg')
  })
})
