// Word Garden (openspec change word-garden-science, design D2): Science words to learn, built only from the booklet bank
// (`science.remember`: word, meaning, source) and the Word Garden registry (picture, Vietnamese meaning, what each picture
// also shows, groups, opposite pairs). Every card is a closed practice card with exactly one key; the same contentVersion
// always gives the same lessons, rounds, cards and option order. The Vietnamese meaning is only for the Learn card: no
// card here carries it.
import type { AttemptRecord } from '../attempts.ts'
import { science } from './practice.ts'
import reg from './words/science.json'
import type { ChoiceGroup, ClosedCard, PracticeRound, Source, WriteGroup } from './types.ts'

export interface WordEntry { id: string; image: string; vi: string; source: string; reviewer: string | null; status: string; alt: string; alsoShows: string[]; group?: string }
export interface WordRegistry { contentVersion: string; words: WordEntry[]; opposites: { a: string; b: string; source: string }[] }
export const wordRegistry = reg as WordRegistry

/** One Science word as the Word Garden shows it. */
export interface Word { id: string; word: string; meaning: string; where: string; vi: string; image: string; alt: string; alsoShows: string[]; group?: string; lesson: string }
export interface WordLesson { id: string; title: string; units: string[]; words: Word[] }

export type Game = 'picture' | 'listen' | 'meaning' | 'letters' | 'odd' | 'opposite'
export const GAMES: { id: Game; name: string; instruction: string }[] = [
  { id: 'picture', name: 'Picture words', instruction: 'Look. Choose the word.' },
  { id: 'listen', name: 'Listen and find', instruction: 'Listen. Tap the picture.' },
  { id: 'meaning', name: 'What does it mean?', instruction: 'Read. Choose the word.' },
  { id: 'letters', name: 'Missing letters', instruction: 'Write the missing letters.' },
  { id: 'odd', name: 'Odd one out', instruction: 'Find the one that does not belong.' },
  { id: 'opposite', name: 'Opposites', instruction: 'Choose the opposite.' },
]
const gameOf = (g: Game) => GAMES.find((x) => x.id === g)!

const LESSONS: Omit<WordLesson, 'words'>[] = [
  { id: 'living', title: 'Living things', units: ['U1A'] },
  { id: 'plants', title: 'Plant parts', units: ['U1C', 'U1D'] },
  { id: 'sound', title: 'Sound', units: ['U2A'] },
  { id: 'materials', title: 'Materials', units: ['U3A'] },
  { id: 'properties', title: 'Properties', units: ['U3C'] },
  { id: 'more-properties', title: 'More properties', units: ['U3D'] },
  { id: 'shapes', title: 'Changing shapes', units: ['U3F'] },
  { id: 'recycling', title: 'Recycling', units: ['U3G'] },
]
const GROUP_ASK: Record<string, [prompt: string, hint: string]> = {
  material: ['Which one is not a material?', 'Three of them are materials.'],
  'plant part': ['Which one is not a part of a plant?', 'Three of them are parts of a plant.'],
}

const entryOf = new Map(wordRegistry.words.map((w) => [w.id, w]))
export const wordLessons: WordLesson[] = LESSONS.map((l) => ({
  ...l,
  words: science.remember
    .filter((r) => l.units.includes(r.id.split('-')[0]))
    .map((r) => {
      const e = entryOf.get(r.id)
      return { id: r.id, word: r.word, meaning: r.meaning, where: r.where, vi: e?.vi ?? '', image: e?.image ?? '', alt: e?.alt ?? '', alsoShows: e?.alsoShows ?? [], ...(e?.group && { group: e.group }), lesson: l.id }
    }),
}))
export const allWords: Word[] = wordLessons.flatMap((l) => l.words)
const wordById = new Map(allWords.map((w) => [w.id, w]))
const partnerOf = (id: string) => {
  const p = wordRegistry.opposites.find((o) => o.a === id || o.b === id)
  return p && wordById.get(p.a === id ? p.b : p.a)
}

/** Stable order without Math.random: FNV-1a of the card id and the option. */
function hash(s: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return h
}
const byHash = (cardId: string) => (a: string, b: string) => hash(`${cardId}|${a}`) - hash(`${cardId}|${b}`)
const pick = (cardId: string, list: Word[], n: number) => [...list].sort((a, b) => byHash(cardId)(a.id, b.id)).slice(0, n)
const shuffle = (cardId: string, options: string[]) => [...options].sort(byHash(cardId))

/** The mask of "Missing letters": vowels hidden except the first letter; none for two-word entries or "a / b". */
export function maskOf(word: string): string | null {
  if (/[ /]/.test(word)) return null
  const mask = [...word].map((ch, i) => (i > 0 && 'aeiou'.includes(ch) ? '_' : ch)).join('')
  return mask.includes('_') ? mask : null
}
/** Whether a text names the word (or one of "a / b"), as a part of a longer word too: "wooden" names wood. */
const inText = (text: string, w: Word) => w.word.split(' / ').some((part) => text.toLowerCase().includes(part.toLowerCase()))
/** What the device voice reads: "living / alive" → "living, alive". */
const spoken = (word: string) => word.replace(/ \/ /g, ', ')

export const cardId = (game: Game, wordId: string) => `ws-${game}-${wordId}`
/** 'ws-odd-U3A-metal' → ['odd', 'U3A-metal'] */
export const parseCardId = (id: string) => /^ws-([a-z]+)-(.+)$/.exec(id)?.slice(1) as [Game, string] | undefined

