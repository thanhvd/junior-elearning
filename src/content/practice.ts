// Practice Garden catalogue: every card is built by a fixed template from the three source banks.
// No card text is free-written: prompts, examples, hints and explanations are source text or a fixed
// template filled from bank fields (design D4, D5). Same banks → same cards.
import en from './practice/english.json'
import sc from './practice/science.json'
import sp from './practice/speaking.json'
import cv from './practice/covers.json'
import packLinks from './mock-tests/links.json'
import { spellOrder } from './check.ts'
import type { ChoiceGroup, ChoiceItem, ClosedCard, Lesson, OralCard, PracticeCard, PracticeRound, Source, SpellGroup, WriteGroup } from './types.ts'

interface Entry { id: string; text: string; image: string }
interface Speaking {
  contentVersion: string
  about: { id: string; q: string; a: string }[]
  colours: { id: string; text: string; hex: string }[]
  numbers: { n: number; text: string }[]
  yourTurn: { id: string; q: string; a?: string; where: string }[]
  groups: { id: string; name: string; where: string; entries: Entry[] }[]
  describe: { id: string; label: string; image: string; example?: string }[]
  describeAsk: string
  pointTo: string[]
  patterns: { line: number; q: string; a: string; image?: string }[]
  activities: { id: string; q: string; a?: string; where: string }[]
  sounds: { letter: string; words: string[] }[]
  plurals: { one: string; many: string }[]
  positions: string[]
  rubberAsk: string
  compare: { id: string; q: string; a?: string; images?: string[]; captions?: string[]; listen?: string[] }[]
  pictures: { id: string; title: string; image: string; example: string[] }[]
  newPicture: string
  starters: string[]
}
interface Word { id: string; text: string; ipa: string; image: string; page: number }
interface English {
  words: Word[]
  phonics: Record<'u' | 'e', { text: string; image?: string }[]>
  structures: { id: string; q: string; a: string; image?: string }[]
  ex1: { n: number; words: string[]; key: string; category: string }[]
  ex2: { n: number; word: string; tiles: string[] }[]
  ex3: { n: number; word: string; mask: string }[]
  ex4: { n: number; word: string; image: string }[]
  ex5: { image: string; options: string[]; example: { sentence: string; key: string }; items: { n: number; sentence: string; key: string }[] }
  ex6: { answers: Record<string, string>; items: { n: number; q: string; key: string }[] }
  ex7: { example: { tiles: string[]; key: string }; items: { n: number; tiles: string[]; key: string }[] }
  ex8: { example: { sentence: string; key: string }; items: { n: number; sentence: string; key: string }[] }
  ex9: { title: string; passage: string[]; items: { n: number; sentence: string; key: string; evidence: number }[] }
  /** Words and structures only in M1, M2 and the Science Mini Test (PHASE-3 §5.3): a bank entry and/or lesson, or neither = kept in the test. Never cards. */
  testWords: TestWord[]
}
export interface TestWord { term: string; from: string; entry?: string; lesson?: string }
interface ExItem { n: number; prompt?: string; row?: string; col?: number; image?: string; options?: string[]; key: string; ref?: string; fact?: string; where?: string; question?: string }
interface Exercise { where: string; question?: string; title: string; mode: 'fact' | 'meaning' | 'ask'; fact?: string; ask?: string; ref?: string; multi?: boolean; options?: string[]; items: ExItem[] }
interface Science {
  remember: { id: string; word: string; meaning: string; where: string }[]
  facts: { id: string; text: string; where: string }[]
  say: { id: string; text: string; where: string }[]
  exercises: Record<string, Exercise>
  examples: Record<string, { text: string; key: string }[]>
  talk: { id: string; q: string; a?: string; refs?: string[]; image?: string; where: string }[]
  parentCheck: { id: string; q: string; refs: string[] }[]
}

export const speaking = sp as Speaking
export const english = en as English
export const science = sc as unknown as Science
export const contentVersion = speaking.contentVersion

const pad = (n: number) => String(n).padStart(2, '0')
const find = <T extends { id: string }>(list: T[], id: string) => {
  const x = list.find((e) => e.id === id)
  if (!x) throw new Error(`No bank entry ${id}`)
  return x
}
const entries = speaking.groups.flatMap((g) => g.entries)
const entry = (id: string) => find(entries, id)
const word = (id: string) => find(english.words, id)
const remember = (id: string) => find(science.remember, id)
const fact = (id: string) => find(science.facts, id)
/** 'a storm' → 'storm': the word without its article, as the workbook spells it. */
const bare = (text: string) => text.replace(/^(a|an) /, '')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const src = (doc: Source['doc'], where: string, question?: string | number): Source => (question === undefined ? { doc, where } : { doc, where, question: String(question) })

