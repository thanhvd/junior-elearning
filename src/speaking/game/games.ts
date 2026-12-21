// Speaking Coach games (p6-coach-ui-games UI-D3, PHASE-6 §3.5, inventory H07–H12). Pure: every card comes from the Speaking
// decks of Practice Garden (same item ids, same prompts), a round is chosen from the child's own speaking history, nothing
// is free-written. Speaking Challenge is the nine Speaking cards of Garden Quest stage 7.
import { lessons } from '../../content/practice.ts'
import type { OralCard, PracticeRound } from '../../content/types.ts'
import { buildQuest, questBanks, questBlueprint, stageContent } from '../../quest.ts'
import type { QuestSnapshot } from '../../content/types.ts'
import type { SpeakingAssessment } from '../contracts.ts'

export type GameId = 'picture' | 'colours' | 'repeat' | 'scientist' | 'challenge' | 'talk'
export interface Game { id: GameId; emoji: string; title: string; text: string; tile: string; decks: string[] }

const PW = lessons.filter((l) => /^PW\d+$/.test(l.id)).map((l) => l.id)
/** The prototype's five tiles (emoji, words, colour), then Talk to Me (deviation L5). */
export const GAMES: Game[] = [
  { id: 'picture', emoji: '🖼️', title: 'Picture Detective', text: 'Look at a picture and say a sentence.', tile: '#edf8ff', decks: ['P6', 'P5D', 'P3', ...PW] },
  { id: 'colours', emoji: '🎨', title: 'Colours & Numbers', text: 'Say the colour you see.', tile: '#fff6de', decks: ['P2C', 'P2N', 'P2T'] },
  { id: 'repeat', emoji: '🦜', title: 'Repeat After Me', text: 'Listen and practise words and plurals.', tile: '#f6efff', decks: ['P5B', 'P5M', ...PW] },
  { id: 'scientist', emoji: '🔬', title: 'Little Scientist', text: 'Explain light, water and more.', tile: '#e5f6ef', decks: ['PC1', 'PC2', 'PC3'] },
  { id: 'challenge', emoji: '🏅', title: 'Speaking Challenge', text: 'A mix of review cards.', tile: '#fff6de', decks: [] },
  { id: 'talk', emoji: '💬', title: 'Talk to Me', text: 'Ask and answer, one turn at a time.', tile: '#e7f3fd', decks: ['P1', 'P4', 'P4R'] },
]
export const game = (id: GameId) => GAMES.find((g) => g.id === id)!

/** One card of a round: one item, or a Garden Quest card made of two (P2C + P2N…): one spoken turn per item, one result. */
export interface CoachCard { id: string; title: string; items: OralCard[] }

/** Where a round comes from (UI-D5): a game, a lesson round of Learn → Speaking, or a Garden Quest stage. */
export type RoundSource = { kind: 'game'; game: GameId } | { kind: 'lesson'; lessonId: string; round: number } | { kind: 'quest'; questId: string; stage: number } | { kind: 'review' }

/** Cards per round: "Card n of 5" in the prototype (§3.5: 5–8). Speaking Challenge keeps its nine. */
export const ROUND_SIZE = 5

const oral = new Map(lessons.flatMap((l) => l.cards).filter((c): c is OralCard => c.kind === 'oral').map((c) => [c.id, c]))
const deckOf = new Map(lessons.flatMap((l) => l.cards.map((c) => [c.id, l.id] as const)))

/**
 * A card from its id ("P2C-03+P2N-07" = two items) or null when an item left the banks. `fallback`: the spoken card itself,
 * for a card outside the lessons (a Mock Test 3–7 Speaking card, p6-coach-every-card D4): used only when the banks miss it.
 */
export function toCard(id: string, title: string, fallback?: OralCard): CoachCard | null {
  const items = id.split('+').map((x) => oral.get(x))
  if (items.every(Boolean)) return { id, title, items: items as OralCard[] }
  return fallback ? { id, title, items: [fallback] } : null
}

/**
 * The question a card asks (h2, "Listen to the question"): its prompt, except a Describe the Picture card with a picture,
 * whose prompt is the picture's caption ("Girl • horse"): it asks its deck's instruction, "Say one or two sentences."
 * (docs/PHASE-6.html P6-01, PHASE-6 §3.3: "Prompt gốc là 'Say one or two sentences.'").
 */
export const questionOf = (it: OralCard): string => (deckOf.get(it.id) === 'P6' && it.image ? lessons.find((l) => l.id === 'P6')!.instruction : it.prompt)

/** The game a deck belongs to first (its emoji in the card list). */
export const gameOfItem = (itemId: string): Game => GAMES.find((g) => g.decks.includes(deckOf.get(itemId) ?? '')) ?? game('challenge')

/** The nine Speaking cards of stage 7: of the open quest, or else of the first quest a new player would get. */
export function challengeCards(snap?: QuestSnapshot | null): CoachCard[] {
  const s = snap ?? buildQuest({ blueprint: questBlueprint, banks: questBanks, questNo: 1, seed: 1, seen: new Map(), fileExists: () => true })
  const c = stageContent(s, 7, questBanks)
  const headings = (questBlueprint.stages[6].cards ?? []).map((x) => x.title)
  return 'cards' in c ? c.cards.flatMap((x, i) => toCard(x.id, headings[i] ?? game('challenge').title) ?? []) : []
}

/** Every card a game can ask, in its deck order. */
export function pool(id: GameId, challenge?: CoachCard[]): CoachCard[] {
  if (id === 'challenge') return challenge ?? challengeCards()
  const g = game(id)
  return g.decks.flatMap((d) => lessons.find((l) => l.id === d)!.cards)
    .filter((c): c is OralCard => c.kind === 'oral' && (id !== 'picture' || !deckOf.get(c.id)?.startsWith('PW') || !!c.image))
    .map((c) => ({ id: c.id, title: g.title, items: [c] }))
}

/** A lesson round of Learn → Speaking as Coach cards (its spoken cards, in order). */
export const lessonCards = (round: PracticeRound, title: string): CoachCard[] =>
  round.cards.filter((c): c is OralCard => c.kind === 'oral').map((c) => ({ id: c.id, title, items: [c] }))

type Verdict = SpeakingAssessment['verdict']
const AGAIN = new Set<Verdict>(['partial', 'retry', 'uncertain'])

/**
 * The next round, the same for the same history (UI-D3): cards never spoken, in pool order; then cards whose last result
 * asks for more practice (partial, retry, uncertain); then round again from the start. `last`: item id → its latest verdict.
 */
export function nextRound(cards: CoachCard[], last: ReadonlyMap<string, Verdict>, size = ROUND_SIZE): CoachCard[] {
  const fresh = cards.filter((c) => c.items.every((i) => !last.has(i.id)))
  const again = cards.filter((c) => !fresh.includes(c) && c.items.some((i) => AGAIN.has(last.get(i.id)!)))
  const rest = cards.filter((c) => !fresh.includes(c) && !again.includes(c))
  return [...fresh, ...again, ...rest].slice(0, size)
}

/** "Review speaking" (Today, A3): the cards My review list asks for (review.ts speakingReview, D4), at most a round. */
export function reviewCards(itemIds: string[], size = ROUND_SIZE): CoachCard[] {
  return itemIds.flatMap((id) => toCard(id, gameOfItem(id).title) ?? []).slice(0, size)
}