function closed(w: Word, game: Game, title: string, body: Pick<ChoiceGroup, 'type' | 'options' | 'pictures'> | Pick<WriteGroup, 'type'>, item: object, hint: string, explain: string, bank: string[]): ClosedCard {
  const id = cardId(game, w.id)
  const source: Source = { doc: 'S', where: w.where }
  const g = gameOf(game)
  const group = { id: `g:${id}`, subject: 'science', section: title, title: g.name, instruction: g.instruction, source, ...body, items: [{ id, source, ...item }] } as ClosedCard['group']
  return { id, source, kind: 'closed', bank, group, hint, explain }
}
const explainOf = (w: Word) => `${w.word} — ${w.meaning}`

/** The card of one game for one word, or null when the game does not fit the word. */
export function wordCard(game: Game, w: Word): ClosedCard | null {
  const lesson = wordLessons.find((l) => l.id === w.lesson)!
  const others = lesson.words.filter((x) => x.id !== w.id)
  const id = cardId(game, w.id)
  const choice = (distractors: Word[], item: object, hint: string, explain = explainOf(w), pictures = false, answer = w, bank = [w.id]) => {
    if (distractors.length < 2) return null // fewer than three options: the game does not fit this word
    const options = shuffle(id, [answer, ...distractors].map((x) => x.word))
    const pics = pictures ? Object.fromEntries([answer, ...distractors].map((x) => [x.word, x.image])) : undefined
    return closed(w, game, lesson.title, { type: 'choice', options, ...(pics && { pictures: pics }) }, { ...item, key: answer.word }, hint, explain, bank)
  }
  switch (game) {
    case 'picture':
      return choice(pick(id, others.filter((x) => !w.alsoShows.includes(x.id)), 2), { image: w.image }, w.meaning)
    case 'listen':
      return choice(pick(id, others.filter((x) => !x.alsoShows.includes(w.id)), 2), { say: spoken(w.word) }, 'Listen again.', explainOf(w), true)
    case 'meaning':
      // The meaning must not give the word away ("A metal spoon."), and no option may be a word in it ("Roots take in water.").
      return inText(w.meaning, w) ? null : choice(pick(id, others.filter((x) => !inText(w.meaning, x)), 2), { prompt: w.meaning }, 'Read each word again.')
    case 'letters': {
      const mask = maskOf(w.word)
      return mask ? closed(w, game, lesson.title, { type: 'write' }, { image: w.image, mask, key: w.word }, w.meaning, explainOf(w), [w.id]) : null
    }
    case 'odd': {
      const ask = w.group && GROUP_ASK[w.group]
      if (!ask) return null
      const mates = pick(id, others.filter((x) => x.group === w.group), 2)
      const odd = pick(id, allWords.filter((x) => x.group && x.group !== w.group), 1)[0]
      return choice([w, ...mates], { prompt: ask[0] }, ask[1], explainOf(odd), true, odd, [w.id, odd.id])
    }
    case 'opposite': {
      const p = partnerOf(w.id)
      if (!p) return null
      return choice(pick(id, others.filter((x) => x.id !== p.id), 2), { image: w.image, prompt: `The opposite of “${w.word}” is …` }, explainOf(w), `The opposite of ${w.word} is ${p.word}.`, false, p, [w.id, p.id])
    }
  }
}

const roundOf = (lesson: WordLesson, key: string, label: string, cards: ClosedCard[]): PracticeRound => ({
  testId: `words-science-${lesson.id}-${key}`, title: `${lesson.title} · ${label}`, contentVersion: wordRegistry.contentVersion,
  lessonId: lesson.id, round: 1, words: true, cards, groups: cards.map((c) => c.group),
})
/** Games a lesson has cards for, in game order. */
export const lessonGames = (lesson: WordLesson) => GAMES.filter((g) => lesson.words.some((w) => wordCard(g.id, w)))
/** Games that test the word itself (Odd one out's key is another word, so Check leaves it out). */
const CHECK_GAMES: Game[] = ['picture', 'listen', 'meaning', 'letters', 'opposite']
/** Check: one card per word; card i takes game i mod k of the games that word has (a…f order). */
export function checkCards(lesson: WordLesson): ClosedCard[] {
  return lesson.words.map((w, i) => {
    const fits = CHECK_GAMES.map((g) => wordCard(g, w)).filter((c): c is ClosedCard => !!c)
    return fits[i % fits.length]
  })
}
export const wordLessonRounds = (lesson: WordLesson): PracticeRound[] => [
  ...lessonGames(lesson).map((g) => roundOf(lesson, g.id, g.name, lesson.words.map((w) => wordCard(g.id, w)).filter((c): c is ClosedCard => !!c))),
  roundOf(lesson, 'check', 'Check', checkCards(lesson)),
]
export const wordRounds: PracticeRound[] = wordLessons.flatMap(wordLessonRounds)
export const wordRound = (testId: string) => wordRounds.find((r) => r.testId === testId) ?? null
export const isWordRound = (testId: string) => testId.startsWith('words-')
export const wordsTotal = allWords.length

/** Words learned: the latest submitted Check with a card of that word has it First try. Play rounds never count. */
export function learnedWords(records: AttemptRecord[]): Set<string> {
  const latest = new Map<string, { at: number; ok: boolean }>()
  for (const r of records) {
    if (r.mode !== 'words' || !r.testId.endsWith('-check') || !r.cards) continue
    for (const c of r.cards) {
      const wordId = parseCardId(c.id)?.[1]
      if (!wordId) continue
      const was = latest.get(wordId)
      if (!was || r.submittedAt >= was.at) latest.set(wordId, { at: r.submittedAt, ok: c.outcome === 'first-try' })
    }
  }
  return new Set([...latest].filter(([, v]) => v.ok).map(([k]) => k))
}