/** What the adult listens for, one per oral template. */
const criterion = {
  qa: 'Answers in a sentence like the example.',
  lookSay: 'Says the word for the picture.',
  swatch: 'Says the colour.',
  number: 'Says the number.',
  describe: 'Names the thing and says its colour.',
  firstSound: 'Says each word with the right first sound, then one more word.',
  plural: 'Says the word for two or more.',
  position: 'Puts the rubber there and says where it is.',
  pictureTalk: 'Says one sentence that fits the picture.',
  meaning: 'Tells what the word means, in their own words or with an example.',
  listenFor: 'Answers with what the question asks for.',
  say: 'Says the sentence about a real thing.',
}

type OralFields = Omit<OralCard, 'id' | 'source' | 'kind' | 'bank'>
const oral = (id: string, source: Source, bank: string[], f: OralFields): OralCard => ({ id, source, kind: 'oral', bank, ...f })
/** listen-for: the source has no model answer, so the card lists what to listen for, built from the bank entries it points at. */
const listenFor = (id: string, source: Source, prompt: string, bank: string[], parts: string[]): OralCard =>
  oral(id, source, bank, { prompt, example: parts.join(' · '), criterion: criterion.listenFor })
const meaningOf = (id: string) => `${remember(id).word} — ${remember(id).meaning}`

interface Meta { id: string; area: Lesson['area']; topic: string; title: string; instruction: string }
type GroupBody = Pick<ChoiceGroup, 'type' | 'options' | 'multi' | 'passage' | 'example'> | Pick<SpellGroup, 'type' | 'join' | 'example'> | Pick<WriteGroup, 'type' | 'example'>
/** A closed card: one scored group with one item. */
function closed(m: Meta, id: string, source: Source, bank: string[], title: string, body: GroupBody, item: object, hint: string, explain: string): ClosedCard {
  const group = {
    id: `g:${id}`, subject: m.area === 'science' ? 'science' : 'english', section: m.title, title, instruction: m.instruction, source,
    ...body, items: [{ id, source, ...item }],
  } as ClosedCard['group']
  return { id, source, kind: 'closed', bank, group, hint, explain }
}

const lessons: Lesson[] = []
const add = (m: Meta, cards: PracticeCard[]) => lessons.push({ ...m, cards })
const P = (where: string, q?: string | number) => src('P', where, q)

// ---------- Speaking ----------
add({ id: 'P1', area: 'speaking', topic: 'Talk about yourself', title: 'About Me', instruction: 'Answer the question.' },
  speaking.about.map((x) => oral(x.id, P('1 · Talk about yourself'), [x.id], { prompt: x.q, example: x.a, criterion: criterion.qa })))
add({ id: 'P2C', area: 'speaking', topic: 'Colours & Numbers', title: 'Colours', instruction: 'Say the colour.' },
  speaking.colours.map((x) => oral(x.id, P('1 · Colours'), [x.id], { prompt: 'What colour is it?', swatch: x.hex, example: `It’s ${x.text}.`, criterion: criterion.swatch })))
add({ id: 'P2N', area: 'speaking', topic: 'Colours & Numbers', title: 'Numbers 1–20', instruction: 'Say the number.' },
  speaking.numbers.map((x) => oral(`P2N-${pad(x.n)}`, P('1 · Numbers 1–20'), [`P2N-${pad(x.n)}`], { prompt: 'What number is it?', big: String(x.n), example: `${cap(x.text)}.`, criterion: criterion.number })))
add({ id: 'P2T', area: 'speaking', topic: 'Colours & Numbers', title: 'Find and count', instruction: 'Find, count and say.' },
  speaking.yourTurn.map((x) => x.a
    ? oral(x.id, P(x.where), [x.id], { prompt: x.q, example: x.a, criterion: criterion.qa })
    : listenFor(x.id, P(x.where), x.q, [x.id, ...speaking.colours.map((c) => c.id)], speaking.colours.map((c) => c.text))))
for (const g of speaking.groups)
  add({ id: g.id, area: 'speaking', topic: 'Look and Say', title: g.name, instruction: 'Say the word.' },
    g.entries.map((e, i) => oral(e.id, P(g.where, i + 1), [e.id], { prompt: 'Look and say the word.', image: e.image, example: e.text, criterion: criterion.lookSay })))
