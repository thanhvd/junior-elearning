import { describe, expect, it } from 'vitest'
import { discoveryGarden as c, mockTest1, mockTest2, scienceMiniTest } from './content/index.ts'
import { lessons, practiceRound } from './content/practice.ts'
import type { Content, PracticeRound, QuestRound } from './content/types.ts'
import { keyAnswers } from './content/check.ts'
import { newQuest, questStage, type QuestDraft } from './quest.ts'
import { progressOf } from './progress.ts'
import { attemptKey, buildRecord, isSubmitted, listAttempts, saveAgain, submit, type AttemptRecord } from './attempts.ts'
import { fakeBackend } from './fake-backend.ts'
import { applyAction, createDraft, draftKey, type Action, type Draft } from './session.ts'
import { createStore, PREFIX } from './storage.ts'

const play = (actions: Action[], d = createDraft('p1', c, 0)) => actions.reduce((x, a) => applyAction(x, a, c, 1), d)
const swapped = play([
  { type: 'set', groupId: 'label', key: 'box-1', value: 'flower' },
  { type: 'set', groupId: 'label', key: 'box-2', value: 'stem' },
  { type: 'set', groupId: 'label', key: 'box-3', value: 'leaf' },
  { type: 'set', groupId: 'label', key: 'box-4', value: 'roots' },
])

/** A device holding the draft, as the app leaves it after the last answer. */
function device(d: Draft = swapped) {
  const b = fakeBackend()
  const store = createStore(b)
  store.write(draftKey(d.profileId, d.testId), d)
  return { b, store }
}
const onDevice = (b: ReturnType<typeof fakeBackend>, key: string) => {
  const raw = b.data.get(PREFIX + key)
  return raw ? JSON.parse(raw).data : null
}
const records = (b: ReturnType<typeof fakeBackend>) => [...b.data.keys()].filter((k) => k.includes(':attempt:'))

describe('submitted record', () => {
  it('keeps the text of every question, answer and key', () => {
    const r = buildRecord(play([{ type: 'set', groupId: 'match', key: 'Anna', value: 'hand-up-boy' }], swapped), c, 5)
    const rows = (id: string) => r.groups.find((g) => g.id === id)!.rows
    expect(rows('match')[0]).toEqual({ id: 'M2-L1-01', label: 'Question 1', given: 'Anna · Boy with his hand up', answer: 'Anna · Girl writing on the board', status: 'wrong' })
    expect(rows('match')[1]).toEqual({ id: 'M2-L1-02', label: 'Question 2', given: null, answer: 'Lucy · Teacher', status: 'blank' })
    expect(rows('colour')[0]).toMatchObject({ given: null, answer: 'Blue · Lorry between the boy and the girl' })
    expect(rows('spell')[0]).toMatchObject({ given: null, answer: 'goat', status: 'blank' })
    expect(rows('label')[1]).toEqual({ id: 'S-A3-2', label: 'Box 2', given: 'stem', answer: 'leaf', status: 'wrong' })
    expect(r.score).toMatchObject({ correct: 2, wrong: 3, blank: 10, total: 15 })
    expect(r.score.sections?.Science).toEqual({ correct: 2, total: 4 })
    expect(r).toMatchObject({ attemptId: swapped.attemptId, profileId: 'p1', contentVersion: c.contentVersion, startedAt: 0, submittedAt: 5 })
  })

  it('records the content version it was scored with, even for a draft from an older version', () => {
    expect(buildRecord({ ...swapped, contentVersion: '2026-12-19.2' }, c, 5).contentVersion).toBe(c.contentVersion)
  })
})

