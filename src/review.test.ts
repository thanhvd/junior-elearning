import { describe, expect, it } from 'vitest'
import { buildRecord, type AttemptRecord, type CardRow } from './attempts.ts'
import { mockTest1 } from './content/index.ts'
import type { ChoiceGroup, Content, LabelGroup, QuestRound } from './content/types.ts'
import type { ReviewRecord } from './evidence.ts'
import { newQuest, questBanks, questStage, type QuestDraft } from './quest.ts'
import { buildReview, reviewCard, reviewQueue, speakingReview, type QueueRow } from './review.ts'
import { applyAction, createDraft, type Draft, type OralLog } from './session.ts'
import { oralRecord } from './quest-fixtures.ts'

const HOUR = 3_600_000
const T0 = new Date(2026, 11, 19, 18, 0).getTime()
const quest = (seed = 5, prev?: QuestDraft) => newQuest('p1', [], seed, 0, prev) as QuestDraft
const q1 = quest()
const plant = (c: Content) => c.groups.find((g) => g.type === 'label') as LabelGroup

/** Science of quest q: box 1 = leaf (wrong), boxes 2–4 right, 26 blank. */
function science(q: QuestDraft, at: number): AttemptRecord {
  const c = questStage(q, 5) as Content
  const g = plant(c)
  let d = createDraft('p1', c, at)
  for (const [box, word] of [['box-1', 'leaf'], ['box-2', 'leaf'], ['box-3', 'stem'], ['box-4', 'roots']])
    d = applyAction(d, { type: 'set', groupId: g.id, key: box, value: word }, c, at)
  return buildRecord(d, c, at)
}
/** Speaking: card 1 With help, card 2 On my own, card 3 Not assessed, the rest skipped. */
function speaking(at: number): AttemptRecord {
  const r = questStage(q1, 7) as QuestRound
  const levels = ['help', 'own', 'not-assessed'] as const
  const log: Record<string, OralLog> = Object.fromEntries(levels.map((l, i) => [r.cards[i].id, { level: l, rater: 'parent' }]))
  const d = createDraft('p1', r, at)
  return buildRecord({ ...d, practice: { ...d.practice!, log } }, r, at)
}
const ids = (rows: QueueRow[]) => rows.map((r) => r.itemId)
/** Answers the one item of a review card. */
function answer(row: QueueRow, word: string): Draft {
  const card = reviewCard(row.source, row.itemId, questBanks) as Extract<ReturnType<typeof reviewCard>, { kind: 'item' }>
  const g = card.content.groups[0] as LabelGroup
  return applyAction(createDraft('p1', card.content, 0), { type: 'set', groupId: g.id, key: card.item.ref!, value: word }, card.content, 0)
}
function review(records: AttemptRecord[], reviews: ReviewRecord[], word: string, now: number, group: 'try-again' | 'memory-check' = 'try-again') {
  const row = reviewQueue(records, reviews, now)[group].find((r) => r.itemId === 'S.A3.01')!
  const card = reviewCard(row.source, row.itemId, questBanks)
  if ('error' in card) throw new Error(card.error.join())
  return buildReview(row, card, answer(row, word), reviews, now)
}

