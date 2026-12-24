import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { allWords, checkCards, GAMES, learnedWords, maskOf, wordCard, wordLessonRounds, wordLessons, wordRegistry, wordRound, wordRounds, type Game } from './words.ts'
import type { ChoiceGroup, ChoiceItem, ClosedCard, WriteItem } from './types.ts'
import { applyAction, createDraft, type Action, type Draft } from '../session.ts'
import { todayOf } from '../today.ts'
import { buildRecord, type AttemptRecord } from '../attempts.ts'
import { itemEvents } from '../evidence.ts'
import { progressOf } from '../progress.ts'
import { gardenOf } from '../rewards.ts'
import { lessons, science } from './practice.ts'
import { checkContent, checkWords } from './check.ts'

const lesson = (id: string) => wordLessons.find((l) => l.id === id)!
const word = (id: string) => allWords.find((w) => w.id === id)!
const card = (g: Game, id: string) => wordCard(g, word(id))!
const opts = (c: ClosedCard) => (c.group as ChoiceGroup).options ?? []
const keyOf = (c: ClosedCard) => (c.group.items[0] as { key: string }).key
const VI = /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i

describe('Word Garden content', () => {
  it('has 8 lessons in booklet order with all 47 words once', () => {
    expect(wordLessons.map((l) => l.title)).toEqual(['Living things', 'Plant parts', 'Sound', 'Materials', 'Properties', 'More properties', 'Changing shapes', 'Recycling'])
    expect(allWords).toHaveLength(47)
    expect(new Set(allWords.map((w) => w.id)).size).toBe(47)
    expect(lesson('plants').words.map((w) => w.word)).toEqual(['roots', 'stem', 'leaf', 'flower', 'light', 'water'])
  })

  it('takes the Vietnamese meaning from the registry, word and meaning from the bank', () => {
    expect(word('U3D-rigid')).toMatchObject({ word: 'rigid', meaning: 'Does not bend easily.', vi: 'khó uốn', where: 'U3D/p13' })
  })

  it('passes the build check, and a draft row or a missing picture fails it', () => {
    const ok = (src: string) => existsSync(`public${src}`)
    expect(checkWords(wordRegistry, ok, science.remember)).toEqual([])
    const draft = structuredClone(wordRegistry)
    draft.words.find((w) => w.id === 'U2A-loud')!.status = 'draft'
    expect(checkWords(draft, ok, science.remember).join()).toContain('U2A-loud')
    expect(checkWords(wordRegistry, (src) => !src.endsWith('w47.svg') && ok(src), science.remember).join()).toContain('U3G-recycle')
    const noSource = structuredClone(wordRegistry)
    noSource.opposites[0].source = ''
    expect(checkWords(noSource, ok, science.remember).length).toBeGreaterThan(0)
  })

  it('leaves a game out when it would give the word away or have under three options', () => {
    expect(wordCard('meaning', word('U3A-metal'))).toBeNull() // "A metal spoon."
    expect(opts(card('meaning', 'U1C-roots'))).not.toContain('water') // "Take in water from the soil."
    expect(wordCard('listen', word('U1A-living'))).toBeNull() // the animal, plant and grow pictures all show living things
  })

  it('passes the content check on every round, and a picture option without a file fails it', () => {
    const ok = (src: string) => existsSync(`public${src}`)
    for (const r of wordRounds) expect(checkContent(r, ok), r.testId).toEqual([])
    expect(checkContent(wordRound('words-science-sound-listen')!, (src) => !src.endsWith('w12.svg') && ok(src)).join()).toContain('w12.svg')
  })

  it('builds Missing letters only for one-word entries', () => {
    expect(maskOf('metal')).toBe('m_t_l')
    expect((card('letters', 'U3A-metal').group.items[0] as WriteItem)).toMatchObject({ mask: 'm_t_l', key: 'metal' })
    expect(wordCard('letters', word('U2A-sound-source'))).toBeNull()
    expect(wordCard('letters', word('U2A-far-away'))).toBeNull()
    expect(wordCard('letters', word('U1A-living'))).toBeNull()
  })

  it('has Odd one out only in Materials and Plant parts', () => {
    const withOdd = wordLessons.filter((l) => l.words.some((w) => wordCard('odd', w))).map((l) => l.id)
    expect(withOdd).toEqual(['plants', 'materials'])
    const c = card('odd', 'U3A-metal')
    expect((c.group.items[0] as ChoiceItem).prompt).toBe('Which one is not a material?')
    expect(word(allWords.find((w) => w.word === keyOf(c))!.id).group).toBe('plant part')
  })

  it('never offers a word the question picture also shows', () => {
    expect(opts(card('picture', 'U3C-hard'))).not.toEqual(expect.arrayContaining(['rough']))
    for (const w of allWords) {
      const a = wordCard('picture', w)
      for (const o of a ? opts(a) : []) if (o !== w.word) expect(w.alsoShows.map((id) => word(id).word)).not.toContain(o)
      const b = wordCard('listen', w)
      for (const o of b ? opts(b) : []) if (o !== w.word) expect(allWords.find((x) => x.word === o)!.alsoShows).not.toContain(w.id)
    }
  })

  it('gives every card three or more different options and exactly one key in them', () => {
    for (const r of wordRounds) for (const c of r.cards as ClosedCard[]) {
      if (c.group.type !== 'choice') continue
      const o = opts(c)
      expect(o.length, c.id).toBeGreaterThanOrEqual(3)
      expect(new Set(o).size, c.id).toBe(o.length)
      expect(o.filter((x) => x === keyOf(c)), c.id).toHaveLength(1)
      if ((c.group as ChoiceGroup).pictures) expect(Object.keys((c.group as ChoiceGroup).pictures!).sort()).toEqual([...o].sort())
    }
    expect(opts(card('picture', 'U3G-reuse')).sort()).toEqual(['litter', 'recycle', 'reuse'])
  })

  it('finds the opposite from the sourced pairs only', () => {
    const c = card('opposite', 'U3C-hard')
    expect(keyOf(c)).toBe('soft')
    expect(opts(c)).toHaveLength(3)
    expect(wordCard('opposite', word('U3A-metal'))).toBeNull()
    expect(wordRegistry.opposites).toHaveLength(8)
  })

  it('never puts the Vietnamese meaning on a play card', () => {
    for (const r of wordRounds) expect(JSON.stringify(r.cards), r.testId).not.toMatch(VI)
  })

  it('has a Play round per game and one Check with one card per word, the same every time', () => {
    const sound = wordLessonRounds(lesson('sound'))
    expect(sound.map((r) => r.testId)).toEqual(['picture', 'listen', 'meaning', 'letters', 'opposite', 'check'].map((g) => `words-science-sound-${g}`))
    for (const l of wordLessons) {
      const ids = checkCards(l).map((c) => c.id.replace(/^ws-[a-z]+-/, ''))
      expect(ids).toEqual(l.words.map((w) => w.id))
    }
    expect(new Set(checkCards(lesson('materials')).map((c) => c.group.items[0].id.split('-')[1])).size).toBeGreaterThan(2) // games mix
    expect(JSON.stringify(wordLessonRounds(lesson('living')))).toBe(JSON.stringify(wordLessonRounds(lesson('living'))))
    expect(GAMES.map((g) => g.id)).toEqual(['picture', 'listen', 'meaning', 'letters', 'odd', 'opposite'])
  })
})

