import { createReadStream, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import pkg from './package.json' with { type: 'json' }

// p5-release-gate D1: the built page carries its Content-Security-Policy, so `vite preview` (Playwright "offline")
// runs under the real policy. Build only: the dev server needs React Refresh's inline script.
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "media-src 'self' blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'",
  "object-src 'none'", "base-uri 'none'", "form-action 'none'",
].join('; ')
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
}

// p6-model-spike: the dev server hands out the Speaking Coach model pack (public/models/) as plain files, like nginx does:
// Vite would refuse the runtime's dynamic import of a public .mjs, and would answer a missing file with index.html.
const MODEL_TYPES: Record<string, string> = { '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' }
const models: Plugin = {
  name: 'models-raw',
  apply: 'serve',
  configureServer: (server) =>
    void server.middlewares.use((req, res, next) => {
      const path = decodeURIComponent((req.url ?? '').split('?')[0])
      if (!path.startsWith('/models/')) return next()
      const file = join('public', path)
      const ok = !path.includes('..') && statSync(file, { throwIfNoEntry: false })?.isFile()
      res.statusCode = ok ? 200 : 404
      if (!ok) return res.end()
      res.setHeader('Content-Type', MODEL_TYPES[extname(file)] ?? 'application/octet-stream')
      createReadStream(file).pipe(res)
    }),
}

export default defineConfig({
  plugins: [react(), csp, models],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: { include: ['src/**/*.test.ts'] },
})
