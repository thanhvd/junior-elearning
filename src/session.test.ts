import { describe, expect, it } from 'vitest'
import { discoveryGarden as c } from './content/index.ts'
import { applyAction, createDraft, firstOpenQuestion, progress, totalProgress, type Action, type Draft } from './session.ts'

const run = (actions: Action[], d: Draft = createDraft('p1', c, 0)) => actions.reduce((x, a) => applyAction(x, a, c, 1), d)
const g = (id: string) => c.groups.find((x) => x.id === id)!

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
      ...['tile-g', 'tile-o', 'tile-a', 'tile-t'].map((tileId): Action => ({ type: 'place-tile', groupId: 'spell', tileId })),
      ...['flower', 'leaf', 'stem', 'roots'].map((v, i): Action => ({ type: 'set', groupId: 'label', key: `box-${i + 1}`, value: v })),
    ])
    expect(totalProgress(c, d)).toBe(7)
  })

  it('does not count a half-spelt word, but keeps the tiles in order', () => {
    const d = run(['tile-g', 'tile-o'].map((tileId): Action => ({ type: 'place-tile', groupId: 'spell', tileId })))
    expect(d.answers.spell).toEqual(['tile-g', 'tile-o'])
    expect(progress(g('spell'), d.answers.spell)).toBe(0)
  })

  it('uses each tile once and takes tiles back', () => {
    const d = run([
      { type: 'place-tile', groupId: 'spell', tileId: 'tile-g' },
      { type: 'place-tile', groupId: 'spell', tileId: 'tile-g' },
      { type: 'place-tile', groupId: 'spell', tileId: 'tile-o' },
      { type: 'remove-tile', groupId: 'spell', index: 0 },
    ])
    expect(d.answers.spell).toEqual(['tile-o'])
    expect(run([{ type: 'reset-tiles', groupId: 'spell' }], d).answers.spell).toEqual([])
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