describe('reviewQueue (D2, D4)', () => {
  it('Science with box 1 wrong, 3 right, 26 blank → Try again S.A3.01, Finish later 26, Memory check empty', () => {
    const r = science(q1, T0)
    expect(r.score).toMatchObject({ correct: 3, wrong: 1, blank: 26 })
    const q = reviewQueue([r], [], T0)
    expect(ids(q['try-again'])).toEqual(['S.A3.01'])
    expect(q['try-again'][0]).toMatchObject({ reason: 'Wrong answer', previous: 'wrong', kind: 'item' })
    expect(q['finish-later']).toHaveLength(26)
    expect(q['finish-later'].every((x) => x.reason === 'Skipped')).toBe(true)
    expect(q['memory-check']).toEqual([])
  })

  it('right on its own → Memory check from +24:00, not at +23:59 (F11)', () => {
    const r = science(q1, T0)
    expect(ids(reviewQueue([r], [], T0 + 24 * HOUR - 60_000)['memory-check'])).toEqual([])
    const due = reviewQueue([r], [], T0 + 24 * HOUR)['memory-check']
    expect(ids(due)).toEqual(['S.A3.02', 'S.A3.03', 'S.A3.04'])
    expect(due[0]).toMatchObject({ reason: 'Memory check', due: T0 + 24 * HOUR })
  })

  it('Speaking With help / On my own / Not assessed → Try again card 1, Finish later card 3', () => {
    const r = speaking(T0)
    const cards = r.cards!.map((c: CardRow) => c.id)
    const q = reviewQueue([r], [], T0)
    expect(ids(q['try-again'])).toEqual([cards[0]])
    expect(q['try-again'][0]).toMatchObject({ reason: 'With help', kind: 'card' })
    expect(ids(q['finish-later'])).toContain(cards[2])
    expect(q['finish-later'].find((x) => x.itemId === cards[2])!.reason).toBe('Not assessed')
    expect(ids(q['finish-later'])).not.toContain(cards[1])
    expect(ids(reviewQueue([r], [], T0 + 24 * HOUR)['memory-check'])).toEqual([cards[1]])
  })

  it('wrong in two quests → one card, its source the newer record', () => {
    const a = science(q1, T0)
    const b = science(quest(9, q1), T0 + 48 * HOUR)
    const q = reviewQueue([b, a], [], T0 + 49 * HOUR)
    expect(ids(q['try-again'])).toEqual(['S.A3.01'])
    expect(q['try-again'][0].source.attemptId).toBe(b.attemptId)
  })

  it('wrong, then blank in a later quest → source stays the record with the wrong answer', () => {
    const a = science(q1, T0)
    const c = questStage(quest(9, q1), 5) as Content
    const b = buildRecord(createDraft('p1', c, T0 + 48 * HOUR), c, T0 + 48 * HOUR)
    const row = reviewQueue([b, a], [], T0 + 49 * HOUR)['try-again'].find((r) => r.itemId === 'S.A3.01')!
    expect(row).toMatchObject({ reason: 'Wrong answer', source: { attemptId: a.attemptId } })
  })

  it('only quest records: test and practice records are left out', () => {
    let d = createDraft('p1', mockTest1, 0)
    d = applyAction(d, { type: 'set', groupId: 'M1.R4', key: 'M1.R4.01', value: 'x' }, mockTest1, 0)
    const test = buildRecord(d, mockTest1, T0)
    const practice = { ...test, attemptId: 'p', mode: 'practice', cards: [{ id: 'E8-01', outcome: 'corrected' }] } as unknown as AttemptRecord
    expect(reviewQueue([test, practice], [], T0)).toEqual({ 'try-again': [], 'memory-check': [], 'finish-later': [] })
  })
})

describe('reviewCard (D5)', () => {
  it('a listening item keeps the MP3, picture and hotspots of its bundle, with one item', () => {
    const c = questStage(q1, 1) as Content
    const g = c.groups[0]
    const r = buildRecord(createDraft('p1', c, 0), c, T0)
    const card = reviewCard(r, g.items[1].id, questBanks)
    if (!('content' in card)) throw new Error('no card')
    const one = card.content.groups[0]
    expect(one.audio).toEqual(g.audio)
    expect(one.image).toEqual(g.image)
    expect(one).toMatchObject({ type: g.type, id: g.id })
    expect((one as { people?: unknown }).people).toEqual((g as { people?: unknown }).people)
    expect(one.items).toEqual([g.items[1]])
  })

  it('a question–answer item keeps its 3 options as in the quest', () => {
    const c = questStage(q1, 3) as Content
    const g = c.groups.find((x) => x.id.endsWith('match-answers')) as ChoiceGroup
    expect(g.options).toHaveLength(3)
    const r = buildRecord(createDraft('p1', c, 0), c, T0)
    const card = reviewCard(r, g.items[2].id, questBanks)
    if (!('content' in card)) throw new Error('no card')
    expect((card.content.groups[0] as ChoiceGroup).options).toEqual(g.options)
    expect(card.content.groups[0].items).toHaveLength(1)
  })

  it('a speaking card as rated, with its blueprint heading', () => {
    const r = speaking(T0)
    const card = reviewCard(r, r.cards![0].id, questBanks)
    expect(card).toMatchObject({ kind: 'card', title: 'About me', card: { id: r.cards![0].id } })
  })

  it('an item no longer in the banks → error, nothing swapped in', () => {
    const r = science(q1, T0)
    const gone = { ...r, quest: { ...r.quest!, snapshot: { ...r.quest!.snapshot, groups: r.quest!.snapshot.groups!.map((g) => ({ ...g, items: g.items.map((id) => (id === 'S.A3.01' ? 'S.A3.99' : id)) })) } } }
    expect(reviewCard(gone, 'S.A3.99', questBanks)).toEqual({ error: ['S.A3.99'] })
  })
})

