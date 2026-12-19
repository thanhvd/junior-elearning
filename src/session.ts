import type { Content, Group, GroupAnswer, MapAnswer, SpellAnswer } from './content/types.ts'
import { newId } from './profiles.ts'
import { answered, blanks } from './scoring.ts'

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
    stageId: content.groups[0].id,
    question: 0,
    answers: {},
  }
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
  if (a.type === 'audio') {
    if (!content.groups.some((g) => g.id === a.groupId && g.audio)) return d
    const was = d.audio?.[a.groupId]
    const errors = (was?.errors ?? 0) + (a.error ? 1 : 0)
    const track: TrackState = { at: a.at, ...(was?.done || a.done ? { done: true } : {}), ...(errors ? { errors } : {}) }
    return { ...d, audio: { ...d.audio, [a.groupId]: track }, updatedAt: now }
  }
  if (a.type === 'go') {
    const g = content.groups.find((x) => x.id === a.stageId)
    if (!g || a.question < 0 || a.question >= questionCount(g)) return d
    return { ...d, stageId: a.stageId, question: a.question, updatedAt: now }
  }
  const g = content.groups.find((x) => x.id === a.groupId)
  if (!g) return d
  const answer = nextAnswer(g, d, a)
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

/** How many questions the stage navigator shows. Label is one screen; every other item is one question. */
export const questionCount = (g: Group) => (g.type === 'label' ? 1 : g.items.length)

/** Items with an answer, right or wrong, by the scoring rule for blank. */
export const progress = (g: Group, answer: GroupAnswer | undefined) => answered(g, answer).filter(Boolean).length

export const totalItems = (c: Content) => c.groups.reduce((n, g) => n + g.items.length, 0)
export const totalProgress = (c: Content, d: Draft | null) =>
  d ? c.groups.reduce((n, g) => n + progress(g, d.answers[g.id]), 0) : 0

/** Where a stage card opens: the first question without an answer, else the first. */
export function firstOpenQuestion(g: Group, d: Draft): number {
  if (questionCount(g) === 1) return 0
  const open = answered(g, d.answers[g.id]).indexOf(false)
  return open < 0 ? 0 : open
}
