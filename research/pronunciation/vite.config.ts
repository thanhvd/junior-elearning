// R4 path 1 prototype (p6-pronunciation-research D5): its own dev server, never part of the app build.
//   npx vite --config research/pronunciation/vite.config.ts          → http://localhost:4174
// Serves the page in browser/, the research models from work/models/ (gitignored), the `say` clips from work/say/ and
// the ONNX Runtime files the app's model pack already holds (public/models/ort/, `npm run models`).
import { createReadStream, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const here = resolve(import.meta.dirname)
const ort = JSON.parse(readFileSync(join(here, '../../speaking-models.lock.json'), 'utf8')).runtime.version
const DIRS: Record<string, string> = {
  '/research-models/': join(here, 'work/models'),
  '/clips/': join(here, 'work/say'),
  '/ort/': join(here, '../../public/models/ort', ort),
}
const TYPES: Record<string, string> = { '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.wav': 'audio/wav' }
const raw: Plugin = {
  name: 'research-raw',
  configureServer: (server) =>
    void server.middlewares.use((req, res, next) => {
      const path = decodeURIComponent((req.url ?? '').split('?')[0])
      const prefix = Object.keys(DIRS).find((p) => path.startsWith(p))
      if (!prefix) return next()
      const file = join(DIRS[prefix], path.slice(prefix.length))
      const ok = !path.includes('..') && statSync(file, { throwIfNoEntry: false })?.isFile()
      res.statusCode = ok ? 200 : 404
      if (!ok) return res.end()
      res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
      createReadStream(file).pipe(res)
    }),
}

export default defineConfig({
  root: join(here, 'browser'),
  publicDir: false,
  plugins: [raw],
  // `--host` puts this server on the LAN (README, iPad): /@fs/ may serve only the page and node_modules, never the
  // rest of the repo (docs/ answer keys, research data/ recordings, work/).
  server: { port: 4174, strictPort: true, fs: { strict: true, allow: [join(here, 'browser'), join(here, '../../node_modules')] } },
})
