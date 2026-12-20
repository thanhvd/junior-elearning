// A11, A12, A08 (p6-local-inference D3, D4) with a fake worker: late, repeated, stale and timed-out results are dropped,
// one worker at a time, silence never reaches the worker, a failed WebGPU start frees its worker before WASM.
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { VoiceContext } from '../contracts.ts'
import { tone } from '../audio/wav.ts'
import type { DeviceRule } from '../flag.ts'
import type { WorkerIn, WorkerOut } from './asr.worker.ts'
import { createAsrClient, LOAD_TIMEOUT_MS, type WorkerLike } from './asrClient.ts'

const MODEL = 'Xenova/whisper-tiny.en'
class FakeWorker implements WorkerLike {
  static all: FakeWorker[] = []
  static failLoadOn: string | null = null
  onmessage: ((e: MessageEvent<WorkerOut>) => void) | null = null
  onerror: ((e: Event) => void) | null = null
  sent: WorkerIn[] = []
  terminated = false
  constructor() {
    FakeWorker.all.push(this)
  }
  postMessage(m: WorkerIn) {
    this.sent.push(m)
    if (m.type === 'load')
      queueMicrotask(() => this.reply(m.backend === FakeWorker.failLoadOn ? { type: 'error', requestId: m.requestId, memory: false } : { type: 'loaded', requestId: m.requestId, engineVersion: '4.3.2' }))
  }
  terminate() {
    this.terminated = true
  }
  reply(data: WorkerOut) {
    this.onmessage?.({ data } as MessageEvent<WorkerOut>)
  }
  last() {
    return this.sent[this.sent.length - 1]
  }
}
const rule = (backends: DeviceRule['backends'] = ['wasm']): DeviceRule => ({ model: MODEL, backends, autoEligible: false, warmTimeoutMs: 15000, maxDownloadMiB: 120 })
const client = (backends?: DeviceRule['backends']) => createAsrClient(() => new FakeWorker(), { rule: () => rule(backends), adapter: async () => true })
const voice = () => tone(16000, 1.5, { freq: 220, amp: 0.2, lead: 0.3, syllables: 3 })
const ctx = (epoch: number): VoiceContext => ({ requestId: 'r', profileId: 'p', roundId: 'o', itemId: 'P2C-01', stepId: 's', attemptId: 'a', epoch })
const flush = () => new Promise((r) => setTimeout(r, 0))
/** The transcribe request the worker got last, once it got one. */
async function sentTranscribe(w = () => FakeWorker.all[FakeWorker.all.length - 1]) {
  for (let i = 0; i < 20 && w()?.last()?.type !== 'transcribe'; i++) await flush()
  return w().last() as Extract<WorkerIn, { type: 'transcribe' }>
}

afterEach(() => {
  FakeWorker.all = []
  FakeWorker.failLoadOn = null
  vi.useRealTimers()
})

