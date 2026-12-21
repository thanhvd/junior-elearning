import type { ChoiceGroup, Content, Group, GroupAnswer, MapAnswer, PracticeCard, PracticeRound, SpellAnswer } from './content/types.ts'
import { newId } from './profiles.ts'
import { answered, answerText, blanks, itemStatus, pickMany } from './scoring.ts'

export interface Draft {
  attemptId: string
  profileId: string
  testId: string
  contentVersion: string
  status: 'in-progress' | 'submitted'
  startedAt: number
  updatedAt: number
  submittedAt?: number
  /** Set by "Try again": the round this one retries. */
  parentAttemptId?: string
  stageId: string
  question: number
  answers: Record<string, GroupAnswer>
  /** Practice tests only. No mode = no timer (older drafts, Discovery Garden). */
  mode?: 'timed' | 'untimed'
  /** Timed rounds: startedAt + the test's time limit. The clock is always worked out from this. */
  deadlineAt?: number
  /** Full-track players, by groupId: where it stopped, whether it played to the end, how many times it failed. */
  audio?: Record<string, TrackState>
  /** Practice Garden rounds only. Choices in progress stay in `answers`, so the game screens work unchanged. */
  practice?: PracticeState
  /** Garden Quest stages only (p4-quest-play D1): the quest this stage belongs to. */
  quest?: { questId: string; stage: number }
}

export type Rater = 'self' | 'parent'
export type Level = 'own' | 'help' | 'practice' | 'not-assessed' | 'skipped'
export type Outcome = 'first-try' | 'corrected' | 'answer-shown' | Level
/** Closed card: at most two Checks, each with the answer as text and whether it was right. */
export interface ClosedLog {
  checks: { given: string; ok: boolean }[]
  skipped?: true
}
export interface OralLog {
  example?: true
  level?: Level
  rater?: Rater
  /** Garden Quest stage 7 with the Speaking Coach (p6-coach-ui-games 7.3): the card's AI result, beside the grown-up's level. Never scored. */
  ai?: AiResult
}
/** A Coach card's result as a stage keeps it: the verdict, its scope, how it was spoken and the `…:speak:` tries behind it. */
export interface AiResult { verdict: string; scope: string; mode: 'local-ai' | 'parent'; attemptIds: string[]; hintBeforeAttempt: boolean }
export type CardLog = ClosedLog | OralLog
export interface PracticeState {
  /** Index of the open card in round.cards. */
  card: number
  rater: Rater
  /** By card id. */
  log: Record<string, CardLog>
  sourceAttemptId?: string
}

export interface TrackState {
  at: number
  done?: boolean
  errors?: number
}

export type Action =
  | { type: 'set'; groupId: string; key: string; value: string }
  | { type: 'clear'; groupId: string; key: string }
  | { type: 'place-tile'; groupId: string; itemId: string; tileId: string }
  | { type: 'remove-tile'; groupId: string; itemId: string; index: number }
  | { type: 'reset-tiles'; groupId: string; itemId: string }
  | { type: 'type'; groupId: string; itemId: string; text: string }
  | { type: 'go'; stageId: string; question: number }
  | { type: 'audio'; groupId: string; at: number; done?: boolean; error?: boolean }
  | { type: 'card'; index: number }
  | { type: 'check'; cardId: string }
  | { type: 'skip'; cardId: string }
  | { type: 'example'; cardId: string }
  | { type: 'rate'; cardId: string; level: Exclude<Level, 'skipped'> }
  | { type: 'rater'; rater: Rater }
  | { type: 'ai'; cardId: string; ai: AiResult }
  | { type: 'toggle'; groupId: string; key: string; value: string }

export const draftKey = (profileId: string, testId: string) => `${profileId}:draft:${testId}`

export function createDraft(profileId: string, content: Content, now = Date.now(), parentAttemptId?: string, mode?: Draft['mode']): Draft {
  return {
    ...(mode ? { mode } : {}),
    ...(mode === 'timed' && content.timeLimitMin ? { deadlineAt: now + content.timeLimitMin * 60_000 } : {}),
    attemptId: newId(),
    ...(parentAttemptId ? { parentAttemptId } : {}),
    profileId,
    testId: content.testId,
    contentVersion: content.contentVersion,
    status: 'in-progress',
    startedAt: now,
    updatedAt: now,
    stageId: content.groups[0]?.id ?? '', // a round of spoken cards has no groups
    question: 0,
    answers: {},
    ...('cards' in content ? { practice: { card: 0, rater: content.quest || 'pack' in content ? ('parent' as const) : ('self' as const), log: {} } } : {}),
    ...(content.quest ? { quest: { questId: content.quest.questId, stage: content.quest.stage } } : {}),
  }
}

