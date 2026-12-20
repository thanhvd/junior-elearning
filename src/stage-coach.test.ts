// p6-coach-ui-games 7.3 (A4, garden-quest delta): Garden Quest stage 7 with the Speaking Coach. The card's AI result sits
// beside the grown-up's rating ("Rated by Parent") and never changes the stage score, the seed, the quest's
// 43 English + 30 Science, its 8 Try It Out tasks or its 9 Speaking cards.
import { describe, expect, it } from 'vitest'
import { buildRecord } from './attempts.ts'
import type { Content, QuestRound } from './content/types.ts'
import { q1 } from './quest-fixtures.ts'
import { questStage } from './quest.ts'
import { gardenOf } from './rewards.ts'
import { applyAction, createDraft, type Action, type AiResult, type Draft } from './session.ts'

const ai = (verdict: string): AiResult => ({ verdict, scope: verdict === 'verified' ? 'answer' : 'none', mode: 'local-ai', attemptIds: [`t-${verdict}`], hintBeforeAttempt: false })
const LEVELS = ['own', 'help', 'practice', 'own', 'not-assessed', 'own', 'help', 'own', 'own'] as const

/** Stage 7 rated by a grown-up card by card; `withAi`: five cards first spoken with the Coach (Verified). */
function play(withAi: boolean) {
  const c = questStage(q1, 7) as QuestRound
  let d: Draft = createDraft('p1', c, 10)
  const act = (a: Action) => (d = applyAction(d, a, c, 10))
  c.cards.forEach((card, i) => {
    if (withAi && i < 5) act({ type: 'ai', cardId: card.id, ai: ai('verified') })
    act({ type: 'rate', cardId: card.id, level: LEVELS[i] })
  })
  return { c, d, record: buildRecord(d, c, 20) }
}

describe('Garden Quest stage 7 with the Coach', () => {
  it('the quest still has 43 English + 30 Science items, 8 Try It Out tasks and 9 Speaking cards', () => {
    const totals = [1, 2, 3, 4, 5].map((k) => buildRecord(createDraft('p1', questStage(q1, k) as Content, 1), questStage(q1, k) as Content, 1).score.total)
    expect(totals.reduce((a, b) => a + b)).toBe(73)
    expect(totals[4]).toBe(30) // Science
    expect((questStage(q1, 6) as QuestRound).cards).toHaveLength(8)
    expect((questStage(q1, 7) as QuestRound).cards).toHaveLength(9)
  })

  it('5 Verified by AI: each card keeps its AI result; outcomes, rater, score and seed are as without the Coach', () => {
    const plain = play(false)
    const coach = play(true)
    expect(coach.record.cards!.filter((r) => r.ai?.verdict === 'verified')).toHaveLength(5)
    expect(coach.record.cards![0].ai).toEqual(ai('verified'))
    const strip = (r: typeof plain.record) => ({ ...r, attemptId: '', cards: r.cards!.map(({ ai: _, ...rest }) => rest) })
    expect(strip(coach.record)).toEqual(strip(plain.record))
    expect(coach.record.cards!.map((r) => [r.outcome, r.rater])).toEqual(LEVELS.map((l) => [l, 'parent']))
    const seeds = (r: typeof plain.record) => gardenOf([{ ...r, attemptId: 'x' }], []).seeds
    expect(seeds(coach.record)).toBe(seeds(plain.record))
  })

  it('an AI result never lands on a card already rated or skipped, and is not a rating by itself', () => {
    const c = questStage(q1, 7) as QuestRound
    let d = createDraft('p1', c, 10)
    d = applyAction(d, { type: 'ai', cardId: c.cards[0].id, ai: ai('partial') }, c, 10)
    expect(buildRecord(d, c, 11).cards![0]).toMatchObject({ outcome: 'skipped', ai: ai('partial') }) // not rated → skipped at Finish
    d = applyAction(d, { type: 'rate', cardId: c.cards[0].id, level: 'own' }, c, 10)
    expect(applyAction(d, { type: 'ai', cardId: c.cards[0].id, ai: ai('verified') }, c, 12)).toBe(d)
    const skipped = applyAction(d, { type: 'skip', cardId: c.cards[1].id }, c, 10)
    expect(applyAction(skipped, { type: 'ai', cardId: c.cards[1].id, ai: ai('verified') }, c, 12)).toBe(skipped)
  })
})
