import { existsSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { allRounds, bankIds, english, lessonRounds, lessons, pictureWords, practiceRound, roundsOf, science, speaking, testLinks, type TestWord } from './practice.ts'
import { checkLinks, checkPractice, checkContent, keyAnswers } from './check.ts'
import { allTests, loadPacks, oralExams, tests } from './index.ts'
import type { ChoiceGroup, ChoiceItem, ClosedCard, Lesson, OralCard, PracticeCard, SpellGroup, WriteGroup } from './types.ts'
import { itemStatus, score } from '../scoring.ts'

await loadPacks() // the pack parts' own chunk (mt37-packs-4-7 decision 1)

const onDisk = (src: string) => existsSync(`public${src}`)
const lesson = (id: string) => lessons.find((l) => l.id === id)!
const card = (id: string) => lessons.flatMap((l) => l.cards).find((c) => c.id === id)!
const oral = (id: string) => card(id) as OralCard
const closed = (id: string) => card(id) as ClosedCard
const item = (id: string) => closed(id).group.items[0] as ChoiceItem
const keysOf = (id: string) => lesson(id).cards.filter((c): c is ClosedCard => c.kind === 'closed').map((c) => (c.group.items[0] as { key: string }).key)
const check = (list: Lesson[]) => checkPractice(list, allRounds(list), onDisk, { ids: bankIds(), pictureWords: pictureWords() })
const edit = (fn: (list: Lesson[]) => void) => {
  const list = structuredClone(lessons)
  fn(list)
  return check(list).join('\n')
}
const find = (list: Lesson[], id: string) => list.flatMap((l) => l.cards).find((c) => c.id === id)! as PracticeCard

/** Missing, extra and duplicate entries, each named (never a bare total). */
function compare(expected: string[], actual: string[]): string[] {
  const out: string[] = []
  for (const e of new Set(expected)) {
    const n = actual.filter((a) => a === e).length
    if (n === 0) out.push(`missing "${e}"`)
    if (n > 1) out.push(`duplicate "${e}"`)
  }
  for (const a of new Set(actual)) if (!expected.includes(a)) out.push(`extra "${a}"`)
  return out
}

// Source lists rewritten from PLAN §7 (not read from the banks).
const E_WORDS = [
  'throw, catch, roll, hit, kick, bounce, foot, toes, knee, ear, nose, arm, a storm, a train, a fire, a lion, a dress, a shirt, trousers',
  'a jacket, a skirt, shoes, glasses, a hat, clown, princess, king, superhero, pilot, cook, tractor, cow, sheep, hen, horse, goat, on, under, next to, stuck, mud',
  'clap, cut, jump, run, flap, scary, a puppet, a spoon, gloves, shorts, a raincoat, a warm coat, at the seaside, in the rain, socks, a crown, a jet, a bridge, beautiful, gold, silver',
  'a triangle, a square, a diamond, a rectangle, a star, a tent, put, shoemaker, an elf, boots, lovely, sell, pretty, feed, lamb',
].map((p) => p.split(', '))
const P_CELLS: Record<string, string> = {
  Animals: 'bee, bird, cat, chicken, cow, dog, donkey, duck, elephant, fish, frog, goat, horse, monkey, mouse, sheep, snake, spider, tiger',
  'Family and friends': 'baby, boy, girl, brother, sister, mum / mother, dad / father, grandmother, grandfather, family, friend, pet',
  'Rooms and places': 'bedroom, bathroom, kitchen, living room, dining room, hall, garden',
  'Things at home': 'armchair, bath, bed, bookcase, box, chair, clock, computer, cupboard, door, floor, lamp, mat, mirror, phone, picture, radio, rug, sofa, table, television, wall, window',
  'Clothes and body parts': 'baseball cap, boots, dress, hat, jacket, jeans, shirt, shoes, shorts, skirt, socks, trousers, T-shirt, bag, glasses, handbag, watch, arm, body, ear, eye, face, foot, hair, hand, head, leg, mouth, nose, tail',
  'Toys and descriptions': 'alien, doll, monster, robot, teddy bear, toy, big, small, long, short, happy, sad, old, young, funny, scary, beautiful, ugly',
  'Fruit and vegetables': 'apple, banana, coconut, grapes, kiwi, lemon, lime, mango, orange, pear, pineapple, watermelon, beans, carrot, onion, peas, potato, tomato',
  'Food and meals': 'bread, burger, chips, egg, meat, meatballs, pie, rice, sausages, breakfast, lunch, dinner',
  School: 'board, book, computer, crayon, keyboard, mouse, page, painting, paper, pen, pencil, poster, rubber, ruler, teacher, classroom, school, children',
  'Sports and actions': 'badminton, baseball, basketball, football, hockey, table tennis, tennis, bounce, catch, hit, kick, ride, run, throw, walk, write, sit, stand, sleep, talk',
  Hobbies: 'playing board games, drawing pictures, painting, doing sport, flying a kite, singing songs, making cakes, listening to music, reading stories, swimming, fishing, running, jumping, playing the piano, playing the guitar',
  'Daily routines': 'morning, afternoon, evening, night, have breakfast, have dinner, go to school, have lessons, play football, walk in the park, watch television, listen to the radio, read stories, go to bed, go to sleep',
}
const S_WORDS = {
  'Living things': 'living / alive, non-living, animal, plant, grow, roots, stem, leaf, flower, light, water',
  Sound: 'sound, sound source, hear, loud, quiet, near, far away',
  Materials: 'wood, plastic, metal, paper, glass, fabric, rubber, stone / rock, hard, soft, rough, smooth, shiny, dull, flexible, rigid, strong, weak, transparent, waterproof, absorbent, bend, twist, stretch, compress, elastic, litter, reuse, recycle',
}
const PARENT_CHECK = [
  'Name one living thing and one non-living thing.', 'Name one animal and one plant.', 'Name four plant parts.', 'What do plants need to grow well?', 'Which part takes in water?',
  'Name two sound sources.', 'Name a loud sound and a quiet sound.', 'What do we use to hear?', 'What happens to sound as you move far away?', 'How can we protect our ears?',
  'Name four materials.', 'What is your T-shirt made of?', 'Name something hard and something soft.', 'Show bend, twist, stretch and compress.', 'What does reuse mean?',
]
// Keys rewritten from PHASE-3 §5.2 (E1–E9) and §6.1 (S1B–S3G).
const E_KEYS: Record<string, string[]> = {
  E1: ['knee', 'spoon', 'lion', 'tractor', 'crown', 'bridge', 'puppet', 'mud', 'princess', 'roll'],
  E2: ['catch', 'trousers', 'tractor', 'princess', 'glasses', 'sheep', 'crown', 'triangle', 'raincoat', 'pilot'],
  E3: ['throw', 'kick', 'toes', 'storm', 'train', 'dress', 'superhero', 'spoon', 'gloves', 'bridge', 'rectangle', 'tent'],
  E4: ['a', 'e', 'u', 'a', 'e', 'u', 'a', 'e', 'u'],
  E5: ['f', 'a', 'd', 'b', 'c'],
  E6: ['E', 'G', 'A', 'C', 'B', 'D', 'H', 'F', 'J', 'I'],
  E7: ['What are you wearing?', 'She is wearing a dress.', 'It is under the chair.', 'Can you kick a ball?', 'He is wearing blue trousers.', 'What are they doing?', 'The tractor is next to the tree.'],
  E8: ['are', 'is', 'is', 'are', 'are', 'is', 'is', 'are', 'is', 'are'],
  E9: ['Yes', 'No', 'Yes', 'No', 'Yes', 'Yes'],
}
const S_KEYS: Record<string, string[]> = {
  S1B: ['Living', 'Non-living', 'Living', 'Non-living', 'Living', 'Non-living'],
  S1C: ['A', 'P', 'A', 'P', 'A', 'P'],
  S1D: ['flower', 'leaf', 'stem', 'roots'],
  S1E: ['light', 'middle', 'water'],
  S2B: ['Yes', 'No', 'Yes', 'No', 'Yes', 'No', 'Yes', 'No', 'Yes'],
  S2C: ['radio + mobile phone'],
  S2D: ['loud', 'quiet', 'loud', 'quiet', 'loud', 'quiet'],
  S2E: ['louder', 'quieter', 'ears', 'turn it down'],
  S3B: ['metal', 'wood', 'plastic', 'paper', 'glass', 'fabric', 'rubber', 'stone'],
  S3C: ['soft', 'rough', 'shiny', 'transparent', 'flexible', 'hard'],
  S3D: ['Wood', 'Wood', 'Plastic', 'Plastic', 'Metal', 'Metal', 'Paper / cardboard', 'Paper / cardboard'],
  S3E: ['waterproof', 'absorbent', 'bend it gently'],
  S3F: ['stretch', 'compress', 'twist', 'bend', 'twisted', 'bent', 'Yes'],
  S3G: ['glass', 'metal', 'paper', 'plastic'],
}

describe('practice cards (4.1)', () => {
  it('builds the same catalogue twice from the same banks', async () => {
    vi.resetModules()
    const a = await import('./practice.ts')
    vi.resetModules()
    const b = await import('./practice.ts')
    expect(a.lessons).not.toBe(b.lessons)
    expect(a.lessons).toEqual(b.lessons)
    expect(a.allRounds()).toEqual(b.allRounds())
  })

  it('E2-05 has the 7 printed letter tiles of glasses, each s with its own id, and the glasses picture', () => {
    const g = closed('E2-05').group as SpellGroup
    const it = g.items[0]
    expect(it.tiles.map((t) => t.text)).toEqual(['s', 'g', 'a', 'l', 'e', 's', 's'])
    const s = it.tiles.filter((t) => t.text === 's').map((t) => t.id)
    expect(new Set(s).size).toBe(s.length)
    expect(it.key).toBe('glasses')
    expect(it.image).toBe(english.words.find((w) => w.text === 'glasses')!.image)
    // QA05: the three s tiles are interchangeable, so every order of them spells the key.
    const [s1, s2, s3] = s, [tg, ta, tl, te] = it.tiles.filter((t) => t.text !== 's').map((t) => t.id) // printed s g a l e s s
    for (const [a, b, c] of [[s1, s2, s3], [s3, s1, s2], [s2, s3, s1]])
      expect(itemStatus(g, it, { [it.id]: [tg, tl, ta, a, b, te, c] })).toBe('correct')
  })

  it('asks S2E-05 aloud: the booklet prints no options, so the §6.1 key fills its frame', () => {
    expect(oral('S2E-05')).toMatchObject({ prompt: 'Ben cannot hear the radio. What can he do?', example: 'He can move closer to the radio.' })
  })

  it('keeps the printed numbers of E7: 01, 02, 04–08', () => {
    expect(lesson('E7').cards.map((c) => c.id)).toEqual(['E7-01', 'E7-02', 'E7-04', 'E7-05', 'E7-06', 'E7-07', 'E7-08'])
    expect((closed('E7-08').group as SpellGroup).items[0].tiles.map((t) => t.text)).toEqual(['next to', 'The tractor', 'the tree', 'is', '.'])
    expect(closed('E7-08').hint).toBe('Start with “The tractor”.')
  })

  it('never makes up a colour in P3', () => {
    expect(oral('P3-01')).toMatchObject({ prompt: 'What is it? What colour is it?', example: 'It’s a goat.' })
    expect(oral('P3-02').example).toBe('It’s a chair. It’s blue.')
    expect(lesson('P3').cards.filter((c) => (c as OralCard).example.includes('white'))).toEqual([])
  })

  it('makes u/e cards only where there is a picture (EU)', () => {
    const eu = lesson('EU').cards
    expect(eu.filter((c) => c.kind === 'closed').map((c) => (c as ClosedCard).explain)).toEqual(['cup', 'run', 'duck', 'stuck', 'egg', 'pen', 'hen', 'bed'])
    expect(eu.filter((c) => c.kind === 'oral').map((c) => (c as OralCard).example)).toEqual(['bug', 'fun'])
    expect(item('EU-05')).toMatchObject({ prompt: 'st_ck', key: 'u' })
    expect(item('EU-07')).toMatchObject({ prompt: '_gg', key: 'e' })
  })

  it('explains E9-04 with the sentence of the story', () => {
    expect(item('E9-04')).toMatchObject({ prompt: 'Ben feeds the hens.', key: 'No' })
    expect(closed('E9-04').explain).toBe('Lucy feeds the hens.')
    expect((closed('E9-04').group as ChoiceGroup).passage).toEqual(english.ex9.passage)
  })

  it('builds Parent Check from the Remember table: PC1-05 listens for roots', () => {
    expect(oral('PC1-05')).toMatchObject({ prompt: 'Which part takes in water?', example: 'roots — Take in water from the soil.' })
    expect(oral('PC2-05').example).toBe('Very loud sounds can hurt our ears. · To be safe: turn it down')
  })

  it('keeps the E5 example out of the options and shows it as the example line', () => {
    const g = closed('E5-01').group as ChoiceGroup
    expect(g.options).toEqual(['a', 'b', 'c', 'd', 'f'])
    expect(g.example).toBe('The ball is on the box. → e')
  })

  it('asks what a Science word means: S3A-19 transparent', () => {
    expect(oral('S3A-19')).toMatchObject({ prompt: 'What does “transparent” mean?', example: 'You can see through it.' })
    expect(lesson('S1A').cards.at(-1)!.id).toBe('S1A-SAY')
  })

  it('shows the Loud or quiet example but never as a card (S2D)', () => {
    const cards = lesson('S2D').cards
    expect(cards.map((c) => c.kind)).toEqual([...Array(6).fill('closed'), 'oral'])
    expect((closed('S2D-01').group as ChoiceGroup).example).toBe('drill → Loud · quiet reading → Quiet')
    expect(cards.some((c) => c.kind === 'closed' && ['drill', 'quiet reading'].includes((c.group.items[0] as ChoiceItem).prompt ?? ''))).toBe(false)
  })

  it('keeps the Speaking answers word for word', () => {
    expect(oral('P4-03')).toMatchObject({ prompt: 'Is it a cow?', example: 'Yes, it is. / No, it isn’t.' })
    expect(oral('P4-12').example).toBe('Yes, she is. / No, she isn’t.')
    expect(oral('P4-03').image).toBe(speaking.groups[0].entries.find((e) => e.text === 'cow')!.image)
    expect(oral('P5W-02')).toMatchObject({ prompt: 'Where’s the rubber?', tip: 'Put a rubber in a pencil case.', example: 'It’s in a pencil case.' })
    expect(oral('P2N-13').example).toBe('Thirteen.')
  })

  it('ends Play together with P4R-05, the animal turn, built from the cow row of Ask and answer, without a picture', () => {
    expect(lesson('P4R').cards.map((c) => c.id)).toEqual(['P4R-01', 'P4R-02', 'P4R-03', 'P4R-04', 'P4R-05'])
    expect(oral('P4R-05')).toEqual({
      id: 'P4R-05', kind: 'oral', source: { doc: 'P', where: '4 · Ask and answer', question: '2' }, bank: ['P4-03'],
      prompt: 'Ask a new question about an animal.', example: 'Is it a cow? Yes, it is. / No, it isn’t.', criterion: 'Answers in a sentence like the example.',
    })
    expect(oral('P4R-04').prompt).toBe('Make your own questions. Change the food, action, animal or object. Practise both yes and no answers.')
  })

  it('keeps two mice apart: Animals and School', () => {
    const a = speaking.groups[0].entries.find((e) => e.text === 'mouse')!
    const s = speaking.groups[8].entries.find((e) => e.text === 'mouse')!
    expect([a.id, s.id]).toEqual(['PW01-15', 'PW09-06'])
    expect(a.image).not.toBe(s.image)
  })

  it('copies the English words with IPA and their source page', () => {
    expect(english.words[0]).toMatchObject({ text: 'throw', ipa: '/θrəʊ/', page: 1 })
    expect(oral('EV1-01')).toMatchObject({ example: 'throw', ipa: '/θrəʊ/', source: { doc: 'E', where: 'Page 1 · Vocabulary' } })
    for (const w of english.words) expect(w.ipa).toMatch(/^\/.+\/$/)
  })

  it('names picture files by code, never by the word', () => {
    expect(oral('PW01-02').image).toBe('/content/practice/pw01-02.jpg')
    const files = allRounds().flatMap((r) => r.cards.flatMap((c) => [c.kind === 'oral' ? c.image ?? [] : (c.group.items[0] as { image?: string }).image ?? []].flat()))
    const words = [...english.words.map((w) => w.text), ...speaking.groups.flatMap((g) => g.entries.map((e) => e.text))].flatMap((t) => t.split(' / ')).map((t) => t.replace(/^(a|an) /, ''))
    const named = files.filter((f) => f.startsWith('/content/practice/')).map((f) => f.slice('/content/practice/'.length))
    for (const f of new Set(named)) expect(words.filter((w) => w.length > 2 && f.includes(w.replace(/ /g, '-')))).toEqual([])
  })

  it('stores no Vietnamese text in the banks', () => {
    expect(JSON.stringify([english, speaking, science])).not.toMatch(/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệịỉĩọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i)
  })

  it('scores a round with the existing scoring, key → all right, nothing → all blank', () => {
    const r = practiceRound('practice-S2C-r1')!
    expect(r.groups.map((g) => g.id)).toEqual(['g:S2C-01'])
    expect(score(r, keyAnswers(r))).toMatchObject({ correct: 1, total: 1 })
    expect(score(r, {})).toMatchObject({ blank: 1 })
    for (const round of allRounds()) expect(score(round, keyAnswers(round)).wrong).toBe(0)
  })
})

describe('practice catalogue matrix (4.2)', () => {
  const MATRIX: Record<string, number> = {
    P1: 6, P2C: 11, P2N: 20, P2T: 4, PW01: 19, PW02: 12, PW03: 7, PW04: 23, PW05: 30, PW06: 18, PW07: 18, PW08: 12, PW09: 18, PW10: 20, PW11: 15, PW12: 15,
    P3: 7, P4: 17, P4R: 5, P5B: 4, P5M: 8, P5W: 7, P5D: 4, P6: 5, PC1: 5, PC2: 5, PC3: 5,
    EV1: 19, EV2: 22, EV3: 21, EV4: 15, EA: 8, EU: 10, E1: 10, E2: 10, E3: 12, E4: 9, E5: 5, E6: 10, E7: 7, E8: 10, E9: 6,
    S1A: 12, S1B: 6, S1C: 6, S1D: 4, S1E: 3, S2A: 7, S2B: 9, S2C: 4, S2D: 7, S2E: 5, S3A: 29, S3B: 9, S3C: 7, S3D: 8, S3E: 3, S3F: 7, S3G: 5,
  }
  const count = (pred: (c: PracticeCard, l: Lesson) => boolean) => lessons.reduce((n, l) => n + l.cards.filter((c) => pred(c, l)).length, 0)

  it('has 59 lessons with the card counts of design D4: 625 cards, 162 closed, 463 spoken', () => {
    expect(Object.fromEntries(lessons.map((l) => [l.id, l.cards.length]))).toEqual(MATRIX)
    expect(lessons.map((l) => l.area).reduce((o, a) => ({ ...o, [a]: (o[a] ?? 0) + 1 }), {} as Record<string, number>)).toEqual({ speaking: 27, english: 15, science: 17 })
    expect(count(() => true)).toBe(625)
    expect(['speaking', 'english', 'science'].map((a) => count((_, l) => l.area === a))).toEqual([320, 174, 131])
    expect(count((c) => c.kind === 'closed')).toBe(162)
    expect(['english', 'science'].map((a) => count((c, l) => c.kind === 'closed' && l.area === a))).toEqual([87, 75])
    expect(count((c) => c.kind === 'oral')).toBe(463)
    expect(lessons.map((l) => l.id)).not.toContain('EM')
  })

  it('ends S1A, S2C, S3B and S3C with their Say: card', () => {
    expect(['S1A', 'S2C', 'S3B', 'S3C'].map((id) => lesson(id).cards.at(-1)!.id)).toEqual(['S1A-SAY', 'S2C-SAY', 'S3B-SAY', 'S3C-SAY'])
  })

  it('splits lessons into rounds of at most 8: 103 rounds', () => {
    const sizes = (id: string) => roundsOf(lesson(id)).map((r) => r.length)
    expect(sizes('PW01')).toEqual([6, 6, 7])
    expect(sizes('PW05')).toEqual([7, 8, 7, 8])
    expect(sizes('E4')).toEqual([4, 5])
    expect(sizes('E7')).toEqual([7])
    expect(allRounds()).toHaveLength(103)
    expect(lessonRounds(lesson('PW01')).map((r) => r.testId)).toEqual(['practice-PW01-r1', 'practice-PW01-r2', 'practice-PW01-r3'])
    for (const l of lessons) expect(roundsOf(l).flat()).toEqual(l.cards)
  })

  it('builds a round as content with the bank version, or null', () => {
    const r = practiceRound('practice-PW01-r2')!
    expect(r).toMatchObject({ lessonId: 'PW01', round: 2, title: 'Animals', contentVersion: 'practice-2', groups: [] })
    expect(r.cards.map((c) => c.id)).toEqual(['PW01-07', 'PW01-08', 'PW01-09', 'PW01-10', 'PW01-11', 'PW01-12'])
    expect(practiceRound('practice-E1-r2')!.groups.map((g) => g.id)).toEqual(['g:E1-06', 'g:E1-07', 'g:E1-08', 'g:E1-09', 'g:E1-10'])
    expect([practiceRound('practice-XX-r9'), practiceRound('practice-PW01-r9'), practiceRound('practice-PW01-r0'), practiceRound('PW01-r1')]).toEqual([null, null, null, null])
  })
})

describe('practice checks and source coverage (4.3)', () => {
  it('passes every check on the real catalogue', () => {
    expect(check(lessons)).toEqual([])
    for (const r of allRounds()) expect(checkContent(r, onDisk)).toEqual([])
  })

  it('has every English word of pages 1–4, in order, one entry each', () => {
    expect(compare(E_WORDS.flat(), english.words.map((w) => w.text))).toEqual([])
    expect([1, 2, 3, 4].map((p) => english.words.filter((w) => w.page === p).map((w) => w.text))).toEqual(E_WORDS)
  })

  it('has the 207 Speaking cells by group', () => {
    expect(speaking.groups.map((g) => g.name)).toEqual(Object.keys(P_CELLS))
    for (const g of speaking.groups) expect([g.name, compare(P_CELLS[g.name].split(', '), g.entries.map((e) => e.text))]).toEqual([g.name, []])
    expect(speaking.groups.flatMap((g) => g.entries)).toHaveLength(207)
  })

  it('names the missing and the doubled cell even when the total is right', () => {
    const animals = P_CELLS.Animals.split(', ')
    const broken = animals.map((w) => (w === 'donkey' ? 'duck' : w))
    expect(broken).toHaveLength(animals.length)
    expect(compare(animals, broken)).toEqual(['missing "donkey"', 'duplicate "duck"'])
  })

  it('has the 47 Science words, 15 Parent Check questions and 4 Say: prompts', () => {
    expect(compare(Object.values(S_WORDS).flatMap((s) => s.split(', ')), science.remember.map((r) => r.word))).toEqual([])
    expect(science.remember.every((r) => /^U[123][A-G]\/p\d+$/.test(r.where))).toBe(true)
    expect(compare(PARENT_CHECK, science.parentCheck.map((p) => p.q))).toEqual([])
    expect(science.say.map((s) => s.id)).toEqual(['S1A-SAY', 'S2C-SAY', 'S3B-SAY', 'S3C-SAY'])
    expect(card('S3B-SAY')).toMatchObject({ prompt: 'Say: “It is made of ___.”', example: 'It is made of ….', source: { doc: 'S', where: 'U3A/p10' } })
  })

  it('has the 79 keys of English pages 5–8 (PHASE-3 §5.2)', () => {
    const got = Object.fromEntries(Object.keys(E_KEYS).map((id) => [id, keysOf(id)]))
    got.E6 = got.E6.map((k) => k[0])
    expect(got).toEqual(E_KEYS)
    expect(Object.values(E_KEYS).flat()).toHaveLength(79)
  })

  it('has the keys of the booklet exercises (PHASE-3 §6.1)', () => {
    const got = Object.fromEntries(Object.keys(S_KEYS).map((id) => [id, keysOf(id)]))
    got.S1C = got.S1C.map((k) => k[0])
    expect(got).toEqual(S_KEYS)
  })

  it('names a Remember entry that no card uses', () => {
    expect(edit((l) => { const s3a = l.find((x) => x.id === 'S3A')!; s3a.cards = s3a.cards.filter((c) => c.id !== 'S3A-27') })).toMatch('bank entry "U3G-litter" is not used by any card')
  })
  it('names a closed card with no explanation', () => {
    expect(edit((l) => { (find(l, 'S1D-02') as ClosedCard).explain = '' })).toMatch('S1D-02: missing explanation')
  })
  it('names a card whose picture shows a word the card never says', () => {
    const cow = speaking.groups[0].entries.find((e) => e.text === 'cow')!.image
    expect(edit((l) => { (find(l, 'P4-06') as OralCard).image = cow })).toMatch('P4-06: the picture shows "cow" but the card does not say it')
  })
  it('names a card id used by two lessons', () => {
    expect(edit((l) => { find(l, 'E1-01').id = 'P1-01' })).toMatch('P1-01: duplicate card id')
  })
  it('names a spoken card with no example', () => {
    expect(edit((l) => { (find(l, 'P1-02') as OralCard).example = ' ' })).toMatch('P1-02: missing example')
  })
  it('names a printed example used as a card', () => {
    expect(edit((l) => { ((find(l, 'S2D-01') as ClosedCard).group.items[0] as ChoiceItem).prompt = 'drill' })).toMatch('S2D-01: the printed example must not be a card')
  })
  it('names a write card whose mask does not fit (E3)', () => {
    expect(edit((l) => { ((find(l, 'E3-01') as ClosedCard).group as WriteGroup).items[0].mask = 't_o_w' })).toMatch('E3-01: mask "t_o_w" does not fit key "throw"')
  })
})

describe('test → practice links (p3-progress-links 4.1, 5.1)', () => {
  const links = (l = testLinks, w: TestWord[] = english.testWords) => checkLinks([...allTests, ...oralExams], lessons, l, w, bankIds()).join('\n')

  it('links every task of the four tests to real lessons, and every test-only word to a real entry, lesson and task', () => {
    expect(links()).toBe('')
    expect(testLinks['M2.L2'][0]).toBe('P5W')
    expect(testLinks['S.A3'][0]).toBe('S1D')
  })
  it('links every task and Speaking card of Mock Test 3 (mt37-pack3 4.2); a missing one is named', () => {
    expect(testLinks['M3.R4']).toEqual(['E3', 'E4'])
    expect(testLinks['M3.O9']).toEqual(['PC3'])
    const { 'M3.R4': _, ...noR4 } = testLinks
    expect(links(noR4)).toMatch('M3.R4: no practice lesson')
    const { 'M3.O9': __, ...noO9 } = testLinks
    expect(links(noO9)).toMatch('M3.O9: no practice lesson')
    expect(checkLinks(tests, lessons, testLinks, [], bankIds())).toContain('M3.R4: not a test task') // the four tests alone don't know them
  })
  it('names a task with no link', () => {
    const { 'S.B2': _, ...rest } = testLinks
    expect(links(rest)).toMatch('S.B2: no practice lesson')
    expect(links({ ...testLinks, 'M1.R5': ['E99'] })).toMatch('M1.R5: no lesson E99')
  })
  it('keeps skateboard of M1.L1 in a real lesson or in the test', () => {
    const w = english.testWords.find((x) => x.term === 'skateboard' && x.from === 'M1.L1')!
    expect(w.entry === undefined || w.lesson !== undefined).toBe(true) // an entry always comes with the lesson that uses it
    expect(links(testLinks, [w])).toBe('')
  })
  it('names a word that points at an entry that does not exist, a task that does not exist, or twice', () => {
    expect(links(testLinks, [{ term: 'helicopter', from: 'M2.L2', entry: 'PW99-01', lesson: 'P5W' }])).toMatch('"helicopter" (M2.L2): no bank entry PW99-01')
    expect(links(testLinks, [{ term: 'helicopter', from: 'M9.L2' }])).toMatch('"helicopter" (M9.L2): no task M9.L2')
    expect(links(testLinks, [{ term: 'pond', from: 'M2.R6' }, { term: 'pond', from: 'M2.R6' }])).toMatch('"pond" (M2.R6): duplicate')
  })
  it('makes no new cards from the table', () => {
    expect(lessons.flatMap((l) => l.cards)).toHaveLength(625)
  })
})
