import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBackend } from './fake-backend.ts'
import { clearLog, LOG_KEY, logEvent, logText, readLog, setLogScreen } from './log.ts'
import { createStore, PREFIX, probeStorage } from './storage.ts'

let ls: ReturnType<typeof fakeBackend>
beforeEach(() => {
  ls = fakeBackend()
  vi.stubGlobal('localStorage', ls)
})
afterEach(() => vi.unstubAllGlobals())

describe('technical log (D7)', () => {
  it('keeps the 50 newest events: the 51st drops the first', () => {
    for (let i = 0; i < 51; i++) logEvent('image-error', `/content/p${i}.png`)
    const list = readLog()
    expect(list).toHaveLength(50)
    expect(list[0].safe).toBe('/content/p1.png')
    expect(list[49].safe).toBe('/content/p50.png')
  })

  it('records time, version, screen, code and a safe path only (no query, no other origin)', () => {
    setLogScreen('stage')
    logEvent('audio-error', '/content/mock-test-1/task-1.mp3?x=1')
    logEvent('script-error', 'https://other.example/evil.js?token=1')
    const [a, b] = readLog()
    expect(Object.keys(a).sort()).toEqual(['at', 'code', 'safe', 'screen', 'v'])
    expect(a).toMatchObject({ v: __APP_VERSION__, screen: 'stage', code: 'audio-error', safe: '/content/mock-test-1/task-1.mp3' })
    expect(b.safe).toBe('https://other.example')
    expect(logText(readLog()).split('\n')[0]).toContain('script-error')
  })

  it('writes nothing when Technical log is off in Settings', () => {
    ls.setItem(PREFIX + 'settings', JSON.stringify({ v: 1, rev: 1, data: { text: 'normal', motion: 'device', effects: true, log: false } }))
    logEvent('image-error', '/content/a.png')
    expect(ls.data.has(LOG_KEY)).toBe(false)
  })

  it('never throws when the browser refuses to save', () => {
    ls.fail = true
    expect(() => logEvent('render-error', 'TypeError')).not.toThrow()
    vi.stubGlobal('localStorage', undefined)
    expect(() => logEvent('render-error')).not.toThrow()
    expect(readLog()).toEqual([])
  })

  it('a damaged draft of "Mây" logs its type only: no name, no profileId', () => {
    const id = 'p-7f3a9c'
    ls.setItem(PREFIX + 'profiles', JSON.stringify({ v: 1, rev: 1, data: [{ profileId: id, displayName: 'Mây' }] }))
    ls.setItem(`${PREFIX}${id}:draft:discovery-garden`, '{broken Mây')
    const s = createStore(ls)
    expect(s.read(`${id}:draft:discovery-garden`)).toBeNull()
    expect(readLog()).toMatchObject([{ code: 'damaged-data', safe: 'draft' }])
    const raw = ls.getItem(LOG_KEY)!
    expect(raw).not.toContain('Mây')
    expect(raw).not.toContain(id)
  })

  it('logs the first failed write of the session once', () => {
    const s = createStore(ls)
    const log = fakeBackend() // the device refuses the store's writes, but the log has room
    vi.stubGlobal('localStorage', log)
    ls.fail = true
    s.write('profiles', ['a'])
    s.write('profiles', ['a', 'b'])
    expect(JSON.parse(log.getItem(LOG_KEY)!).map((e: { code: string }) => e.code)).toEqual(['storage-failed'])
  })

  it('Clear log empties the list and leaves every other key as it was', () => {
    ls.setItem(PREFIX + 'profiles', 'x')
    logEvent('image-error', '/content/a.png')
    clearLog()
    expect(readLog()).toEqual([])
    expect(ls.getItem(PREFIX + 'profiles')).toBe('x')
  })

  it('Device check storage probe leaves no test key and touches no other key', () => {
    ls.setItem(PREFIX + 'profiles', 'x')
    expect(probeStorage(ls)).toBe(true)
    expect([...ls.data.keys()]).toEqual([PREFIX + 'profiles'])
    ls.fail = true
    expect(probeStorage(ls)).toBe(false)
    expect(ls.getItem(PREFIX + 'profiles')).toBe('x')
    expect(probeStorage(null)).toBe(false)
  })
})
