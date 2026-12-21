import { describe, expect, it } from 'vitest'
import type { AttemptRecord, CardRow } from './attempts.ts'
import { lessons } from './content/practice.ts'
import { score } from './scoring.ts'
import { discoveryGarden } from './content/index.ts'
import { keyAnswers } from './content/check.ts'
import { progressOf, sourceText } from './progress.ts'
import type { Outcome, Rater } from './session.ts'
import { oralRecord } from './quest-fixtures.ts'

type Row = [id: string, outcome: Outcome, extra?: Partial<CardRow>]
const oralIds = new Set(lessons.flatMap((l) => l.cards).filter((c) => c.kind === 'oral').map((c) => c.id))
/** A submitted practice round; closed cards that were checked carry `first`. */
function rec(attemptId: string, at: number, lessonId: string, rows: Row[], rater?: Rater): AttemptRecord {
  const cards = rows.map(([id, outcome, extra]): CardRow => {
    const kind = oralIds.has(id) ? 'oral' : 'closed'
    const checked = kind === 'closed' && outcome !== 'skipped'
    return { id, kind, prompt: id, answer: 'x', outcome, ...(checked && { first: 'a', final: 'a' }), ...(kind === 'oral' && rater && outcome !== 'skipped' && { rater }), ...extra }
  })
  return { attemptId, profileId: 'p', testId: `practice-${lessonId}-r1`, contentVersion: 'v', startedAt: at - 1, submittedAt: at, mode: 'practice', answers: {}, score: { correct: 0, total: 0, wrong: 0, blank: 0 }, groups: [], lessonId, round: 1, cardRange: [1, rows.length], cards }
}
const p = (records: AttemptRecord[]) => progressOf(records, lessons)
const total = (a: 'speaking' | 'english' | 'science') => lessons.filter((l) => l.area === a).reduce((n, l) => n + l.cards.length, 0)
const e8 = (k: number, out: Outcome[]) => rec(`e8-${k}`, 1000 + k, 'E8', out.map((o, i): Row => [`E8-0${i + 1}`, o]))

describe('progressOf (1.1)', () => {
  it('starts empty: seen out of every card, nothing else counted', () => {
    const r = p([])
    for (const a of ['speaking', 'english', 'science'] as const)
      expect(r.areas[a]).toEqual({ seen: { done: 0, total: total(a) }, firstTry: { done: 0, total: 0 }, corrected: 0, ownSelf: { done: 0, total: 0 }, ownParent: { done: 0, total: 0 } })
    expect(total('speaking') + total('english') + total('science')).toBe(625)
    expect([r.toPractise, r.notChecked, r.seeds]).toEqual([[], [], 0])
  })

  it('counts a card once however often it is played', () => {
    const five: Outcome[] = ['first-try', 'first-try', 'first-try', 'first-try', 'corrected']
    const r = p([e8(1, five), e8(2, five), e8(3, five)])
    expect(r.areas.english.seen.done).toBe(5)
    expect(r.areas.english.firstTry).toEqual({ done: 4, total: 5 })
    expect(r.areas.english.corrected).toBe(1)
  })

  it('keeps Self and Parent apart (QA03)', () => {
    const r = p([
      rec('a', 1, 'P1', [['P1-01', 'own'], ['P1-02', 'own'], ['P1-03', 'help'], ['P1-04', 'not-assessed'], ['P1-05', 'skipped']], 'parent'),
      rec('b', 2, 'P1', [['P1-06', 'own']], 'self'),
    ])
    expect(r.areas.speaking.ownParent).toEqual({ done: 2, total: 3 })
    expect(r.areas.speaking.ownSelf).toEqual({ done: 1, total: 1 })
    expect(r.areas.speaking.seen.done).toBe(5) // skipped is not seen
  })

  it('does not count an answer shown as corrected', () => {
    const r = p([e8(1, ['answer-shown'])])
    expect(r.areas.english.corrected).toBe(0)
    expect(r.toPractise).toEqual([{ cardId: 'E8-01', lessonId: 'E8', reason: 'answer-shown', source: expect.objectContaining({ doc: 'E' }) }])
  })

  it('takes a card off Cards to practise once it is right later', () => {
    const r = p([e8(1, ['corrected', 'answer-shown']), e8(2, ['first-try'])])
    expect(r.toPractise.map((x) => x.cardId)).toEqual(['E8-02'])
    expect(r.areas.english.firstTry).toEqual({ done: 0, total: 2 }) // the first meeting counts
  })

  it('puts Skipped and Not assessed only in Not checked yet', () => {
    const r = p([rec('a', 1, 'PW01', [['PW01-03', 'skipped'], ['PW01-04', 'not-assessed'], ['PW01-05', 'help']], 'parent')])
    expect(r.notChecked.map((x) => [x.cardId, x.reason])).toEqual([['PW01-03', 'skipped'], ['PW01-04', 'not-assessed']])
    expect(r.toPractise.map((x) => x.cardId)).toEqual(['PW01-05'])
  })

  it('gives the same answer whatever order the records come in', () => {
    const list = [e8(1, ['corrected', 'answer-shown']), e8(2, ['first-try']), rec('z', 2000, 'P6', [['P6-02', 'help']], 'parent'), rec('y', 2000, 'P6', [['P6-02', 'own']], 'parent')]
    expect(p([...list].reverse())).toEqual(p(list))
  })

  it('skips cards whose lesson is gone and leaves the records alone', () => {
    const list = [rec('a', 1, 'XX9', [['XX9-01', 'help']]), e8(1, ['help'])]
    const before = structuredClone(list)
    expect(p(list).toPractise.map((x) => x.cardId)).toEqual(['E8-01'])
    expect(list).toEqual(before)
    // A card dropped from a lesson that is still there: listed, but Seen stays within the area's total.
    expect(p([rec('b', 2, 'E8', [['E8-99', 'help']])]).areas.english.seen.done).toBe(0)
  })

  it('names the source of the With help card of P6 (QA15)', () => {
    const row = p([rec('a', 1, 'P6', [['P6-02', 'help']], 'parent')]).toPractise[0]
    expect([row.cardId, row.reason, row.lessonId, sourceText(row.source!)]).toEqual(['P6-02', 'help', 'P6', 'P / 6 · Look, think and speak / B'])
  })
})