add({ id: 'P3', area: 'speaking', topic: 'Look and Say', title: 'Name and describe', instruction: 'Say what you see.' }, [
  ...speaking.describe.map((x) => oral(x.id, P('2 · Look, name and describe', 'ABCD'[+x.id.slice(-1) - 1]), [x.id], {
    prompt: speaking.describeAsk, image: x.image, example: x.example ?? `It’s a ${x.label}.`, ...(!x.example && { starters: ['It’s …'] }), criterion: criterion.describe,
  })),
  ...speaking.pointTo.map((prompt, i) => {
    const g = speaking.groups.find((x) => x.id === ['PW02', 'PW05', 'PW03'][i])!
    return listenFor(`P3-${pad(5 + i)}`, P('2 · Look, name and describe'), prompt, [`P3-${pad(5 + i)}`, ...g.entries.map((e) => e.id)], g.entries.map((e) => e.text))
  }),
])
add({ id: 'P4', area: 'speaking', topic: 'Ask and Answer', title: 'Questions and answers', instruction: 'Answer the question.' },
  speaking.patterns.map((x, i) => oral(`P4-${pad(i + 1)}`, P('4 · Ask and answer', x.line), [`P4-${pad(i + 1)}`, ...(x.image ? [x.image] : [])], {
    prompt: x.q, ...(x.image && { image: entry(x.image).image }), example: x.a, criterion: criterion.qa,
  })))
// P4R-05 (p6-inventory-compat): the "animal" turn of "Make your own questions. Change the food, action, animal or object.
// Practise both yes and no answers.", as the PHASE-3 prototype splits it; its example is the source's animal row of Ask and answer.
const animalRow = speaking.patterns.findIndex((p) => p.q === 'Is it a cow?')
add({ id: 'P4R', area: 'speaking', topic: 'Ask and Answer', title: 'Play together', instruction: 'Play with a friend.' }, [
  ...speaking.activities.map((x) => x.a
    ? oral(x.id, P(x.where), [x.id], { prompt: x.q, example: x.a, criterion: criterion.qa })
    : listenFor(x.id, P(x.where), x.q, [x.id], speaking.patterns.map((p) => p.q))),
  oral('P4R-05', P('4 · Ask and answer', speaking.patterns[animalRow].line), [`P4-${pad(animalRow + 1)}`], {
    prompt: 'Ask a new question about an animal.', example: `${speaking.patterns[animalRow].q} ${speaking.patterns[animalRow].a}`, criterion: criterion.qa,
  }),
])
add({ id: 'P5B', area: 'speaking', topic: 'Phonics', title: 'First sounds', instruction: 'Say the words.' },
  speaking.sounds.map((x, i) => oral(`P5B-${pad(i + 1)}`, P('5 · Say the words clearly', x.letter), [`P5B-${pad(i + 1)}`, ...x.words], {
    prompt: 'Say each word, then say another word from the same group.', big: x.letter, image: x.words.map((w) => entry(w).image),
    example: x.words.map((w) => entry(w).text).join(', '), criterion: criterion.firstSound,
  })))
add({ id: 'P5M', area: 'speaking', topic: 'Phonics', title: 'One or many?', instruction: 'Say the word for two.' },
  speaking.plurals.map((x, i) => oral(`P5M-${pad(i + 1)}`, P('5 · One or many?'), [`P5M-${pad(i + 1)}`], { prompt: 'Two or more?', big: x.one, example: x.many, criterion: criterion.plural })))
add({ id: 'P5W', area: 'speaking', topic: 'Where is it?', title: 'Where is it?', instruction: 'Put the rubber there. Say where it is.' },
  speaking.positions.map((x, i) => oral(`P5W-${pad(i + 1)}`, P('5 · Where is it?'), [`P5W-${pad(i + 1)}`], { prompt: speaking.rubberAsk, tip: `Put a rubber ${x}.`, example: `It’s ${x}.`, criterion: criterion.position })))
add({ id: 'P5D', area: 'speaking', topic: 'Spot the Difference', title: 'Spot the Difference', instruction: 'Say what is different.' },
  speaking.compare.map((x) => x.a
    ? oral(x.id, P('5 · Compare pictures and real things'), [x.id], { prompt: x.q, image: x.images, captions: x.captions, example: x.a, criterion: criterion.qa })
    : listenFor(x.id, P('5 · Compare pictures and real things'), x.q, [x.id, ...x.listen!], x.listen!.map((e) => entry(e).text))))
