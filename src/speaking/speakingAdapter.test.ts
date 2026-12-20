import { describe, expect, it } from 'vitest'
import { listAttempts } from '../attempts.ts'
import { checkBackup, exportBackup } from '../backup.ts'
import { fakeBackend } from '../fake-backend.ts'
import { createStore } from '../storage.ts'
import type { SpeakingAttemptV1 } from './contracts.ts'
import { PREFIX } from '../storage.ts'
import { memoryAdapter, speakDraftKey, speakKey, speakTextKey, storeAdapter, type SpeakDraft, type SpeakRound, type StoredAttempt } from './speakingAdapter.ts'

const attempt = (attemptId: string): SpeakingAttemptV1 => ({
  schemaVersion: 1, attemptId, profileId: 'player-a', roundId: 'round-1', itemId: 'P6-01', stepId: 'main', sequence: 1,
  completedAt: '2026-12-20T02:00:00Z', durationMs: 4100, mode: 'self', rubricVersion: 'p6-r0', hintBeforeAttempt: false,
  assessment: { verdict: 'skipped', scope: 'none', content: 'not-applicable', grammar: 'not-required', reasonCodes: [], matchedConceptIds: [], feedbackKey: 'speaking.skipped', pronunciation: null },
})

describe('speaking adapter placeholder', () => {
  it('commits once per attemptId, at the expected revision, and keeps its own copy', async () => {
    const a = memoryAdapter()
    const first = attempt('att-1')
    expect(await a.commitAttempt(first, '0')).toEqual({ ok: true, revision: '1' })
    first.durationMs = 1
    expect(a.read('att-1')!.durationMs).toBe(4100)
    expect(await a.commitAttempt(attempt('att-1'), '1')).toEqual({ ok: false, error: 'duplicate' })
    expect(await a.commitAttempt(attempt('att-2'), '0')).toEqual({ ok: false, error: 'stale' })
    expect(await a.commitAttempt(attempt('att-2'), a.revision())).toEqual({ ok: true, revision: '2' })
    expect(a.read('att-2')!.assessment.pronunciation).toBeNull()
  })
})

