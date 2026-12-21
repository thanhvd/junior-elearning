// p6-history-parent-hub 1.1, 2.1: the Speaking report's numbers (C04, C05, C06), PHASE-6 §6.3 and §7.3.
import { describe, expect, it } from 'vitest'
import type { AttemptRecord } from '../../attempts.ts'
import type { CardResult, Verdict } from '../game/coachController.ts'
import type { ParentMark, SpeakDraft, SpeakRound, StoredAttempt } from '../speakingAdapter.ts'
import { lessons } from '../../content/practice.ts'
import { cardRows, measureRows, selectSpeakingMetrics, summaryOf, type Filter, type Row } from './speakingMetrics.ts'

const NOW = Date.UTC(2026, 11, 20, 12)
const at = (min: number) => new Date(NOW - 3_600_000 + min * 60_000).toISOString()
let seq = 0
function attempt(itemId: string, verdict: Verdict, min: number, o: Partial<StoredAttempt> & { scope?: StoredAttempt['assessment']['scope'] } = {}): StoredAttempt {
  const scope = o.scope ?? (['verified', 'partial', 'retry'].includes(verdict) ? 'answer' : 'none')
  return {
    schemaVersion: 1, attemptId: `att-${++seq}`, profileId: 'p1', roundId: o.roundId ?? 'round-1', itemId, stepId: 'main', sequence: seq, completedAt: at(min), durationMs: 900, mode: o.mode ?? 'local-ai',
    rubricVersion: 'p6-r1', model: { id: 'Xenova/whisper-base.en', revision: 'r', engineVersion: '4.3.2', backend: 'wasm', assessmentPolicyVersion: 'p6-policy-2' },
    hintBeforeAttempt: o.hintBeforeAttempt ?? false, policyVersion: 'p6-policy-2', processingMs: o.processingMs ?? 400,
    assessment: { verdict, scope, content: 'unknown', grammar: 'unknown', reasonCodes: [], matchedConceptIds: [], feedbackKey: 'k', pronunciation: null },
  }
}
const result = (verdict: Verdict, o: Partial<CardResult> = {}): CardResult => ({ verdict, scope: ['verified', 'partial', 'retry'].includes(verdict) ? 'answer' : 'none', mode: 'local-ai', attemptIds: [], hintBeforeAttempt: false, skipped: verdict === 'skipped', ...o })
const row = (id: string, r: CardResult, min = 0, roundId = 'round-1'): Row => ({ id, title: 'Colours & Numbers', roundId, at: Date.parse(at(min)), result: r })
const ALL: Filter = { days: 7, deck: 'all', kind: 'all' }
const deckOf = (id: string) => id.split('-')[0]
const run = (rows: Row[], attempts: StoredAttempt[], marks: ParentMark[] = [], filter = ALL, practice: AttemptRecord[] = []) =>
  selectSpeakingMetrics({ rows, attempts, marks, practice, filter, now: NOW, deckOf })
const mark = (itemId: string, level: ParentMark['level'], min: number, attemptId = 'round-1'): ParentMark => ({
  schemaVersion: 1, kind: 'speaking-parent', reviewId: `rev-${++seq}`, profileId: 'p1', attemptId, itemId, level, outcome: level === 'own' ? 'independent' : 'help', aiVerdict: 'verified', at: Date.parse(at(min)),
})

describe('C06: the §6.3 round (2 verified, 1 partial, 1 uncertain, 1 skipped)', () => {
  const rows = [row('P2C-01', result('verified')), row('P2C-02', result('verified')), row('P2C-03', result('partial')), row('P2C-04', result('uncertain')), row('P2C-05', result('skipped'))]
  const tries = [attempt('P2C-01', 'verified', 1), attempt('P2C-02', 'verified', 2), attempt('P2C-03', 'partial', 3), attempt('P2C-04', 'uncertain', 4), attempt('P2C-04', 'technical-error', 5)]

  it('three boxes and the line: "2 of 3 checked · 1 skipped"; 1 not resolved; never "independent"', () => {
    const r = run(rows, tries)
    expect(summaryOf(r.results)).toEqual({ verified: 2, practise: 1, check: 1, skipped: 1, v: 2, a: 3 })
    expect(r.measures).toMatchObject({ attempted: 4, checkedByAi: 3, firstTry: { verified: 2, of: 3, unresolved: 1 }, needsCheck: 1, languageOnly: 0 })
    expect(r.measures.tech).toEqual({ issues: 1, taps: 5, medianMs: 400, models: ['Xenova/whisper-base.en · wasm'] })
    const table = measureRows(r.measures)
    expect(Object.fromEntries(table)).toMatchObject({ 'Verified first try': '2 of 3 checked · 1 not resolved', Pronunciation: 'Not available in this version', 'Tech reliability': '1 audio issue of 5 tries · 400 ms to check · Xenova/whisper-base.en · wasm' })
    expect(JSON.stringify(table).toLowerCase()).not.toContain('independent')
    expect(table.map(([n]) => n)).not.toContain('Answer remembered') // rememberedPolicy off
  })

  it('a microphone problem alone never counts in a denominator or "Needs a check"', () => {
    const r = run([row('P2C-06', result('skipped'))], [attempt('P2C-06', 'technical-error', 1)])
    expect(r.measures).toMatchObject({ attempted: 0, checkedByAi: 0, firstTry: { of: 0, unresolved: 0 }, needsCheck: 0, tech: { issues: 1, taps: 1 } })
    expect(summaryOf(r.results)).toMatchObject({ a: 0, skipped: 1 })
  })
})