add({ id: 'P6', area: 'speaking', topic: 'Describe the Picture', title: 'Describe the Picture', instruction: 'Say one or two sentences.' }, [
  ...speaking.pictures.map((x, i) => oral(`P6-${pad(i + 1)}`, P('6 · Look, think and speak', x.id), [`P6-${pad(i + 1)}`, 'P6-starters'], {
    prompt: x.title, image: x.image, example: x.example.join(' '), starters: speaking.starters, criterion: criterion.pictureTalk,
  })),
  listenFor('P6-05', P('6 · Look, think and speak'), speaking.newPicture, ['P6-05', 'P6-starters'], speaking.starters),
])
const pcWhere = 'Parent Check/p20'
const pcPart = (ref: string): string => {
  if (science.remember.some((r) => r.id === ref)) return meaningOf(ref)
  if (science.facts.some((f) => f.id === ref)) return fact(ref).text
  const [ex, n] = ref.split('-')
  const it = science.exercises[ex].items[+n - 1]
  return `${it.prompt} ${it.key}`
}
for (const [i, title] of ['Living things', 'Sound', 'Materials'].entries())
  add({ id: `PC${i + 1}`, area: 'speaking', topic: 'Speak Like a Scientist', title, instruction: 'Answer like a scientist.' },
    science.parentCheck.filter((x) => x.id.startsWith(`PC${i + 1}-`)).map((x) => listenFor(x.id, src('S', pcWhere), x.q, [x.id, ...x.refs], x.refs.map(pcPart))))

// ---------- English ----------
const E = (page: number, exercise: number, question?: number) => src('E', `Page ${page} · Exercise ${exercise}`, question)
for (const p of [1, 2, 3, 4])
  add({ id: `EV${p}`, area: 'english', topic: 'Picture words', title: ['Actions and body parts', 'Clothes and the farm', 'Making things', 'Shapes and stories'][p - 1], instruction: 'Say the word.' },
    english.words.filter((w) => w.page === p).map((w) => oral(w.id, src('E', `Page ${p} · Vocabulary`), [w.id], {
      prompt: 'Look and say the word.', image: w.image, example: w.text, ipa: w.ipa, criterion: criterion.lookSay,
    })))
add({ id: 'EA', area: 'english', topic: 'Say a sentence', title: 'Sentence starters', instruction: 'Answer the question.' },
  english.structures.map((x) => oral(x.id, src('E', 'Page 4 · Structures'), [x.id, ...(x.image ? [x.image] : [])], {
    prompt: x.q, ...(x.image && { image: word(x.image).image }), example: x.a, criterion: criterion.qa,
  })))

