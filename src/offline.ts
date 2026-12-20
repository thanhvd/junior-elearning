// Offline use (p5-device-offline D4): "Save for offline use" and the "Ready offline" check, from the page with the Cache API.
// The service worker (public/sw.js) saves the app shell itself; pictures and MP3s are saved only here, after a grown-up taps.
import { sha256 } from './backup.ts'
import { logEvent } from './log.ts'

export interface Entry {
  url: string
  size: number
  sha256: string
}
export interface AssetManifest {
  build: string
  shell: Entry[]
  content: Entry[]
  /** Speaking Coach pack (/models/…) and this build's Coach chunk (/assets/speaking/…): saved only on "Download model". */
  speaking?: Entry[]
}
export type Readiness = { ready: true } | { ready: false; reason: string }

export const CONTENT_CACHE = 'le-content'
/** The build of the page running now (index.html, set by scripts/build-offline.mjs); 'dev' under the Vite dev server. */
export function runningBuild(): string {
  const b = globalThis.document?.querySelector<HTMLMetaElement>('meta[name="app-build"]')?.content ?? ''
  return /^[0-9a-f]{12}$/.test(b) ? b : 'dev'
}

/**
 * Pure: is everything this build needs saved, with the right hashes? `coach`: a player on this device has the Speaking
 * Coach on, so its model pack, runtime and Coach chunk count too (p6-local-inference D2, PHASE-6 §5.1).
 */
export function readiness(
  m: AssetManifest,
  now: { build: string; controlled: boolean; shell: Set<string> | null; saved: Map<string, string>; coach?: { need: Entry[]; saved: Map<string, string> } },
): Readiness {
  if (!now.controlled) return { ready: false, reason: 'Reload the page once to finish setting up.' }
  if (m.build !== now.build) return { ready: false, reason: 'A new version is ready. Reload the page.' }
  if (!now.shell || m.shell.some((e) => !now.shell!.has(e.url))) return { ready: false, reason: 'The app isn’t saved yet. Reload the page.' }
  const left = m.content.filter((e) => now.saved.get(e.url) !== e.sha256).length
  if (left) return { ready: false, reason: `${left} of ${m.content.length} pictures and recordings to save.` }
  if (now.coach?.need.some((e) => now.coach!.saved.get(e.url) !== e.sha256)) return { ready: false, reason: 'The speaking model isn’t saved yet. Download it in Local Speaking Coach.' }
  return { ready: true }
}

/**
 * The page just loaded runs build X: a new worker of build X (waiting, or still installing) may take over at once, since
 * this page already is that version. A worker of another build keeps waiting, so tabs of the old build keep their files.
 */
export function adoptWorker(reg: ServiceWorkerRegistration) {
  const ask = (w: ServiceWorker | null) => w?.postMessage({ type: 'take-over', build: runningBuild() })
  ask(reg.waiting ?? reg.installing)
  reg.addEventListener('updatefound', () => ask(reg.installing))
}

export const supported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof caches !== 'undefined'

async function loadManifest(): Promise<AssetManifest | null> {
  try {
    const m = await (await fetch('/asset-manifest.json', { cache: 'no-store' })).json()
    return m && Array.isArray(m.shell) && Array.isArray(m.content) ? m : null
  } catch {
    return null // dev server, or offline before anything was saved
  }
}

/** url path → x-sha256 of every file saved in these caches (default: the pictures and MP3s). */
export async function savedContent(names = [CONTENT_CACHE]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  for (const name of names) {
    const cache = await caches.open(name)
    for (const req of await cache.keys()) {
      const res = await cache.match(req)
      out.set(new URL(req.url).pathname, res?.headers.get('x-sha256') ?? '')
    }
  }
  return out
}

/**
 * Checked for real every time (the browser may clear Cache Storage); never stored as a flag. Never throws.
 * `coachModels`: the model chosen by each player with the Speaking Coach on (empty when none, or the flag is off).
 */
export async function offlineStatus(coachModels: string[] = []): Promise<'unsupported' | Readiness> {
  if (!supported()) return 'unsupported'
  try {
    const m = await loadManifest()
    if (!m) return { ready: false, reason: 'The list of files didn’t load.' }
    const build = runningBuild()
    const name = 'le-shell-' + build
    const shell = (await caches.has(name)) ? new Set((await (await caches.open(name)).keys()).map((r) => new URL(r.url).pathname)) : null
    // The Coach code (and its model list) loads only when a player has the Coach on: never in the app's first download.
    const coach = coachModels.length ? await (await import('./speaking/asr/modelCache.ts')).coachFiles(m, coachModels, build) : undefined
    return readiness(m, { build, controlled: !!navigator.serviceWorker.controller, shell, saved: await savedContent(), coach })
  } catch {
    return { ready: false, reason: 'This browser didn’t answer. Try again later.' }
  }
}

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
const digest = async (buf: ArrayBuffer) => hex(crypto.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-256', buf)) : sha256(new Uint8Array(buf)))

/**
 * Downloads every picture and MP3 not yet saved with the right hash, one at a time, checks its SHA-256 and saves it.
 * A file with the wrong hash is never saved and is logged. Never throws. `full`: the browser ran out of space, so it stopped
 * there (files saved so far stay saved and are skipped next time).
 */
export async function saveForOffline(onProgress: (done: number, total: number) => void): Promise<{ failed: number; full: boolean }> {
  const m = await loadManifest()
  if (!m || !supported()) return { failed: 1, full: false }
  let cache: Cache, saved: Map<string, string>
  try {
    cache = await caches.open(CONTENT_CACHE)
    saved = await savedContent()
  } catch {
    logEvent('offline-save')
    return { failed: m.content.length, full: false }
  }
  let failed = 0
  for (const [i, e] of m.content.entries()) {
    onProgress(i + 1, m.content.length)
    if (saved.get(e.url) === e.sha256) continue
    try {
      if (saved.has(e.url)) await cache.delete(e.url) // an older copy: the service worker would answer with it
      const res = await fetch(e.url, { cache: 'no-store' })
      const buf = res.ok ? await res.arrayBuffer() : null
      if (!buf || (await digest(buf)) !== e.sha256) throw new Error('hash')
      const type = res.headers.get('content-type') ?? 'application/octet-stream'
      await cache.put(e.url, new Response(buf, { headers: { 'content-type': type, 'x-sha256': e.sha256 } }))
    } catch (err) {
      logEvent('offline-save', e.url)
      if ((err as Error)?.name === 'QuotaExceededError') return { failed: m.content.length - i, full: true }
      failed++
    }
  }
  return { failed, full: false }
}
