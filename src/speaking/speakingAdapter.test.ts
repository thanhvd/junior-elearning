import { describe, expect, it } from 'vitest'
import type { SpeakingAttemptV1 } from './contracts.ts'
import { memoryAdapter } from './speakingAdapter.ts'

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
