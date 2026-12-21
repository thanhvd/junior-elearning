import { describe, expect, it } from 'vitest'
import { buildRecord, type AttemptRecord, type CardRow } from './attempts.ts'
import { allTests, loadPacks, mockTest1, mockTest2, packTests, scienceMiniTest } from './content/index.ts'
import type { ChoiceGroup, Content } from './content/types.ts'
import { aiChecked, itemEvents, schedule, seenIndex, type ItemEvent, type ReviewRecord, type Result } from './evidence.ts'
import { applyAction, createDraft, type Outcome } from './session.ts'
import { oralRecord } from './quest-fixtures.ts'

await loadPacks() // the pack parts' own chunk (mt37-packs-4-7 decision 1)

const tests = [mockTest1, mockTest2, scienceMiniTest]
const DAY = 86_400_000

/** A submitted test with the given choice answers (item id → option). */
function testRecord(content: Content, picks: Record<string, string>, at: number, id = `t${at}`): AttemptRecord {
  let d = { ...createDraft('p1', content, 0), attemptId: id }
  for (const [itemId, value] of Object.entries(picks)) {
    const g = content.groups.find((x) => x.items.some((it) => it.id === itemId))!
    d = applyAction(d, { type: 'set', groupId: g.id, key: itemId, value }, content, 1)
  }
  return buildRecord(d, content, at)
}
/** A practice round: only the fields evidence reads. */
const practice = (cards: [string, Outcome][], at: number, id = `p${at}`) =>
  ({ attemptId: id, profileId: 'p1', submittedAt: at, groups: [], cards: cards.map(([cid, outcome]) => ({ id: cid, outcome }) as CardRow) }) as unknown as AttemptRecord
const seenOf = (records: AttemptRecord[]) => seenIndex(itemEvents(records, tests))

describe('item evidence (design D9)', () => {
  it('blank, Skipped and Not assessed never make an item seen nor clear an earlier result', () => {
    const s = seenOf([
      testRecord(mockTest1, { 'M1.R4.01': 'x' }, DAY),
      practice([['E8-01', 'skipped'], ['P5W-03', 'help']], 2 * DAY),
      practice([['P5W-03', 'not-assessed']], 3 * DAY),
    ])
    expect(s.has('M1.R4.02')).toBe(false)
    expect(s.has('E8-01')).toBe(false)
    expect(s.get('P5W-03')).toEqual({ at: 2 * DAY, weak: true })
  })

  it('wrong then First try on a later round: not weak, latest is the later round', () => {
    const s = seenOf([practice([['E8-03', 'corrected']], 19 * DAY), practice([['E8-03', 'first-try']], 20 * DAY)])
    expect(s.get('E8-03')).toEqual({ at: 20 * DAY, weak: false })
  })

  it('only items asked directly get events: never the distractors', () => {
    const events = itemEvents([testRecord(mockTest1, { 'M1.R1.04': 'a goat' }, DAY)], tests)
    expect(events.find((e) => e.itemId === 'M1.R1.04')).toMatchObject({ result: 'independent' })
    const ids = new Set(mockTest1.groups.flatMap((g) => g.items.map((it) => it.id)))
    expect(events.every((e) => ids.has(e.itemId))).toBe(true)
    expect(events).toHaveLength(48)
  })

  it('a joined speaking card counts for each of its cards', () => {
    const s = seenOf([practice([['P5M-02+P5W-03', 'help']], DAY)])
    expect(s.get('P5M-02')).toEqual({ at: DAY, weak: true })
    expect(s.get('P5W-03')).toEqual({ at: DAY, weak: true })
  })

  it('a Mock Test 2 record with no row ids takes ids by position', () => {
    const r = testRecord(mockTest2, { 'M2.R3.03': '✓', 'M2.R3.04': '✓' }, DAY)
    r.groups.forEach((g) => g.rows.forEach((row) => delete row.id))
    const s = seenOf([r])
    expect(s.get('M2.R3.03')).toEqual({ at: DAY, weak: true })
    expect(s.get('M2.R3.04')).toEqual({ at: DAY, weak: false })
  })

  it('skips a group whose row count no longer matches, without error', () => {
    const r = testRecord(mockTest2, { 'M2.R3.03': '✓' }, DAY)
    const g = r.groups.find((x) => x.id === 'M2.R3')!
    g.rows.forEach((row) => delete row.id)
    g.rows.pop()
    expect(seenOf([r]).has('M2.R3.03')).toBe(false)
  })

  it('does not depend on the order of the records', () => {
    const list = [
      testRecord(mockTest1, { 'M1.R3.01': '✗' }, DAY, 'b'),
      testRecord(mockTest1, { 'M1.R3.01': '✓' }, DAY, 'a'),
      practice([['E8-03', 'corrected'], ['P1-01', 'own']], 2 * DAY),
    ]
    expect(itemEvents([...list].reverse(), tests)).toEqual(itemEvents(list, tests))
    expect(seenOf(list).get('M1.R3.01')).toEqual({ at: DAY, weak: true }) // same time: attempt id breaks the tie
  })
})

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime()
const ev = (list: [number, Result][]): ItemEvent[] => list.map(([t, result]) => ({ itemId: 'S.A3.01', at: t, attemptId: String(t), result }))

