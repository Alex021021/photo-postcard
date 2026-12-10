export interface ClientEnv {
  userAgent: string
  platform: string
  maxTouchPoints: number
}

export type SavePlan = 'download' | 'ios-sheet' | 'android-sheet'

/** iPhone and iPad, including iPadOS when it reports a desktop Macintosh UA. */
export function isIos(env: ClientEnv): boolean {
  if (/iPad|iPhone|iPod/i.test(env.userAgent)) return true
  return env.platform === 'MacIntel' && env.maxTouchPoints > 1
}

export function isAndroid(env: ClientEnv): boolean {
  return /Android/i.test(env.userAgent)
}

/**
 * Desktop browsers get a normal download. iOS Safari ignores `<a download>` on
 * a blob, so the save sheet (share, long-press, or a new tab) is the only path.
 * Android Chrome usually downloads; the sheet is there when that link does nothing.
 */
export function savePlan(env: ClientEnv): SavePlan {
  if (isIos(env)) return 'ios-sheet'
  if (isAndroid(env)) return 'android-sheet'
  return 'download'
}

export function currentClientEnv(): ClientEnv {
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints || 0,
  }
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2500)
}

export async function shareOrOpen(blob: Blob, filename: string, url: string): Promise<'shared' | 'opened' | 'aborted' | 'failed'> {
  const file = new File([blob], filename, { type: blob.type || 'image/jpeg' })
  try {
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename })
      return 'shared'
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'aborted'
  }
  const opened = window.open(url, '_blank', 'noopener')
  return opened ? 'opened' : 'failed'
}
