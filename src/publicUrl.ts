/** Public-folder URL that respects Vite's `base` (for example `/photo-postcard/`). */
export function publicUrl(path: string, base: string = import.meta.env.BASE_URL || '/'): string {
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${prefix}${path.replace(/^\/+/, '')}`
}
