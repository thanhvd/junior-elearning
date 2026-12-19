import { afterEach, describe, expect, it, vi } from 'vitest'
import { offlineStatus, readiness, type AssetManifest } from './offline.ts'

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

  it('no service worker controls the page → not ready', () => expect(readiness(m, { ...all(), controlled: false }).ready).toBe(false))

  it('the page runs another build than the list → not ready', () => expect(readiness(m, { ...all(), build: 'fff000fff000' })).toEqual({ ready: false, reason: 'A new version is ready. Reload the page.' }))

  it('no service worker in this browser (plain http) → unsupported, never throws', async () => {
    vi.stubGlobal('navigator', {})
    expect(await offlineStatus()).toBe('unsupported')
  })
})