/** vowel: the mask hides the one place of the vowel; the word must have that vowel exactly once. */
function vowel(m: Meta, id: string, source: Source, bank: string[], title: string, text: string, options: string[], image: string): ClosedCard {
  const found = options.filter((v) => text.split(v).length === 2)
  if (found.length !== 1) throw new Error(`${id}: "${text}" needs exactly one of ${options} exactly once`)
  return closed(m, id, source, bank, title, { type: 'choice', options }, { prompt: text.replace(found[0], '_'), image, key: found[0] }, 'Say the word slowly.', text)
}
{
  const m: Meta = { id: 'EU', area: 'english', topic: 'Phonics', title: 'Short u and short e', instruction: 'Choose the missing letter.' }
  const all = [...english.phonics.u, ...english.phonics.e]
  // Without a picture, u and e can both make a real word (bug/beg, fun/fen): those two are said, not chosen.
  add(m, all.map((x, i) => {
    const id = `EU-${pad(i + 1)}`
    const source = src('E', 'Page 4 · Phonics', `Short ${i < english.phonics.u.length ? 'u' : 'e'}`)
    return x.image ? vowel(m, id, source, [id], 'Phonics', x.text, ['u', 'e'], x.image) : oral(id, source, [id], { prompt: 'Look and say the word.', big: x.text, example: x.text, criterion: criterion.lookSay })
  }))
}
{
  const m: Meta = { id: 'E1', area: 'english', topic: 'Workbook games', title: 'Odd one out', instruction: 'Tap the word that is different.' }
  add(m, english.ex1.map((x) => closed(m, `E1-${pad(x.n)}`, E(5, 1, x.n), [`E1-${pad(x.n)}`], 'Circle the odd one out.', { type: 'choice', options: x.words },
    { key: x.key }, `Look for three ${x.category}.`, `The other three are ${x.category}.`)))
}
{
  const m: Meta = { id: 'E2', area: 'english', topic: 'Workbook games', title: 'Spell the word', instruction: 'Make the word.' }
  add(m, english.ex2.map((x) => {
    const id = `E2-${pad(x.n)}`, w = bare(word(x.word).text)
    return closed(m, id, E(5, 2, x.n), [id, x.word], 'Unscramble the letters.', { type: 'spell', join: 'letters' },
      { image: word(x.word).image, tiles: x.tiles.map((text, i) => ({ id: `${id}-t${i + 1}`, text })), key: w }, `Start with ${w[0]}.`, w)
  }))
}
{
  const m: Meta = { id: 'E3', area: 'english', topic: 'Workbook games', title: 'Missing letters', instruction: 'Write the missing letters.' }
  add(m, english.ex3.map((x) => {
    const id = `E3-${pad(x.n)}`, w = bare(word(x.word).text)
    return closed(m, id, E(6, 3, x.n), [id, x.word], 'Write the missing letters.', { type: 'write' },
      { image: word(x.word).image, mask: x.mask, key: w }, `The first gap needs ${w[x.mask.indexOf('_')]}.`, w)
  }))
}
{
  const m: Meta = { id: 'E4', area: 'english', topic: 'Workbook games', title: 'Choose a, e or u', instruction: 'Choose the missing letter.' }
  add(m, english.ex4.map((x) => vowel(m, `E4-${pad(x.n)}`, E(6, 4, x.n), [`E4-${pad(x.n)}`], 'Look and circle the correct letter.', x.word, ['a', 'e', 'u'], x.image)))
}
{
  const m: Meta = { id: 'E5', area: 'english', topic: 'Workbook games', title: 'Find the picture', instruction: 'Choose the picture.' }
  const { image, example, items } = english.ex5
  const options = english.ex5.options.filter((o) => o !== example.key) // the example picture is never an option
  add(m, items.map((x) => closed(m, `E5-${pad(x.n)}`, src('E', 'Pages 6–7 · Exercise 5', x.n), [`E5-${pad(x.n)}`], 'Read and write the correct answer.',
    { type: 'choice', options, example: `${example.sentence} → ${example.key}` }, { prompt: x.sentence, image, key: x.key }, 'Read the sentence again.', `${x.sentence} → ${x.key}`)))
}
{
  const m: Meta = { id: 'E6', area: 'english', topic: 'Workbook games', title: 'Match the answer', instruction: 'Choose the answer.' }
  const { answers, items } = english.ex6
  const label = (k: string) => `${k}. ${answers[k]}`
  // Three options: the key and the keys of the next two questions (wrapping round), in printed letter order.
  add(m, items.map((x, i) => {
    const keys = [0, 1, 2].map((d) => items[(i + d) % items.length].key).sort()
    return closed(m, `E6-${pad(x.n)}`, E(7, 6, x.n), [`E6-${pad(x.n)}`], 'Read and match.', { type: 'choice', options: keys.map(label) },
      { prompt: x.q, key: label(x.key) }, 'Read the question again.', `${x.q} ${answers[x.key]}`)
  }))
}
{
  const m: Meta = { id: 'E7', area: 'english', topic: 'Workbook games', title: 'Build a sentence', instruction: 'Make the sentence.' }
  const ex = english.ex7.example
  add(m, english.ex7.items.map((x) => {
    const id = `E7-${pad(x.n)}`
    const item = { tiles: x.tiles.map((text, i) => ({ id: `${id}-t${i + 1}`, text })), key: x.key }
    const first = spellOrder({ id, source: E(7, 7), ...item }, 'words')?.[0]
    const start = item.tiles.find((t) => t.id === first)?.text ?? ''
    return closed(m, id, src('E', 'Pages 7–8 · Exercise 7', x.n), [id], 'Reorder the words to make sentences or questions.',
      { type: 'spell', join: 'words', example: `${ex.tiles.join(' / ')} → ${ex.key}` }, item, `Start with “${start}”.`, x.key)
  }))
}
{
  const m: Meta = { id: 'E8', area: 'english', topic: 'Workbook games', title: 'Is or are?', instruction: 'Choose is or are.' }
  const ex = english.ex8.example
  add(m, english.ex8.items.map((x) => closed(m, `E8-${pad(x.n)}`, E(8, 8, x.n), [`E8-${pad(x.n)}`], 'Circle is or are.',
    { type: 'choice', options: ['is', 'are'], example: `${ex.sentence} → ${ex.key}` }, { prompt: x.sentence, key: x.key },
    'Use “are” with you, we, they or more than one.', x.sentence.replace('___', x.key))))
}
{
  const m: Meta = { id: 'E9', area: 'english', topic: 'Workbook games', title: 'On the farm', instruction: 'Read and choose Yes or No.' }
  const { passage, items } = english.ex9
  add(m, items.map((x) => closed(m, `E9-${pad(x.n)}`, src('E', 'Page 8 · Exercise 6 (On the farm)', x.n), [`E9-${pad(x.n)}`], 'Read and write YES (Y) or NO (N).',
    { type: 'choice', options: ['Yes', 'No'], passage }, { prompt: x.sentence, key: x.key }, 'Read the story again.', passage[x.evidence])))
}

