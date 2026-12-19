import { describe, expect, it } from 'vitest'
import { discoveryGarden as c, mockTest1, mockTest2, scienceMiniTest } from './content/index.ts'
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
    expect(rows('match')[0]).toEqual({ label: 'Question 1', given: 'Anna · Boy with his hand up', answer: 'Anna · Girl writing on the board', status: 'wrong' })
    expect(rows('match')[1]).toEqual({ label: 'Question 2', given: null, answer: 'Lucy · Teacher', status: 'blank' })
    expect(rows('colour')[0]).toMatchObject({ given: null, answer: 'Blue · Lorry between the boy and the girl' })
    expect(rows('spell')[0]).toMatchObject({ given: null, answer: 'goat', status: 'blank' })
    expect(rows('label')[1]).toEqual({ label: 'Box 2', given: 'stem', answer: 'leaf', status: 'wrong' })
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
