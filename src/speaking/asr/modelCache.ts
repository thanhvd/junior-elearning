// Model manager (p6-local-inference D1, PHASE-6 §5.1, A07). Downloads a model pack only when a grown-up taps "Download
// model": each file from this site, counted byte by byte against the manifest, checked by SHA-256 before it goes into
// Cache Storage (a wrong file never does). Files already checked stay, so the next try fetches only what is missing.
// Ready = every file there with the right hash AND the pipeline loaded and ran once (asrClient.warm). An older revision
// stays until the new one is ready. "Remove offline model" deletes cache entries only: never localStorage.
//   le-model-<id>@<revision>   the model's files
//   le-model-ort-<version>     the ONNX Runtime build this browser uses (+ licence)
//   le-speaking-<build>        this build's Coach worker chunk (/assets/speaking/…; the service worker keeps it in step)
import { logEvent } from '../../log.ts'
import { runningBuild, savedContent, type AssetManifest } from '../../offline.ts'
import { asr } from './asrClient.ts'
import { AsrError, deviceClass } from './backend.ts'
import { deviceFiles, MIB, ortVersion, pack, type PackFile } from './modelManifest.ts'

export type DownloadError = 'no-space' | 'network' | 'bad-file' | 'out-of-memory' | 'failed'
export type ModelState =
  | { state: 'unavailable' }
  | { state: 'not-downloaded' }
  | { state: 'downloading'; received: number; total: number }
  | { state: 'warming-up' }
  | { state: 'ready' }
  | { state: 'error'; error: DownloadError }
  | { state: 'cancelled' }

export const modelCacheName = (id: string, revision: string) => `le-model-${id}@${revision}`
export const RUNTIME_CACHE = `le-model-ort-${ortVersion}`
export const speakingCacheName = (build: string) => `le-speaking-${build}`

/** English messages for the Setup screen (D7). */
export const MESSAGE: Record<DownloadError | 'unavailable', string> = {
  'no-space': 'Not enough space on this device.',
  network: 'The download stopped. Check the connection and try again.',
  'bad-file': 'The download stopped. Check the connection and try again.',
  failed: 'The download stopped. Check the connection and try again.',
  'out-of-memory': 'This device needs a lighter model. Choose Tiny English.',
  unavailable: 'Speaking coach is not available in this browser.',
}

const TYPES: Record<string, string> = { wasm: 'application/wasm', mjs: 'text/javascript', js: 'text/javascript', json: 'application/json', txt: 'text/plain', md: 'text/plain' }
const typeOf = (url: string) => TYPES[url.split('.').pop() ?? ''] ?? 'application/octet-stream'
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')

interface Item { cache: string; file: PackFile }

/** This build's Coach chunk from asset-manifest.json (none under the dev server). */
async function chunks(): Promise<PackFile[]> {
  try {
    const m = await (await fetch('/asset-manifest.json', { cache: 'no-store' })).json()
    return (m?.speaking ?? []).filter((e: PackFile) => e.url.startsWith('/assets/speaking/'))
  } catch {
    return []
  }
}

/** Every file of the pack this device needs, with the cache it goes into. */
export async function packItems(id: string): Promise<Item[]> {
  const p = pack(id)
  if (!p) return []
  const build = runningBuild()
  return [
    ...deviceFiles(p).map((file) => ({ cache: file.url.startsWith('/models/ort/') ? RUNTIME_CACHE : modelCacheName(p.id, p.revision), file })),
    ...(await chunks()).map((file) => ({ cache: speakingCacheName(build), file })),
  ]
}

/** Download size shown on the Setup screen, in MB (MiB, as Device check counts), from the manifest. */
export const downloadMB = (id: string) => {
  const p = pack(id)
  return p ? Math.round(deviceFiles(p).reduce((n, f) => n + f.size, 0) / MIB) : 0
}

/** Is this file saved with its manifest hash? Never creates a cache (an empty le-model-* would look like a downloaded pack). */
async function have({ cache, file }: Item): Promise<boolean> {
  if (!(await caches.has(cache))) return false
  const hit = await (await caches.open(cache)).match(file.url)
  return hit?.headers.get('x-sha256') === file.sha256
}

/** Every file of the pack saved with the right hash. Checked for real each time: the browser may clear Cache Storage. */
export async function complete(id: string): Promise<boolean> {
  const list = await packItems(id)
  if (!list.length) return false
  for (const it of list) if (!(await have(it))) return false
  return true
}

/**
 * Downloads what is missing. `onProgress(received, total)`: bytes of the manifest (files already saved count as received),
 * so the share is right even when the server compresses. Never throws.
 */
export async function download(id: string, onProgress: (received: number, total: number) => void, signal?: AbortSignal): Promise<'ok' | 'cancelled' | DownloadError> {
  try {
    const list = await packItems(id)
    if (!list.length) return 'failed'
    const total = list.reduce((n, it) => n + it.file.size, 0)
    let done = 0
    const missing: Item[] = []
    for (const it of list) if (await have(it)) done += it.file.size
    else missing.push(it)
    onProgress(done, total)
    const need = missing.reduce((n, it) => n + it.file.size, 0)
    const est = need ? await navigator.storage?.estimate?.().catch(() => undefined) : undefined
    if (est?.quota !== undefined && est.usage !== undefined && est.quota - est.usage < 1.1 * need) return 'no-space'
    for (const it of missing) {
      if (signal?.aborted) return 'cancelled'
      const res = await fetch(it.file.url, { signal, cache: 'no-store' })
      if (!res.ok || !res.body) return 'network'
      const reader = res.body.getReader()
      const parts: Uint8Array<ArrayBuffer>[] = []
      let got = 0
      for (;;) {
        const { done: end, value } = await reader.read()
        if (end) break
        parts.push(value)
        got += value.length
        onProgress(done + Math.min(got, it.file.size), total)
      }
      const buf = await new Blob(parts).arrayBuffer()
      if (hex(await crypto.subtle.digest('SHA-256', buf)) !== it.file.sha256) {
        logEvent('model-download', it.file.url)
        return 'bad-file'
      }
      await (await caches.open(it.cache)).put(it.file.url, new Response(buf, { headers: { 'content-type': typeOf(it.file.url), 'x-sha256': it.file.sha256 } }))
      done += it.file.size
      onProgress(done, total)
    }
    return 'ok'
  } catch (e) {
    const name = (e as Error)?.name
    if (name === 'AbortError' || signal?.aborted) return 'cancelled'
    logEvent('model-download')
    return name === 'QuotaExceededError' ? 'no-space' : 'network'
  }
}