// ---------- Science ----------
const S = (where: string, question?: string | number) => src('S', where, question)
const wordMeaning = (id: string) => {
  const r = remember(id)
  return oral(`${r.id}`, S(r.where), [r.id], { prompt: `What does “${r.word}” mean?`, big: r.word, example: r.meaning, criterion: criterion.meaning })
}
const words = (units: string[], lessonId: string) =>
  science.remember.filter((r) => units.includes(r.id.split('-')[0])).map((r, i) => ({ ...wordMeaning(r.id), id: `${lessonId}-${pad(i + 1)}` }))
/** say: the "Say:" prompt as printed; the model answer is the quoted sentence(s). */
const sayCard = (id: string) => {
  const x = find(science.say, id)
  const quoted = [...x.text.matchAll(/“([^”]+)”/g)].map((q) => q[1].replace('___', '…'))
  return oral(x.id, S(x.where), [x.id], { prompt: x.text, example: quoted.join(' / '), criterion: criterion.say })
}
const talkCard = (id: string) => {
  const x = find(science.talk, id)
  return x.refs
    ? listenFor(x.id, S(x.where), x.q, [x.id, ...x.refs], x.refs.map(meaningOf))
    : oral(x.id, S(x.where), [x.id], { prompt: x.q, ...(x.image && { image: x.image }), example: x.a!, criterion: criterion.qa })
}
/** pick / pick-many over a booklet exercise; hint and explanation follow design D5 by the exercise mode. */
function pick(m: Meta, exId: string): ClosedCard[] {
  const ex = science.exercises[exId]
  return ex.items.map((x) => {
    const id = `${exId}-${pad(x.n)}`
    const ref = x.ref ?? ex.ref
    const hint = ex.mode === 'fact' ? fact(x.fact ?? ex.fact!).text : ex.mode === 'meaning' ? remember(x.ref!).meaning : ex.ask!
    const explain = ex.mode === 'meaning' ? meaningOf(x.ref!) : ex.mode === 'fact' ? (x.ref ? remember(x.ref).meaning : hint) : ref ? meaningOf(ref) : x.key
    const prompt = x.prompt ?? (x.row ? `${x.row} row, picture ${x.col}` : exId === 'S1D' ? `Box ${x.n}` : undefined)
    const item: Omit<ChoiceItem, 'id' | 'source'> = { ...(prompt && { prompt }), ...(x.image && { image: x.image }), ...(x.options && ex.options && { options: x.options }), key: x.key }
    const examples = science.examples[exId]
    const body: GroupBody = {
      type: 'choice', options: ex.options ?? x.options, ...(ex.multi && { multi: true as const }),
      ...(examples && { example: examples.map((e) => `${e.text} → ${e.key}`).join(' · ') }),
    }
    const bank = [id, ...(x.fact || ex.fact ? [x.fact ?? ex.fact!] : []), ...(ref ? [ref] : [])]
    return closed(m, id, S(x.where ?? ex.where, x.question ?? (ex.question ? `${ex.question}.${x.n}` : x.n)), bank, ex.title, body, item, hint, explain)
  })
}
const sci = (id: string, topic: string, title: string, instruction: string, cards: PracticeCard[]) => add({ id, area: 'science', topic, title, instruction }, cards)
sci('S1A', 'Living things', 'Science words', 'Say what the word means.', [...words(['U1A', 'U1C', 'U1D'], 'S1A'), sayCard('S1A-SAY')])
const m1 = (id: string, title: string, instruction: string) => sci(id, 'Living things', title, instruction, pick({ id, area: 'science', topic: 'Living things', title, instruction }, id))
m1('S1B', 'Living or non-living?', 'Choose Living or Non-living.')
m1('S1C', 'Animal or plant?', 'Choose A or P.')
m1('S1D', 'Plant parts', 'Choose the plant part.')
m1('S1E', 'Help a plant', 'Choose the answer.')
const meta = (id: string, topic: string, title: string, instruction: string): Meta => ({ id, area: 'science', topic, title, instruction })
sci('S2A', 'Sound', 'Science words', 'Say what the word means.', words(['U2A'], 'S2A'))
{ const m = meta('S2B', 'Sound', 'Sound sources', 'Choose Yes or No.'); sci(m.id, m.topic, m.title, m.instruction, pick(m, 'S2B')) }
{ const m = meta('S2C', 'Sound', 'Make a sound', 'Tap all the right ones.'); sci(m.id, m.topic, m.title, m.instruction, [...pick(m, 'S2C'), talkCard('S2C-02'), talkCard('S2C-03'), sayCard('S2C-SAY')]) }
{ const m = meta('S2D', 'Sound', 'Loud or quiet?', 'Choose loud or quiet.'); sci(m.id, m.topic, m.title, m.instruction, [...pick(m, 'S2D'), talkCard('S2D-07')]) }
{ const m = meta('S2E', 'Sound', 'Near and far', 'Choose the answer.'); sci(m.id, m.topic, m.title, m.instruction, [...pick(m, 'S2E'), talkCard('S2E-05')]) }
sci('S3A', 'Materials', 'Science words', 'Say what the word means.', words(['U3A', 'U3C', 'U3D', 'U3F', 'U3G'], 'S3A'))
{ const m = meta('S3B', 'Materials', 'What is it made of?', 'Choose the material.'); sci(m.id, m.topic, m.title, m.instruction, [...pick(m, 'S3B'), sayCard('S3B-SAY')]) }
{ const m = meta('S3C', 'Materials', 'Look and feel', 'Choose the word.'); sci(m.id, m.topic, m.title, m.instruction, [...pick(m, 'S3C'), sayCard('S3C-SAY')]) }
{ const m = meta('S3D', 'Materials', 'Sort by material', 'Choose the material.'); sci(m.id, m.topic, m.title, m.instruction, pick(m, 'S3D')) }
{ const m = meta('S3E', 'Materials', 'Test materials', 'Choose the answer.'); sci(m.id, m.topic, m.title, m.instruction, pick(m, 'S3E')) }
{ const m = meta('S3F', 'Materials', 'Changing shapes', 'Choose the word.'); sci(m.id, m.topic, m.title, m.instruction, pick(m, 'S3F')) }
{ const m = meta('S3G', 'Materials', 'Reuse and recycle', 'Choose the material.'); sci(m.id, m.topic, m.title, m.instruction, [...pick(m, 'S3G'), talkCard('S3G-05')]) }

