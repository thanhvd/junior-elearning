import { describe, expect, it } from 'vitest'
import { discoveryGarden as c } from './content/index.ts'
import type { GroupAnswer } from './content/types.ts'
import { applyAction, createDraft, type Action } from './session.ts'
import { score } from './scoring.ts'

const tiles = (w: string) => [...w].map((l) => `tile-${l}`)
const allRight: Record<string, GroupAnswer> = {
  match: { Anna: 'board-girl', Lucy: 'teacher', Tom: 'hand-up-boy', Sue: 'bag-girl', Bill: 'book-boy' },
  colour: { between: 'blue', 'behind-ball-boy': 'orange', 'front-jumping-girl': 'purple', 'in-bag': 'yellow', 'on-wall': 'pink' },
  spell: tiles('goat'),
  label: { 'box-1': 'flower', 'box-2': 'leaf', 'box-3': 'stem', 'box-4': 'roots' },
}
const reviewScript: Record<string, GroupAnswer> = {
  match: { Anna: 'board-girl' },
  colour: { between: 'blue' },
  spell: tiles('goat'),
  label: allRight.label,
}

describe('scoring (P13)', () => {
  it('gives 15/15 when everything is right', () => {
    const s = score(c, allRight)
    expect(s).toMatchObject({ correct: 15, wrong: 0, blank: 0, total: 15 })
    expect(s.subjects).toEqual({ english: { correct: 11, total: 11 }, science: { correct: 4, total: 4 } })
  })

  it('gives 0/15 with 15 blanks, not 15 wrong, when nothing is done', () => {
    expect(score(c, {})).toMatchObject({ correct: 0, wrong: 0, blank: 15, total: 15 })
  })

  it('gives 7/15 with 8 blanks for the review script', () => {
    const s = score(c, reviewScript)
    expect(s).toMatchObject({ correct: 7, wrong: 0, blank: 8 })
    expect(s.subjects.english).toEqual({ correct: 3, total: 11 })
    expect(s.subjects.science).toEqual({ correct: 4, total: 4 })
  })
})

describe('scoring by game', () => {
  it('marks the right name on the wrong person as wrong (P07)', () => {
    expect(score(c, { match: { Anna: 'hand-up-boy' } }).groups.match[0]).toBe('wrong')
  })

  it('ignores the extra name Dan', () => {
    const s = score(c, { match: { Dan: 'board-girl' } })
    expect(s.groups.match).toEqual(Array(5).fill('blank'))
    expect(s.total).toBe(15)
  })

  it('needs both the lorry and the colour (P08)', () => {
    const q1 = (colour: Record<string, string>) => score(c, { colour }).groups.colour[0]
    expect(q1({ 'in-tree': 'blue' })).toBe('blank') // right colour, wrong lorry
    expect(q1({ between: 'purple' })).toBe('wrong') // right lorry, wrong colour
    expect(q1({ between: 'blue' })).toBe('correct')
  })

  it('scores the whole word only (P10)', () => {
    expect(score(c, { spell: tiles('gaot') }).groups.spell).toEqual(['wrong'])
    expect(score(c, { spell: tiles('go') }).groups.spell).toEqual(['blank'])
  })

  it('scores each plant box on its own (P11)', () => {
    const s = score(c, { label: { 'box-1': 'flower', 'box-2': 'stem', 'box-3': 'leaf', 'box-4': 'roots' } })
    expect(s.subjects.science).toEqual({ correct: 2, total: 4 })
    expect(s.groups.label).toEqual(['correct', 'wrong', 'wrong', 'correct'])
  })

  it('depends only on the final answers, not the order they were given', () => {
    const forward: Action[] = [
      { type: 'set', groupId: 'match', key: 'Anna', value: 'board-girl' },
      { type: 'set', groupId: 'label', key: 'box-2', value: 'leaf' },
    ]
    const messy: Action[] = [
      { type: 'set', groupId: 'label', key: 'box-2', value: 'stem' },
      { type: 'set', groupId: 'match', key: 'Anna', value: 'teacher' },
      { type: 'clear', groupId: 'match', key: 'Anna' },
      { type: 'set', groupId: 'label', key: 'box-2', value: 'leaf' },
      { type: 'go', stageId: 'label', question: 0 },
      { type: 'set', groupId: 'match', key: 'Anna', value: 'board-girl' },
    ]
    const play = (as: Action[]) => as.reduce((d, a, i) => applyAction(d, a, c, i), createDraft('p1', c, 0)).answers
    expect(score(c, play(messy))).toEqual(score(c, play(forward)))
  })
})