const isModel = (n: string) => n.startsWith('le-model-') && !n.startsWith('le-model-ort-')

/** Deletes this model's pack (every revision); the runtime and Coach chunk too when no other model is left. Cache Storage only. */
export async function remove(id: string): Promise<void> {
  for (const n of await caches.keys()) if (n.startsWith(`le-model-${id}@`)) await caches.delete(n)
  const left = await caches.keys()
  if (!left.some(isModel)) for (const n of left) if (n.startsWith('le-model-ort-') || n.startsWith('le-speaking-')) await caches.delete(n)
}

/** After the new revision is ready: older revisions of this model and older runtimes go (D1, §5.1). */
export async function pruneOld(id: string): Promise<void> {
  const p = pack(id)
  if (!p) return
  for (const n of await caches.keys())
    if ((n.startsWith(`le-model-${id}@`) && n !== modelCacheName(p.id, p.revision)) || (n.startsWith('le-model-ort-') && n !== RUNTIME_CACHE)) await caches.delete(n)
}

// ---------- State per model for the Setup screen (useSyncExternalStore) ----------

const states = new Map<string, ModelState>()
const listeners = new Set<() => void>()
let running: { id: string; abort: AbortController } | null = null
const set = (id: string, s: ModelState) => {
  states.set(id, s)
  listeners.forEach((l) => l())
}
export const subscribeModels = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))
export const modelState = (id: string): ModelState | undefined => states.get(id)

/** Can this browser run the Coach at all? Cache Storage, a module worker, WebAssembly, the recorder, a secure page. */
export const supported = () =>
  typeof caches !== 'undefined' && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof MediaRecorder !== 'undefined'
  && typeof AudioContext !== 'undefined' && globalThis.isSecureContext !== false

/** Loads the pipeline and runs it once; Ready only then (an out-of-memory asks for a lighter model, A09). */
async function warmUp(id: string) {
  set(id, { state: 'warming-up' })
  const t = performance.now()
  try {
    await asr.warm(id)
    if (running?.id === id) return // this model's own download started meanwhile: that download sets its state
    set(id, { state: 'ready' })
    void pruneOld(id)
  } catch (e) {
    if ((e as AsrError).code === 'cancelled') return set(id, { state: 'not-downloaded' })
    logEvent('asr-error', `${(e as AsrError).code ?? 'failed'} · ${Math.round(performance.now() - t)} ms · ${deviceClass(false)}`)
    set(id, { state: 'error', error: (e as AsrError).code === 'out-of-memory' ? 'out-of-memory' : 'failed' })
  }
}

/** What the pack of this model is on this device now (Setup opened, model changed). Warms a saved pack up. */
export async function refreshModel(id: string): Promise<void> {
  if (!supported()) return set(id, { state: 'unavailable' })
  if (running?.id === id) return
  if (asr.loadedModel() === id) return set(id, { state: 'ready' })
  const cur = states.get(id)?.state
  if (cur === 'warming-up') return
  try {
    if (await complete(id)) return void (await warmUp(id))
  } catch {
    /* Cache Storage refused: treat as not saved */
  }
  if (running?.id !== id) set(id, cur === 'error' ? states.get(id)! : { state: 'not-downloaded' })
}

export async function startDownload(id: string): Promise<void> {
  if (running) return
  const abort = new AbortController()
  running = { id, abort }
  set(id, { state: 'downloading', received: 0, total: 0 })
  const r = await download(id, (received, total) => running?.abort === abort && set(id, { state: 'downloading', received, total }), abort.signal)
  if (running?.abort !== abort) return
  running = null
  if (r === 'ok') return warmUp(id)
  set(id, r === 'cancelled' ? { state: 'cancelled' } : { state: 'error', error: r })
}

export function cancelDownload() {
  running?.abort.abort()
}

/** "Remove offline model": stops a download, frees the pipeline, deletes the pack. localStorage is never touched. */
export async function removeModel(id: string): Promise<void> {
  if (running?.id === id) {
    running.abort.abort()
    running = null
  }
  if (asr.loadedModel() === id || states.get(id)?.state === 'warming-up') asr.dispose()
  try {
    await remove(id)
  } catch {
    /* nothing saved, or Cache Storage refused */
  }
  set(id, { state: 'not-downloaded' })
}

/** For "Ready offline" (offline.ts): the Coach files the players' chosen models need here, and what Cache Storage holds of them. */
export async function coachFiles(m: AssetManifest, models: string[], build: string) {
  const need = [...new Set(models)].flatMap((id) => {
    const p = pack(id)
    return p ? deviceFiles(p) : []
  })
  need.push(...(m.speaking ?? []).filter((e) => e.url.startsWith('/assets/speaking/')))
  const names = (await caches.keys()).filter((n) => n.startsWith('le-model-') || n === speakingCacheName(build))
  return { need: [...new Map(need.map((e) => [e.url, e])).values()], saved: await savedContent(names) }
}
