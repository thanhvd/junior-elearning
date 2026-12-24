import { existsSync, readdirSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { allTests, discoveryGarden, loadPacks, mockTest1, mockTest2, oralExams, packContent, packOf, packs, packsLoaded, packTests, partTitle, scienceMiniTest, tests, versionOf } from './index.ts'
import { checkContent, checkQuest, checkSpeakingRubrics, contentFiles, keyAnswers, keyWords, spoil } from './check.ts'
import { allRounds, covers, coverOf, lessons } from './practice.ts'
import { allWords, wordRounds } from './words.ts'
import type { ChoiceGroup, Content, Group, QuestBlueprint, SpellGroup, WriteGroup } from './types.ts'
import m3English from './mock-tests/mock-test-3-english.json'
import m3Science from './mock-tests/mock-test-3-science.json'
import m3Oral from './mock-tests/mock-test-3-oral.json'
import { matchings, shortFits, type Fact } from './mock-tests/compile.ts'
import authoredFacts from '../../content-authoring/mock-tests/facts.json'
import { questBanks, questBlueprint } from '../quest.ts'
import { score } from '../scoring.ts'
import rubricOverlay from './speaking-rubrics.json'
import type { RubricCriteria } from '../speaking/contracts.ts'
import { speakingInventory } from '../speaking/inventory.ts'
import { buildRubrics, LEARNER_SPECIFIC, PRIVATE_PROMPTS, type BuiltRubric, type Overlay } from '../speaking/assessment/rubrics.ts'

await loadPacks() // the pack parts' own chunk (mt37-packs-4-7 decision 1)

const onDisk = (src: string) => existsSync(`public${src}`)
const broken = (edit: (c: Content) => void, base: Content = discoveryGarden) => {
  const c: Content = structuredClone(base)
  edit(c)
  return checkContent(c, onDisk).join('\n')
}
const group = <T extends Group['type']>(c: Content, type: T) => c.groups.find((g) => g.type === type) as Extract<Group, { type: T }>
const byId = <G extends Group = Group>(c: Content, id: string) => c.groups.find((g) => g.id === id) as G
const keys = (c: Content, id: string) => byId<ChoiceGroup | WriteGroup | SpellGroup>(c, id).items.map((it) => it.key)
const sizes = (c: Content) => c.groups.map((g) => g.items.length)
const perSection = (c: Content) => {
  const out: Record<string, number> = {}
  for (const g of c.groups) out[g.section] = (out[g.section] ?? 0) + g.items.length
  return out
}

describe('discovery-garden content', () => {
  it('passes every check', () => {
    expect(checkContent(discoveryGarden, onDisk)).toEqual([])
  })

  it('has the 4 game types in order with 15 items: 11 English, 4 Science', () => {
    const g = discoveryGarden.groups
    expect(g.map((x) => x.type)).toEqual(['match', 'colour', 'spell', 'label'])
    expect(sizes(discoveryGarden)).toEqual([5, 5, 1, 4])
    expect(perSection(discoveryGarden)).toEqual({ English: 11, Science: 4 })
  })

  it('matches the answer table in PHASE-1 §4', () => {
    const c = discoveryGarden
    expect(group(c, 'match').key).toEqual({ Anna: 'board-girl', Lucy: 'teacher', Tom: 'hand-up-boy', Sue: 'bag-girl', Bill: 'book-boy' })
    expect(group(c, 'colour').key).toEqual({ between: 'blue', 'behind-ball-boy': 'orange', 'front-jumping-girl': 'purple', 'in-bag': 'yellow', 'on-wall': 'pink' })
    expect(group(c, 'spell').items[0].key).toBe('goat')
    expect(group(c, 'label').key).toEqual({ 'box-1': 'flower', 'box-2': 'leaf', 'box-3': 'stem', 'box-4': 'roots' })
    expect(group(c, 'match').names).toContain('Dan')
    expect(Object.keys(group(c, 'match').key)).not.toContain('Dan')
  })
})

describe('checkContent rejects broken data', () => {
  it('missing contentVersion', () => expect(broken((c) => { c.contentVersion = '' })).toMatch('missing contentVersion'))
  it('duplicate id', () => expect(broken((c) => { c.groups[1].items[0].id = 'M2-L1-01' })).toMatch('duplicate id "M2-L1-01"'))
  it('missing picture', () => expect(broken((c) => { c.groups[3].image!.src = '/content/discovery-garden/nope.png' })).toMatch('label: missing file /content/discovery-garden/nope.png'))
  it('missing audio', () => expect(broken((c) => { c.groups[0].audio = { src: '/nope.mp3' } })).toMatch('missing file /nope.mp3'))
  it('missing item picture', () => expect(broken((c) => { byId<ChoiceGroup>(c, 'M1.R1').items[0].image = '/nope.png' }, mockTest1)).toMatch('M1.R1.01: missing file /nope.png'))
  it('missing sound check', () => expect(broken((c) => { c.soundCheck = '/nope.mp3' }, mockTest1)).toMatch('mock-test-1: missing file /nope.mp3'))
  it('spot outside the picture', () => expect(broken((c) => { group(c, 'match').people[0].at = [1.2, 0.5] })).toMatch('outside the picture'))
  it('name tag outside the picture', () => expect(broken((c) => { group(c, 'match').people[1].tag = [0.5, -0.1] })).toMatch('"teacher" is outside the picture'))
  it('clip start after end', () => expect(broken((c) => { c.groups[0].items[2].clip = { start: 120, end: 100 } })).toMatch('M2-L1-03: clip start must be before end'))
  it('key points at a person who does not exist', () => expect(broken((c) => { group(c, 'match').key.Anna = 'ghost' })).toMatch('key person "ghost" does not exist'))
  it('key uses a colour that is not offered', () => expect(broken((c) => { group(c, 'colour').key['in-bag'] = 'red' })).toMatch('key colour "red"'))
  it('key uses a label that does not exist', () => expect(broken((c) => { group(c, 'label').key['box-1'] = 'petal' })).toMatch('key label "petal"'))
  it('example is scored', () => expect(broken((c) => { const g = group(c, 'colour'); g.targets.push(g.example.target!) })).toMatch('example must not be scored'))
  it('printed example name is scored', () => expect(broken((c) => { byId<Extract<Group, { type: 'match' }>>(c, 'M1.L1').key.Nick = 'brown-hair-child' }, mockTest1)).toMatch('M1.L1: example must not be scored'))
  it('key entry with no item', () => expect(broken((c) => { group(c, 'label').items.pop() })).toMatch('key "box-4" must be scored by exactly one item (found 0)'))
  it('item with no key', () => expect(broken((c) => { group(c, 'match').items[0].ref = 'Dan' })).toMatch('item ref "Dan" has no key'))
  it('tiles cannot spell the word', () => expect(broken((c) => { group(c, 'spell').items[0].tiles.pop() })).toMatch('M2-RW2-02: tiles cannot make "goat"'))
  it('tent with one t', () => expect(broken((c) => { byId<SpellGroup>(c, 'M1.R2').items[2].tiles.splice(1, 1) }, mockTest1)).toMatch('M1.R2: M1.R2.03: tiles cannot make "tent"'))
  it('words that cannot make the sentence', () => expect(broken((c) => { byId<SpellGroup>(c, 'M1.R5').items[0].tiles[2].text = 'a ball' }, mockTest1)).toMatch('M1.R5.01: tiles cannot make "He is catching a ball."'))
  it('key that is not an option', () => expect(broken((c) => { byId<ChoiceGroup>(c, 'M2.R3').items[2].key = 'X' }, mockTest2)).toMatch('M2.R3: M2.R3.03: key "X" is not an option'))
  it('unique answers with two equal keys', () => expect(broken((c) => { const g = byId<ChoiceGroup>(c, 'M1.R6'); g.items[1].key = g.items[0].key }, mockTest1)).toMatch('M1.R6: two items share the key "C. I’m making a puppet."'))
  it('mask that does not fit the key', () => expect(broken((c) => { byId<WriteGroup>(c, 'M1.R4').items[0].key = 'bats' }, mockTest1)).toMatch('M1.R4.01: mask "b__ts" does not fit key "bats"'))
  it('pick-many key outside the options', () => {
    const g: ChoiceGroup = {
      id: 'g:S2C-01', type: 'choice', subject: 'science', section: 'Sound', title: 'Make a sound', instruction: 'Tap all the right ones.',
      source: { doc: 'S', where: 'U2B/p7' }, options: ['radio', 'handbell', 'mobile phone', 'drum'], multi: true,
      items: [{ id: 'S2C-01', source: { doc: 'S', where: 'U2B/p7' }, key: 'radio + mobile phone' }],
    }
    const c: Content = { testId: 't', title: 't', contentVersion: '1', groups: [g] }
    expect(checkContent(c, onDisk)).toEqual([])
    const bad = (key: string) => checkContent({ ...c, groups: [{ ...g, items: [{ ...g.items[0], key }] }] }, onDisk).join('\n')
    expect(bad('radio + television')).toMatch('S2C-01: key "radio + television" must be two or more options')
    expect(bad('radio')).toMatch('S2C-01: key "radio" must be two or more options')
    expect(bad('mobile phone + radio')).toMatch('S2C-01: key "mobile phone + radio" must list each option once, in option order')
  })
  it('spell with 8 letter tiles (trousers) passes', () => {
    const tiles = [...'srouters'].map((text, i) => ({ id: `t${i}`, text }))
    const g: SpellGroup = {
      id: 'g:E2-02', type: 'spell', subject: 'english', section: 'Spell', title: 'Spell', instruction: 'Make the word.', join: 'letters',
      source: { doc: 'E', where: 'Page 5 · Exercise 2' }, items: [{ id: 'E2-02', source: { doc: 'E', where: 'Page 5 · Exercise 2' }, tiles, key: 'trousers' }],
    }
    expect(checkContent({ testId: 't', title: 't', contentVersion: '1', groups: [g] }, onDisk)).toEqual([])
  })
  it('material that is not in the word bank', () => expect(broken((c) => { byId<WriteGroup>(c, 'S.C1').items[0].key = 'plastic' }, scienceMiniTest)).toMatch('S.C1.01: key "plastic" is not in the word bank'))
})

/** The first n item ids of a section. */
const first = (c: Content, section: string, n: number) => c.groups.filter((g) => g.section === section).flatMap((g) => g.items.map((it) => it.id)).slice(0, n)

describe('mock-test-1 content', () => {
  const c = mockTest1
  it('passes every check', () => expect(checkContent(c, onDisk)).toEqual([]))

  it('has 9 tasks, 48 items, in the order of the paper (T01, T13)', () => {
    expect(c).toMatchObject({ title: 'Mock Test 1', timeLimitMin: 40, soundCheck: '/content/sound-check.mp3' })
    expect(c.notAssessed).toBeUndefined()
    expect(sizes(c)).toEqual([5, 5, 8, 5, 5, 5, 5, 5, 5])
    expect(perSection(c)).toEqual({ Listening: 10, 'Reading & Writing': 38 })
    expect(c.groups.map((g) => g.type)).toEqual(['match', 'colour', 'choice', 'spell', 'choice', 'write', 'spell', 'choice', 'choice'])
    expect(c.groups.map((g) => g.id)).toEqual(['M1.L1', 'M1.L2', 'M1.R1', 'M1.R2', 'M1.R3', 'M1.R4', 'M1.R5', 'M1.R6', 'M1.R7'])
    expect(byId<SpellGroup>(c, 'M1.R5').join).toBe('words')
    expect(byId(c, 'M1.R7').image!.src).toBe('/content/mock-test-1/beach.jpg')
    expect(byId(c, 'M1.R4').items[0].source).toEqual({ doc: 'M1', where: 'Part 2 · Task 4', question: '1' })
  })

  it('keeps each listening bundle whole', () => {
    expect([byId(c, 'M1.L1').audio!.src, byId(c, 'M1.L1').image!.src]).toEqual(['/content/mock-test-1/task-1.mp3', '/content/mock-test-1/street.jpg'])
    expect([byId(c, 'M1.L2').audio!.src, byId(c, 'M1.L2').image!.src]).toEqual(['/content/mock-test-1/task-2.mp3', '/content/mock-test-1/objects.jpg'])
    expect(c.groups.flatMap((g) => g.items).some((it) => it.clip)).toBe(false)
  })

  it('matches the answer table in PHASE-2 §3.1', () => {
    const m = group(c, 'match')
    expect(m.items.map((it) => m.key[it.ref!])).toEqual(['red-dress-girl', 'reading-girl', 'dog-boy', 'skateboard-boy', 'black-hair-boy'])
    expect(m.items.map((it) => it.ref)).toEqual(['Alice', 'Jill', 'Tom', 'Dan', 'Matt'])
    expect(m.names).toContain('Bill')
    expect(m.example).toEqual({ name: 'Nick' })
    const col = group(c, 'colour')
    expect(col.items.map((it) => col.key[it.ref!])).toEqual(['red', 'green', 'orange', 'purple', 'pink'])
    expect(keys(c, 'M1.R1')).toEqual(['a jet', 'a king', 'shorts', 'a goat', 'catch', 'a diamond', 'cook', 'a crown'])
    expect(keys(c, 'M1.R2')).toEqual(['duck', 'T-shirt', 'tent', 'jeans', 'pilot'])
    expect(keys(c, 'M1.R3')).toEqual(['✓', '✗', '✓', '✗', '✓'])
    expect(keys(c, 'M1.R4')).toEqual(['boots', 'mud', 'hen', 'clown', 'dress'])
    expect(keys(c, 'M1.R5')).toEqual(['He is catching a ball.', 'The duck is on the chair.', 'I am wearing shorts.', 'Can you throw a ball?', 'What is she wearing?'])
    expect(keys(c, 'M1.R6').map((k) => k[0])).toEqual(['C', 'E', 'A', 'F', 'B'])
    expect(keys(c, 'M1.R7')).toEqual(['NO', 'NO', 'YES', 'YES', 'NO'])
  })

  it('keeps the words of the paper', () => {
    const r5 = byId<SpellGroup>(c, 'M1.R5').items[0]
    expect(r5.tiles.map((t) => t.text)).toEqual(['is', 'He', 'a ball.', 'catching'])
    const r6 = byId<ChoiceGroup>(c, 'M1.R6')
    expect(r6.example).toBe('What’s your name? → D. My name’s Lucy.')
    expect(r6.options).not.toContain('D. My name’s Lucy.')
    expect(r6.unique).toBe(true)
  })

  it('scores 48/48 from the key, 39/48 with 8 + 31 right, and 48 blanks when empty (§5.2)', () => {
    expect(score(c, keyAnswers(c))).toMatchObject({ correct: 48, wrong: 0, blank: 0, total: 48 })
    const s = score(c, spoil(c, keyAnswers(c), [...first(c, 'Listening', 2), ...first(c, 'Reading & Writing', 7)]))
    expect(s).toMatchObject({ correct: 39, wrong: 9, blank: 0, total: 48 })
    expect(s.sections).toEqual({ Listening: { correct: 8, total: 10 }, 'Reading & Writing': { correct: 31, total: 38 } })
    expect(score(c, {})).toMatchObject({ correct: 0, wrong: 0, blank: 48 })
  })
})

describe('mock-test-2 content', () => {
  const c = mockTest2
  it('passes every check', () => expect(checkContent(c, onDisk)).toEqual([]))

  it('has 8 tasks, 43 items, in the order of the paper (T01, T11, T13)', () => {
    expect(c).toMatchObject({ title: 'Mock Test 2', timeLimitMin: 40, soundCheck: '/content/sound-check.mp3', notAssessed: ['Speaking'] })
    expect(sizes(c)).toEqual([5, 5, 8, 5, 5, 5, 5, 5])
    expect(perSection(c)).toEqual({ Listening: 10, 'Reading & Writing': 33 })
    expect(c.groups.map((g) => g.type)).toEqual(['match', 'colour', 'choice', 'spell', 'choice', 'write', 'choice', 'choice'])
    expect(c.groups.some((g) => g.type === 'spell' && g.join === 'words')).toBe(false)
    expect(byId(c, 'M2.R6').image!.src).toBe('/content/mock-test-2/farm.jpg')
    expect(byId(c, 'M2.R3').items[2].id).toBe('M2.R3.03')
  })

  it('uses Track 07 with the classroom for task 1, not Track 10 (T03), and plays whole tracks', () => {
    expect([byId(c, 'M2.L1').audio!.src, byId(c, 'M2.L1').image!.src]).toEqual(['/content/discovery-garden/track-07.mp3', '/content/discovery-garden/classroom.jpg'])
    expect([byId(c, 'M2.L2').audio!.src, byId(c, 'M2.L2').image!.src]).toEqual(['/content/discovery-garden/track-10.mp3', '/content/discovery-garden/trucks.jpg'])
    expect(c.groups.flatMap((g) => g.items).some((it) => it.clip)).toBe(false)
    expect(group(c, 'match').example.person!.id).toBe('kim')
    expect(group(c, 'colour').example).toMatchObject({ colour: 'red', target: { id: 'next-to-tree' } })
  })

  it('matches the answer table in PHASE-2 §3.2', () => {
    const m = group(c, 'match')
    expect(m.items.map((it) => [it.ref, m.key[it.ref!]])).toEqual([['Anna', 'board-girl'], ['Lucy', 'teacher'], ['Tom', 'hand-up-boy'], ['Sue', 'bag-girl'], ['Bill', 'book-boy']])
    const col = group(c, 'colour')
    expect(col.items.map((it) => col.key[it.ref!])).toEqual(['blue', 'orange', 'purple', 'yellow', 'pink'])
    expect(keys(c, 'M2.R1')).toEqual(['a dress', 'a shirt', 'trousers', 'a hat', 'clown', 'princess', 'king', 'cook'])
    expect(byId<ChoiceGroup>(c, 'M2.R1').items.map((it) => 'AB'[it.options!.indexOf(it.key)])).toEqual(['A', 'B', 'A', 'A', 'A', 'A', 'A', 'A'])
    expect(keys(c, 'M2.R2')).toEqual(['cow', 'goat', 'skirt', 'crown', 'tractor'])
    expect(keys(c, 'M2.R3')).toEqual(['✓', '✓', '✗', '✓', '✓'])
    expect(keys(c, 'M2.R4')).toEqual(['feeding', 'picking', 'driving', 'egg', 'triangle'])
    expect(keys(c, 'M2.R5')).toEqual(['She is picking strawberries.', 'It’s a blue rectangle.', 'There are four.', 'No, I’m not.', 'They are planting seeds.'])
    expect(keys(c, 'M2.R6')).toEqual(['YES', 'YES', 'NO', 'NO', 'YES'])
  })

  it('keeps the example answer out of the options', () => {
    const r5 = byId<ChoiceGroup>(c, 'M2.R5')
    expect(r5.example).toBe('Are you planting seeds? → Yes, I am!')
    expect(r5.options).not.toContain('Yes, I am!')
  })

  it('scores 43/43 from the key, 41/43 with 9 + 32 right, and 43 blanks when empty (§5.2)', () => {
    expect(score(c, keyAnswers(c))).toMatchObject({ correct: 43, total: 43 })
    const s = score(c, spoil(c, keyAnswers(c), [...first(c, 'Listening', 1), ...first(c, 'Reading & Writing', 1)]))
    expect(s).toMatchObject({ correct: 41, wrong: 2, total: 43 })
    expect(s.sections).toEqual({ Listening: { correct: 9, total: 10 }, 'Reading & Writing': { correct: 32, total: 33 } })
    expect(score(c, {})).toMatchObject({ correct: 0, blank: 43 })
  })
})

// Every pack Mock Test 3–7 (mt37-pack3 task 2.1, mt37-packs-4-7 tasks 1.1–2.2): the same matrix from its compiled JSON.
describe.each(packs.map((p) => [p.pack, p] as const))('Mock Test pack %s content', (pack, p) => {
  const realFacts = authoredFacts.facts as unknown as Fact[]
  const M = pack.toUpperCase()
  const en = allTests.find((t) => t.testId === p.english)!
  const sc = allTests.find((t) => t.testId === p.science)!
  const oral = oralExams.find((t) => t.testId === p.oral)!
  it('passes every check', () => {
    expect(checkContent(en, onDisk)).toEqual([])
    expect(checkContent(sc, onDisk)).toEqual([])
  })

  it('English: 9 tasks [5,5,8,5,5,5,5,5,5], Listening 10 + Reading & Writing 38, 40 minutes with the sound check, own bundles', () => {
    expect(en).toMatchObject({ testId: `mock-test-${p.n}-english`, contentVersion: `${pack}-en-v1`, timeLimitMin: 40, soundCheck: '/content/sound-check.mp3' })
    expect(sizes(en)).toEqual([5, 5, 8, 5, 5, 5, 5, 5, 5])
    expect(perSection(en)).toEqual({ Listening: 10, 'Reading & Writing': 38 })
    expect(en.groups.map((g) => g.type)).toEqual(['match', 'colour', 'choice', 'spell', 'choice', 'write', 'spell', 'choice', 'choice'])
    expect([byId(en, `${M}.L1`).audio!.src, byId(en, `${M}.L1`).image!.src]).toEqual([`/content/mock-tests/v1/${pack}/listen-1.mp3`, `/content/mock-tests/v1/${pack}/scene-1.svg`])
    expect([byId(en, `${M}.L2`).audio!.src, byId(en, `${M}.L2`).image!.src]).toEqual([`/content/mock-tests/v1/${pack}/listen-2.mp3`, `/content/mock-tests/v1/${pack}/scene-2.svg`])
    expect(en.groups.flatMap((g) => g.items).some((it) => it.clip)).toBe(false)
  })

  it('Science: [3,2,4,7,4,4,4,2] = Living things 9, Sound 11, Materials 10, no timer and no audio', () => {
    expect(sc).toMatchObject({ testId: `mock-test-${p.n}-science`, contentVersion: `${pack}-sc-v1` })
    expect([sc.timeLimitMin, sc.soundCheck, sc.notAssessed]).toEqual([undefined, undefined, undefined])
    expect(sizes(sc)).toEqual([3, 2, 4, 7, 4, 4, 4, 2])
    expect(perSection(sc)).toEqual({ 'Living things': 9, Sound: 11, Materials: 10 })
    expect(sc.groups.some((g) => g.audio)).toBe(false)
  })

  it('Speaking: 9 cards, 6 English + 3 Science, no items to score', () => {
    expect(oral).toMatchObject({ testId: `mock-test-${p.n}-oral`, contentVersion: `${pack}-or-v1`, pack, groups: [] })
    expect(oral.cards).toHaveLength(9)
    expect(oral.cards.filter((c) => c.source.doc === 'S')).toHaveLength(3)
    expect(oral.headings).toHaveLength(9)
  })

  it('scores 48/48 and 30/30 from the key and 48 and 30 blanks when empty', () => {
    expect(score(en, keyAnswers(en))).toMatchObject({ correct: 48, wrong: 0, blank: 0, total: 48 })
    expect(score(sc, keyAnswers(sc))).toMatchObject({ correct: 30, wrong: 0, blank: 0, total: 30 })
    expect(score(en, {})).toMatchObject({ correct: 0, wrong: 0, blank: 48 })
    expect(score(sc, {})).toMatchObject({ correct: 0, wrong: 0, blank: 30 })
  })

  it('R1 keys are 4 first and 4 second option; R6 has exactly one way to match', () => {
    const r1 = byId<ChoiceGroup>(en, `${M}.R1`)
    expect(r1.items.filter((it) => (it.options ?? r1.options)![0] === it.key)).toHaveLength(4)
    const r6 = byId<ChoiceGroup>(en, `${M}.R6`)
    const pairs = (realFacts.find((f) => f.id === `${pack}-r6-matrix`)!.value as string[][])
    const answer = (o: string) => o.slice(3)
    const ok = r6.items.map((it) => r6.options!.map((o) => pairs.some(([q, a]) => q === it.prompt && a === answer(o)) || shortFits(it.prompt!, answer(o))))
    expect(matchings(ok)).toBe(1)
    expect(new Set(keys(en, `${M}.R6`)).size).toBe(5)
  })
})

describe('pack registry (mt37-pack3 task 4.1, design D3)', () => {
  it('keeps the four original Content first and unchanged, then adds the English and Science parts of each pack', () => {
    expect(tests.map((t) => t.testId)).toEqual(['discovery-garden', 'mock-test-1', 'mock-test-2', 'science-mini-test'])
    expect(allTests.slice(0, 4)).toEqual(tests)
    expect(allTests.map((t) => t.testId)).toEqual([...tests.map((t) => t.testId), ...packs.flatMap((p) => [p.english, p.science])])
    expect(packTests.slice(0, 2)).toEqual([m3English, m3Science])
    expect(oralExams.map((o) => o.testId)).toEqual(packs.map((p) => p.oral))
    expect(oralExams[0]).toEqual(m3Oral)
  })
  it('names three real parts per pack, each part in one pack only, with titles "Mock Test N · English / Science / Speaking"', () => {
    expect(packs.map((p) => [p.pack, p.n, p.title, p.released])).toEqual([['m3', 3, 'School Day', true], ['m4', 4, 'A Day on the Farm', true], ['m5', 5, 'At Home', true], ['m6', 6, 'Play and Sports', true], ['m7', 7, 'Little Explorers', true]])
    expect(packs[0]).toEqual({ pack: 'm3', n: 3, title: 'School Day', english: 'mock-test-3-english', science: 'mock-test-3-science', oral: 'mock-test-3-oral', art: 2, released: true })
    for (const p of packs) {
      expect(allTests.find((t) => t.testId === p.english)?.title).toBe(`Mock Test ${p.n} · English`)
      expect(allTests.find((t) => t.testId === p.science)?.title).toBe(`Mock Test ${p.n} · Science`)
      expect(oralExams.find((t) => t.testId === p.oral)?.title).toBe(`Mock Test ${p.n} · Speaking`)
      expect(oralExams.find((t) => t.testId === p.oral)?.pack).toBe(p.pack)
      expect([packOf(p.english), packOf(p.science), packOf(p.oral)]).toEqual([p, p, p])
    }
    expect(tests.map((t) => packOf(t.testId))).toEqual([undefined, undefined, undefined, undefined])
    const ids = [...allTests, ...oralExams].map((t) => t.testId)
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of packs) expect([p.english, p.science, p.oral].map(partTitle)).toEqual([p.english, p.science, p.oral].map((id) => [...allTests, ...oralExams].find((c) => c.testId === id)!.title))
  })
  it('loads the pack parts in their own chunk, once; the entry holds the originals and the registry only (decision 1)', async () => {
    expect(packsLoaded()).toBe(true)
    vi.resetModules()
    const m = await import('./index.ts')
    expect(m.packsLoaded()).toBe(false)
    expect(m.allTests.map((t) => t.testId)).toEqual(tests.map((t) => t.testId))
    expect([m.packTests, m.oralExams, m.packContent('mock-test-4-english')]).toEqual([[], [], undefined])
    expect(m.partTitle('mock-test-6-science')).toBe('Mock Test 6 · Science') // Hub, My results and Today titles need no content
    const once = m.loadPacks()
    expect(m.loadPacks()).toBe(once)
    await once
    expect(m.allTests.map((t) => t.testId)).toEqual(allTests.map((t) => t.testId))
    expect(m.packContent('mock-test-4-english')?.contentVersion).toBe('m4-en-v1')
  })
})

