import { describe, expect, it } from 'vitest'
import { discoveryGarden as c, mockTest1, mockTest2, scienceMiniTest } from './content/index.ts'
import type { Content } from './content/types.ts'
import { applyAction, createDraft, expired, firstOpenQuestion, progress, totalProgress, upgradeDraft, type Action, type Draft } from './session.ts'

const run = (actions: Action[], d: Draft = createDraft('p1', c, 0)) => actions.reduce((x, a) => applyAction(x, a, c, 1), d)
const g = (id: string) => c.groups.find((x) => x.id === id)!
const W = 'M2-RW2-02' // the one Spell the Word item

describe('session', () => {
  it('starts at stage 1, question 1, in progress', () => {
    const d = createDraft('p1', c, 0)
    expect(d).toMatchObject({ profileId: 'p1', testId: 'discovery-garden', status: 'in-progress', stageId: 'match', question: 0, answers: {} })
    expect(d.contentVersion).toBe(c.contentVersion)
  })

  it('counts 7/15 for the review script', () => {
    const d = run([
      { type: 'set', groupId: 'match', key: 'Anna', value: 'board-girl' },
      { type: 'set', groupId: 'colour', key: 'between', value: 'blue' },
      ...['tile-g', 'tile-o', 'tile-a', 'tile-t'].map((tileId): Action => ({ type: 'place-tile', groupId: 'spell', itemId: W, tileId })),
      ...['flower', 'leaf', 'stem', 'roots'].map((v, i): Action => ({ type: 'set', groupId: 'label', key: `box-${i + 1}`, value: v })),
    ])
    expect(totalProgress(c, d)).toBe(7)
  })

  it('does not count a half-spelt word, but keeps the tiles in order', () => {
    const d = run(['tile-g', 'tile-o'].map((tileId): Action => ({ type: 'place-tile', groupId: 'spell', itemId: W, tileId })))
    expect(d.answers.spell).toEqual({ [W]: ['tile-g', 'tile-o'] })
    expect(progress(g('spell'), d.answers.spell)).toBe(0)
  })

  it('uses each tile once and takes tiles back', () => {
    const d = run([
      { type: 'place-tile', groupId: 'spell', itemId: W, tileId: 'tile-g' },
      { type: 'place-tile', groupId: 'spell', itemId: W, tileId: 'tile-g' },
      { type: 'place-tile', groupId: 'spell', itemId: W, tileId: 'tile-o' },
      { type: 'remove-tile', groupId: 'spell', itemId: W, index: 0 },
    ])
    expect(d.answers.spell).toEqual({ [W]: ['tile-o'] })
    expect(run([{ type: 'reset-tiles', groupId: 'spell', itemId: W }], d).answers.spell).toEqual({ [W]: [] })
  })

  it('never links one person to two names', () => {
    const d = run([
      { type: 'set', groupId: 'match', key: 'Anna', value: 'teacher' },
      { type: 'set', groupId: 'match', key: 'Lucy', value: 'teacher' },
    ])
    expect(d.answers.match).toEqual({ Anna: 'teacher' })
  })

  it('cannot colour the example lorry or use unknown values', () => {
    const d = createDraft('p1', c, 0)
    expect(run([{ type: 'set', groupId: 'colour', key: 'next-to-tree', value: 'blue' }], d)).toBe(d)
    expect(run([{ type: 'set', groupId: 'colour', key: 'between', value: 'red' }], d)).toBe(d)
    expect(run([{ type: 'set', groupId: 'match', key: 'Kim', value: 'teacher' }], d)).toBe(d)
  })

  it('counts only answers that belong to a question: not Dan, not the lorry in the tree', () => {
    const d = run([
      { type: 'set', groupId: 'match', key: 'Dan', value: 'board-girl' },
      { type: 'set', groupId: 'colour', key: 'in-tree', value: 'blue' },
    ])
    expect(progress(g('match'), d.answers.match)).toBe(0)
    expect(progress(g('colour'), d.answers.colour)).toBe(0)
  })

  it('counts a wrong answer as done', () => {
    const d = run([{ type: 'set', groupId: 'match', key: 'Anna', value: 'teacher' }])
    expect(progress(g('match'), d.answers.match)).toBe(1)
  })

  it('clears an answer', () => {
    const d = run([
      { type: 'set', groupId: 'label', key: 'box-1', value: 'leaf' },
      { type: 'clear', groupId: 'label', key: 'box-1' },
    ])
    expect(d.answers.label).toEqual({})
  })

  it('opens a stage at its first empty question', () => {
    const d = run([
      { type: 'set', groupId: 'match', key: 'Anna', value: 'board-girl' },
      { type: 'set', groupId: 'match', key: 'Lucy', value: 'teacher' },
    ])
    expect(firstOpenQuestion(g('match'), d)).toBe(2)
    expect(firstOpenQuestion(g('match'), run([{ type: 'set', groupId: 'match', key: 'Lucy', value: 'teacher' }]))).toBe(0)
  })

  it('moves between stages and questions, within bounds', () => {
    const d = run([{ type: 'go', stageId: 'colour', question: 4 }])
    expect([d.stageId, d.question]).toEqual(['colour', 4])
    expect(run([{ type: 'go', stageId: 'colour', question: 5 }], d)).toBe(d)
  })

  it('refuses edits once the attempt is not in progress', () => {
    const d: Draft = { ...createDraft('p1', c, 0), status: 'submitted' }
    expect(run([{ type: 'set', groupId: 'label', key: 'box-1', value: 'leaf' }], d)).toBe(d)
  })
})