describe('the app speaking adapter (UI-D5)', () => {
  const store = () => {
    const s = createStore(fakeBackend())
    s.write('profiles', [{ profileId: 'player-a', displayName: 'Mây', normalizedName: 'mây', avatarId: 'fox', createdAt: 1, version: 1 }])
    return s
  }
  const stored = (attemptId: string, itemId: string, verdict: SpeakingAttemptV1['assessment']['verdict'], at: string) =>
    ({ ...attempt(attemptId), profileId: 'player-a', itemId, completedAt: at, assessment: { ...attempt(attemptId).assessment, verdict }, policyVersion: 'p6-policy-2' })
  const draft = (): SpeakDraft => ({
    attemptId: 'round-1', testId: 'speak-colours', status: 'in-progress', answers: {}, profileId: 'player-a', roundId: 'round-1', source: { kind: 'game', game: 'colours' }, title: 'Colours & Numbers',
    cards: [{ id: 'P2C-01', title: 'Colours & Numbers' }, { id: 'P2C-02', title: 'Colours & Numbers' }], position: 1,
    results: { 'P2C-01': { verdict: 'verified', scope: 'answer', mode: 'local-ai', attemptIds: ['att-1'], hintBeforeAttempt: false, skipped: false } },
    contentVersion: 'practice-2', startedAt: 1, updatedAt: 2,
  })

  it('writes each try once at …:speak:{attemptId}, never over it; the history keeps each item’s latest verdict', () => {
    const s = store()
    const a = storeAdapter(s)
    expect(a.commitAttempt(stored('att-1', 'P2C-01', 'partial', '2026-12-20T02:00:00Z'))).toEqual({ ok: true, revision: '1' })
    expect(a.commitAttempt(stored('att-1', 'P2C-01', 'verified', '2026-12-20T02:00:01Z'))).toEqual({ ok: true, revision: '1' }) // skipped, idempotent (2.2)
    expect(s.read<StoredAttempt>(speakKey('player-a', 'att-1'))!.assessment.verdict).toBe('partial')
    a.commitAttempt(stored('att-2', 'P2C-01', 'verified', '2026-12-20T02:01:00Z'))
    a.commitAttempt(stored('att-3', 'P2C-01', 'technical-error', '2026-12-20T02:02:00Z'))
    expect([...a.history('player-a')]).toEqual([['P2C-01', 'verified']])
    expect(a.history('player-b').size).toBe(0)
  })

  it('a draft and a finished round have the shapes a schemaVersion 1 backup restores; the round stays out of the Phase 1–5 lists', async () => {
    const s = store()
    const a = storeAdapter(s)
    a.commitAttempt(stored('att-1', 'P2C-01', 'verified', '2026-12-20T02:00:00Z'))
    expect(a.saveDraft(draft())).toBe('ok')
    expect(s.keys('player-a:draft:speak-')).toEqual([speakDraftKey('player-a', 'round-1')])
    expect(a.drafts('player-a').map((d) => d.position)).toEqual([1])
    const file = await exportBackup(s, 'family', ['player-a'])
    expect(Object.keys(file.profiles[0].records).sort()).toEqual(['draft:speak-round-1', 'speak:att-1']) // backup v2 carries the tries (D6)
    expect('error' in (await checkBackup(JSON.stringify(file), []))).toBe(false)

    expect(a.finishRound(draft(), 'p6-r1', 'p6-policy-2', 99)).toBe('ok')
    expect(a.finishRound(draft(), 'p6-r1', 'p6-policy-2', 100)).toBe('ok') // written once: finishing again changes nothing
    expect(a.drafts('player-a')).toEqual([])
    const round = s.read<SpeakRound>('player-a:attempt:round-1')!
    expect(round).toMatchObject({ mode: 'speaking', rubricVersion: 'p6-r1', policyVersion: 'p6-policy-2', submittedAt: 99 })
    expect(round.cards).toEqual([
      { id: 'P2C-01', title: 'Colours & Numbers', outcome: 'not-assessed', ai: { verdict: 'verified', scope: 'answer', attemptIds: ['att-1'] }, mode: 'local-ai', hintBeforeAttempt: false, skipped: false },
      { id: 'P2C-02', title: 'Colours & Numbers', outcome: 'not-assessed', ai: { verdict: 'skipped', scope: 'none', attemptIds: [] }, mode: 'local-ai', hintBeforeAttempt: false, skipped: true },
    ])
    expect(listAttempts(s, 'player-a')).toEqual([])
    const again = await exportBackup(s, 'family', ['player-a'])
    expect('error' in (await checkBackup(JSON.stringify(again), []))).toBe(false)
  })
})

