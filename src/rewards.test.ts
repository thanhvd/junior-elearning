import { describe, expect, it } from 'vitest'
import type { ReviewRecord } from './evidence.ts'
import { oralRecord, q1, science, stage } from './quest-fixtures.ts'
import { gardenOf, speakingStickers } from './rewards.ts'

const flower = (rewardId?: string) => ({ reviewId: Math.random().toString(), rewardId }) as ReviewRecord

describe('gardenOf (D1)', () => {
  it('Science with 4 labels → 1 seed in bed 5', () => {
    const r = science(q1)
    const g = gardenOf([r], [])
    expect(g.seeds).toBe(1)
    expect(g.beds).toEqual({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 1, 6: 0, 7: 0 })
    expect(g.seeded.has(r.attemptId)).toBe(true)
  })

  it('Story Time left blank → no seed', () => {
    const r = stage(q1, 4, { blank: true })
    expect(r.score.blank).toBe(r.score.total)
    expect(gardenOf([r], []).seeds).toBe(0)
    expect(gardenOf([r], []).seeded.size).toBe(0)
  })

  it('Speaking with one Not assessed and eight Skipped → 1 seed', () => {
    const r = stage(q1, 7, { levels: ['not-assessed'] })
    expect(r.cards!.filter((c) => c.outcome === 'skipped')).toHaveLength(8)
    expect(gardenOf([r], []).beds[7]).toBe(1)
  })

  it('7 stages tried → 7 seeds and 1 sticker; Story Time blank → 6 seeds, no sticker', () => {
    const all = [1, 2, 3, 4, 5, 6, 7].map((k) => stage(q1, k))
    expect(gardenOf(all, [])).toMatchObject({ seeds: 7, stickers: [{ questId: q1.questId, questNo: 1 }] })
    const blank = all.map((r, i) => (i === 3 ? stage(q1, 4, { blank: true }) : r))
    expect(gardenOf(blank, [])).toMatchObject({ seeds: 6, stickers: [] })
  })

  it('two reviews with the same reward id (two tabs) → 1 flower; reviews without one add none', () => {
    expect(gardenOf([], [flower('flower:a:x'), flower('flower:a:x'), flower()]).flowers).toBe(1)
    expect(gardenOf([], [flower('flower:a:x'), flower('flower:b:x')]).flowers).toBe(2)
  })

  it('one seed per quest and stage, even with two records of it; called again → same result', () => {
    const a = science(q1, 10)
    const b = science(q1, 20)
    const g = gardenOf([a, b], [])
    expect(g.seeds).toBe(1)
    expect(gardenOf([a, b], [])).toEqual(g)
  })

  it('practice and test records give no quest seeds', () => {
    const r = science(q1)
    expect(gardenOf([{ ...r, mode: 'practice' }, { ...r, mode: undefined, quest: undefined }], []).seeds).toBe(0)
  })

  it('rewards never change a score: the records are the same with or without flowers', () => {
    const records = [science(q1), stage(q1, 7)]
    const before = JSON.stringify(records)
    gardenOf(records, [flower('flower:a:x'), flower('flower:b:y'), flower('flower:c:z')])
    gardenOf(records, [])
    expect(JSON.stringify(records)).toBe(before)
    expect(records[0].score).toMatchObject({ correct: 3, wrong: 1, blank: 26 })
  })
})

describe('Speaking stickers (p6-history-parent-hub D5, quest-rewards)', () => {
  const round = (attemptId: string, game = 'colours', skipped = false) => ({ attemptId, source: { kind: 'game', game }, cards: [{ skipped }] })
  const t = (itemId: string, verdict = 'verified') => ({ itemId, assessment: { verdict } })

  it('Brave Speaker after 3 rounds with a card spoken; a retry, the same round twice (Next twice, a second tab) never adds one', () => {
    expect(speakingStickers({ rounds: [round('r1'), round('r2')], tries: [] })).toEqual([])
    expect(speakingStickers({ rounds: [round('r1'), round('r1'), round('r2'), round('r2'), round('r3', 'colours', true)], tries: [] })).toEqual([])
    expect(speakingStickers({ rounds: [round('r1'), round('r2'), round('r3')], tries: Array.from({ length: 5 }, () => t('P2C-01')) })).toEqual(['Brave Speaker'])
  })

  it('Science Speaker after speaking in PC1, PC2 and PC3 (a microphone problem is not speaking); Picture Detective after one Picture Detective round', () => {
    expect(speakingStickers({ rounds: [], tries: [t('PC1-01'), t('PC2-01'), t('PC3-01', 'technical-error')] })).toEqual([])
    expect(speakingStickers({ rounds: [], tries: [t('PC1-01'), t('PC2-01', 'partial'), t('PC3-01', 'parent-required')] })).toEqual(['Science Speaker'])
    expect(speakingStickers({ rounds: [round('r1', 'picture', true)], tries: [] })).toEqual([])
    expect(speakingStickers({ rounds: [round('r1', 'picture')], tries: [] })).toEqual(['Picture Detective'])
  })

  it('never a seed, flower or quest sticker; Coach off → none; a restored copy is another player, so one player never gets two', () => {
    const r = science(q1)
    const plain = gardenOf([r], [])
    const withSpeaking = gardenOf([r], [], { rounds: [round('r1', 'picture'), round('r2'), round('r3')], tries: [t('PC1-01'), t('PC2-01'), t('PC3-01')] })
    expect(withSpeaking).toEqual({ ...plain, speaking: ['Brave Speaker', 'Science Speaker', 'Picture Detective'] })
    expect(plain.speaking).toEqual([])
  })
})

describe('a mock test Speaking part (mt37-pack3 6.3)', () => {
  it('gives no seed, flower or sticker: three Needs practice change nothing', () => {
    const r = oralRecord(10)
    expect(gardenOf([r], [])).toEqual(gardenOf([], []))
    const s = science(q1)
    expect(gardenOf([s, r], [])).toEqual(gardenOf([s], []))
  })
})