describe('Word Garden records', () => {
  // Missing letters takes the missing letters only.
  const answerOf = (c: ClosedCard) => (c.group.type === 'write' ? [...keyOf(c)].filter((_, i) => (c.group.items[0] as WriteItem).mask![i] === '_').join('') : keyOf(c))
  const play = (testId: string, ok: (c: ClosedCard) => boolean, at: number) => {
    const round = wordRound(testId)!
    const d = (round.cards as ClosedCard[]).reduce((x, c) => {
      const give = (value: string): Action => (c.group.type === 'write' ? { type: 'type', groupId: c.group.id, itemId: c.id, text: value } : { type: 'set', groupId: c.group.id, key: c.id, value })
      const steps: Action[] = ok(c)
        ? [give(answerOf(c)), { type: 'check', cardId: c.id }]
        : [give('zz'), { type: 'check', cardId: c.id }, give(answerOf(c)), { type: 'check', cardId: c.id }]
      return steps.reduce((y, a) => applyAction(y, a, round, at), x)
    }, createDraft('p1', round, at))
    return buildRecord(d, round, at)
  }
  it('saves a Check as mode words with its lesson and cards, no card range', () => {
    const r = play('words-science-recycling-check', () => true, 10)
    expect(r).toMatchObject({ mode: 'words', lessonId: 'recycling', testId: 'words-science-recycling-check', title: 'Recycling · Check' })
    expect(r.cardRange).toBeUndefined()
    expect(r.cards!.map((c) => c.outcome)).toEqual(['first-try', 'first-try', 'first-try'])
  })

  it('counts a word learned by the latest Check only', () => {
    const first = play('words-science-materials-check', () => true, 10)
    const later = play('words-science-materials-check', (c) => !c.id.endsWith('U3A-metal'), 20)
    const playRound = play('words-science-sound-picture', () => true, 30)
    expect(learnedWords([first]).size).toBe(8)
    expect(learnedWords([later, first]).has('U3A-metal')).toBe(false)
    expect(learnedWords([first, later]).size).toBe(7)
    expect(learnedWords([playRound]).size).toBe(0)
  })

  it('is never item evidence, Practice progress or a reward', () => {
    const r = play('words-science-plants-check', () => true, 10)
    expect(r.cards!.some((c) => c.id.endsWith('U1C-stem'))).toBe(true)
    expect(itemEvents([r], [])).toEqual([])
    expect(progressOf([r] as AttemptRecord[], lessons)).toEqual(progressOf([], lessons))
    expect(gardenOf([r], [])).toEqual(gardenOf([], []))
  })

  it('stays out of Today: no Continue step, same plan, not "done today"', () => {
    const r = play('words-science-plants-check', () => true, 10)
    const base = { reviews: [], lessons, describe: (d: Draft) => ({ title: d.testId, progress: '1 answered' }), now: 20, together: false }
    const draft = createDraft('p1', wordRound('words-science-sound-check')!, 15)
    expect(todayOf({ ...base, drafts: [draft], records: [r] })).toEqual(todayOf({ ...base, drafts: [], records: [] }))
  })
})
