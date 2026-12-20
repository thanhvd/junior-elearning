// A07 (p6-local-inference D1): byte progress against the manifest, resume after a dropped connection, no space, a file
// with the wrong SHA-256 never saved, Cancel, Ready only after warm-up, remove = cache entries only, old pack kept.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { files, runtime, warm } = vi.hoisted(() => {
  const { createHash } = require('node:crypto') as typeof import('node:crypto')
  const sha = (s: string) => createHash('sha256').update(s).digest('hex')
  const file = (url: string, n: number) => ({ url, size: n, sha256: sha('x'.repeat(n)) })
  return {
    files: [file('/models/Xenova/whisper-tiny.en/rev2/a.onnx', 100), file('/models/Xenova/whisper-tiny.en/rev2/b.json', 200)],
    runtime: [file('/models/ort/1.0/ort-wasm-simd-threaded.asyncify.wasm', 300), file('/models/ort/1.0/LICENSE', 10)],
    warm: { fn: (_id: string): Promise<'wasm'> => Promise.resolve('wasm') },
  }
})
vi.mock('./modelManifest.ts', () => {
  const p = { id: 'Xenova/whisper-tiny.en', revision: 'rev2', files, runtime, path: '/models/Xenova/whisper-tiny.en/rev2', dtype: 'q8', tier: 'light', licence: '', bytes: 610 }
  const base = { ...p, id: 'Xenova/whisper-base.en', path: '/models/Xenova/whisper-base.en/rev2' }
  return { MIB: 1048576, ortVersion: '1.0', pack: (id: string) => [p, base].find((x) => x.id === id), deviceFiles: () => [...files, ...runtime] }
})
vi.mock('./asrClient.ts', () => ({ asr: { warm: (id: string) => warm.fn(id), loadedModel: () => null, dispose: () => {} } }))

import { cancelDownload, complete, download, modelState, pruneOld, remove, startDownload } from './modelCache.ts'

const TOTAL = 610
const body = (url: string) => 'x'.repeat([...files, ...runtime].find((f) => f.url === url)!.size)
const store = new Map<string, Map<string, Response>>()
const fakeCaches = {
  has: async (n: string) => store.has(n),
  open: async (n: string) => {
    if (!store.has(n)) store.set(n, new Map())
    const c = store.get(n)!
    return {
      match: async (u: string) => c.get(u)?.clone(),
      put: async (u: string, r: Response) => void c.set(u, r),
      keys: async () => [...c.keys()].map((u) => new Request('http://x' + u)),
      delete: async (u: string) => c.delete(u),
    }
  },
  keys: async () => [...store.keys()],
  delete: async (n: string) => store.delete(n),
}
let fetched: string[] = []
let quota = 1e9
let failOn: string | null = null
let wrongOn: string | null = null
const ls = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() }

beforeEach(() => {
  store.clear()
  fetched = []
  quota = 1e9
  failOn = wrongOn = null
  vi.stubGlobal('caches', fakeCaches)
  vi.stubGlobal('localStorage', ls)
  vi.stubGlobal('navigator', { storage: { estimate: async () => ({ usage: 0, quota }) }, userAgent: 'test' })
  vi.stubGlobal('fetch', async (url: string, init?: { signal?: AbortSignal }) => {
    if (url === '/asset-manifest.json') return new Response('{}', { status: 404 })
    if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError')
    fetched.push(url)
    if (url === failOn) throw new TypeError('Failed to fetch') // the connection dropped
    return new Response(url === wrongOn ? 'y'.repeat(body(url).length) : body(url))
  })
})
afterEach(() => vi.unstubAllGlobals())

const ID = 'Xenova/whisper-tiny.en'
const run = (signal?: AbortSignal) => {
  const seen: [number, number][] = []
  return download(ID, (r, t) => seen.push([r, t]), signal).then((result) => ({ result, seen }))
}