describe('submitted record for the practice tests', () => {
  it('keeps the text of choice, missing-letter, typed and tile rows', () => {
    const d = applyAction(
      applyAction(createDraft('p1', mockTest1, 0), { type: 'set', groupId: 'M1.R3', key: 'M1.R3.03', value: '✓' }, mockTest1, 1),
      { type: 'type', groupId: 'M1.R4', itemId: 'M1.R4.01', text: 'oo' }, mockTest1, 2)
    const r = buildRecord(d, mockTest1, 5)
    const rows = (id: string) => r.groups.find((g) => g.id === id)!.rows
    const shown = (row: { label: string; given: string | null }) => `${row.label} · ${row.given ?? 'Skipped'}`
    expect(shown(rows('M1.R3')[2])).toBe('3. The dog is under the bridge. · ✓')
    expect(rows('M1.R3')[2]).toMatchObject({ answer: '✓', status: 'correct' })
    expect(rows('M1.R3')[1]).toMatchObject({ label: '2. The man is wearing a red hat.', given: null, answer: '✗', status: 'blank' })
    expect(shown(rows('M1.R4')[0])).toBe('Question 1 · boots')
    expect(rows('M1.R5')[0]).toMatchObject({ label: 'Question 1', given: null, answer: 'He is catching a ball.' })
    expect(r.score).toMatchObject({ correct: 2, wrong: 0, blank: 46, total: 48 })
    expect(r.score.sections).toEqual({ Listening: { correct: 0, total: 10 }, 'Reading & Writing': { correct: 2, total: 38 } })

    const typed = buildRecord(applyAction(createDraft('p1', scienceMiniTest, 0), { type: 'type', groupId: 'S.C1', itemId: 'S.C1.01', text: ' Wood ' }, scienceMiniTest, 1), scienceMiniTest, 2)
    expect(typed.groups.find((g) => g.id === 'S.C1')!.rows[0]).toMatchObject({ label: 'Question 1', given: ' Wood ', answer: 'wood', status: 'correct' })
  })
})

describe('snapshot for reading back without the content (D1)', () => {
  it('keeps the test title, unscored parts, sections and item picture paths', () => {
    const r = buildRecord(createDraft('p1', mockTest2, 0), mockTest2, 5)
    expect(r).toMatchObject({ title: 'Mock Test 2', notAssessed: ['Speaking'] })
    const g = r.groups.find((x) => x.id === 'M2.R3')!
    expect(g.section).toBe('Reading & Writing')
    expect(g.rows[2].image).toBe('/content/mock-test-2/r3-3.jpg')
    expect(JSON.stringify(r)).not.toMatch(/base64|data:/)
    expect(buildRecord(swapped, c, 5)).toMatchObject({ title: 'Discovery Garden' })
    expect(buildRecord(swapped, c, 5).notAssessed).toBeUndefined()
  })
})

describe('item id on every row (p4-quest-generator D10)', () => {
  it('keeps the item id next to the row', () => {
    const rowOf = (r: AttemptRecord, id: string) => r.groups.find((g) => g.id === id)!.rows[0]
    expect(rowOf(buildRecord(createDraft('p1', mockTest1, 0), mockTest1, 5), 'M1.R4').id).toBe('M1.R4.01')
    expect(rowOf(buildRecord(createDraft('p1', scienceMiniTest, 0), scienceMiniTest, 5), 'S.A3').id).toBe('S.A3.01')
  })

  it('still lists an older record with no row ids', () => {
    const { store } = device()
    const old = buildRecord(createDraft('p1', scienceMiniTest, 0), scienceMiniTest, 5)
    old.groups.forEach((g) => g.rows.forEach((row) => delete row.id))
    store.write(attemptKey('p1', old.attemptId), old)
    expect(listAttempts(store, 'p1').map((x) => x.record.groups[0].rows.length)).toEqual([3])
  })
})

