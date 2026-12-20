// D6, inventory B01 (p6-local-inference): Coach consent per player at `…:coach`, Off by default, kept apart by profileId.
import { describe, expect, it } from 'vitest'
import lock from '../../speaking-models.lock.json'
import { fakeBackend } from '../fake-backend.ts'
import type { Profile } from '../profiles.ts'
import { createStore, PREFIX } from '../storage.ts'
import { coachAvailable, coachKey, defaultModel, MODEL_IDS, readCoach, saveCoach } from './coachSettings.ts'

describe('coach settings', () => {
  it('a new player: Off, the device policy model, nothing saved', () => {
    const b = fakeBackend()
    expect(readCoach(createStore(b), 'p-000001')).toEqual({ enabled: false, modelId: defaultModel(), saveText: false, consentAt: null })
    expect([...b.data.keys()]).toEqual([])
  })

  it('two players with the same name keep their own settings, by profileId', () => {
    const b = fakeBackend()
    const s = createStore(b)
    const same = (id: string): Profile => ({ profileId: id, displayName: 'Minh', normalizedName: 'minh', avatarId: 'fox', createdAt: 1, version: 1 })
    const [a, c] = [same('minh-00001'), same('minh-00002')]
    saveCoach(s, a.profileId, { enabled: true, modelId: 'Xenova/whisper-base.en', saveText: false, consentAt: null })
    expect(readCoach(s, a.profileId)).toMatchObject({ enabled: true, modelId: 'Xenova/whisper-base.en' })
    expect(readCoach(s, a.profileId).consentAt).toMatch(/^\d{4}-\d\d-\d\dT/)
    expect(readCoach(s, c.profileId).enabled).toBe(false)
    expect([...b.data.keys()]).toEqual([PREFIX + coachKey(a.profileId)])
    expect(b.data.get(PREFIX + coachKey(a.profileId))).not.toContain('Minh')
  })

  it('turning it off clears the consent time; "Save speaking text" is kept as the grown-up set it (D7), Off by default', () => {
    const s = createStore(fakeBackend())
    expect(readCoach(s, 'p-000001').saveText).toBe(false)
    saveCoach(s, 'p-000001', { enabled: true, modelId: defaultModel(), saveText: true, consentAt: null })
    expect(readCoach(s, 'p-000001').saveText).toBe(true)
    saveCoach(s, 'p-000001', { ...readCoach(s, 'p-000001'), enabled: false })
    expect(readCoach(s, 'p-000001')).toMatchObject({ enabled: false, consentAt: null, saveText: true })
    saveCoach(s, 'p-000001', { ...readCoach(s, 'p-000001'), saveText: false })
    expect(readCoach(s, 'p-000001').saveText).toBe(false)
  })

  it('damaged or unknown values → Off / default model', () => {
    const b = fakeBackend({ [PREFIX + 'p-000001:coach']: JSON.stringify({ v: 1, rev: 1, data: { enabled: 'yes', modelId: 'evil/model' } }) })
    expect(readCoach(createStore(b), 'p-000001')).toEqual({ enabled: false, modelId: defaultModel(), saveText: false, consentAt: null })
  })

  it('the model list is the lock’s', () => expect([...MODEL_IDS].sort()).toEqual(lock.models.map((m) => m.id).sort()))

  it('coachAvailable = flag ∧ enabled ∧ ready ∧ supported', () => {
    const on = { enabled: true, modelId: defaultModel(), saveText: false, consentAt: null }
    expect(coachAvailable({ flag: true, settings: on, ready: true, supported: true })).toBe(true)
    for (const k of ['flag', 'ready', 'supported'] as const) expect(coachAvailable({ flag: true, settings: on, ready: true, supported: true, [k]: false })).toBe(false)
    expect(coachAvailable({ flag: true, settings: { ...on, enabled: false }, ready: true, supported: true })).toBe(false)
  })
})
