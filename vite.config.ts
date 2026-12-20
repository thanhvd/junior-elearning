import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join } from 'node:path'
import { defineConfig } from 'vitest/config'
import { defaultClientConditions, type Plugin } from 'vite'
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

// p6-local-inference (licences.md of p6-model-spike): the worker bundles Transformers.js and ONNX Runtime's JS. Their licence
// texts go with it: assets/speaking/THIRD-PARTY-LICENSES.txt, one section per package in the worker's module graph.
const licences = (): Plugin => ({
  name: 'worker-licences',
  generateBundle() {
    const dirs = new Set<string>()
    for (const id of this.getModuleIds()) {
      const m = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(id.replaceAll('\\', '/'))
      if (m) dirs.add(m[1])
    }
    // Transformers.js' web build carries these two inside its own file, so they are not modules of the graph.
    for (const d of [...dirs]) if (d.endsWith('@huggingface/transformers')) for (const n of ['jinja', 'tokenizers']) existsSync(`${d}/../${n}`) && dirs.add(join(d, '..', n))
    const parts = [...dirs].sort().map((dir) => {
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
      const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE'].map((n) => join(dir, n)).find((f) => existsSync(f))
      const text = file ? readFileSync(file, 'utf8') : pkg.name === 'onnxruntime-web' ? readFileSync('scripts/licences/onnxruntime-MIT.txt', 'utf8') : `License: ${pkg.license}`
      return `${pkg.name}@${pkg.version} (${pkg.license})\n\n${text.trim()}\n`
    })
    this.emitFile({ type: 'asset', fileName: 'assets/speaking/THIRD-PARTY-LICENSES.txt', source: parts.join('\n' + '-'.repeat(72) + '\n\n') })
  },
})

export default defineConfig({
  plugins: [react(), csp, models],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // p6-local-inference D3: the speech worker and everything it pulls in (Transformers.js, ONNX Runtime's JS) land in
  // assets/speaking/, fetched only when a grown-up turns the Coach on; nginx gives that folder the worker's own CSP (D5).
  // ONNX Runtime's "extern wasm" build: its WASM and glue .mjs come from /models/ort/ (wasmPaths in asr.worker.ts), so the
  // bundle never carries a second 27 MB copy of the runtime.
  resolve: { conditions: ['onnxruntime-web-use-extern-wasm', ...defaultClientConditions] },
  worker: {
    format: 'es',
    plugins: () => [licences()],
    rolldownOptions: { output: { banner: '/*! Little Explorer Speaking Coach worker. Bundles third-party code: licences in /assets/speaking/THIRD-PARTY-LICENSES.txt */', entryFileNames: 'assets/speaking/[name]-[hash].js', chunkFileNames: 'assets/speaking/[name]-[hash].js', assetFileNames: 'assets/speaking/[name]-[hash][extname]' } },
  },
  test: { include: ['src/**/*.test.ts'] },
})