describe('submit', () => {
  it('writes one record, then marks the draft submitted (P14)', () => {
    const { b, store } = device()
    const first = submit(store, swapped, c, 9)
    expect(first).toMatchObject({ saved: true })
    expect(submit(store, swapped, c, 10)).toBe('stale') // a second tap never makes a second record
    expect(records(b)).toHaveLength(1)
    expect(onDevice(b, attemptKey('p1', swapped.attemptId)).submittedAt).toBe(9)
    expect(onDevice(b, draftKey('p1', c.testId))).toMatchObject({ status: 'submitted', submittedAt: 9 })
  })

  it('keeps the draft in progress when the record cannot be saved, and saves again later (P15)', () => {
    const { b, store } = device()
    b.fail = true
    const res = submit(store, swapped, c, 9) as { record: AttemptRecord; saved: boolean }
    expect(res.saved).toBe(false)
    expect(records(b)).toHaveLength(0)
    expect(onDevice(b, draftKey('p1', c.testId)).status).toBe('in-progress')
    expect(listAttempts(store, 'p1')).toHaveLength(1) // still shown in this page

    expect(saveAgain(store, res.record)).toBe(false)
    b.fail = false
    expect(saveAgain(store, res.record)).toBe(true)
    expect(records(b)).toHaveLength(1)
    expect(onDevice(b, draftKey('p1', c.testId)).status).toBe('submitted')
  })

  it('never writes over a record another tab saved (P16)', () => {
    const { b, store } = device()
    const tabA = createStore(b)
    expect(submit(tabA, tabA.read<Draft>(draftKey('p1', c.testId))!, c, 9)).toMatchObject({ saved: true })
    const before = b.data.get(PREFIX + attemptKey('p1', swapped.attemptId))
    expect(submit(store, swapped, c, 20)).toBe('stale')
    expect(store.status().stale).toBe(true)
    expect(b.data.get(PREFIX + attemptKey('p1', swapped.attemptId))).toBe(before)
    expect(records(b)).toHaveLength(1)
  })

  it('treats a draft as submitted when its record exists', () => {
    const { b, store } = device()
    store.write(attemptKey('p1', swapped.attemptId), buildRecord(swapped, c, 9)) // the draft write never happened
    expect(onDevice(b, draftKey('p1', c.testId)).status).toBe('in-progress')
    expect(isSubmitted(createStore(b), swapped)).toBe(true)
    expect(isSubmitted(createStore(b), createDraft('p1', c, 0))).toBe(false)
  })
})

describe('timed rounds', () => {
  const timed = createDraft('p1', mockTest1, 1000, undefined, 'timed')

  it('time-up records the deadline as the submit time, with mode and reason', () => {
    const { b, store } = device(timed)
    const res = submit(store, timed, mockTest1, timed.deadlineAt! + 90_000, 'time-up') as { record: AttemptRecord }
    expect(res.record).toMatchObject({ mode: 'timed', reason: 'time-up', deadlineAt: 2_401_000, submittedAt: 2_401_000 })
    expect(res.record.audioIssue).toBeUndefined()
    expect(onDevice(b, draftKey('p1', mockTest1.testId))).toMatchObject({ status: 'submitted', submittedAt: 2_401_000 })
  })

  it('a round with a recording error is marked, and an untimed finish says so', () => {
    const d = applyAction(createDraft('p1', mockTest1, 0, undefined, 'untimed'), { type: 'audio', groupId: 'M1.L1', at: 70, error: true }, mockTest1, 1)
    expect(buildRecord(d, mockTest1, 5)).toMatchObject({ mode: 'untimed', reason: 'finished', audioIssue: true, submittedAt: 5 })
    expect(buildRecord(swapped, c, 5)).toMatchObject({ mode: 'untimed', reason: 'finished' })
  })

  it('Finish then time-up on the same round makes one record (T18)', () => {
    const { b, store } = device(timed)
    expect(submit(store, timed, mockTest1, timed.deadlineAt! - 1)).toMatchObject({ saved: true })
    expect(submit(store, timed, mockTest1, timed.deadlineAt!, 'time-up')).toBe('stale')
    expect(records(b)).toHaveLength(1)
    expect(onDevice(b, attemptKey('p1', timed.attemptId))).toMatchObject({ reason: 'finished', submittedAt: timed.deadlineAt! - 1 })
  })
})

