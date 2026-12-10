import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** Pages project sites use a base like `/photo-postcard` (no trailing slash). */
function viteBase(): string {
  const raw = process.env.BASE_PATH?.trim() ?? ''
  if (!raw || raw === '/') return '/'
  const withSlash = raw.endsWith('/') ? raw : `${raw}/`
  return withSlash.startsWith('/') ? withSlash : `/${withSlash}`
}

export default defineConfig({
  base: viteBase(),
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173 },
})
