import { describe, expect, it } from 'vitest'
import { fakeBackend } from './fake-backend.ts'
import { readSettings, saveSettings } from './settings.ts'
import { createStore, PREFIX } from './storage.ts'

const env = (data: unknown) => JSON.stringify({ v: 1, rev: 1, data })

describe('settings (D6)', () => {
  it('no saved key → the defaults', () => {
    expect(readSettings(createStore(fakeBackend()))).toEqual({ text: 'normal', motion: 'device', effects: true, log: true })
  })

  it('an odd value falls back to the default for that field only', () => {
    const b = fakeBackend({ [PREFIX + 'settings']: env({ text: 'huge', motion: 'reduce', effects: 'no' }) })
    expect(readSettings(createStore(b))).toEqual({ text: 'normal', motion: 'reduce', effects: true, log: true })
  })

  it('saves at hk1:v1:settings, a key with no player id', () => {
    const b = fakeBackend()
    const s = createStore(b)
    saveSettings(s, { text: 'large', motion: 'device', effects: false, log: false })
    expect([...b.data.keys()]).toEqual([PREFIX + 'settings'])
    expect(readSettings(createStore(b))).toEqual({ text: 'large', motion: 'device', effects: false, log: false })
  })

  it('a refused write still returns the new settings and the page keeps them; the store says it cannot save', () => {
    const b = fakeBackend()
    b.fail = true
    const s = createStore(b)
    const next = { text: 'xlarge', motion: 'reduce', effects: true, log: true } as const
    expect(saveSettings(s, next)).toEqual(next)
    expect(readSettings(s)).toEqual(next)
    expect(s.status().ephemeral).toBe(true)
  })
})
