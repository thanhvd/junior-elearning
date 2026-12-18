import type { Content, Group, GroupAnswer, MapAnswer, SpellAnswer } from './content/types.ts'
import { newId } from './profiles.ts'
import { answered } from './scoring.ts'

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
}

export type Action =
  | { type: 'set'; groupId: string; key: string; value: string }
  | { type: 'clear'; groupId: string; key: string }
  | { type: 'place-tile'; groupId: string; tileId: string }
  | { type: 'remove-tile'; groupId: string; index: number }
  | { type: 'reset-tiles'; groupId: string }
  | { type: 'go'; stageId: string; question: number }

export const draftKey = (profileId: string, testId: string) => `${profileId}:draft:${testId}`

export function createDraft(profileId: string, content: Content, now = Date.now(), parentAttemptId?: string): Draft {
  return {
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

const mapOf = (d: Draft, g: Group) => (d.answers[g.id] as MapAnswer | undefined) ?? {}
const tilesOf = (d: Draft, g: Group) => (d.answers[g.id] as SpellAnswer | undefined) ?? []

/** Pure. Returns the same draft object when the action is refused. */
export function applyAction(d: Draft, a: Action, content: Content, now = Date.now()): Draft {
  if (d.status !== 'in-progress') return d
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
    const tiles = tilesOf(d, g)
    if (a.type === 'place-tile') {
      const ok = g.tiles.some((t) => t.id === a.tileId) && !tiles.includes(a.tileId) && tiles.length < g.key.length
      return ok ? [...tiles, a.tileId] : null
    }
    if (a.type === 'remove-tile') return a.index in tiles ? tiles.filter((_, i) => i !== a.index) : null
    if (a.type === 'reset-tiles') return []
    return null
  }
  if (a.type !== 'set' && a.type !== 'clear') return null
  const map = mapOf(d, g)
  if (a.type === 'clear') {
    if (!(a.key in map)) return null
    const { [a.key]: _, ...rest } = map
    return rest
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

/** How many questions the stage navigator shows. Label and spell are one screen each. */
export const questionCount = (g: Group) => (g.type === 'match' || g.type === 'colour' ? g.items.length : 1)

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
