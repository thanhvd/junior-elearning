// The page's side of speech recognition (p6-local-inference D3, PHASE-6 §5.3, A10, A11). One worker, one pipeline, one
// recognition at a time. Every request carries its VoiceContext; a result counts only while its requestId is the one
// waiting and its epoch is the current one (a card, player, hidden page or Coach off starts a new epoch). Late,
// repeated or timed-out results are dropped. More than 15 s after warm-up: the worker is terminated and the next request
// starts a new one. Audio with no voice never reaches the worker. Nothing here logs or stores a transcript.
import { stopAllPlayback } from '../../audio.ts'
import { cancelAll } from '../audio/capture.ts'
import type { AsrEvidence, VoiceContext } from '../contracts.ts'
import type { DeviceRule } from '../flag.ts'
import { cleanText, gateInput, guardOutput } from '../silenceGate.ts'
import type { WorkerIn, WorkerOut } from './asr.worker.ts'
import { AsrError, deviceRule, hasAdapter, startBackend, type Backend } from './backend.ts'
import { pack } from './modelManifest.ts'

export interface WorkerLike {
  postMessage(m: WorkerIn, transfer?: Transferable[]): void
  terminate(): void
  onmessage: ((e: MessageEvent<WorkerOut>) => void) | null
  onerror: ((e: Event) => void) | null
}
/** Loading ≈ 40–80 MB from Cache Storage and compiling it can take a while on a tablet; a load that never ends still ends. */
export const LOAD_TIMEOUT_MS = 120_000