describe('history', () => {
  it('lists only this player’s rounds, newest first', () => {
    const { store } = device()
    const second = createDraft('p1', c, 0, swapped.attemptId)
    store.write(attemptKey('p1', second.attemptId), buildRecord(second, c, 30))
    store.write(attemptKey('p1', swapped.attemptId), buildRecord(swapped, c, 10))
    const other = createDraft('p2', c, 0)
    store.write(attemptKey('p2', other.attemptId), buildRecord(other, c, 40))
    store.write(attemptKey('p1', 'forged'), { ...buildRecord(other, c, 50), attemptId: 'forged' }) // profileId p2 under p1
    const list = listAttempts(store, 'p1')
    expect(list.map((x) => [x.round, x.record.attemptId])).toEqual([
      [2, second.attemptId],
      [1, swapped.attemptId],
    ])
    expect(list[0].record.parentAttemptId).toBe(swapped.attemptId)
    expect(listAttempts(store, 'p3')).toEqual([])
  })

  it('counts rounds per test, newest first, and still lists Phase 1 records without a title', () => {
    const { store } = device()
    const old = buildRecord(swapped, c, 10)
    delete old.title
    store.write(attemptKey('p1', old.attemptId), old)
    const m1a = createDraft('p1', mockTest1, 0)
    const m1b = createDraft('p1', mockTest1, 0)
    store.write(attemptKey('p1', m1b.attemptId), buildRecord(m1b, mockTest1, 30))
    store.write(attemptKey('p1', m1a.attemptId), buildRecord(m1a, mockTest1, 20))
    expect(listAttempts(store, 'p1').map((x) => [x.record.testId, x.round, x.record.attemptId])).toEqual([
      ['mock-test-1', 2, m1b.attemptId],
      ['mock-test-1', 1, m1a.attemptId],
      ['discovery-garden', 1, old.attemptId],
    ])
  })
})

describe('practice round record', () => {
  const E8 = practiceRound('practice-E8-r1')!
  const P6 = practiceRound('practice-P6-r1')!
  const run = (round: PracticeRound, actions: Action[]) => actions.reduce((x, a) => applyAction(x, a, round, 1), createDraft('p1', round, 0))
  const pick = (id: string, value: string): Action => ({ type: 'set', groupId: `g:${id}`, key: id, value })

  it('keeps first and final answer, key and outcome of each closed card', () => {
    const d = run(E8, [
      pick('E8-01', 'is'), { type: 'check', cardId: 'E8-01' }, pick('E8-01', 'are'), { type: 'check', cardId: 'E8-01' },
      ...['E8-02', 'E8-03', 'E8-04', 'E8-05'].map((cardId): Action => ({ type: 'skip', cardId })),
    ])
    const r = buildRecord(d, E8, 5)
    expect(r).toMatchObject({ mode: 'practice', lessonId: 'E8', round: 1, cardRange: [1, 5], testId: 'practice-E8-r1', title: 'Is or are?' })
    expect(r.cards![0]).toEqual({
      id: 'E8-01', kind: 'closed', prompt: 'The children ___ playing.', first: 'is', final: 'are', answer: 'are', explain: 'The children are playing.', outcome: 'corrected',
    })
    expect(r.cards![1]).toMatchObject({ id: 'E8-02', outcome: 'skipped' })
    expect(r.cards![1].first).toBeUndefined()
    expect(buildRecord(createDraft('p1', practiceRound('practice-E8-r2')!, 0), practiceRound('practice-E8-r2')!, 5).cardRange).toEqual([6, 10])
  })

  it('keeps the model answer, level, rater and whether the example was opened', () => {
    const d = run(P6, [{ type: 'rater', rater: 'parent' }, { type: 'example', cardId: 'P6-02' }, { type: 'rate', cardId: 'P6-02', level: 'help' }])
    const row = buildRecord(d, P6, 5).cards!.find((x) => x.id === 'P6-02')!
    expect(row).toEqual({
      id: 'P6-02', kind: 'oral', prompt: 'Robot • arms', image: '/content/practice/p6-02.png', answer: 'It’s a robot. It’s got two arms.', outcome: 'help', rater: 'parent', example: true,
    })
  })

  it('submits a round once per attemptId', () => {
    const d = run(E8, ['E8-01', 'E8-02', 'E8-03', 'E8-04', 'E8-05'].map((cardId): Action => ({ type: 'skip', cardId })))
    const { b, store } = device(d)
    expect(submit(store, d, E8, 9)).toMatchObject({ saved: true })
    expect(submit(store, d, E8, 10)).toBe('stale')
    expect(records(b)).toHaveLength(1)
    expect(onDevice(b, draftKey('p1', 'practice-E8-r1')).status).toBe('submitted')
    expect(listAttempts(store, 'p1')[0]).toMatchObject({ round: 1, record: { mode: 'practice' } })
  })

  it('leaves Phase 1 and 2 records as they were', () => {
    const r = buildRecord(swapped, c, 5)
    expect(r.mode).toBe('untimed')
    expect(r.cards).toBeUndefined()
    expect(r.lessonId).toBeUndefined()
  })
})