describe('no key in a picture text of Mock Test 3–7 (mt37-packs-4-7 4.5, E14)', () => {
  /** Every alt and hotspot label of a group or card: what a screen reader says about its pictures. */
  const texts = (o: unknown, out: string[] = []): string[] => {
    if (Array.isArray(o)) o.forEach((x) => texts(x, out))
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) typeof v === 'string' ? (k === 'alt' || k === 'label') && out.push(v) : texts(v, out)
    return out
  }
  it('no alt or label in a group says the answer of any of its items', () => {
    expect(packTests.flatMap((c) => c.groups.flatMap(keyWords)).length).toBeGreaterThan(300) // 340 of 390: not the L1 spot ids, ✓/✗ or one letter
    const hits: string[] = []
    for (const c of packTests) {
      for (const g of c.groups) {
        // A Listen and draw lines key pairs a name with a person: a name in a person's label or the alt gives the pair (verify).
        const words = [...keyWords(g), ...(g.type === 'match' ? g.items.map((it) => it.ref!.toLowerCase()) : [])]
        for (const t of texts(g)) for (const w of words) if (new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i').test(t)) hits.push(`${g.id}: "${t}" says "${w}"`)
      }
    }
    expect(hits).toEqual([])
  })
  it('a Speaking card picture has no alt of its own (the card says "Picture for card N"), so nothing to leak', () => {
    for (const o of oralExams) expect(texts(o.cards)).toEqual([])
  })
})