describe('schedule (p4-review-queue D3)', () => {
  it('PHASE-4 §6.2: wrong, fixed, right again, wrong', () => {
    const steps: [number, Result][] = [[at(19, 18), 'help'], [at(19, 18, 10), 'independent'], [at(20, 19), 'independent'], [at(23, 19), 'help']]
    expect(schedule(ev(steps.slice(0, 1)))).toMatchObject({ streak: 0, latest: 'help' })
    expect(schedule(ev(steps.slice(0, 1))).due).toBeUndefined()
    expect(schedule(ev(steps.slice(0, 2)))).toMatchObject({ streak: 1, due: at(20, 18, 10), mastered: false })
    expect(schedule(ev(steps.slice(0, 3)))).toMatchObject({ streak: 2, due: at(23, 19), mastered: true })
    const last = schedule(ev(steps))
    expect(last).toMatchObject({ streak: 0, mastered: false, latest: 'help', latestAt: at(23, 19) })
    expect(last.due).toBeUndefined()
    expect(schedule(ev(steps).reverse())).toEqual(last) // order of events does not matter
  })

  it('blank, Skipped and Not assessed keep the streak and the due time', () => {
    const s = schedule(ev([[at(19, 18, 10), 'independent'], [at(21, 9), 'none'], [at(22, 9), 'none']]))
    expect(s).toMatchObject({ streak: 1, due: at(20, 18, 10), latest: 'independent', latestAt: at(19, 18, 10) })
    expect(schedule(ev([[at(19, 9), 'none']]))).toMatchObject({ streak: 0, latest: null })
  })

  it('streak 3 and more → +168 hours', () => {
    const s = schedule(ev([[at(1, 9), 'independent'], [at(2, 9), 'independent'], [at(5, 9), 'independent'], [at(12, 9), 'independent']]))
    expect(s).toMatchObject({ streak: 4, due: at(19, 9), mastered: true })
  })
})

describe('review records as evidence (p4-review-queue D1)', () => {
  const review = (itemId: string, outcome: Result, t: number): ReviewRecord => ({
    schemaVersion: 1, reviewId: `r${t}`, profileId: 'p1', sourceAttemptId: 'a', sourceStage: 5, questNo: 1, itemId,
    kind: 'item', group: 'try-again', previous: 'wrong', answer: 'flower', outcome, at: t,
  })
  it('a fix in the review list is the latest result and clears weak; joined cards count per card', () => {
    const s = seenIndex(itemEvents([practice([['E8-03', 'corrected']], DAY)], tests, [review('E8-03', 'independent', 2 * DAY), review('P1-01+P2-03', 'help', 3 * DAY)]))
    expect(s.get('E8-03')).toEqual({ at: 2 * DAY, weak: false })
    expect(s.get('P2-03')).toEqual({ at: 3 * DAY, weak: true })
  })
  it('a review older than a record sorts before it', () => {
    const events = itemEvents([practice([['E8-03', 'first-try']], 5 * DAY)], tests, [review('E8-03', 'help', 2 * DAY)])
    expect(events.map((e) => e.at)).toEqual([2 * DAY, 5 * DAY])
  })
})

describe('"Answer checked by AI" (p6-history-parent-hub D4, item-evidence)', () => {
  const t = (itemId: string, verdict: string, scope: string, hint = false) => ({ itemId, hintBeforeAttempt: hint, assessment: { verdict, scope } })
  it('verified on the answer without the example first; language only, partial, uncertain, technical or with the example never count', () => {
    expect([...aiChecked([t('P2C-01', 'verified', 'answer'), t('P2C-02', 'verified', 'language-only'), t('P2C-03', 'partial', 'answer'), t('P2C-04', 'uncertain', 'none'), t('P2C-05', 'technical-error', 'none'), t('P2C-06', 'verified', 'answer', true)])]).toEqual(['P2C-01'])
  })
  it('is never a review or a result: item evidence and the schedule stay as they were', () => {
    expect(itemEvents([], tests, [])).toEqual([])
    expect(seenIndex(itemEvents([], tests, [])).size).toBe(0)
  })
})

describe('mock test packs (mt37-pack3 4.1)', () => {
  it('an M3 English record gives one event per item, by its own ids; the Speaking part gives none', () => {
    const en = packTests.find((t) => t.testId === 'mock-test-3-english')!
    const r1 = en.groups.find((g) => g.id === 'M3.R1') as ChoiceGroup
    const wrong = (r1.items[0].options ?? r1.options)!.find((o) => o !== r1.items[0].key)!
    const r = testRecord(en, { 'M3.R1.01': wrong }, DAY)
    const events = itemEvents([r], allTests)
    expect(events).toHaveLength(48)
    expect(events.map((e) => e.itemId)).toEqual(en.groups.flatMap((g) => g.items.map((it) => it.id)))
    expect(events.find((e) => e.itemId === 'M3.R1.01')?.result).toBe('help')
    expect(events.filter((e) => e.result === 'none')).toHaveLength(47)
    expect(itemEvents([oralRecord(DAY)], allTests)).toEqual([])
    expect(itemEvents([{ ...oralRecord(DAY), testId: 'mock-test-7-oral' }], allTests)).toEqual([]) // every later pack's Speaking part too (verify)
    expect(itemEvents([{ ...r, testId: 'mock-test-12-english' }], allTests)).toHaveLength(48) // the pattern never catches an English part
  })
})