describe('drafts saved before Phase 2', () => {
  it('moves the old Spell the Word tile list to its one item', () => {
    const old = { ...createDraft('p1', c, 0), contentVersion: '2026-12-19.2', answers: { spell: ['t1', 't2'], label: { 'box-1': 'leaf' } } } as unknown as Draft
    const d = upgradeDraft(old, c)
    expect(d.answers).toEqual({ spell: { [W]: ['t1', 't2'] }, label: { 'box-1': 'leaf' } })
    expect(d.attemptId).toBe(old.attemptId)
    expect(d.contentVersion).toBe(c.contentVersion)
  })

  it('returns a new-shape draft unchanged', () => {
    const d = run([{ type: 'place-tile', groupId: 'spell', itemId: W, tileId: 'tile-g' }])
    expect(upgradeDraft(d, c)).toBe(d)
  })
})

describe('answers for the practice tests', () => {
  const play = (content: Content, actions: Action[], d = createDraft('p1', content, 0)) => actions.reduce((x, a) => applyAction(x, a, content, 1), d)

  it('stores a choice by item id, and only offered options', () => {
    const d = play(mockTest2, [{ type: 'set', groupId: 'M2.R3', key: 'M2.R3.03', value: '✗' }])
    expect(d.answers['M2.R3']).toEqual({ 'M2.R3.03': '✗' })
    expect(play(mockTest2, [{ type: 'set', groupId: 'M2.R3', key: 'M2.R3.03', value: 'YES' }], d)).toBe(d)
    expect(play(mockTest2, [{ type: 'set', groupId: 'M2.R3', key: 'M2.R3.09', value: '✓' }], d)).toBe(d)
    expect(play(mockTest2, [{ type: 'clear', groupId: 'M2.R3', key: 'M2.R3.03' }], d).answers['M2.R3']).toEqual({})
  })

  it('never gives one answer to two questions when answers are unique', () => {
    const C = 'C. I’m making a puppet.'
    const d = play(mockTest1, [{ type: 'set', groupId: 'M1.R6', key: 'M1.R6.01', value: C }])
    expect(play(mockTest1, [{ type: 'set', groupId: 'M1.R6', key: 'M1.R6.02', value: C }], d)).toBe(d)
    expect(play(mockTest1, [{ type: 'set', groupId: 'M1.R6', key: 'M1.R6.02', value: 'D. My name’s Lucy.' }], d)).toBe(d) // the example
  })

  it('keeps only the missing letters for a mask', () => {
    const type = (text: string): Action => ({ type: 'type', groupId: 'M1.R4', itemId: 'M1.R4.01', text })
    expect(play(mockTest1, [type('O-o!')]).answers['M1.R4']).toEqual({ 'M1.R4.01': 'oo' })
    expect(play(mockTest1, [type('ooo')]).answers['M1.R4']).toEqual({ 'M1.R4.01': 'oo' })
    expect(play(mockTest1, [type('o'), type('')]).answers['M1.R4']).toEqual({})
  })

  it('keeps typed words as typed, up to 24 characters', () => {
    const type = (text: string): Action => ({ type: 'type', groupId: 'S.C1', itemId: 'S.C1.01', text })
    const sci = (as: Action[]) => play(scienceMiniTest, as).answers['S.C1']
    expect(sci([type(' Wood ')])).toEqual({ 'S.C1.01': ' Wood ' })
    expect((sci([type('w'.repeat(30))]) as Record<string, string>)['S.C1.01']).toHaveLength(24)
  })

  it('places tiles per item, never more tiles than boxes', () => {
    const place = (tileId: string): Action => ({ type: 'place-tile', groupId: 'M1.R2', itemId: 'M1.R2.02', tileId })
    const d = play(mockTest1, ['t1', 't2', 't3', 't4', 't5', 't6'].map(place))
    expect(d.answers['M1.R2']).toEqual({ 'M1.R2.02': ['t1', 't2', 't3', 't4', 't5', 't6'] })
    expect(play(mockTest1, [place('t7')], d)).toBe(d)
    expect(play(mockTest1, [{ type: 'place-tile', groupId: 'M1.R2', itemId: 'M1.R2.09', tileId: 't1' }], d)).toBe(d)
  })
})