/** Pure. A closed card is done after a right Check, two Checks or Skip; a spoken card once it has a level. null = not done. */
export function outcome(card: PracticeCard, log: CardLog | undefined): Outcome | null {
  if (card.kind === 'oral') return (log as OralLog | undefined)?.level ?? null
  const l = log as ClosedLog | undefined
  if (!l) return null
  if (l.skipped) return 'skipped'
  if (l.checks[0]?.ok) return 'first-try'
  if (l.checks[1]?.ok) return 'corrected'
  return l.checks.length === 2 ? 'answer-shown' : null
}

const cardsOf = (content: Content) => (content as PracticeRound).cards ?? []
const cardOf = (content: Content, id: string) => cardsOf(content).find((c) => c.id === id)

/** Check, Skip, Example, Rate and moving between cards. Returns the same draft when refused. */
function practiceAction(d: Draft, a: Action, content: Content, now: number): Draft {
  const p = d.practice!
  const put = (next: Partial<PracticeState>) => ({ ...d, practice: { ...p, ...next }, updatedAt: now })
  if (a.type === 'card') return a.index === p.card || !(a.index in cardsOf(content)) ? d : put({ card: a.index })
  if (a.type === 'rater') return a.rater === p.rater ? d : put({ rater: a.rater })
  if (a.type !== 'check' && a.type !== 'skip' && a.type !== 'example' && a.type !== 'rate' && a.type !== 'ai') return d
  const card = cardOf(content, a.cardId)
  const log = p.log[a.cardId]
  if (!card || outcome(card, log)) return d
  const putLog = (next: CardLog) => put({ log: { ...p.log, [card.id]: next } })
  if (card.kind === 'oral') {
    const l = (log ?? {}) as OralLog
    if (a.type === 'example') return l.example ? d : putLog({ ...l, example: true })
    if (a.type === 'rate') return putLog({ ...l, level: a.level, rater: p.rater })
    if (a.type === 'skip') return putLog({ ...l, level: 'skipped' })
    if (a.type === 'ai') return putLog({ ...l, ai: a.ai })
    return d
  }
  const l = (log ?? { checks: [] }) as ClosedLog
  if (a.type === 'skip') return putLog({ ...l, skipped: true })
  if (a.type !== 'check') return d
  const g = card.group
  const answer = d.answers[g.id]
  const status = itemStatus(g, g.items[0], answer)
  if (status === 'blank') return d
  return putLog({ ...l, checks: [...l.checks, { given: answerText(g, g.items[0], answer), ok: status === 'correct' }] })
}

/** A practice group belongs to one closed card; once that card is done, its answer is read-only. */
const lockedGroup = (d: Draft, g: Group, content: Content) => {
  const card = d.practice && cardOf(content, g.items[0].id)
  return !!card && outcome(card, d.practice!.log[card.id]) !== null
}

/** Drafts saved before spell groups had several items kept one tile list for the group: it belongs to the first item. */
export function upgradeDraft(d: Draft, content: Content): Draft {
  let answers = d.answers
  for (const g of content.groups)
    if (g.type === 'spell' && Array.isArray(answers[g.id])) answers = { ...answers, [g.id]: { [g.items[0].id]: answers[g.id] as unknown as string[] } }
  return answers === d.answers ? d : { ...d, answers, contentVersion: content.contentVersion }
}

const mapOf = (d: Draft, g: Group) => (d.answers[g.id] as MapAnswer | undefined) ?? {}
const without = (map: MapAnswer, key: string) => {
  const { [key]: _, ...rest } = map
  return rest
}

export const expired = (d: Draft, now = Date.now()) => d.deadlineAt !== undefined && now >= d.deadlineAt

/** Pure. Returns the same draft object when the action is refused. */
export function applyAction(d: Draft, a: Action, content: Content, now = Date.now()): Draft {
  if (d.status !== 'in-progress' || expired(d, now)) return d
  if (a.type === 'card' || a.type === 'check' || a.type === 'skip' || a.type === 'example' || a.type === 'rate' || a.type === 'rater' || a.type === 'ai')
    return d.practice ? practiceAction(d, a, content, now) : d
  if (a.type === 'audio') {
    if (!content.groups.some((g) => g.id === a.groupId && g.audio)) return d
    const was = d.audio?.[a.groupId]
    const errors = (was?.errors ?? 0) + (a.error ? 1 : 0)
    const track: TrackState = { at: a.at, ...(was?.done || a.done ? { done: true } : {}), ...(errors ? { errors } : {}) }
    return { ...d, audio: { ...d.audio, [a.groupId]: track }, updatedAt: now }
  }
  if (a.type === 'go') {
    if (d.practice) return d // practice rounds move with 'card'
    const g = content.groups.find((x) => x.id === a.stageId)
    if (!g || a.question < 0 || a.question >= questionCount(g)) return d
    return { ...d, stageId: a.stageId, question: a.question, updatedAt: now }
  }
  const g = content.groups.find((x) => x.id === a.groupId)
  if (!g || lockedGroup(d, g, content)) return d
  const answer = a.type === 'toggle' ? toggled(g, d, a) : nextAnswer(g, d, a)
  return answer ? { ...d, answers: { ...d.answers, [g.id]: answer }, updatedAt: now } : d
}

