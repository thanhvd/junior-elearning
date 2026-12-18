import { describe, expect, it } from 'vitest'
import { createStore, PREFIX, type Backend } from './storage.ts'

/** Fake localStorage. `fail` makes every setItem throw (blocked or full). */
function fakeBackend(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed))
  const b = {
    data,
    fail: false,
    getItem: (k: string) => data.get(k) ?? null,
    setItem(k: string, v: string) {
      if (b.fail) throw new DOMException('quota', 'QuotaExceededError')
      data.set(k, v)
    },
  }
  return b
}
const env = (rev: number, data: unknown) => JSON.stringify({ v: 1, rev, data })

describe('storage', () => {
  it('increments the revision on every write', () => {
    const b = fakeBackend()
    const s = createStore(b)
    expect(s.write('profiles', ['a'])).toBe('ok')
    expect(s.write('profiles', ['a', 'b'])).toBe('ok')
    expect(JSON.parse(b.data.get(PREFIX + 'profiles')!)).toEqual({ v: 1, rev: 2, data: ['a', 'b'] })
  })

  it('refuses to overwrite a newer revision from another tab', () => {
    const b = fakeBackend({ [PREFIX + 'p1:draft:t']: env(4, 'mine') })
    const s = createStore(b)
    expect(s.read('p1:draft:t')).toBe('mine')
    b.data.set(PREFIX + 'p1:draft:t', env(5, 'other tab')) // tab B saved
    expect(s.write('p1:draft:t', 'mine again')).toBe('stale')
    expect(JSON.parse(b.data.get(PREFIX + 'p1:draft:t')!).data).toBe('other tab')
    expect(s.status().stale).toBe(true)
    expect(s.write('profiles', [])).toBe('stale') // every edit is blocked until reload
  })

  it('refuses when another tab created a key this page read as empty', () => {
    const b = fakeBackend()
    const s = createStore(b)
    expect(s.read('p1:draft:t')).toBeNull()
    b.data.set(PREFIX + 'p1:draft:t', env(1, 'other tab'))
    expect(s.write('p1:draft:t', 'mine')).toBe('stale')
  })

  it('goes stale on a storage event for a key this page uses, not for others', () => {
    const s = createStore(fakeBackend())
    s.read('p1:draft:t')
    s.externalChange(PREFIX + 'p2:draft:t')
    s.externalChange('littleExplorer:p1:v1:profiles')
    expect(s.status().stale).toBe(false)
    s.externalChange(PREFIX + 'p1:draft:t')
    expect(s.status().stale).toBe(true)
  })

  it('moves unreadable data aside, keeps the original text, and carries on', () => {
    const b = fakeBackend({ [PREFIX + 'p1:draft:t']: '{broken', [PREFIX + 'p2:draft:t']: env(1, 'fine') })
    const s = createStore(b, () => 123)
    expect(s.read('p1:draft:t')).toBeNull()
    expect(b.data.get(PREFIX + 'quarantine:p1:draft:t:123')).toBe('{broken')
    expect(s.status().quarantined).toEqual(['p1:draft:t'])
    expect(s.read('p2:draft:t')).toBe('fine')
    expect(s.write('p1:draft:t', 'new')).toBe('ok')
  })

  it('treats an unknown format version as unreadable', () => {
    const b = fakeBackend({ [PREFIX + 'profiles']: JSON.stringify({ v: 9, rev: 1, data: [] }) })
    const s = createStore(b, () => 1)
    expect(s.read('profiles')).toBeNull()
    expect(b.data.has(PREFIX + 'quarantine:profiles:1')).toBe(true)
  })

  it('never writes over unreadable data it could not copy', () => {
    const b = fakeBackend({ [PREFIX + 'profiles']: '{broken' })
    b.fail = true
    const s = createStore(b)
    expect(s.read('profiles')).toBeNull()
    expect(s.write('profiles', ['x'])).toBe('failed')
    expect(b.data.get(PREFIX + 'profiles')).toBe('{broken')
  })

  it('keeps work in memory when saving fails, and deletes nothing', () => {
    const b = fakeBackend({ [PREFIX + 'profiles']: env(1, ['old']) })
    const s = createStore(b)
    b.fail = true
    expect(s.write('profiles', ['old', 'new'])).toBe('failed')
    expect(s.read('profiles')).toEqual(['old', 'new'])
    expect(s.status().ephemeral).toBe(true)
    expect(JSON.parse(b.data.get(PREFIX + 'profiles')!).data).toEqual(['old'])
    expect(s.write('profiles', ['old', 'new', 'more'])).toBe('failed') // not mistaken for another tab
    expect(s.read('profiles')).toEqual(['old', 'new', 'more'])
  })

  it('works in memory when localStorage is blocked entirely', () => {
    const s = createStore(null)
    expect(s.status().ephemeral).toBe(true)
    expect(s.write('profiles', ['a'])).toBe('failed')
    expect(s.read('profiles')).toEqual(['a'])
  })

  it('only reads hk1:v1 keys, never the prototype ones', () => {
    const b = fakeBackend({ 'littleExplorer:p1:v1:profiles': '[{"name":"Mây"}]' })
    const reads: string[] = []
    const spy: Backend = { getItem: (k) => (reads.push(k), b.getItem(k)), setItem: b.setItem }
    const s = createStore(spy)
    expect(s.read('profiles')).toBeNull()
    expect(reads.every((k) => k.startsWith(PREFIX))).toBe(true)
  })
})
