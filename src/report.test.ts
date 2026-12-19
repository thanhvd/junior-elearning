import { describe, expect, it } from 'vitest'
import type { AttemptRecord } from './attempts.ts'
import type { Content } from './content/types.ts'
import type { ReviewRecord } from './evidence.ts'
import { q1, quest, science, stage } from './quest-fixtures.ts'
import { questStage } from './quest.ts'
import { questReport } from './report.ts'
import { reviewQueue } from './review.ts'

const HOUR = 3_600_000
const T0 = new Date(2026, 11, 19, 18, 0).getTime()
const fix = (r: AttemptRecord, at: number): ReviewRecord => ({
  schemaVersion: 1, reviewId: `v${at}`, profileId: 'p1', sourceAttemptId: r.attemptId, sourceStage: 5, questNo: 1, itemId: 'S.A3.01',
  kind: 'item', group: 'try-again', previous: 'wrong', answer: 'flower', key: 'flower', outcome: 'independent', at, rewardId: `flower:${r.attemptId}:S.A3.01`,
})
const sci = (rep: ReturnType<typeof questReport>) => rep.stages[4]

describe('questReport (D2)', () => {
  it('no quest records → empty, every stage with no rows', () => {
    const rep = questReport([], [], T0)
    expect(rep.empty).toBe(true)
    expect(rep.stages.map((s) => s.rows.length)).toEqual([0, 0, 0, 0, 0, 0, 0])
    expect(rep).toMatchObject({ types: [], asked: 0 })
    expect(rep.pool).toBeGreaterThan(90)
  })

  it('5 quests with Science → 4 rows Quest 5…2; Quest 2 has the review flag, Quest 1 never', () => {
    const qs = [q1]
    while (qs.length < 5) qs.push(quest(5, qs.at(-1)))
    const records = qs.map((q, i) => science(q, T0 + i * HOUR))
    const rows = sci(questReport(records, [], T0 + 9 * HOUR)).rows
    expect(rows.map((r) => r.questNo)).toEqual([5, 4, 3, 2])
    expect(rows.every((r) => r.review)).toBe(true)
    expect(rows[0].score).toEqual({ correct: 3, total: 30 })
    const two = sci(questReport(records.slice(0, 2), [], T0)).rows
    expect(two.map((r) => [r.questNo, r.review])).toEqual([[2, true], [1, false]])
  })

  it('Science 3 right, 1 wrong, 26 blank, the wrong one fixed → Tried 4, Mastered 0, To review 0', () => {
    const r = science(q1, T0)
    expect(sci(questReport([r], [], T0 + 1000))).toMatchObject({ tried: 4, mastered: 0, toReview: 1 })
    expect(sci(questReport([r], [fix(r, T0 + 1000)], T0 + 2000))).toMatchObject({ tried: 4, mastered: 0, toReview: 0 })
  })

  it('To review = Try again + Memory check of reviewQueue at the same now', () => {
    const records = [science(q1, T0), stage(q1, 7, { levels: ['help', 'own', 'not-assessed'], at: T0 })]
    for (const now of [T0, T0 + 24 * HOUR, T0 + 80 * HOUR]) {
      const q = reviewQueue(records, [], now)
      const rep = questReport(records, [], now)
      expect(rep.stages.reduce((n, s) => n + s.toReview, 0)).toBe(q['try-again'].length + q['memory-check'].length)
    }
    expect(sci(questReport(records, [], T0 + 24 * HOUR)).toReview).toBe(4) // 1 Try again + 3 Memory check
  })

  it('Speaking all Not assessed or Skipped → no ownRatio, the two counts apart; rated → On my own a/b', () => {
    const none = questReport([stage(q1, 7, { levels: ['not-assessed', 'not-assessed'] })], [], T0).stages[6].rows[0]
    expect(none.ownRatio).toBeUndefined()
    expect(none).toMatchObject({ notAssessed: 2, skipped: 7 })
    const some = questReport([stage(q1, 7, { levels: ['help', 'own', 'not-assessed'] })], [], T0).stages[6]
    expect(some.rows[0]).toMatchObject({ ownRatio: { own: 1, rated: 2 }, notAssessed: 1, skipped: 6 })
    expect(some.tried).toBe(2) // Not assessed and Skipped are not tried
  })

  it('Listening left blank (F14): no match or colour in Game types tried, Items asked does not grow', () => {
    const others = [2, 3, 4, 5, 6, 7].map((k) => stage(q1, k))
    const listening = (questStage(q1, 1) as Content).groups.map((g) => g.type)
    expect(listening).toEqual(expect.arrayContaining(['match', 'colour']))
    const blank = questReport([stage(q1, 1, { blank: true }), ...others], [], T0)
    const without = questReport(others, [], T0)
    expect(blank.types).not.toContain('match')
    expect(blank.types).not.toContain('colour')
    expect(blank.asked).toBe(without.asked)
    const done = questReport([stage(q1, 1), ...others], [], T0)
    expect(done.types).toEqual(['match', 'colour', 'choice', 'spell', 'write', 'label', 'rated'])
    expect(done.asked).toBe(without.asked + 10)
  })
})
