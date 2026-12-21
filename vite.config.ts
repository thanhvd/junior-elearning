import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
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

// mt37-release 1.4: a deploy build carries only the Mock Test 3–7 packs the owner released (`released` in packs.json): their
// registry rows (`virtual:mock-packs`, in the entry) and parts (`virtual:mock-pack-parts`, the lazy pack chunk). The dev server,
// Vitest and a VITE_MOCK_DRAFTS=1 build carry every pack. build-offline.mjs drops the pictures and MP3s of a pack left out.
export const mockPacks = (): Plugin => {
  let all = true
  const registry = () => (JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')) as { released: boolean; english: string; science: string; oral: string }[]).filter((p) => all || p.released)
  const part = (id: string) => JSON.stringify(resolve(`src/content/mock-tests/${id}.json`))
  return {
    name: 'mock-packs',
    configResolved: (c) => void (all = c.command === 'serve' || c.env.VITE_MOCK_DRAFTS === '1'),
    resolveId: (id) => (id === 'virtual:mock-packs' || id === 'virtual:mock-pack-parts' ? '\0' + id : undefined),
    load(id) {
      if (id === '\0virtual:mock-packs') return `export default ${JSON.stringify(registry())}`
      if (id !== '\0virtual:mock-pack-parts') return
      const ps = registry()
      const tests = ps.flatMap((p) => [p.english, p.science])
      const orals = ps.map((p) => p.oral)
      return [
        ...[...tests, ...orals].map((t, i) => `import p${i} from ${part(t)}`),
        `export const packTests = [${tests.map((_, i) => `p${i}`).join(', ')}]`,
        `export const oralExams = [${orals.map((_, i) => `p${tests.length + i}`).join(', ')}]`,
      ].join('\n')
    },
  }
}

export default defineConfig({
  plugins: [react(), csp, models, mockPacks()],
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
