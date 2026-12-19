import { describe, expect, it } from 'vitest'
import { createStore, PREFIX, type Backend } from './storage.ts'
import { fakeBackend } from './fake-backend.ts'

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

  it('another tab writing the technical log or the Device check test value never makes this page out of date', () => {
    const s = createStore(fakeBackend())
    s.read('log') // even if something read them through the store
    s.read('device-check')
    s.externalChange(PREFIX + 'log')
    s.externalChange(PREFIX + 'device-check')
    expect(s.status().stale).toBe(false)
  })

  it('settings are last write wins: another tab changing them never makes this page out of date', () => {
    const b = fakeBackend()
    const s = createStore(b)
    s.read('p1:draft:t')
    expect(s.write('settings', { text: 'normal' })).toBe('ok')
    b.data.set(PREFIX + 'settings', env(7, { text: 'large' })) // the grown-up's tab
    s.externalChange(PREFIX + 'settings')
    expect(s.status().stale).toBe(false)
    expect(s.read('settings')).toEqual({ text: 'large' })
    b.data.set(PREFIX + 'settings', env(8, { text: 'xlarge' })) // no event yet
    expect(s.write('settings', { text: 'normal' })).toBe('ok')
    expect(JSON.parse(b.data.get(PREFIX + 'settings')!)).toEqual({ v: 1, rev: 9, data: { text: 'normal' } })
    expect(s.write('p1:draft:t', 'answer')).toBe('ok') // the child's work still saves
  })

  it('moves unreadable data aside, keeps the original text, and carries on', () => {
    const b = fakeBackend({ [PREFIX + 'p1:draft:t']: '{broken', [PREFIX + 'p2:draft:t']: env(1, 'fine') })
    const s = createStore(b, () => 123)
    expect(s.read('p1:draft:t')).toBeNull()
    expect(b.data.get(PREFIX + 'quarantine:p1:draft:t:123')).toBe('{broken')
    expect(s.status().quarantined).toEqual(['p1:draft:t'])
    expect(s.read('p2:draft:t')).toBe('fine')
    // Read again (every render does): no second copy, no second notice.
    expect(s.read('p1:draft:t')).toBeNull()
    expect([...b.data.keys()].filter((k) => k.includes('quarantine'))).toHaveLength(1)
    expect(s.status().quarantined).toEqual(['p1:draft:t'])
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
    const spy: Backend = { getItem: (k) => (reads.push(k), b.getItem(k)), setItem: b.setItem, removeItem: b.removeItem, key: b.key, length: 0 }
    const s = createStore(spy)
    expect(s.read('profiles')).toBeNull()
    expect(reads.every((k) => k.startsWith(PREFIX))).toBe(true)
  })

  it('lists keys on the device and keys held only in this page', () => {
    const b = fakeBackend({ [PREFIX + 'p1:attempt:a']: env(1, 'a'), [PREFIX + 'p2:attempt:x']: env(1, 'x'), 'p1:attempt:raw': 'other app' })
    const s = createStore(b)
    b.fail = true
    expect(s.write('p1:attempt:b', 'b')).toBe('failed')
    expect(s.keys('p1:attempt:').sort()).toEqual(['p1:attempt:a', 'p1:attempt:b'])
    b.listFails = true
    expect(s.keys('p1:attempt:')).toEqual(['p1:attempt:b'])
  })
})