describe('seeds (1.2)', () => {
  it('gives no seed for a round that was all skipped (QA04)', () => {
    expect(p([e8(1, ['skipped', 'skipped', 'skipped', 'skipped', 'skipped'])]).seeds).toBe(0)
  })
  it('gives one seed per round, however often it is worked out (QA11)', () => {
    const list = [e8(1, ['skipped', 'help' as Outcome]), rec('b', 5, 'P1', [['P1-01', 'help']], 'parent')]
    expect(p(list).seeds).toBe(2)
    expect(p(list).seeds).toBe(2)
    expect(p(list).seededAttempts).toEqual(new Set(['e8-1', 'b']))
  })
  it('gives no seed for test rounds', () => {
    const test = { ...e8(1, ['first-try']), mode: 'untimed' as const, cards: undefined, testId: 'discovery-garden' }
    expect(p([test]).seeds).toBe(0)
  })
  it('never changes a score', () => {
    const answers = keyAnswers(discoveryGarden)
    const before = score(discoveryGarden, answers)
    p([e8(1, ['first-try'])])
    expect(score(discoveryGarden, answers)).toEqual(before)
  })
})

describe('"Answer checked by AI" in Practice progress (p6-history-parent-hub item-evidence)', () => {
  it('3 AI-verified cards and no grown-up rating: On my own · Parent and · Self do not move; Answer checked by AI is 3', () => {
    const ids = lessons.filter((l) => l.area === 'speaking').flatMap((l) => l.cards).filter((c) => c.kind === 'oral').slice(0, 3).map((c) => c.id)
    const before = progressOf([], lessons)
    const after = progressOf([], lessons, new Set(ids))
    expect(after.areas.speaking.ownParent).toEqual(before.areas.speaking.ownParent)
    expect(after.areas.speaking.ownSelf).toEqual(before.areas.speaking.ownSelf)
    expect(after.areas.speaking.seen).toEqual(before.areas.speaking.seen)
    expect(after.areas.speaking.aiChecked).toBe(3)
    expect(after.areas.english.aiChecked).toBe(0)
    expect(before.areas.speaking.aiChecked).toBeUndefined() // Coach off: the line is not there
  })
})

describe('a mock test Speaking part (mt37-pack3 6.3)', () => {
  it('never counts in Practice progress: three Needs practice change nothing, no seed', () => {
    const r = oralRecord(5000)
    expect(r).toMatchObject({ testId: 'mock-test-3-oral', mode: 'untimed' })
    expect(r.cards!.filter((c) => c.outcome === 'practice')).toHaveLength(3)
    expect(r.lessonId).toBeUndefined()
    expect(p([r])).toEqual(p([]))
    const five: Outcome[] = ['first-try', 'help', 'first-try', 'first-try', 'corrected']
    expect(p([e8(1, five), r])).toEqual(p([e8(1, five)]))
  })
})
