import { describe, expect, it } from 'vitest'
import type { AttemptRecord } from './attempts.ts'
import { lessonRounds, lessons } from './content/practice.ts'
import type { ReviewRecord } from './evidence.ts'
import { oralRecord, q1, stage } from './quest-fixtures.ts'
import type { Draft } from './session.ts'
import { todayOf, type Step, type TodayInput } from './today.ts'

const HOUR = 3_600_000
const T0 = new Date(2026, 11, 19, 18, 0).getTime()
const rounds = new Map(lessons.flatMap(lessonRounds).map((r) => [r.testId, r]))

/** A quest stage record with one row per item: right, wrong or blank. */
const quest = (attemptId: string, at: number, rows: [string, 'correct' | 'wrong' | 'blank'][]): AttemptRecord => ({
  attemptId, profileId: 'p1', testId: 'quest-s5', contentVersion: 'v', startedAt: at, submittedAt: at, mode: 'quest', answers: {},
  score: { correct: 0, total: rows.length, wrong: 0, blank: 0 },
  groups: [{ id: 'g', title: 'g', subject: 'science', rows: rows.map(([id, status]) => ({ id, label: id, given: null, answer: 'a', status })) }],
  quest: { questId: 'q1', questNo: 1, stage: 5, blueprintId: 'b', seed: 1, snapshot: {} as never },
})
const practice = (testId: string, at: number, outcome: 'first-try' | 'help' = 'first-try'): AttemptRecord => {
  const r = rounds.get(testId)!
  return {
    attemptId: `a-${testId}-${at}`, profileId: 'p1', testId, contentVersion: 'v', startedAt: at, submittedAt: at, mode: 'practice', answers: {},
    score: { correct: 0, total: 0, wrong: 0, blank: 0 }, groups: [], lessonId: r.lessonId, round: r.round,
    cards: r.cards.map((c) => ({ id: c.id, kind: c.kind, prompt: '', answer: '', outcome: c.kind === 'oral' && outcome === 'first-try' ? 'own' : outcome })),
  }
}
const own = (itemId: string, at: number): ReviewRecord => ({
  schemaVersion: 1, reviewId: `v${at}`, profileId: 'p1', sourceAttemptId: 'x', sourceStage: 5, questNo: 1, itemId, kind: 'item',
  group: 'memory-check', previous: 'right', answer: 'a', outcome: 'independent', at,
})
const draft = (testId: string, updatedAt: number, deadlineAt?: number) => ({ testId, updatedAt, ...(deadlineAt && { deadlineAt }) }) as Draft
const run = (over: Partial<TodayInput>) =>
  todayOf({ drafts: [], records: [], reviews: [], lessons, describe: (d) => ({ title: d.testId, progress: '1 answered' }), now: T0, together: false, ...over })
const keyOf = (s: Step) => s.review?.itemId ?? s.testId
const memory = (over: Partial<TodayInput>) => run(over).plan.some((s) => s.reason === 'Memory check')

describe('todayOf: the main button (D2)', () => {
  it('a timed test still running comes before a newer practice round', () => {
    const t = run({ drafts: [draft('mock-test-1', T0 - 10 * 60_000, T0 + 25 * 60_000), draft('practice-E8-r1', T0 - 60_000)] })
    expect(t.primary).toMatchObject({ kind: 'test', testId: 'mock-test-1', minutesLeft: 25, reason: '25 min left' })
    expect(t.open.map((s) => s.testId)).toEqual(['practice-E8-r1', 'mock-test-1'])
  })

  it('rounds with no clock → Continue the one changed last; every round in progress is listed', () => {
    const t = run({ drafts: [draft('discovery-garden', T0 - 5 * 60_000), draft('practice-PW01-r2', T0 - 60_000), draft('mock-test-2', T0 - 9 * 60_000)] })
    expect(t.primary).toMatchObject({ kind: 'continue', testId: 'practice-PW01-r2' })
    expect(t.open).toHaveLength(3)
  })

  it('a new player → one step: Find the picture on their own, About Me with a grown-up', () => {
    expect(run({}).plan.map((s) => s.testId)).toEqual(['practice-E5-r1'])
    expect(run({}).plan[0].label).toBe('Find the picture')
    expect(run({}).primary).toMatchObject({ kind: 'round', testId: 'practice-E5-r1' })
    expect(run({ together: true }).plan.map((s) => s.testId)).toEqual(['practice-P1-r1'])
  })
})