export { lessons }

/** Lesson covers chosen in the design (design D10; presentation only, never an answer). */
export const covers = cv as Record<string, string>
/** The picture on a lesson card: its design cover, else its first picture, else null (the card shows an icon). */
export function coverOf(l: Lesson): string | null {
  if (covers[l.id]) return covers[l.id]
  for (const c of l.cards) {
    const src = c.kind === 'oral' ? [c.image ?? []].flat()[0] : (c.group.items[0] as { image?: string }).image
    if (src) return src
  }
  return null
}

/**
 * Test task → practice lessons by skill; the first is where "Practise this skill" goes (design D3).
 * A judgement call per task: the parent reviews it. Editing it changes nothing else.
 */
export const testLinks: Record<string, string[]> = {
  match: ['PW09', 'P4'], 'M2.L1': ['PW09', 'P4'],
  colour: ['P5W', 'P2C'], 'M2.L2': ['P5W', 'P2C'],
  spell: ['E2'], 'M1.R2': ['E2'], 'M2.R2': ['E2'],
  label: ['S1D', 'PC1'], 'S.A3': ['S1D', 'PC1'],
  'M1.L1': ['PW05', 'PW10', 'P4'],
  'M1.L2': ['P2C', 'PW09'],
  'M1.R1': ['EV2', 'EV1', 'EV3', 'EV4'], 'M2.R1': ['EV2', 'EV1', 'EV3', 'EV4'],
  'M1.R3': ['E8', 'EA'], 'M2.R3': ['E8', 'EA'],
  'M1.R4': ['E3'], 'M2.R4': ['E3'],
  'M1.R5': ['E7'],
  'M1.R6': ['E6', 'P4'], 'M2.R5': ['E6', 'P4'],
  'M1.R7': ['E9', 'E5'], 'M2.R6': ['E9', 'E5'],
  'S.A1': ['S1B', 'PC1'], 'S.A2': ['S1C', 'PC1'],
  'S.B1': ['S2B', 'PC2'], 'S.B2': ['S2D', 'PC2'],
  'S.C1': ['S3B', 'PC3'], 'S.C2': ['S3C', 'PC3'], 'S.C3': ['S3F', 'PC3'],
  // Mock Test 3–7 tasks and Speaking cards (M3.R4, M3.O9…): written by the compiler (mt37-pack3 4.2).
  ...(packLinks as Record<string, string[]>),
}