function nextAnswer(g: Group, d: Draft, a: Action): GroupAnswer | null {
  if (g.type === 'spell') {
    if (a.type !== 'place-tile' && a.type !== 'remove-tile' && a.type !== 'reset-tiles') return null
    const item = g.items.find((it) => it.id === a.itemId)
    if (!item) return null
    const all = (d.answers[g.id] as SpellAnswer | undefined) ?? {}
    const tiles = all[item.id] ?? []
    let next: string[] | null = null
    if (a.type === 'place-tile') {
      const ok = item.tiles.some((t) => t.id === a.tileId) && !tiles.includes(a.tileId) && tiles.length < item.tiles.length
      next = ok ? [...tiles, a.tileId] : null
    } else if (a.type === 'remove-tile') next = a.index in tiles ? tiles.filter((_, i) => i !== a.index) : null
    else next = []
    return next && { ...all, [item.id]: next }
  }
  const map = mapOf(d, g)
  if (g.type === 'write') {
    const item = a.type === 'type' && g.items.find((it) => it.id === a.itemId)
    if (!item) return null
    // With a mask, keep only letters a–z, lower case, one per blank. Without, keep what was typed.
    const text = item.mask ? a.text.toLowerCase().replace(/[^a-z]/g, '').slice(0, blanks(item.mask)) : a.text.slice(0, 24)
    if (text === '') return item.id in map ? without(map, item.id) : null
    return { ...map, [item.id]: text }
  }
  if (a.type !== 'set' && a.type !== 'clear') return null
  if (a.type === 'clear') return a.key in map ? without(map, a.key) : null
  if (g.type === 'choice') {
    const item = g.items.find((it) => it.id === a.key)
    const taken = g.unique && Object.entries(map).some(([id, v]) => v === a.value && id !== a.key) // one answer per question
    return item && (item.options ?? g.options)?.includes(a.value) && !taken ? { ...map, [a.key]: a.value } : null
  }
  const valid =
    g.type === 'match'
      ? g.names.includes(a.key) && g.people.some((p) => p.id === a.value) &&
        !Object.entries(map).some(([name, person]) => person === a.value && name !== a.key) // one name per person
      : g.type === 'colour'
        ? g.targets.some((t) => t.id === a.key) && g.colours.includes(a.value) // the example is not a target, so it stays locked
        : g.slots.some((s) => s.id === a.key) && g.labels.some((l) => l.id === a.value)
  return valid ? { ...map, [a.key]: a.value } : null
}

/** Pick many: turns one option on or off and keeps the set as one string in option order. None left = no answer. */
function toggled(g: Group, d: Draft, a: Extract<Action, { type: 'toggle' }>): GroupAnswer | null {
  if (g.type !== 'choice' || !g.multi) return null
  const item = (g as ChoiceGroup).items.find((it) => it.id === a.key)
  const options = item && (item.options ?? g.options)
  if (!options?.includes(a.value)) return null
  const map = mapOf(d, g)
  const on = map[a.key] ? map[a.key].split(' + ') : []
  const next = pickMany(options, on.includes(a.value) ? on.filter((o) => o !== a.value) : [...on, a.value])
  return next ? { ...map, [a.key]: next } : without(map, a.key)
}

/** How many questions the stage navigator shows. Label is one screen; every other item is one question. */
export const questionCount = (g: Group) => (g.type === 'label' ? 1 : g.items.length)

/**
 * Which question numbers show as answered before submit. Colour, Match and Label answers are kept per thing (lorry, name, box),
 * not per question, so a test shows only how many things are filled: n filled → the first n numbers. Otherwise a child could fill
 * one thing at a time and see which question it belongs to, or that it belongs to none (Dan, the lorry in the tree).
 * Discovery Garden (PHASE-1) keeps per-item progress: "progress is the number of items with an answer".
 */
export function shownAnswered(g: Group, d: Pick<Draft, 'testId' | 'answers'>): boolean[] {
  const answer = d.answers[g.id]
  if (d.testId === 'discovery-garden' || (g.type !== 'colour' && g.type !== 'match' && g.type !== 'label')) return answered(g, answer)
  const n = Object.keys(answer ?? {}).length
  return g.items.map((_, i) => i < n)
}

/** Answered questions of one task, as shown before submit (see shownAnswered). Scores come from scoring.ts, never from this. */
export const progress = (g: Group, d: Pick<Draft, 'testId' | 'answers'>) => shownAnswered(g, d).filter(Boolean).length

export const totalItems = (c: Content) => c.groups.reduce((n, g) => n + g.items.length, 0)
export const totalProgress = (c: Content, d: Draft | null) =>
  d ? c.groups.reduce((n, g) => n + progress(g, d), 0) : 0

/** Where a stage card opens: the first question without an answer, else the first. */
export function firstOpenQuestion(g: Group, d: Draft): number {
  if (questionCount(g) === 1) return 0
  const open = shownAnswered(g, d).indexOf(false)
  return open < 0 ? 0 : open
}