describe('C05: the first try stays as it was', () => {
  it('example opened before a verified answer: assisted, out of first try; after it: the first try still counts; retry then verified: after practice', () => {
    const tries = [
      attempt('P2C-01', 'verified', 1, { hintBeforeAttempt: true }), // example first → assisted
      attempt('P2C-02', 'verified', 2), // verified, then the example is opened (no new try): first try kept
      attempt('P2C-03', 'retry', 3), attempt('P2C-03', 'verified', 4, { hintBeforeAttempt: true }), // after practice, with the example
      attempt('P2C-04', 'partial', 5, { roundId: 'round-1' }), attempt('P2C-04', 'verified', 30, { roundId: 'round-2' }), // saved, reopened later
    ]
    const rows = ['P2C-01', 'P2C-02', 'P2C-03', 'P2C-04'].map((id) => row(id, result('verified', { hintBeforeAttempt: id === 'P2C-01' || id === 'P2C-03' })))
    const m = run(rows, tries).measures
    expect(m.firstTry).toEqual({ verified: 1, of: 3, unresolved: 0 })
    expect(m.afterPractice).toEqual({ verified: 2, assisted: 1 })
    expect(m.checkedByAi).toBe(4)
  })
})

describe('C04: a grown-up level never removes the AI result', () => {
  it('AI Verified + parent "Needs practice": both kept; Parent observations use the level, AI numbers stay', () => {
    const rows = [row('P2C-01', result('verified')), row('P2C-02', result('uncertain'))]
    const tries = [attempt('P2C-01', 'verified', 1), attempt('P2C-02', 'uncertain', 2)]
    const before = run(rows, tries)
    const after = run(rows, tries, [mark('P2C-01', 'practice', 3), mark('P2C-02', 'own', 4)])
    expect(after.results).toEqual(before.results)
    expect(after.measures.checkedByAi).toBe(before.measures.checkedByAi)
    expect(after.measures.parent).toEqual({ own: 1, of: 2 })
    expect(after.measures.needsCheck).toBe(0) // a grown-up saw the uncertain card
    expect(Object.fromEntries(measureRows(after.measures))['Needs a check, not marked yet']).toBe('0')
    expect(summaryOf(after.results).check).toBe(1) // the "Needs a check" box counts it, as the prototype's counts() does
    expect(before.measures.needsCheck).toBe(1)
  })

  it('Self and Parent ratings of Practice Garden stay apart from the AI', () => {
    const practice = [{ attemptId: 'pr-1', mode: 'practice', submittedAt: Date.parse(at(0)), cards: [{ id: 'P2C-01', kind: 'oral', outcome: 'own', rater: 'self' }, { id: 'P2C-02', kind: 'oral', outcome: 'help', rater: 'parent' }] }] as unknown as AttemptRecord[]
    const m = run([row('P2C-01', result('verified')), row('P2C-02', result('verified'))], [attempt('P2C-01', 'verified', 1), attempt('P2C-02', 'verified', 2)], [], ALL, practice).measures
    expect(m.self).toEqual({ own: 1, of: 1 })
    expect(m.parent).toEqual({ own: 0, of: 1 })
    expect(Object.fromEntries(measureRows(m))['Parent observations']).toBe('Parent: 0 of 1 On my own · Self: 1 of 1 On my own')
  })
})