/** Every bank entry id: each must be used by at least one card. */
export function bankIds(): string[] {
  const s = speaking, e = english, c = science
  const n = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}-${pad(i + 1)}`)
  return [
    ...s.about.map((x) => x.id), ...s.colours.map((x) => x.id), ...n('P2N', s.numbers.length), ...s.yourTurn.map((x) => x.id), ...entries.map((x) => x.id),
    ...s.describe.map((x) => x.id), ...n('P3', 7).slice(4), ...n('P4', s.patterns.length), ...s.activities.map((x) => x.id), ...n('P5B', s.sounds.length),
    ...n('P5M', s.plurals.length), ...n('P5W', s.positions.length), ...s.compare.map((x) => x.id), ...n('P6', 5), 'P6-starters',
    ...e.words.map((x) => x.id), ...e.structures.map((x) => x.id), ...n('EU', e.phonics.u.length + e.phonics.e.length),
    ...n('E1', 10), ...n('E2', 10), ...n('E3', 12), ...n('E4', 9), ...n('E5', 5), ...n('E6', 10), ...e.ex7.items.map((x) => `E7-${pad(x.n)}`), ...n('E8', 10), ...n('E9', 6),
    ...c.remember.map((x) => x.id), ...c.facts.map((x) => x.id), ...c.say.map((x) => x.id),
    ...Object.entries(c.exercises).flatMap(([k, ex]) => ex.items.map((x) => `${k}-${pad(x.n)}`)), ...c.talk.map((x) => x.id), ...c.parentCheck.map((x) => x.id),
  ]
}

/** Picture path → the words the bank says it shows (word cards, Speaking cells, the P3 pictures). */
export function pictureWords(): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  const put = (src: string, text: string) => (out[src] ??= []).push(...text.split(' / ').map(bare))
  entries.forEach((x) => put(x.image, x.text))
  english.words.forEach((x) => put(x.image, x.text))
  speaking.describe.forEach((x) => put(x.image, x.label))
  return out
}

/** n cards → ceil(n/8) rounds; round i holds cards [floor((i−1)·n/k), floor(i·n/k)), in document order. */
export function roundsOf(lesson: Lesson): PracticeCard[][] {
  const n = lesson.cards.length, k = Math.ceil(n / 8)
  return Array.from({ length: k }, (_, i) => lesson.cards.slice(Math.floor((i * n) / k), Math.floor(((i + 1) * n) / k)))
}

/** A lesson's rounds as content: testId practice-{lessonId}-r{n}, groups = its closed cards in order, cards = all its cards. */
export const lessonRounds = (lesson: Lesson): PracticeRound[] =>
  roundsOf(lesson).map((cards, i) => ({
    testId: `practice-${lesson.id}-r${i + 1}`, title: lesson.title, contentVersion, lessonId: lesson.id, round: i + 1, cards,
    groups: cards.flatMap((c) => (c.kind === 'closed' ? [c.group] : [])),
  }))

/** Every round of every lesson, in catalogue order. */
export const allRounds = (list: Lesson[] = lessons): PracticeRound[] => list.flatMap(lessonRounds)

/** 'practice-PW01-r2' → that round, or null when there is no such round. */
export function practiceRound(testId: string): PracticeRound | null {
  return allRounds().find((r) => r.testId === testId) ?? null
}

/** Where a round sits in its lesson: [first, last] card number, counted from 1. */
export function cardRange(round: PracticeRound): [number, number] {
  const from = lessons.find((l) => l.id === round.lessonId)!.cards.findIndex((c) => c.id === round.cards[0].id) + 1
  return [from, from + round.cards.length - 1]
}