describe('todayOf: the plan (D2)', () => {
  it('6 Try again + 1 Memory check → the 2 oldest Try again, 1 new round, 1 Memory check; nothing twice', () => {
    const records = [1, 2, 3, 4, 5, 6].map((k) => quest(`w${k}`, T0 - 100 * HOUR + k * HOUR, [[`w${k}`, 'wrong']]))
    records.push(quest('r1', T0 - 48 * HOUR, [['r1', 'correct']]))
    const { plan, doneToday } = run({ records })
    expect(doneToday).toBe(false)
    expect(plan.map((s) => [s.kind, s.reason])).toEqual([
      ['review', 'Try again · Wrong answer'],
      ['review', 'Try again · Wrong answer'],
      ['round', 'New round'],
      ['review', 'Memory check'],
    ])
    expect(plan.map(keyOf).slice(0, 2)).toEqual(['w1', 'w2'])
    expect(plan[3].review).toEqual({ group: 'memory-check', itemId: 'r1' })
    expect(new Set(plan.map(keyOf)).size).toBe(plan.length)
    expect(plan[0].label).toBe('Garden Quest 1 · Science')
  })

  it('on my own: no spoken round and no rated card; with a grown-up the spoken step comes last', () => {
    const speaking = stage(q1, 7, { levels: ['not-assessed'], at: T0 - 30 * HOUR }) // a rated card in Finish later
    const records = [speaking, practice('practice-PW01-r1', T0 - 30 * HOUR, 'help'), practice('practice-E1-r1', T0 - 30 * HOUR, 'help')]
    const alone = run({ records }).plan
    expect(alone.length).toBeGreaterThan(0)
    for (const s of alone) {
      expect(s.review).toBeUndefined() // the only quest cards are rated ones
      expect(rounds.get(s.testId!)!.cards.every((c) => c.kind === 'closed')).toBe(true)
    }
    expect(alone[0]).toMatchObject({ testId: 'practice-E1-r1', reason: 'Cards to practise' })
    const together = run({ records, together: true }).plan
    expect(together.length).toBe(5)
    expect(together.at(-1)!.reason).toMatch(/^With a grown-up · /)
    expect(together.at(-1)!.review?.group).toBe('finish-later')
    expect(together.map(keyOf)).toContain('practice-PW01-r1')
  })

  it('a round today and nothing to fix → All done, no plan; a round yesterday → not done', () => {
    const today = run({ records: [practice('practice-E5-r1', T0 - HOUR)] })
    expect(today).toMatchObject({ doneToday: true, plan: [], primary: null })
    const yesterday = run({ records: [practice('practice-E5-r1', T0 - 20 * HOUR)] })
    expect(yesterday.doneToday).toBe(false)
    expect(yesterday.plan.length).toBe(4)
    expect(yesterday.plan.map((s) => s.testId)).not.toContain('practice-E5-r1')
  })

  it('Memory check shows at +24 h, then +72 h, then +168 h after each right answer on its own (I03)', () => {
    const records = [quest('r1', T0, [['r1', 'correct']])]
    expect(memory({ records, now: T0 + 24 * HOUR - 1 })).toBe(false)
    expect(memory({ records, now: T0 + 24 * HOUR })).toBe(true)
    const t1 = T0 + 24 * HOUR
    const reviews = [own('r1', t1)]
    expect(memory({ records, reviews, now: t1 + 72 * HOUR - 1 })).toBe(false)
    expect(memory({ records, reviews, now: t1 + 72 * HOUR })).toBe(true)
    const t2 = t1 + 72 * HOUR
    reviews.push(own('r1', t2))
    expect(memory({ records, reviews, now: t2 + 168 * HOUR - 1 })).toBe(false)
    expect(memory({ records, reviews, now: t2 + 168 * HOUR })).toBe(true)
  })

  it('only uses the data it is given: another player with nothing gets the first-day plan', () => {
    const mine = run({ drafts: [draft('mock-test-1', T0, T0 + 25 * 60_000)], records: [quest('w1', T0 - HOUR, [['w1', 'wrong']])] })
    expect(mine.primary?.kind).toBe('test')
    const theirs = run({})
    expect(theirs.primary).toMatchObject({ kind: 'round', testId: 'practice-E5-r1' })
    expect(theirs.open).toEqual([])
  })
})