describe('content versions (design D3)', () => {
  const v1 = packContent('mock-test-4-english')!
  const v2 = { ...v1, contentVersion: 'm4-en-v2', groups: [...v1.groups].reverse() }
  const list = [v1, v2, oralExams[0]]
  it('a draft opens on its own version, a new round on the newest, a missing version on nothing', () => {
    expect(versionOf(list, 'mock-test-4-english', 'm4-en-v1')).toBe(v1)
    expect(versionOf(list, 'mock-test-4-english')).toBe(v2)
    expect(versionOf(list, 'mock-test-4-english', 'm4-en-v9')).toBeUndefined()
    expect(versionOf(list, 'mock-test-12-english')).toBeUndefined()
  })
  it('every pack part has exactly one served version today, the one in its JSON', () => {
    for (const c of [...packTests, ...oralExams]) {
      expect(packContent(c.testId)).toBe(c)
      expect(packContent(c.testId, c.contentVersion)).toBe(c)
      expect(c.contentVersion).toMatch(/^m[3-7]-(en|sc|or)-v1$/)
    }
  })
})

describe('science-mini-test content', () => {
  const c = scienceMiniTest
  it('passes every check', () => expect(checkContent(c, onDisk)).toEqual([]))

  it('has 8 tasks, 30 items: Living things 9, Sound 11, Materials 10 (T01)', () => {
    expect(c.title).toBe('Science Mini Test')
    expect([c.timeLimitMin, c.soundCheck, c.notAssessed]).toEqual([undefined, undefined, undefined])
    expect(sizes(c)).toEqual([3, 2, 4, 7, 4, 4, 4, 2])
    expect(perSection(c)).toEqual({ 'Living things': 9, Sound: 11, Materials: 10 })
    expect(c.groups.map((g) => g.type)).toEqual(['choice', 'choice', 'label', 'choice', 'choice', 'write', 'choice', 'write'])
    expect(c.groups.map((g) => g.id)).toEqual(['S.A1', 'S.A2', 'S.A3', 'S.B1', 'S.B2', 'S.C1', 'S.C2', 'S.C3'])
  })

  it('matches the answer table in PHASE-2 §3.3', () => {
    expect(keys(c, 'S.A1').map((k) => k[0])).toEqual(['L', 'N', 'L'])
    expect(keys(c, 'S.A2').map((k) => k[0])).toEqual(['P', 'A'])
    const plant = group(c, 'label')
    expect(plant.items.map((it) => plant.key[it.ref!])).toEqual(['flower', 'leaf', 'stem', 'roots'])
    expect(keys(c, 'S.B1')).toEqual(['Yes', 'No', 'Yes', 'No', 'Yes', 'No', 'Yes'])
    expect(keys(c, 'S.B2')).toEqual(['Loud', 'Quiet', 'Loud', 'Quiet'])
    expect(keys(c, 'S.C1')).toEqual(['wood', 'metal', 'fabric', 'glass'])
    expect(byId<WriteGroup>(c, 'S.C1').bank).toEqual(['metal', 'glass', 'wood', 'fabric'])
    expect(keys(c, 'S.C2')).toEqual(['hard', 'transparent', 'soft', 'waterproof'])
    expect(keys(c, 'S.C3')).toEqual(['bent', 'twisted'])
  })

  it('shares the plant picture with Discovery Garden', () => {
    expect(group(c, 'label').image).toEqual(group(discoveryGarden, 'label').image)
    expect(group(c, 'label').slots).toEqual(group(discoveryGarden, 'label').slots)
  })

  it('scores 30/30 from the key, 24/30 with 8 + 9 + 7 right, and 30 blanks when empty (§5.2)', () => {
    expect(score(c, keyAnswers(c))).toMatchObject({ correct: 30, total: 30 })
    const s = score(c, spoil(c, keyAnswers(c), [...first(c, 'Living things', 1), ...first(c, 'Sound', 2), ...first(c, 'Materials', 3)]))
    expect(s).toMatchObject({ correct: 24, wrong: 6, total: 30 })
    expect(s.sections).toEqual({ 'Living things': { correct: 8, total: 9 }, Sound: { correct: 9, total: 11 }, Materials: { correct: 7, total: 10 } })
    expect(score(c, {})).toMatchObject({ correct: 0, blank: 30 })
  })
})