describe('hardening (p6-history-parent-hub 2.2, 2.3, C02, C03, C07)', () => {
  const players = [
    { profileId: 'minh-00001', displayName: 'Minh', normalizedName: 'minh', avatarId: 'fox', createdAt: 1, version: 1 },
    { profileId: 'minh-00002', displayName: 'minh ', normalizedName: 'minh', avatarId: 'owl', createdAt: 2, version: 1 },
  ]
  const tryOf = (profileId: string, attemptId: string, roundId = 'round-1'): StoredAttempt => ({ ...attempt(attemptId), profileId, roundId, mode: 'local-ai', policyVersion: 'p6-policy-2' })

  it('C02: two players with the same name: a try is kept only under its own profileId, never shown for the other', () => {
    const s = createStore(fakeBackend())
    s.write('profiles', players)
    const a = storeAdapter(s)
    a.commitAttempt(tryOf('minh-00001', 'att-1'))
    expect(a.attempts('minh-00001').map((t) => t.attemptId)).toEqual(['att-1'])
    expect(a.attempts('minh-00002')).toEqual([])
    // A record copied under the other player's key with the first player's id is never read for the other
    s.write(speakKey('minh-00002', 'att-x'), tryOf('minh-00001', 'att-x'))
    expect(a.attempts('minh-00002')).toEqual([])
  })

  it('C03: the same try again (Next twice, a repeated callback) is one record, the first one; finishing a round twice is one record', () => {
    const b = fakeBackend()
    const s = createStore(b)
    const a = storeAdapter(s)
    const first = tryOf('minh-00001', 'att-1')
    for (let i = 0; i < 3; i++) expect(a.commitAttempt({ ...first, durationMs: i })).toEqual({ ok: true, revision: '1' })
    expect(s.read<StoredAttempt>(speakKey('minh-00001', 'att-1'))!.durationMs).toBe(0)
    expect([...b.data.keys()].filter((k) => k.includes(':speak:'))).toHaveLength(1)
  })

  it('C07: another tab changed a draft → stale, nothing written over; a refused write stays in this page, nothing deleted, never "ok"', () => {
    const b = fakeBackend()
    const tab1 = createStore(b)
    const tab2 = createStore(b)
    const a1 = storeAdapter(tab1)
    const a2 = storeAdapter(tab2)
    const d: SpeakDraft = {
      attemptId: 'round-1', testId: 'speak-colours', status: 'in-progress', answers: {}, profileId: 'minh-00001', roundId: 'round-1', source: { kind: 'game', game: 'colours' }, title: 'Colours & Numbers',
      cards: [{ id: 'P2C-01', title: 'Colours & Numbers' }], position: 0, results: {}, contentVersion: 'practice-2', startedAt: 1, updatedAt: 1,
    }
    expect(a1.saveDraft(d)).toBe('ok')
    expect(a2.drafts('minh-00001')).toHaveLength(1)
    expect(a2.saveDraft({ ...d, position: 1, updatedAt: 2 })).toBe('ok')
    tab1.externalChange(PREFIX + speakDraftKey('minh-00001', 'round-1'))
    expect(a1.saveDraft({ ...d, updatedAt: 3 })).toBe('stale')
    expect(JSON.parse(b.data.get(PREFIX + speakDraftKey('minh-00001', 'round-1'))!).data.position).toBe(1)
    // The same try from two tabs: one record, the other tab skips it
    expect(a2.commitAttempt(tryOf('minh-00001', 'att-2'))).toEqual({ ok: true, revision: '1' })
    const before = new Map(b.data)
    b.fail = true
    expect(a2.commitAttempt(tryOf('minh-00001', 'att-3'))).toEqual({ ok: false, error: 'failed' })
    expect(tab2.status().ephemeral).toBe(true)
    expect(a2.attempts('minh-00001').map((t) => t.attemptId)).toEqual(['att-2', 'att-3']) // kept in this page
    expect(b.data).toEqual(before) // nothing deleted or written over
  })

  it('saved speaking text: once per try, text only; "Clear saved speaking text" removes this player\'s speak-text: keys and nothing else', () => {
    const b = fakeBackend()
    const s = createStore(b)
    s.write('profiles', players)
    const a = storeAdapter(s)
    a.commitAttempt(tryOf('minh-00001', 'att-1'))
    a.commitAttempt(tryOf('minh-00002', 'att-2'))
    expect(a.saveText({ profileId: 'minh-00001', attemptId: 'att-1', text: 'it is red' })).toBe('ok')
    expect(a.saveText({ profileId: 'minh-00001', attemptId: 'att-1', text: 'blue' })).toBe('ok')
    expect(s.read(speakTextKey('minh-00001', 'att-1'))).toEqual({ profileId: 'minh-00001', attemptId: 'att-1', text: 'it is red' })
    a.saveText({ profileId: 'minh-00002', attemptId: 'att-2', text: 'two' })
    s.write('minh-00001:coach', { enabled: true, modelId: 'Xenova/whisper-base.en', saveText: true, consentAt: null })
    const others = [...b.data].filter(([k]) => !k.startsWith(PREFIX + 'minh-00001:speak-text:'))
    expect(a.clearText('minh-00001')).toBe(1)
    expect([...b.data]).toEqual(others)
    expect(s.read(speakTextKey('minh-00001', 'att-1'))).toBeNull()
    expect(s.read(speakTextKey('minh-00002', 'att-2'))).toEqual({ profileId: 'minh-00002', attemptId: 'att-2', text: 'two' })
    expect(s.clearSpeakText('minh-00001:attempt')).toBe(0) // only a plain player id
  })
})
