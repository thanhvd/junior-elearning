import { describe, expect, it } from 'vitest'
import { listAttempts } from '../attempts.ts'
import { checkBackup, exportBackup } from '../backup.ts'
import { fakeBackend } from '../fake-backend.ts'
import { createStore } from '../storage.ts'
import type { SpeakingAttemptV1 } from './contracts.ts'
import { memoryAdapter, speakDraftKey, speakKey, storeAdapter, type SpeakDraft, type SpeakRound, type StoredAttempt } from './speakingAdapter.ts'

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
    expect(a.commitAttempt(stored('att-1', 'P2C-01', 'verified', '2026-12-20T02:00:01Z'))).toEqual({ ok: false, error: 'duplicate' })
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
    expect(Object.keys(file.profiles[0].records)).toEqual(['draft:speak-round-1']) // `speak:` waits for backup v2 (p6-history-parent-hub)
    expect('error' in (await checkBackup(JSON.stringify(file), []))).toBe(false)

    expect(a.finishRound(draft(), 'p6-r1', 'p6-policy-2', 99)).toBe('ok')
    expect(a.finishRound(draft(), 'p6-r1', 'p6-policy-2', 100)).toBe('stale') // written once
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