describe('timed rounds', () => {
  it('a timed round has a deadline 40 minutes after Start test; untimed rounds and the games have none', () => {
    const timed = createDraft('p1', mockTest1, 1000, undefined, 'timed')
    expect(timed).toMatchObject({ mode: 'timed', startedAt: 1000, deadlineAt: 1000 + 2_400_000 })
    expect(createDraft('p1', mockTest1, 1000, undefined, 'untimed')).toMatchObject({ mode: 'untimed' })
    expect(createDraft('p1', mockTest1, 1000, undefined, 'untimed').deadlineAt).toBeUndefined()
    expect(createDraft('p1', scienceMiniTest, 1000, undefined, 'timed').deadlineAt).toBeUndefined() // no time limit
    const dg = createDraft('p1', c, 1000)
    expect(dg.mode).toBeUndefined()
    expect(dg.deadlineAt).toBeUndefined()
    expect(expired(dg, Number.MAX_SAFE_INTEGER)).toBe(false)
  })

  it('refuses every change at the deadline', () => {
    const d = createDraft('p1', mockTest1, 0, undefined, 'timed')
    const set: Action = { type: 'set', groupId: 'M1.R3', key: 'M1.R3.03', value: '✓' }
    expect(applyAction(d, set, mockTest1, d.deadlineAt! - 1)).not.toBe(d)
    expect(applyAction(d, set, mockTest1, d.deadlineAt!)).toBe(d)
    expect(applyAction(d, { type: 'go', stageId: 'M1.R3', question: 2 }, mockTest1, d.deadlineAt!)).toBe(d)
    expect(expired(d, d.deadlineAt! - 1)).toBe(false)
    expect(expired(d, d.deadlineAt!)).toBe(true)
  })

  it('keeps where a recording stopped, counts its errors and keeps done', () => {
    const d = createDraft('p1', mockTest1, 0, undefined, 'timed')
    const audio = (at: number, extra = {}): Action => ({ type: 'audio', groupId: 'M1.L2', at, ...extra })
    const once = applyAction(d, audio(24, { done: true }), mockTest1, 1)
    const twice = [audio(5, { error: true }), audio(7, { error: true })].reduce((x, a) => applyAction(x, a, mockTest1, 2), once)
    expect(twice.audio).toEqual({ 'M1.L2': { at: 7, done: true, errors: 2 } })
    expect(totalProgress(mockTest1, twice)).toBe(totalProgress(mockTest1, d))
    expect(twice.answers).toEqual({})
    expect(applyAction(d, { type: 'audio', groupId: 'M1.R1', at: 3 }, mockTest1, 1)).toBe(d) // no recording in this task
  })
})