describe('download', () => {
  it('progress = bytes received / bytes of the manifest, ending at 100 %', async () => {
    const { result, seen } = await run()
    expect(result).toBe('ok')
    expect(seen[0]).toEqual([0, TOTAL])
    expect(seen.at(-1)).toEqual([TOTAL, TOTAL])
    expect(seen.every(([r], i) => i === 0 || r >= seen[i - 1][0])).toBe(true)
    expect(await complete(ID)).toBe(true)
    expect([...store.keys()].sort()).toEqual(['le-model-Xenova/whisper-tiny.en@rev2', 'le-model-ort-1.0'])
    const saved = await (await fakeCaches.open('le-model-ort-1.0')).match(runtime[0].url)
    expect(saved?.headers.get('content-type')).toBe('application/wasm')
  })

  it('A07: the connection drops halfway → error, checked files kept, not complete; the next try fetches only what is missing', async () => {
    failOn = files[1].url
    expect((await run()).result).toBe('network')
    expect(await complete(ID)).toBe(false)
    failOn = null
    fetched = []
    const { result, seen } = await run()
    expect(result).toBe('ok')
    expect(fetched).toEqual([files[1].url, ...runtime.map((f) => f.url)])
    expect(seen[0]).toEqual([100, TOTAL]) // resumes from what was saved
  })

  it('A07: not enough space (estimate) → no-space, nothing fetched', async () => {
    quota = 600 // < 1.1 × 610
    expect((await run()).result).toBe('no-space')
    expect(fetched).toEqual([])
  })

  it('A07: the browser refuses to store (quota) → no-space', async () => {
    const open = fakeCaches.open
    vi.stubGlobal('caches', { ...fakeCaches, open: async (n: string) => ({ ...(await open(n)), put: async () => Promise.reject(new DOMException('full', 'QuotaExceededError')) }) })
    expect((await run()).result).toBe('no-space')
  })

  it('a file with the wrong SHA-256 → bad-file, never saved', async () => {
    wrongOn = files[0].url
    expect((await run()).result).toBe('bad-file')
    expect(await (await fakeCaches.open('le-model-Xenova/whisper-tiny.en@rev2')).match(files[0].url)).toBeUndefined()
  })

  it('Cancel → cancelled', async () => {
    const abort = new AbortController()
    abort.abort()
    expect((await run(abort.signal)).result).toBe('cancelled')
  })
})

describe('state', () => {
  it('Ready only after the files AND the warm-up', async () => {
    let done!: () => void
    warm.fn = () => new Promise((r) => (done = () => r('wasm')))
    const p = startDownload(ID)
    await vi.waitFor(() => expect(modelState(ID)?.state).toBe('warming-up'))
    done()
    await p
    expect(modelState(ID)).toEqual({ state: 'ready' })
  })

  it('another model’s download starting during the warm-up never leaves this one on "Getting ready…"', async () => {
    let done!: () => void
    warm.fn = () => new Promise((r) => (done = () => r('wasm')))
    const p = startDownload(ID)
    await vi.waitFor(() => expect(modelState(ID)?.state).toBe('warming-up'))
    let release!: () => void
    const hold = new Promise<void>((r) => (release = r))
    const plain = fetch
    vi.stubGlobal('fetch', async (url: string, init?: { signal?: AbortSignal }) => (url.includes('whisper-base') ? (await hold, plain(url, init)) : plain(url, init)))
    store.delete('le-model-ort-1.0') // the base pack has something to fetch, so its download stays running
    const other = startDownload('Xenova/whisper-base.en')
    await vi.waitFor(() => expect(modelState('Xenova/whisper-base.en')?.state).toBe('downloading'))
    done()
    await p
    expect(modelState(ID)).toEqual({ state: 'ready' })
    cancelDownload()
    release()
    await other
  })

  it('A09: warm-up out of memory → error out-of-memory, not Ready', async () => {
    warm.fn = () => Promise.reject(Object.assign(new Error('oom'), { code: 'out-of-memory' }))
    await startDownload(ID)
    expect(modelState(ID)).toEqual({ state: 'error', error: 'out-of-memory' })
  })

  it('a dropped connection → error, not Ready', async () => {
    failOn = runtime[0].url
    await startDownload(ID)
    expect(modelState(ID)).toEqual({ state: 'error', error: 'network' })
  })
})

describe('remove and update', () => {
  it('remove deletes only this model’s caches (runtime too when no model is left); localStorage untouched', async () => {
    await run()
    store.set('le-model-Xenova/whisper-base.en@r1', new Map())
    store.set('le-content', new Map())
    await remove(ID)
    expect([...store.keys()].sort()).toEqual(['le-content', 'le-model-Xenova/whisper-base.en@r1', 'le-model-ort-1.0'])
    await remove('Xenova/whisper-base.en')
    expect([...store.keys()]).toEqual(['le-content'])
    expect(ls.setItem).not.toHaveBeenCalled()
    expect(ls.removeItem).not.toHaveBeenCalled()
  })

  it('an older revision stays while the new one fails, and goes only once the new one is ready', async () => {
    store.set('le-model-Xenova/whisper-tiny.en@rev1', new Map([['/models/Xenova/whisper-tiny.en/rev1/a.onnx', new Response('old')]]))
    store.set('le-model-ort-0.9', new Map())
    failOn = files[0].url
    expect((await run()).result).toBe('network')
    expect(store.has('le-model-Xenova/whisper-tiny.en@rev1')).toBe(true)
    failOn = null
    expect((await run()).result).toBe('ok')
    await pruneOld(ID)
    expect([...store.keys()].sort()).toEqual(['le-model-Xenova/whisper-tiny.en@rev2', 'le-model-ort-1.0'])
  })
})