describe('buildReview (D6)', () => {
  const src = science(q1, T0)
  const json = JSON.stringify(src)
  const fix = review([src], [], 'flower', T0 + 10 * 60_000)

  it('Try again right → flower for the source and item, next check +24 h', () => {
    expect(fix).toMatchObject({
      rewardId: `flower:${src.attemptId}:S.A3.01`, nextDue: T0 + 10 * 60_000 + 24 * HOUR, outcome: 'independent', previous: 'wrong',
      group: 'try-again', answer: 'flower', key: 'flower', sourceStage: 5, questNo: 1, kind: 'item', profileId: 'p1',
    })
    const q = reviewQueue([src], [fix], T0 + 11 * 60_000)
    expect(ids(q['try-again'])).toEqual([])
  })

  it('Try again wrong → no flower, outcome help, still in Try again', () => {
    const wrong = review([src], [], 'leaf', T0 + 60_000)
    expect(wrong).toMatchObject({ outcome: 'help', answer: 'leaf', key: 'flower' })
    expect(wrong.rewardId).toBeUndefined()
    expect(wrong.nextDue).toBeUndefined()
    expect(ids(reviewQueue([src], [wrong], T0 + 2 * 60_000)['try-again'])).toEqual(['S.A3.01'])
  })

  it('Memory check right → no flower; wrong there, then fixed again → still one flower (F10)', () => {
    const t1 = fix.nextDue!
    const memory = review([src], [fix], 'flower', t1, 'memory-check')
    expect(memory.rewardId).toBeUndefined()
    expect(memory).toMatchObject({ group: 'memory-check', previous: 'right', nextDue: t1 + 72 * HOUR })
    const slip = review([src], [fix], 'leaf', t1, 'memory-check')
    const again = review([src], [fix, slip], 'flower', t1 + HOUR)
    expect(again.rewardId).toBeUndefined()
    expect(again.nextDue).toBe(t1 + 25 * HOUR)
  })

  it('never changes the source record', () => {
    review([src], [], 'leaf', T0 + HOUR)
    review([src], [fix], 'flower', fix.nextDue!, 'memory-check')
    expect(JSON.stringify(src)).toBe(json)
  })
})

describe('Speaking Coach cards (p6-history-parent-hub D4, review-queue)', () => {
  const t = (itemId: string, verdict: string, h: number, hint = false) => ({ itemId, completedAt: new Date(T0 + h * HOUR).toISOString(), hintBeforeAttempt: hint, assessment: { verdict, scope: ['verified', 'partial', 'retry'].includes(verdict) ? 'answer' : 'none' } })
  const m = (itemId: string, outcome: 'independent' | 'help', h: number) => ({ itemId, at: T0 + h * HOUR, outcome })

  it('partial / retry → to practise now; uncertain or a parent check with no level → Needs a check; a microphone problem or Skip → neither', () => {
    const q = speakingReview([t('PC1-03', 'partial', 0), t('P2C-01', 'retry', 0), t('P6-01', 'uncertain', 0), t('P5M-02', 'parent-required', 0), t('P2C-02', 'technical-error', 0), t('P2C-03', 'skipped', 0)], [], T0 + HOUR)
    expect(q.practise.map((r) => r.itemId)).toEqual(['PC1-03', 'P2C-01'])
    expect(q.practise[0].due).toBeUndefined() // due now
    expect(q.check).toEqual([{ itemId: 'P6-01', verdict: 'uncertain' }, { itemId: 'P5M-02', verdict: 'parent-required' }])
    expect(q.round).toEqual(['PC1-03', 'P2C-01', 'P6-01']) // "Review speaking" (today-plan): partial, retry, uncertain
  })

  it('1–3–7 days by item id: a verified answer without the example is due after a day, then 3; a grown-up level counts, the AI label never changes', () => {
    const tries = [t('PC1-03', 'partial', 0), t('PC1-03', 'verified', 1)]
    expect(speakingReview(tries, [], T0 + 2 * HOUR).practise).toEqual([])
    expect(speakingReview(tries, [], T0 + 25 * HOUR).practise).toEqual([{ itemId: 'PC1-03', due: T0 + 25 * HOUR }])
    expect(speakingReview([...tries, t('PC1-03', 'verified', 30)], [], T0 + 40 * HOUR).practise).toEqual([]) // next check at +72 h
    expect(speakingReview([t('PC1-03', 'verified', 0, true)], [], T0 + HOUR).practise.map((r) => r.itemId)).toEqual(['PC1-03']) // with the example: practise again
    expect(speakingReview([t('P6-01', 'uncertain', 0)], [m('P6-01', 'help', 1)], T0 + 2 * HOUR)).toEqual({ practise: [{ itemId: 'P6-01' }], check: [], round: ['P6-01'] })
    expect(speakingReview([t('P6-01', 'uncertain', 0)], [m('P6-01', 'independent', 1)], T0 + 2 * HOUR)).toEqual({ practise: [], check: [], round: [] })
  })
})

describe('a mock test Speaking part (mt37-pack3 6.3)', () => {
  it('never joins My review list: three Needs practice change nothing', () => {
    const r = oralRecord(T0)
    expect(reviewQueue([r], [], T0 + HOUR)).toEqual(reviewQueue([], [], T0 + HOUR))
    const sp = speaking(T0)
    expect(reviewQueue([sp, r], [], T0 + HOUR)).toEqual(reviewQueue([sp], [], T0 + HOUR))
  })
})
