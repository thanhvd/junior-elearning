import { afterEach, describe, expect, it, vi } from 'vitest'
import { offlineStatus, readiness, saveForOffline, type AssetManifest } from './offline.ts'

const m: AssetManifest = {
  build: 'abc123abc123',
  shell: [{ url: '/', size: 1, sha256: 's0' }, { url: '/assets/index-x.js', size: 1, sha256: 's1' }],
  content: [{ url: '/content/a.jpg', size: 1, sha256: 'h1' }, { url: '/content/t.mp3', size: 1, sha256: 'h2' }],
}
const all = () => ({ build: 'abc123abc123', controlled: true, shell: new Set(['/', '/assets/index-x.js', '/asset-manifest.json']), saved: new Map([['/content/a.jpg', 'h1'], ['/content/t.mp3', 'h2']]) })

describe('Ready offline (D4)', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('every file saved with the right hash → ready', () => expect(readiness(m, all())).toEqual({ ready: true }))

  it('a shell file missing → not ready, with a reason', () => {
    const now = all()
    now.shell.delete('/assets/index-x.js')
    expect(readiness(m, now)).toEqual({ ready: false, reason: 'The app isn’t saved yet. Reload the page.' })
    expect(readiness(m, { ...all(), shell: null }).ready).toBe(false)
  })

  it('a content file saved with another hash (a new build changed a picture) → not ready', () => {
    const now = all()
    now.saved.set('/content/a.jpg', 'old')
    expect(readiness(m, now)).toEqual({ ready: false, reason: '1 of 2 pictures and recordings to save.' })
    now.saved.clear()
    expect(readiness(m, now)).toEqual({ ready: false, reason: '2 of 2 pictures and recordings to save.' })
  })

  it('a player has the Speaking Coach on and the model pack is missing → not ready (p6-local-inference D2)', () => {
    const need = [{ url: '/models/Xenova/whisper-tiny.en/r/onnx/encoder_model_quantized.onnx', size: 1, sha256: 'm1' }, { url: '/assets/speaking/asr.worker-x.js', size: 1, sha256: 'w1' }]
    expect(readiness(m, { ...all(), coach: { need, saved: new Map() } })).toEqual({ ready: false, reason: 'The speaking model isn’t saved yet. Download it in Local Speaking Coach.' })
    expect(readiness(m, { ...all(), coach: { need, saved: new Map([[need[0].url, 'm1']]) } }).ready).toBe(false) // the Coach chunk too
    expect(readiness(m, { ...all(), coach: { need, saved: new Map([[need[0].url, 'm1'], [need[1].url, 'w1']]) } })).toEqual({ ready: true })
  })

  it('the Coach off (no coach list) → as before', () => expect(readiness(m, { ...all(), coach: undefined })).toEqual({ ready: true }))

  it('no service worker controls the page → not ready', () => expect(readiness(m, { ...all(), controlled: false }).ready).toBe(false))

  it('the page runs another build than the list → not ready', () => expect(readiness(m, { ...all(), build: 'fff000fff000' })).toEqual({ ready: false, reason: 'A new version is ready. Reload the page.' }))

  it('no service worker in this browser (plain http) → unsupported, never throws', async () => {
    vi.stubGlobal('navigator', {})
    expect(await offlineStatus()).toBe('unsupported')
  })
})

describe('Save for offline use (D4)', () => {
  afterEach(() => vi.unstubAllGlobals())
  const files = ['/content/a.jpg', '/content/b.jpg', '/content/c.mp3']
  const body = (url: string) => new TextEncoder().encode('file ' + url)
  const hex = async (b: Uint8Array<ArrayBuffer>) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('')
  async function stub(put: (url: string) => void, open?: () => never) {
    const content = await Promise.all(files.map(async (url) => ({ url, size: 1, sha256: await hex(body(url)) })))
    const fetched: string[] = []
    vi.stubGlobal('navigator', { serviceWorker: {} })
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
    vi.stubGlobal('fetch', async (url: string) => {
      if (url === '/asset-manifest.json') return new Response(JSON.stringify({ build: 'b', shell: [], content }))
      fetched.push(url)
      return new Response(body(url))
    })
    const cache = { keys: async () => [], match: async () => undefined, delete: async () => true, put: async (url: string) => put(url) }
    vi.stubGlobal('caches', { open: open ?? (async () => cache) })
    return fetched
  }

  it('the browser runs out of space part-way → stops there, says full, never throws', async () => {
    const fetched = await stub((url) => {
      if (url === '/content/b.jpg') throw new DOMException('full', 'QuotaExceededError')
    })
    expect(await saveForOffline(() => {})).toEqual({ failed: 2, full: true })
    expect(fetched).toEqual(['/content/a.jpg', '/content/b.jpg']) // no 400 more downloads that cannot be kept
  })

  it('Cache Storage refuses to open → every file counted as not saved, never throws', async () => {
    await stub(() => {}, () => {
      throw new DOMException('no', 'SecurityError')
    })
    expect(await saveForOffline(() => {})).toEqual({ failed: 3, full: false })
  })

  it('all saved → nothing failed', async () => {
    await stub(() => {})
    expect(await saveForOffline(() => {})).toEqual({ failed: 0, full: false })
  })
})