describe('asrClient', () => {
  it('a result comes back as AsrEvidence with model, revision, engine, backend and time; the PCM is transferred', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const p = asr.transcribe(ctx(asr.epoch()), voice(), undefined, ['quiet'])
    const req = await sentTranscribe()
    FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: " It's red.", processingMs: 420 })
    expect(await p).toMatchObject({ rawText: "It's red.", usable: true, signals: ['quiet'], modelId: MODEL, engineVersion: '4.3.2', backend: 'wasm', processingMs: 420 })
    expect((await p).modelRevision).toMatch(/^[0-9a-f]{40}$/)
  })

  it('two answers with the same requestId → one is taken, the second is dropped', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const p = asr.transcribe(ctx(asr.epoch()), voice())
    const req = await sentTranscribe()
    FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: 'red', processingMs: 1 })
    FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: 'blue', processingMs: 1 })
    expect((await p).rawText).toBe('red')
  })

  it('the epoch changes while waiting (another player) → stale, and the late answer finds nobody', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const p = asr.transcribe(ctx(asr.epoch()), voice())
    const req = await sentTranscribe()
    asr.newEpoch()
    await expect(p).rejects.toMatchObject({ code: 'stale' })
    expect(() => FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: 'red', processingMs: 1 })).not.toThrow()
  })

  it('a request from an old epoch is refused at once', async () => {
    const asr = client()
    await asr.warm(MODEL)
    asr.newEpoch()
    await expect(asr.transcribe(ctx(0), voice())).rejects.toMatchObject({ code: 'stale' })
  })

  it('a newer request makes the older one stale (one recognition at a time)', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const first = asr.transcribe(ctx(asr.epoch()), voice())
    await sentTranscribe()
    const second = asr.transcribe(ctx(asr.epoch()), voice())
    await expect(first).rejects.toMatchObject({ code: 'stale' })
    const req = await sentTranscribe()
    FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: 'two feet', processingMs: 1 })
    expect((await second).rawText).toBe('two feet')
  })

  it('more than 15 s → the worker is terminated, timeout; the late answer is dropped; the next request starts a new worker', async () => {
    const asr = client()
    await asr.warm(MODEL)
    vi.useFakeTimers()
    const p = asr.transcribe(ctx(asr.epoch()), voice())
    p.catch(() => {})
    await vi.advanceTimersByTimeAsync(0)
    const req = FakeWorker.all[0].last()
    await vi.advanceTimersByTimeAsync(15_001)
    await expect(p).rejects.toMatchObject({ code: 'timeout' })
    expect(FakeWorker.all[0].terminated).toBe(true)
    FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: 'red', processingMs: 1 })
    vi.useRealTimers()
    const next = asr.transcribe(ctx(asr.epoch()), voice())
    const req2 = await sentTranscribe()
    expect(FakeWorker.all).toHaveLength(2)
    FakeWorker.all[1].reply({ type: 'result', requestId: req2.requestId, rawText: 'red', processingMs: 1 })
    expect((await next).rawText).toBe('red')
  })

  it('only one worker exists, however many requests', async () => {
    const asr = client()
    await asr.warm(MODEL)
    for (let i = 0; i < 3; i++) {
      const p = asr.transcribe(ctx(asr.epoch()), voice())
      const req = await sentTranscribe()
      FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: 'red', processingMs: 1 })
      await p
    }
    expect(FakeWorker.all).toHaveLength(1)
    expect(asr.workerCount()).toBe(1)
  })

  it('A12: silence never reaches the worker', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const e = await asr.transcribe(ctx(asr.epoch()), new Float32Array(3 * 16000))
    expect(e).toMatchObject({ usable: false, signals: ['silent'], rawText: '' })
    expect(FakeWorker.all[0].sent.map((m) => m.type)).toEqual(['load'])
  })

  it('an empty answer is not usable', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const p = asr.transcribe(ctx(asr.epoch()), voice())
    const req = await sentTranscribe()
    FakeWorker.all[0].reply({ type: 'result', requestId: req.requestId, rawText: ' ', processingMs: 1 })
    expect(await p).toMatchObject({ usable: false, signals: ['empty-output'] })
  })

  it('A08: WebGPU load fails → that worker is terminated, one new worker loads WASM', async () => {
    FakeWorker.failLoadOn = 'webgpu'
    const asr = client(['webgpu', 'wasm'])
    expect(await asr.warm(MODEL)).toBe('wasm')
    expect(FakeWorker.all).toHaveLength(2)
    expect(FakeWorker.all[0].terminated).toBe(true)
    expect(FakeWorker.all[1].sent[0]).toMatchObject({ type: 'load', backend: 'wasm' })
    expect(asr.loadedModel()).toBe(MODEL)
  })

  it('A08: a WebGPU load that never answers → that worker is terminated at the load timeout, one new worker loads WASM', async () => {
    const asr = createAsrClient(() => {
      const w = new FakeWorker()
      if (FakeWorker.all.length === 1) w.postMessage = (m) => void w.sent.push(m) // the first (WebGPU) worker never replies
      return w
    }, { rule: () => rule(['webgpu', 'wasm']), adapter: async () => true })
    vi.useFakeTimers()
    const p = asr.warm(MODEL)
    await vi.advanceTimersByTimeAsync(LOAD_TIMEOUT_MS + 1)
    vi.useRealTimers()
    expect(await p).toBe('wasm')
    expect(FakeWorker.all).toHaveLength(2)
    expect(FakeWorker.all[0].terminated).toBe(true)
    expect(FakeWorker.all[1].sent[0]).toMatchObject({ type: 'load', backend: 'wasm' })
  })

  it('Cancel answers at once', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const abort = new AbortController()
    const p = asr.transcribe(ctx(asr.epoch()), voice(), abort.signal)
    await sentTranscribe()
    abort.abort()
    await expect(p).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('dispose (Coach off) ends the worker and what waits on it', async () => {
    const asr = client()
    await asr.warm(MODEL)
    const p = asr.transcribe(ctx(asr.epoch()), voice())
    await sentTranscribe()
    asr.dispose()
    await expect(p).rejects.toMatchObject({ code: 'cancelled' })
    expect(FakeWorker.all[0].terminated).toBe(true)
    expect(asr.alive()).toBe(false)
  })
})