export function createAsrClient(make: () => WorkerLike, opts: { rule?: () => DeviceRule; adapter?: () => Promise<boolean> } = {}) {
  const rule = opts.rule ?? (() => deviceRule())
  let worker: WorkerLike | null = null
  let loaded: { modelId: string; backend: Backend; engineVersion: string } | null = null
  let loading: { modelId: string; done: Promise<Backend> } | null = null
  let modelId = ''
  let epoch = 0
  let seq = 0
  /** Bumped by every kill: a load started before it never spawns again or sets `loaded`. */
  let gen = 0
  let workers = 0
  let posted = 0
  /** requestId → what waits for it. A late or repeated answer finds nothing here and is dropped. */
  const waiting = new Map<string, { resolve: (m: WorkerOut) => void; reject: (e: AsrError) => void; timer?: ReturnType<typeof setTimeout>; transcribe: boolean }>()

  const settle = (id: string, e: AsrError) => {
    const w = waiting.get(id)
    if (!w) return
    waiting.delete(id)
    clearTimeout(w.timer)
    w.reject(e)
  }
  /** Ends the worker and everything waiting on it. */
  function free(reason: AsrError['code'] = 'cancelled') {
    worker?.terminate()
    worker = null
    for (const id of [...waiting.keys()]) settle(id, new AsrError(reason))
  }
  /** …and forgets the pipeline: a load started before never spawns again or sets `loaded`. */
  function kill(reason: AsrError['code'] = 'cancelled') {
    gen++
    loaded = null
    loading = null
    free(reason)
  }

  function spawn(): WorkerLike {
    const w = make()
    workers++
    w.onmessage = ({ data }) => {
      const p = waiting.get(data.requestId)
      if (!p || w !== worker) return
      waiting.delete(data.requestId)
      clearTimeout(p.timer)
      if (data.type === 'error') p.reject(new AsrError(data.memory ? 'out-of-memory' : 'failed'))
      else p.resolve(data)
    }
    w.onerror = () => w === worker && kill('failed') // the script did not load or crashed
    return w
  }

  function send(msg: WorkerIn, ms: number, transcribe: boolean, transfer: Transferable[] = []): Promise<WorkerOut> {
    const w = worker
    if (!w) return Promise.reject(new AsrError('not-ready'))
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!waiting.delete(msg.requestId)) return
        // A hung worker cannot be stopped any other way. A hung load only frees its worker, so a WebGPU start that never
        // ends still gets its one WASM try (A08); a hung recognition forgets the pipeline too.
        if (transcribe) kill()
        else free()
        reject(new AsrError('timeout'))
      }, ms)
      waiting.set(msg.requestId, { resolve, reject, timer, transcribe })
      w.postMessage(msg, transfer)
    })
  }

  const nextId = () => `asr-${++seq}`

  /** Loads the model and runs one test inference (WebGPU, else WASM once). Ready may be shown only after this. */
  function warm(id: string): Promise<Backend> {
    modelId = id
    if (loaded?.modelId === id) return Promise.resolve(loaded.backend)
    if (loading?.modelId === id) return loading.done
    kill() // another model: never two pipelines in memory
    const mine = gen
    const done = startBackend(rule(), async (backend) => {
      if (gen !== mine) throw new AsrError('cancelled') // a newer warm or dispose came in between
      worker = spawn()
      try {
        const m = await send({ type: 'load', requestId: nextId(), modelId: id, backend }, LOAD_TIMEOUT_MS, false)
        return m.type === 'loaded' ? m.engineVersion : ''
      } catch (e) {
        if (gen === mine) free() // frees this worker before the next try (A08)
        throw e
      }
    }, opts.adapter ?? hasAdapter).then(({ session, backend }) => {
      if (gen !== mine) throw new AsrError('cancelled')
      loaded = { modelId: id, backend, engineVersion: session }
      loading = null
      return backend
    }, (e) => {
      if (gen === mine) loading = null
      throw e
    })
    loading = { modelId: id, done }
    return done
  }

  async function transcribe(ctx: VoiceContext, pcm: Float32Array, signal?: AbortSignal, flags: string[] = []): Promise<AsrEvidence> {
    const p = pack(modelId)
    const seconds = pcm.length / 16000
    const evidence = (rawText: string, usable: boolean, signals: string[], processingMs: number): AsrEvidence => ({
      context: ctx, rawText, usable, signals, modelId: p?.id ?? modelId, modelRevision: p?.revision ?? '',
      engineVersion: loaded?.engineVersion ?? '', backend: loaded?.backend ?? 'wasm', processingMs,
    })
    if (ctx.epoch !== epoch) throw new AsrError('stale')
    const gate = gateInput(pcm)
    if (gate) return evidence('', false, [...flags, gate], 0) // no voice: the worker never hears it (A12)
    if (!modelId) throw new AsrError('not-ready')
    if (!loaded) await warm(modelId)
    if (ctx.epoch !== epoch || signal?.aborted) throw new AsrError(signal?.aborted ? 'cancelled' : 'stale')
    // One at a time: an older recognition still waiting is stale now; its answer will find nobody.
    for (const [id, w] of waiting) if (w.transcribe) settle(id, new AsrError('stale'))
    const requestId = nextId()
    const abort = () => settle(requestId, new AsrError('cancelled'))
    signal?.addEventListener('abort', abort, { once: true })
    posted++
    try {
      const m = await send({ type: 'transcribe', requestId, pcm }, rule().warmTimeoutMs, true, [pcm.buffer])
      if (ctx.epoch !== epoch) throw new AsrError('stale')
      if (m.type !== 'result') throw new AsrError('failed')
      const rawText = cleanText(m.rawText)
      const g = guardOutput(rawText, seconds)
      return evidence(rawText, g.usable, [...flags, ...g.signals], m.processingMs)
    } finally {
      signal?.removeEventListener('abort', abort)
    }
  }

  return {
    warm,
    transcribe,
    epoch: () => epoch,
    /** A new card, player, hidden page or Coach off: whatever is waiting is dropped. */
    newEpoch() {
      epoch++
      for (const [id, w] of waiting) if (w.transcribe) settle(id, new AsrError('stale'))
      return epoch
    },
    /** Coach off, or the model removed: no worker, no pipeline left. */
    dispose() {
      epoch++
      kill()
    },
    loadedModel: () => loaded?.modelId ?? null,
    workerCount: () => workers,
    /** Recognitions sent to the worker (silence never is). */
    sentCount: () => posted,
    alive: () => worker !== null,
  }
}

export type AsrClient = ReturnType<typeof createAsrClient>

/** The app's one client. The worker file is fetched only when warm() first runs (a grown-up downloaded or opened the Coach). */
export const asr = createAsrClient(() => new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' }) as unknown as WorkerLike)

/** Ends everything live: microphone, recognition, read-aloud and replay (inventory G18, B02, A10). */
export function endCoachWork(dispose = false) {
  cancelAll()
  stopAllPlayback()
  if (dispose) asr.dispose()
  else asr.newEpoch()
}

/** Page hidden or closed: a fresh epoch, nothing live (PHASE-6 §5.3). Returns the clean-up. */
export function watchPage(): () => void {
  const end = () => endCoachWork()
  const hidden = () => document.visibilityState === 'hidden' && end()
  addEventListener('pagehide', end)
  document.addEventListener('visibilitychange', hidden)
  return () => {
    removeEventListener('pagehide', end)
    document.removeEventListener('visibilitychange', hidden)
  }
}