describe('rows, filters and the rest of §7.3', () => {
  it('cardRows: finished rounds, open rounds and Garden Quest stage 7; the latest result per card, in first-seen order (R15)', () => {
    const r = (id: string, verdict: Verdict, ids: string[]) => ({ id, title: 'Colours & Numbers', outcome: 'not-assessed' as const, ai: { verdict, scope: 'answer' as const, attemptIds: ids }, mode: 'local-ai' as const, hintBeforeAttempt: false, skipped: false })
    const rounds = [{ attemptId: 'round-1', submittedAt: 10, cards: [r('P2C-01', 'partial', ['a1']), r('P2C-02', 'verified', ['a2'])] }] as unknown as SpeakRound[]
    const drafts = [{ roundId: 'round-2', updatedAt: 20, cards: [{ id: 'P2C-01', title: 'Colours & Numbers' }, { id: 'P2C-03', title: 'Colours & Numbers' }], results: { 'P2C-01': result('verified') } }] as unknown as SpeakDraft[]
    const quest = [{ attemptId: 'q7', mode: 'quest', submittedAt: 30, cards: [{ id: 'P1-06', kind: 'oral', outcome: 'own', ai: { verdict: 'parent-required', scope: 'none', mode: 'parent', attemptIds: ['a3'], hintBeforeAttempt: false } }, { id: 'P5B-02', kind: 'oral', outcome: 'help' }] }] as unknown as AttemptRecord[]
    const rows = cardRows(rounds, drafts, quest)
    expect(rows.map((x) => [x.id, x.roundId, x.result.verdict])).toEqual([['P2C-01', 'round-2', 'verified'], ['P2C-02', 'round-1', 'verified'], ['P1-06', 'q7', 'parent-required']])
    expect(rows[2].title).not.toBe('')
  })

  it('cardRows: a Practice round spoken with the Coach in the card has rows under its lesson; a Mock Test Speaking part none (p6-coach-every-card D7, D8)', () => {
    const ai = { verdict: 'parent-required', scope: 'none', mode: 'local-ai', attemptIds: ['a9'], hintBeforeAttempt: false }
    const records = [
      { attemptId: 'ev1', mode: 'practice', lessonId: 'EV1', submittedAt: 40, cards: [{ id: 'EV1-01', kind: 'oral', outcome: 'help', ai }, { id: 'EV1-02', kind: 'oral', outcome: 'own' }] },
      { attemptId: 'm3', mode: 'untimed', testId: 'mock-test-3-oral', submittedAt: 50, cards: [{ id: 'M3.O2', kind: 'oral', outcome: 'help', ai }] },
      { attemptId: 'mt1', mode: 'timed', submittedAt: 60, groups: [] },
    ] as unknown as AttemptRecord[]
    const rows = cardRows([], [], records)
    expect(rows.map((x) => [x.id, x.roundId, x.title])).toEqual([['EV1-01', 'ev1', lessons.find((l) => l.id === 'EV1')!.title]])
    expect(run(rows, [attempt('EV1-01', 'parent-required', 0)], [], { ...ALL, days: 0, deck: 'EV1' }).rows).toHaveLength(1)
  })

  it('filters by dates, deck and kind; Language only apart from verified answers', () => {
    const rows = [row('P2C-01', result('verified'), 0), row('P5M-02', result('verified', { scope: 'language-only' }), 1), row('P2C-03', result('parent-required', { mode: 'parent' }), 2), row('P2C-04', result('verified'), -60 * 24 * 10)]
    const tries = [attempt('P2C-01', 'verified', 0), attempt('P5M-02', 'verified', 1, { scope: 'language-only' }), attempt('P2C-03', 'parent-required', 2, { mode: 'parent' })]
    expect(run(rows, tries).rows.map((r) => r.id)).toEqual(['P2C-01', 'P5M-02', 'P2C-03'])
    expect(run(rows, tries, [], { ...ALL, days: 0 }).rows).toHaveLength(4)
    expect(run(rows, tries, [], { ...ALL, deck: 'P5M' }).rows.map((r) => r.id)).toEqual(['P5M-02'])
    expect(run(rows, tries, [], { ...ALL, kind: 'language' }).rows.map((r) => r.id)).toEqual(['P5M-02'])
    expect(run(rows, tries, [], { ...ALL, kind: 'together' }).rows.map((r) => r.id)).toEqual(['P2C-03'])
    expect(run(rows, tries, [], { ...ALL, kind: 'ai' }).rows.map((r) => r.id)).toEqual(['P2C-01'])
    const m = run(rows, tries).measures
    expect(m).toMatchObject({ languageOnly: 1, checkedByAi: 1, needsCheck: 1, attempted: 3, tech: { taps: 2 } })
  })

  it('"Answer remembered" only with rememberedPolicy: verified without the example in two rounds', () => {
    const tries = [attempt('P2C-01', 'verified', 1, { roundId: 'r1' }), attempt('P2C-01', 'verified', 9, { roundId: 'r2' }), attempt('P2C-02', 'verified', 2, { roundId: 'r1' })]
    const rows = [row('P2C-01', result('verified')), row('P2C-02', result('verified'))]
    expect(selectSpeakingMetrics({ rows, attempts: tries, marks: [], practice: [], filter: ALL, now: NOW, deckOf, remembered: true }).measures.remembered).toBe(1)
    expect(run(rows, tries).measures.remembered).toBeNull()
  })
})
