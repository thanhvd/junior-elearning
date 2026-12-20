// p6-local-inference 8.1 (A08, A12, D03, PHASE-6 §11.1 Privacy): the real Whisper pipeline in the app's one worker, through
// the dev-only bench/recorder.html hook `__asr` (asrClient, as the Coach uses it). Chromium only. Skips cleanly when the model
// pack (public/models, filled by `npm run build` / `npm run models`) or macOS `say` (the voice fixture) is missing.
// The voice is made here (`say -v Daniel "It's red."`, 16 kHz, 0.5 s lead as in scripts/make-voice-fixtures.sh) into a temp folder.
import { expect, test, type Page } from '@playwright/test'
import { encodeWav } from '../src/speaking/audio/wav.ts'
import { hasSay, havePack, itsRedPcm, tiny } from './voice.ts'

const itsRed = () => [...encodeWav([itsRedPcm()], 16000)]
const silence = () => [...encodeWav([new Float32Array(3 * 16000)], 16000)]

type Out = { evidence: { rawText: string; usable: boolean; signals: string[]; modelId: string; modelRevision: string; engineVersion: string; backend: string; processingMs: number }; backend: string; sentToWorker: number }
const run = (page: Page, wav: number[]) => page.evaluate((w) => (window as unknown as { __asr: (w: number[]) => Promise<Out> }).__asr(w), wav)

test.describe('real speech recognition (Tiny English)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'one browser is enough for the real model; WebKit runs the Setup flow')
  test.skip(!havePack, 'no model pack in public/models (run npm run models)')
  test.setTimeout(120_000)

  test('“It’s red.” → rawText has "red"; evidence complete; every request same-origin, none carries audio', async ({ page, baseURL }) => {
    test.skip(!hasSay, 'needs macOS say + afconvert for the voice fixture')
    const requests: { url: string; method: string; body: number }[] = []
    page.on('request', (r) => requests.push({ url: r.url(), method: r.method(), body: r.postDataBuffer()?.length ?? 0 }))
    await page.goto('/bench/recorder.html')
    const out = await run(page, itsRed())
    expect(out.evidence.rawText.toLowerCase()).toContain('red')
    expect(out.evidence).toMatchObject({ usable: true, modelId: tiny.id, modelRevision: tiny.revision, engineVersion: '4.3.2', backend: 'wasm' })
    expect(out.evidence.processingMs).toBeGreaterThan(0)
    expect(out.sentToWorker).toBe(1)
    const origin = new URL(baseURL!).origin
    expect(requests.filter((r) => !/^(data|blob):/.test(r.url) && new URL(r.url).origin !== origin)).toEqual([])
    expect(requests.filter((r) => r.method !== 'GET' || r.body > 0)).toEqual([]) // no upload of any kind
    expect(requests.some((r) => r.url.includes(`/models/${tiny.id}/${tiny.revision}/`))).toBe(true)
    expect(requests.some((r) => r.url.includes('huggingface.co') || r.url.includes('cdn'))).toBe(false)
  })

  test('A12: 3 s of silence never reaches the worker', async ({ page }) => {
    await page.goto('/bench/recorder.html')
    const out = await run(page, silence())
    expect(out.sentToWorker).toBe(0)
    expect(out.evidence).toMatchObject({ usable: false, signals: ['silent'], rawText: '' })
  })

  test('A08: WebGPU answers requestAdapter but fails to start → the pipeline runs on WASM after one retry', async ({ page }) => {
    // A broken WebGPU inside the worker: an adapter exists, requestDevice throws (headless Chromium may have no WebGPU at all).
    await page.route('**/src/speaking/asr/asr.worker.ts*', async (route) => {
      const res = await route.fetch()
      const stub = "Object.defineProperty(WorkerNavigator.prototype, 'gpu', { get: () => ({ requestAdapter: async () => ({ info: {}, features: new Set(), limits: {}, requestDevice: async () => { throw new Error('GPU device lost (test)') } }) }), configurable: true });\n"
      await route.fulfill({ response: res, body: stub + (await res.text()) })
    })
    await page.goto('/bench/recorder.html')
    const out = await page.evaluate(async () => {
      const { createAsrClient } = await import('/src/speaking/asr/asrClient.ts' as string)
      let made = 0
      const asr = createAsrClient(() => (made++, new Worker(new URL('/src/speaking/asr/asr.worker.ts?worker_file&type=module', location.href), { type: 'module' })), {
        rule: () => ({ model: 'Xenova/whisper-tiny.en', backends: ['webgpu', 'wasm'], autoEligible: false, warmTimeoutMs: 15000, maxDownloadMiB: 120 }),
        adapter: async () => true,
      })
      return { backend: await asr.warm('Xenova/whisper-tiny.en'), made }
    })
    expect(out).toEqual({ backend: 'wasm', made: 2 })
  })
})
