import { describe, expect, it } from 'vitest'
import { discoveryGarden as c, mockTest1, mockTest2, scienceMiniTest } from './content/index.ts'
import { keyAnswers, spoil } from './content/check.ts'
import type { ChoiceGroup, Content, GroupAnswer, SpellGroup } from './content/types.ts'
import { applyAction, createDraft, type Action } from './session.ts'
import { joinTiles, pickMany, practiceScore, score } from './scoring.ts'

const tiles = (w: string) => ({ 'M2-RW2-02': [...w].map((l) => `tile-${l}`) })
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
    expect(s.sections).toEqual({ English: { correct: 11, total: 11 }, Science: { correct: 4, total: 4 } })
  })

  it('gives 0/15 with 15 blanks, not 15 wrong, when nothing is done', () => {
    expect(score(c, {})).toMatchObject({ correct: 0, wrong: 0, blank: 15, total: 15 })
  })

  it('gives 7/15 with 8 blanks for the review script', () => {
    const s = score(c, reviewScript)
    expect(s).toMatchObject({ correct: 7, wrong: 0, blank: 8 })
    expect(s.sections.English).toEqual({ correct: 3, total: 11 })
    expect(s.sections.Science).toEqual({ correct: 4, total: 4 })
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
    expect(s.sections.Science).toEqual({ correct: 2, total: 4 })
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

describe('scoring the practice tests', () => {
  const one = (content: Content, groupId: string, answer: GroupAnswer, i = 0) => score(content, { [groupId]: answer }).groups[groupId][i]

  it('keeps the dash of T-shirt fixed, and two t tiles are the same (T09)', () => {
    const r2 = mockTest1.groups.find((g) => g.id === 'M1.R2') as SpellGroup
    const id = (item: number, text: string, nth = 0) => r2.items[item].tiles.filter((t) => t.text === text)[nth].id
    const shirt = ['T', 's', 'h', 'i', 'r', 't'].map((l) => id(1, l))
    expect(joinTiles(r2.items[1], shirt, 'letters')).toBe('T-shirt')
    expect(one(mockTest1, 'M1.R2', { 'M1.R2.02': shirt }, 1)).toBe('correct')
    const tent = (first: number) => [id(2, 't', first), id(2, 'e'), id(2, 'n'), id(2, 't', 1 - first)]
    expect(one(mockTest1, 'M1.R2', { 'M1.R2.03': tent(0) }, 2)).toBe('correct')
    expect(one(mockTest1, 'M1.R2', { 'M1.R2.03': tent(1) }, 2)).toBe('correct')
  })

  it('joins words with no space before the question mark (T11)', () => {
    const r5 = mockTest1.groups.find((g) => g.id === 'M1.R5') as SpellGroup
    const it = r5.items[4]
    const order = ['What', 'is', 'she', 'wearing', '?'].map((w) => it.tiles.find((t) => t.text === w)!.id)
    expect(joinTiles(it, order, 'words')).toBe('What is she wearing?')
    expect(one(mockTest1, 'M1.R5', { 'M1.R5.05': order }, 4)).toBe('correct')
    expect(one(mockTest1, 'M1.R5', { 'M1.R5.05': order.slice(0, 4) }, 4)).toBe('blank')
  })

  it('fills the missing letters into the mask (T10)', () => {
    const boots = (raw: string) => one(mockTest1, 'M1.R4', { 'M1.R4.01': raw })
    expect(boots('o')).toBe('blank')
    expect(boots('oo')).toBe('correct')
    expect(boots('oa')).toBe('wrong')
  })

  it('trims typed words and ignores case, but never fixes spelling', () => {
    const chair = (raw: string) => one(scienceMiniTest, 'S.C1', { 'S.C1.01': raw })
    expect(chair(' Wood ')).toBe('correct')
    expect(chair('wod')).toBe('wrong')
    expect(chair('  ')).toBe('blank')
  })

  it('scores the two M2.R3 keys the parent confirmed (T19)', () => {
    const r3 = (a: string, b: string) => score(mockTest2, { 'M2.R3': { 'M2.R3.03': a, 'M2.R3.05': b } }).groups['M2.R3']
    expect(r3('✗', '✓')).toEqual(['blank', 'blank', 'correct', 'blank', 'correct'])
    expect(r3('✓', '✗')).toEqual(['blank', 'blank', 'wrong', 'blank', 'wrong'])
  })

  it('scores question–answer pairs one by one', () => {
    const k = (keyAnswers(mockTest1)['M1.R6'] as Record<string, string>)
    const s = score(mockTest1, { 'M1.R6': { ...k, 'M1.R6.04': k['M1.R6.05'], 'M1.R6.05': k['M1.R6.04'] } }).groups['M1.R6']
    expect(s).toEqual(['correct', 'correct', 'correct', 'wrong', 'wrong'])
  })
})

describe('scoring pick many (QA07)', () => {
  const options = ['radio', 'handbell', 'mobile phone', 'drum']
  const g: ChoiceGroup = {
    id: 'g:S2C-01', type: 'choice', subject: 'science', section: 'Make a sound', title: 'Make a sound', instruction: 'Tap all the right ones.',
    source: { doc: 'S', where: 'U2B/p7', question: '2' }, options, multi: true,
    items: [{ id: 'S2C-01', source: { doc: 'S', where: 'U2B/p7', question: '2' }, key: 'radio + mobile phone' }],
  }
  const content: Content = { testId: 'practice-S2C-r1', title: 'Make a sound', contentVersion: 'practice-1', groups: [g] }
  const status = (picked: string[]) => score(content, { [g.id]: { 'S2C-01': pickMany(options, picked) } }).groups[g.id][0]

  it('saves one set as one string, whatever the tap order', () => {
    expect(pickMany(options, ['radio', 'mobile phone'])).toBe('radio + mobile phone')
    expect(pickMany(options, ['mobile phone', 'radio'])).toBe('radio + mobile phone')
  })
  it('is right with exactly the key set, wrong with one missing or one extra, blank with none', () => {
    expect(status(['mobile phone', 'radio'])).toBe('correct')
    expect(status(['radio'])).toBe('wrong')
    expect(status(['radio', 'mobile phone', 'drum'])).toBe('wrong')
    expect(status([])).toBe('blank')
    expect(score(content, {}).groups[g.id]).toEqual(['blank'])
  })
})

describe('practice score out of 10', () => {
  it('rounds each section to one decimal, the same as exact half-up rounding', () => {
    expect([practiceScore(31, 38), practiceScore(32, 33), practiceScore(8, 10), practiceScore(0, 38)]).toEqual(['8.2', '9.7', '8.0', '0.0'])
    for (const t of [10, 33, 38])
      for (let c = 0; c <= t; c++) {
        const tenths = Math.floor((200 * c + t) / (2 * t)) // exact: round(100c/t) half up, in integers
        expect(practiceScore(c, t)).toBe(`${Math.floor(tenths / 10)}.${tenths % 10}`)
      }
  })
})

// PHASE-5 D02 (p5-release-gate 2.2): every test all right, all wrong and all blank. Mock Test 2 has 43 self-scored items:
// the two M2.R3 keys the parent confirmed in Phase 2 are scored, so there is no "2 to check".
describe('D02: whole tests', () => {
  for (const [c, total] of [[mockTest1, 48], [mockTest2, 43], [scienceMiniTest, 30]] as const)
    it(`${c.testId}: ${total}/${total} all right, 0 with ${total} wrong, 0 with ${total} blanks`, () => {
      const key = keyAnswers(c)
      const ids = c.groups.flatMap((g) => g.items.map((it) => it.id))
      expect(score(c, key)).toMatchObject({ correct: total, wrong: 0, blank: 0, total })
      expect(score(c, spoil(c, key, ids))).toMatchObject({ correct: 0, wrong: total, blank: 0, total })
      expect(score(c, {})).toMatchObject({ correct: 0, wrong: 0, blank: total, total })
    })
})