describe('content files', () => {
  it('has 121 items in the three practice tests', () => {
    expect(tests.slice(1).reduce((n, c) => n + c.groups.reduce((m, g) => m + g.items.length, 0), 0)).toBe(121)
  })

  it('ships only files some content or practice round uses', () => {
    const used = new Set([...[...allTests, ...oralExams, ...allRounds(), ...wordRounds].flatMap(contentFiles), ...Object.values(covers), ...allWords.map((w) => w.image)]) // oral cards: the Mock Test 5 O6 picture (mt37-packs-4-7)
    const all = readdirSync('public/content', { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => `${f.parentPath.slice('public'.length)}/${f.name}`)
    expect(all.filter((f) => !used.has(f))).toEqual([])
  })

  it('gives lessons the covers of the design: 51 lessons, every file on disk, the rest fall back', () => {
    const ids = new Set(lessons.map((l) => l.id))
    expect(Object.keys(covers).filter((id) => !ids.has(id))).toEqual([])
    expect(Object.keys(covers)).toHaveLength(51) // 52 in the prototype, less EM, which is not an app lesson
    expect(Object.values(covers).filter((f) => !onDisk(f))).toEqual([])
    expect(coverOf(lessons.find((l) => l.id === 'P3')!)).toBe(covers.P3)
    expect(lessons.filter((l) => !covers[l.id]).map((l) => l.id)).toEqual(['P1', 'P2C', 'P2N', 'P2T', 'E1', 'E6', 'E7', 'E8'])
  })
})

describe('Garden Quest blueprint mixed-v1 (spec "Kiểm blueprint chặn build")', () => {
  const broken = (edit: (b: QuestBlueprint) => void) => {
    const b = structuredClone(questBlueprint)
    edit(b)
    return checkQuest(b, questBanks, onDisk).join('\n')
  }
  const slot = (b: QuestBlueprint, id: string) => b.stages.flatMap((s) => s.slots ?? []).find((x) => x.id === id)!

  it('passes every check: 7 stages, 24 groups, 90 = 73 + 17', () => {
    expect(checkQuest(questBlueprint, questBanks, onDisk)).toEqual([])
    const st = questBlueprint.stages
    expect(st.map((s) => s.label)).toEqual(['Listening', 'Word Hunt', 'Sentence Lab', 'Story Time', 'Science', 'Try It Out', 'Speaking'])
    expect(st.map((s) => (s.slots ?? [0]).length)).toEqual([1, 5, 5, 2, 1, 1, 1])
    expect(st[5].tasks!.map((t) => t.id)).toEqual(['LAB-1', 'LAB-2', 'LAB-3', 'LAB-4', 'LAB-5', 'LAB-6', 'LAB-7', 'LAB-8'])
    expect(st[6].cards!.map((c) => c.title)).toEqual(['About me', 'Count and name the colour', 'First sounds', 'One or many?', 'Take turns', 'Look and speak', 'Living things', 'Sound', 'Materials'])
  })

  it('names a source that does not exist', () => expect(broken((b) => { slot(b, 'tick-cross').from = ['M1.R3', 'M2.R9'] })).toMatch('no source "M2.R9"'))
  it('asks for more items than the pool has', () => expect(broken((b) => { slot(b, 'find-picture').take = 6 })).toMatch('find-picture: needs 6 items from E5, has 5'))
  it('loses its listening track', () => expect(checkQuest(questBlueprint, questBanks, (f) => !f.endsWith('track-10.mp3') && onDisk(f)).join()).toMatch('listening: M2.L2: missing file /content/discovery-garden/track-10.mp3'))
  it('points a task at a missing picture', () => expect(broken((b) => { b.stages[5].tasks![0].image = ['/nope.jpg'] })).toMatch('LAB-1: missing file /nope.jpg'))
  it('joins two cards that both set the big text', () => expect(broken((b) => { b.stages[6].cards![1].parts = [['P2N'], ['P5M']] })).toMatch('count-colour: two parts set "big"'))
  it('drops a group', () => expect(broken((b) => { b.stages[3].slots!.pop() })).toMatch('expected 5, 5, 4'))
})

// p6-coverage-evaluation 1.2 (B15): the Speaking rubrics fail the build with a code, one case per error.
describe('Speaking rubrics (checkSpeakingRubrics blocks the build)', () => {
  const items = speakingInventory(lessons, questBlueprint).map((i) => i.itemId)
  const base = buildRubrics(lessons, rubricOverlay as unknown as Overlay)
  const rules = { learnerSpecific: LEARNER_SPECIFIC, privatePrompts: PRIVATE_PROMPTS }
  const check = (rubrics: BuiltRubric[] = base, overlay = rubricOverlay as unknown as Overlay) => checkSpeakingRubrics(rubrics, items, overlay, rules)
  const edit = (id: string, change: (r: BuiltRubric) => BuiltRubric) => base.map((r) => (r.itemId === id ? change(structuredClone(r)) : r))

  it('passes every check: 320 items, one rubric each', () => {
    expect(base).toHaveLength(320)
    expect(check()).toEqual([])
  })

  it('rubric-missing: an item of a deck with no rubric', () => expect(check(base.filter((r) => r.itemId !== 'P2C-03'))).toEqual(['rubric-missing: P2C-03']))
  it('rubric-missing: a new deck with no rule and no overlay entry names its item; an overlay entry gives it one', () => {
    const deck = { ...lessons.find((l) => l.id === 'P6')!, id: 'P9', cards: [{ ...lessons.find((l) => l.id === 'P6')!.cards[0], id: 'P9-01' }] }
    const withNew = buildRubrics([...lessons, deck], rubricOverlay as unknown as Overlay)
    expect(checkSpeakingRubrics(withNew, [...items, 'P9-01'], rubricOverlay as unknown as Overlay, rules)).toEqual(['rubric-missing: P9-01'])
    const o = structuredClone(rubricOverlay) as unknown as Overlay
    o.items['P9-01'] = { kind: 'manual-context', criteria: { kind: 'manual-context', manualReason: 'own-picture' } }
    expect(buildRubrics([...lessons, deck], o).find((r) => r.itemId === 'P9-01')).toMatchObject({ kind: 'manual-context', mode: 'manual', status: 'draft' })
  })
  it('rubric-duplicate: two rubrics for one item', () => expect(check([...base, base[0]])).toEqual([`rubric-duplicate: ${base[0].itemId}`]))
  it('rubric-unknown-kind', () => expect(check(edit('PW01-01', (r) => ({ ...r, kind: 'guess' as never })))).toEqual(['rubric-unknown-kind: PW01-01 (guess)']))
  it('rubric-criteria-kind: criteria of another kind, or the wrong shape', () => {
    expect(check(edit('P2N-03', (r) => ({ ...r, criteria: { kind: 'exact-concept', concept: { id: '3', aliases: ['3'] }, others: [] } })))).toEqual(['rubric-criteria-kind: P2N-03'])
    expect(check(edit('P2N-03', (r) => ({ ...r, criteria: { kind: 'number', expectedNumber: 21 } })))).toEqual(['rubric-criteria-kind: P2N-03'])
    expect(check(edit('PC1-03', (r) => ({ ...r, criteria: { ...(r.criteria as Extract<RubricCriteria, { kind: 'concept-set' }>), minDistinct: 5 } })))).toEqual(['rubric-criteria-kind: PC1-03'])
    expect(check(edit('P2C-01', (r) => ({ ...r, criteria: undefined as never })))).toEqual(['rubric-criteria-kind: P2C-01'])
  })
  it('rubric-dangling-source: no sourceRef, or an overlay entry for an item that does not exist', () => {
    expect(check(edit('P2C-01', (r) => ({ ...r, sourceRef: '' })))).toEqual(['rubric-dangling-source: P2C-01 (no sourceRef)'])
    const o = structuredClone(rubricOverlay) as unknown as Overlay
    o.items['P9-01'] = { note: 'x' }
    expect(check(base, o)).toEqual(['rubric-dangling-source: P9-01 (overlay item not in the inventory)'])
  })
  it('rubric-dangling-canonical: a key that is not in the bank text it comes from', () => {
    expect(check(edit('P2C-01', (r) => ({ ...r, criteria: { kind: 'exact-concept', concept: { id: 'crimson', aliases: ['crimson'] }, others: [] } })))).toEqual(['rubric-dangling-canonical: P2C-01 "crimson"'])
    expect(check(edit('P1-04', (r) => ({ ...r, criteria: { kind: 'personal-pattern', patterns: ['i love *'], minPatterns: 1 } })))).toEqual(['rubric-dangling-canonical: P1-04 "i love"'])
  })
  it('rubric-learner-fact: a fact about the child (P1, a real object) set to auto', () => {
    expect(check(edit('P1-04', (r) => ({ ...r, mode: 'auto', proposedMode: 'auto' })))).toEqual(['rubric-learner-fact: P1-04'])
    expect(check(edit('P5W-06', (r) => ({ ...r, mode: 'auto', proposedMode: 'auto' })))).toEqual(['rubric-learner-fact: P5W-06'])
  })
  it('rubric-draft-auto: a draft that is not manual', () => expect(check(edit('PC1-03', (r) => ({ ...r, mode: 'auto' })))).toEqual(['rubric-draft-auto: PC1-03']))
  it('rubric-manual-auto: a manual-context or private rubric that would be scored', () => expect(check(edit('PC3-04', (r) => ({ ...r, mode: 'language-only', proposedMode: 'language-only' })))).toEqual(['rubric-manual-auto: PC3-04']))
  it('rubric-private: the real-name question must stay private', () => expect(check(edit('P1-01', (r) => ({ ...r, privatePrompt: false })))).toEqual(['rubric-private: P1-01']))
  it('rubric-unreviewed: approved with no reviewer', () => expect(check(edit('P2C-01', (r) => ({ ...r, reviewedBy: null })))).toEqual(['rubric-unreviewed: P2C-01']))
  it('rubric-dangling-alias: an alias for a concept the item does not have, or with no reason', () => {
    const o = structuredClone(rubricOverlay) as unknown as Overlay
    o.aliases.push({ concept: 'violet', items: ['P2C-06'], aliases: ['violet'], status: 'draft', reason: 'x' }, { concept: 'red', items: ['P2C-01'], aliases: ['scarlet'], status: 'draft', reason: '' })
    expect(check(base, o)).toEqual(['rubric-dangling-alias: P2C-06 "violet"', 'rubric-dangling-alias: P2C-01 "red"'])
  })
})