describe('todayOf: Speaking Coach steps (p6-coach-ui-games 7.2, A3)', () => {
  const round = { roundId: 'r1', title: 'Colours & Numbers', n: 3, of: 5, updatedAt: T0 - 60_000 }
  it('a Coach round in progress → "Continue speaking" among the rounds, newest first; cards to practise → "Review speaking"', () => {
    const t = run({ drafts: [draft('practice-E8-r1', T0 - 10 * 60_000)], speaking: { open: [round], review: 2 } })
    expect(t.open.map((s) => s.kind)).toEqual(['speak', 'continue'])
    expect(t.primary).toMatchObject({ kind: 'speak', roundId: 'r1', label: 'Colours & Numbers', reason: 'Card 3 of 5' })
    expect(t.plan.at(-1)).toMatchObject({ kind: 'speak-review', label: 'Review speaking', reason: '2 cards to practise' })
    // An older Coach round comes after a newer practice round; a timed test always comes first.
    const older = run({ drafts: [draft('practice-E8-r1', T0 - 1000), draft('mock-test-1', T0 - 50 * 60_000, T0 + 25 * 60_000)], speaking: { open: [round], review: 0 } })
    expect(older.open.map((s) => s.kind)).toEqual(['continue', 'speak', 'test'])
    expect(older.primary?.kind).toBe('test')
    expect(older.plan.some((s) => s.kind === 'speak-review')).toBe(false)
  })
  it('the Coach off (flag, consent, browser or model) → no AI step at all, the same Today as before Phase 6', () => {
    const base = { drafts: [draft('practice-E8-r1', T0 - 60_000)], records: [practice('practice-E5-r1', T0 - 20 * HOUR)] }
    const before = run(base)
    for (const speaking of [undefined, null]) {
      const t = run({ ...base, speaking })
      expect(t).toEqual(before)
      expect([...t.open, ...t.plan].some((s) => s.kind === 'speak' || s.kind === 'speak-review')).toBe(false)
    }
  })
})

describe('mock test packs (mt37-pack3 5.6, 6.3)', () => {
  it('an M3 English part in progress is a Continue step with its title; the plan never offers a pack part', () => {
    const titles: Record<string, string> = { 'mock-test-3-english': 'Mock Test 3 · English' }
    const t = run({ drafts: [draft('mock-test-3-english', T0 - 60_000)], describe: (d) => ({ title: titles[d.testId], progress: '5/48 answered' }) })
    expect(t.primary).toMatchObject({ kind: 'continue', testId: 'mock-test-3-english', label: 'Mock Test 3 · English', reason: '5/48 answered' })
    expect(t.open).toHaveLength(1)
    expect(t.plan.every((s) => s.kind === 'round' || s.kind === 'review')).toBe(true)
    expect(t.plan.some((s) => s.testId?.startsWith('mock-test'))).toBe(false)
  })
  it('a submitted Speaking part with three Needs practice leaves the plan as it was (no cards to practise from it)', () => {
    const old = practice('practice-E8-r1', T0 - 30 * HOUR, 'help')
    const r = oralRecord(T0 - 26 * HOUR)
    const plan = (records: AttemptRecord[], together: boolean) => run({ records, together }).plan.map(keyOf)
    for (const together of [false, true]) expect(plan([old, r], together)).toEqual(plan([old], together))
  })
})
