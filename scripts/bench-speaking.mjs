// Runs bench/speaking.html in Playwright (p6-model-spike D5): Chromium WASM, Chromium WebGPU (when it starts), WebKit WASM,
// for whisper-tiny.en and whisper-base.en. Its own Vite dev server on :5180 (never :5173 or :4173). Every request must stay
// on that origin: one to huggingface.co, a CDN or anywhere else fails the run. Writes test-results/bench/<model>-<browser>-<backend>.json.
// Needs `npm run models` and `scripts/make-voice-fixtures.sh` first. Synthetic voices: not a child-voice benchmark.
//
//   node scripts/bench-speaking.mjs [--model tiny|base] [--only chromium-wasm|chromium-webgpu|webkit-wasm] [--set all|dev|heldout|quality]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { chromium, webkit } from '@playwright/test'
import { createServer } from 'vite'

const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null)
if (!existsSync('test-results/voice/u001.wav')) throw new Error('No fixtures: run scripts/make-voice-fixtures.sh')
const PORT = 5180
const ORIGIN = `http://localhost:${PORT}`
const runs = [
  { name: 'chromium-wasm', type: chromium, backend: 'wasm', opts: {} },
  { name: 'chromium-webgpu', type: chromium, backend: 'webgpu', opts: { headless: false, args: ['--enable-unsafe-webgpu'] } }, // headed: headless WebGPU ran ≈ 6 s a try on the dev Mac
  { name: 'webkit-wasm', type: webkit, backend: 'wasm', opts: {} },
].filter((r) => !arg('--only') || r.name === arg('--only'))
const models = arg('--model') ? [arg('--model')] : ['tiny', 'base']

const server = await createServer({ server: { port: PORT, strictPort: true, host: 'localhost' }, logLevel: 'error' })
await server.listen()
mkdirSync('test-results/bench', { recursive: true })
const summary = []
let failed = false
try {
  for (const model of models)
    for (const run of runs) {
      const browser = await run.type.launch(run.opts)
      const page = await browser.newPage()
      const offOrigin = []
      page.on('request', (r) => {
        const u = r.url()
        if (!u.startsWith(ORIGIN) && !/^(data|blob):/.test(u)) offOrigin.push(u)
      })
      let result
      try {
        await page.goto(`${ORIGIN}/bench/speaking.html?model=${model}&backend=${run.backend}&set=${arg('--set') ?? 'all'}&auto=1`)
        await page.waitForFunction(() => window.__bench, null, { timeout: 30 * 60_000, polling: 1000 })
        result = await page.evaluate(() => window.__bench)
      } catch (e) {
        result = { error: e.message }
      }
      await browser.close()
      result.offOriginSeenByPlaywright = offOrigin
      writeFileSync(`test-results/bench/${model}-${run.name}.json`, JSON.stringify(result, null, 1) + '\n')
      if (offOrigin.length) failed = true
      summary.push(result.error
        ? { model, run: run.name, error: result.error.slice(0, 120), offOrigin: offOrigin.length }
        : { model, run: run.name, cold: result.coldLoadMs, warmLoad: result.warmLoadMs, first: result.firstRunMs, median: result.latency.warmMedianMs, p95: result.latency.warmP95Ms,
            '3-8s': `${result.latency.warm3to8sMedianMs}/${result.latency.warm3to8sP95Ms}`, wer: result.wer.all, heldout: result.wer.heldout, heapMiB: result.jsHeapMiB, offOrigin: offOrigin.length })
      console.table([summary.at(-1)])
    }
} finally {
  await server.close()
}
console.table(summary)
if (failed) {
  console.error('bench-speaking: a request left the origin (see offOriginSeenByPlaywright in test-results/bench/)')
  process.exit(1)
}
