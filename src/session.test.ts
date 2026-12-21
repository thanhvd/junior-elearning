import { describe, expect, it } from 'vitest'
import { discoveryGarden as c, mockTest1, mockTest2, scienceMiniTest } from './content/index.ts'
import type { Content, PracticeRound } from './content/types.ts'
import { practiceRound } from './content/practice.ts'
import { applyAction, createDraft, expired, firstOpenQuestion, outcome, progress, shownAnswered, totalProgress, upgradeDraft, type Action, type Draft } from './session.ts'
import { oralExams } from './content/packContent.ts'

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
    expect(progress(g('spell'), d)).toBe(0)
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
    expect(progress(g('match'), d)).toBe(0)
    expect(progress(g('colour'), d)).toBe(0)
  })

  it('counts a wrong answer as done', () => {
    const d = run([{ type: 'set', groupId: 'match', key: 'Anna', value: 'teacher' }])
    expect(progress(g('match'), d)).toBe(1)
  })

  it('clears an answer', () => {
    const d = run([
      { type: 'set', groupId: 'label', key: 'box-1', value: 'leaf' },
      { type: 'clear', groupId: 'label', key: 'box-1' },
    ])
    expect(d.answers.label).toEqual({})
  })

  it('in a test, shows how many things are filled, never which question they belong to', () => {
    const colour = mockTest2.groups.find((x) => x.id === 'M2.L2')!
    const match = mockTest2.groups.find((x) => x.id === 'M2.L1')!
    const d = { testId: 'mock-test-2', answers: { 'M2.L2': { 'on-wall': 'red' }, 'M2.L1': { Dan: 'window-boy' } } } as unknown as Draft
    // on-wall is question 5, Dan and the lorry in the tree belong to no question: only the count shows
    expect(shownAnswered(colour, d)).toEqual([true, false, false, false, false])
    expect(shownAnswered(match, d)).toEqual([true, false, false, false, false])
    expect(firstOpenQuestion(colour, d)).toBe(1)
    const more = { ...d, answers: { 'M2.L2': { 'on-wall': 'red', 'in-tree': 'blue' } } } as unknown as Draft
    expect(progress(colour, more)).toBe(2)
    expect(totalProgress(mockTest2, more)).toBe(2)
    // Discovery Garden (PHASE-1) keeps per-item progress
    expect(shownAnswered(g('colour'), run([{ type: 'set', groupId: 'colour', key: 'in-tree', value: 'blue' }]))).not.toContain(true)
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

describe('practice round', () => {
  const E8 = practiceRound('practice-E8-r1')!
  const S2C = practiceRound('practice-S2C-r1')!
  const P6 = practiceRound('practice-P6-r1')!
  const E2 = practiceRound('practice-E2-r1')!
  const play = (round: PracticeRound, actions: Action[], d = createDraft('p1', round, 0)) => actions.reduce((x, a) => applyAction(x, a, round, 1), d)
  const pick = (id: string, value: string): Action => ({ type: 'set', groupId: `g:${id}`, key: id, value })
  const check = (cardId: string): Action => ({ type: 'check', cardId })
  const card = (round: PracticeRound, id: string) => round.cards.find((c) => c.id === id)!

  it('starts at card 1, rated by Self, with nothing logged', () => {
    expect(createDraft('p1', E8, 0).practice).toEqual({ card: 0, rater: 'self', log: {} })
    expect(createDraft('p1', P6, 0)).toMatchObject({ stageId: '', practice: { card: 0 } }) // spoken cards only: no groups
    expect(createDraft('p1', c, 0).practice).toBeUndefined()
  })

  it('works out each outcome from the log', () => {
    const closed = card(E8, 'E8-01')
    const oral = card(P6, 'P6-01')
    const yes = { given: 'are', ok: true }
    const no = { given: 'is', ok: false }
    expect(outcome(closed, undefined)).toBeNull()
    expect(outcome(closed, { checks: [no] })).toBeNull()
    expect(outcome(closed, { checks: [yes] })).toBe('first-try')
    expect(outcome(closed, { checks: [no, yes] })).toBe('corrected')
    expect(outcome(closed, { checks: [no, no] })).toBe('answer-shown')
    expect(outcome(closed, { checks: [], skipped: true })).toBe('skipped')
    expect(outcome(closed, { checks: [no], skipped: true })).toBe('skipped')
    expect(outcome(oral, undefined)).toBeNull()
    expect(outcome(oral, { example: true })).toBeNull()
    expect(outcome(oral, { level: 'help', rater: 'parent' })).toBe('help')
  })

  it('refuses Check on a blank answer and a third Check', () => {
    const d = createDraft('p1', E8, 0)
    expect(applyAction(d, check('E8-01'), E8, 1)).toBe(d)
    const twice = play(E8, [pick('E8-01', 'is'), check('E8-01'), check('E8-01')])
    expect(outcome(card(E8, 'E8-01'), twice.practice!.log['E8-01'])).toBe('answer-shown')
    expect(applyAction(twice, check('E8-01'), E8, 2)).toBe(twice)
  })

  it('is → Check → are → Check: Corrected, given "is" then "are" (QA06)', () => {
    const d = play(E8, [pick('E8-01', 'is'), check('E8-01'), pick('E8-01', 'are'), check('E8-01')])
    expect(d.practice!.log['E8-01']).toEqual({ checks: [{ given: 'is', ok: false }, { given: 'are', ok: true }] })
    expect(outcome(card(E8, 'E8-01'), d.practice!.log['E8-01'])).toBe('corrected')
  })

  it('keeps the first try when skipped after a wrong Check', () => {
    const d = play(E8, [pick('E8-02', 'are'), check('E8-02'), { type: 'skip', cardId: 'E8-02' }])
    expect(d.practice!.log['E8-02']).toEqual({ checks: [{ given: 'are', ok: false }], skipped: true })
    expect(d.answers['g:E8-02']).toEqual({ 'E8-02': 'are' })
  })

  it('rates a spoken card once, with the rater of the round, and logs the example', () => {
    const d = play(P6, [{ type: 'example', cardId: 'P6-01' }, { type: 'rater', rater: 'parent' }, { type: 'rate', cardId: 'P6-01', level: 'help' }])
    expect(d.practice!.log['P6-01']).toEqual({ example: true, level: 'help', rater: 'parent' })
    expect(d.practice!.rater).toBe('parent')
    expect(applyAction(d, { type: 'rate', cardId: 'P6-01', level: 'own' }, P6, 2)).toBe(d)
    expect(applyAction(d, { type: 'skip', cardId: 'P6-01' }, P6, 2)).toBe(d)
    expect(applyAction(d, { type: 'example', cardId: 'E8-01' }, P6, 2)).toBe(d) // not a card of this round
    expect(play(P6, [{ type: 'skip', cardId: 'P6-02' }]).practice!.log['P6-02']).toEqual({ level: 'skipped' })
  })

  it('toggles pick-many options and stores one string in option order (QA07)', () => {
    const t = (value: string): Action => ({ type: 'toggle', groupId: 'g:S2C-01', key: 'S2C-01', value })
    expect(play(S2C, [t('radio'), t('drum'), t('drum')]).answers['g:S2C-01']).toEqual({ 'S2C-01': 'radio' })
    expect(play(S2C, [t('radio'), t('mobile phone')]).answers['g:S2C-01']).toEqual({ 'S2C-01': 'radio + mobile phone' })
    expect(play(S2C, [t('mobile phone'), t('radio')]).answers['g:S2C-01']).toEqual({ 'S2C-01': 'radio + mobile phone' })
    expect(play(S2C, [t('radio'), t('radio')]).answers['g:S2C-01']).toEqual({})
    const d = createDraft('p1', S2C, 0)
    expect(applyAction(d, t('piano'), S2C, 1)).toBe(d)
    const fixed = play(S2C, [t('radio'), check('S2C-01'), t('mobile phone'), check('S2C-01')])
    expect(outcome(card(S2C, 'S2C-01'), fixed.practice!.log['S2C-01'])).toBe('corrected')
  })

  it('makes a done card read-only, and ignores go', () => {
    const done = play(E8, [pick('E8-01', 'are'), check('E8-01')])
    expect(applyAction(done, pick('E8-01', 'is'), E8, 2)).toBe(done)
    expect(applyAction(done, { type: 'clear', groupId: 'g:E8-01', key: 'E8-01' }, E8, 2)).toBe(done)
    const word = card(E2, 'E2-01')
    const skipped = play(E2, [{ type: 'skip', cardId: 'E2-01' }])
    if (word.kind !== 'closed' || word.group.type !== 'spell') throw new Error('E2-01 is a spell card')
    expect(applyAction(skipped, { type: 'place-tile', groupId: 'g:E2-01', itemId: 'E2-01', tileId: word.group.items[0].tiles[0].id }, E2, 2)).toBe(skipped)
    expect(applyAction(done, { type: 'go', stageId: 'g:E8-02', question: 0 }, E8, 2)).toBe(done)
    expect(applyAction(done, { type: 'card', index: 3 }, E8, 2).practice!.card).toBe(3)
    expect(applyAction(done, { type: 'card', index: 5 }, E8, 2)).toBe(done)
  })
})

describe('mock test Speaking part (mt37-pack3 4.1, D4)', () => {
  it('starts on card 1 with the Parent as rater; a rating keeps the Parent and no example opens before it', () => {
    const o = oralExams.find((x) => x.testId === 'mock-test-3-oral')!
    const d = createDraft('p1', o, 0)
    expect(d).toMatchObject({ testId: 'mock-test-3-oral', contentVersion: 'm3-or-v1', stageId: '', practice: { card: 0, rater: 'parent', log: {} } })
    const rated = applyAction(d, { type: 'rate', cardId: o.cards[0].id, level: 'help' }, o, 1)
    expect(rated.practice!.log[o.cards[0].id]).toEqual({ level: 'help', rater: 'parent' })
    expect(outcome(o.cards[0], rated.practice!.log[o.cards[0].id])).toBe('help')
  })
})