describe('Garden Quest stage record (p4-quest-play D2)', () => {
  const q = newQuest('p1', [], 3, 0) as QuestDraft
  const sci = questStage(q, 5) as Content
  const key = keyAnswers(sci)
  // Three labels right, one wrong, the other 26 blank.
  const answers = { 'S.A3': { ...(key['S.A3'] as Record<string, string>), 'box-1': 'leaf' } }

  it('Science with 3 right, 1 wrong, 26 blank: mode quest, stage 5, 3/30, rows with ids', () => {
    const d = { ...createDraft('p1', sci, 0), answers }
    const { store, b } = device(d)
    const res = submit(store, d, sci, 9) as { record: AttemptRecord }
    expect(submit(store, d, sci, 10)).toBe('stale') // a second tap never makes a second record
    expect(records(b)).toHaveLength(1)
    const r = res.record
    expect(r).toMatchObject({ mode: 'quest', testId: 'quest-s5', contentVersion: q.snapshot.contentVersion, score: { correct: 3, wrong: 1, blank: 26, total: 30 } })
    expect(r.quest).toMatchObject({ questId: q.questId, questNo: 1, stage: 5, blueprintId: 'mixed-v1', seed: 3, snapshot: q.snapshot.stages[4] })
    expect(r.groups.find((g) => g.id === 'S.A3')!.rows[0]).toMatchObject({ id: 'S.A3.01', status: 'wrong' })
    // Once submitted, the stage draft takes no more changes.
    const done = onDevice(b, draftKey('p1', 'quest-s5')) as Draft
    expect(done.status).toBe('submitted')
    expect(applyAction(done, { type: 'set', groupId: 'S.A1', key: 'S.A1.01', value: 'L' }, sci, 11)).toBe(done)
  })

  it('Speaking with "P5M-02+P5W-03" With help: one card row, rated by Parent, no score', () => {
    const edited = structuredClone(q)
    edited.questId = 'q-speaking'
    edited.snapshot.stages[6].cards![3] = 'P5M-02+P5W-03'
    const talk = questStage(edited, 7) as QuestRound
    let d = createDraft('p1', talk, 0)
    d = applyAction(d, { type: 'rate', cardId: 'P5M-02+P5W-03', level: 'help' }, talk, 1)
    const r = buildRecord(d, talk, 5)
    expect(r.mode).toBe('quest')
    expect(r.cardRange).toBeUndefined()
    expect(r.lessonId).toBeUndefined()
    expect(r.cards).toHaveLength(9)
    expect(r.cards![3]).toMatchObject({ id: 'P5M-02+P5W-03', outcome: 'help', rater: 'parent' })
    expect(r.score.total).toBe(0)
    expect(progressOf([r], lessons).seededAttempts.size).toBe(0) // Practice Garden progress counts practice rounds only
  })
})
