// Submitted attempts: one immutable record per attemptId, readable without the current content.
import type { Content, Group, GroupAnswer, MapAnswer, PracticeRound, QuestTag } from './content/types.ts'
import { cardRange } from './content/practice.ts'
import { answerText, score, type Status, type Tally } from './scoring.ts'
import { draftKey, outcome, type AiResult, type ClosedLog, type Draft, type OralLog, type Outcome, type Rater } from './session.ts'
import { PREFIX, type Store } from './storage.ts'

export interface ReviewRow {
  /** The item id, since Phase 4. Older records have none. */
  id?: string
  label: string
  /** What the child gave, as text; null when blank. */
  given: string | null
  answer: string
  status: Status
}

export interface AttemptRecord {
  attemptId: string
  profileId: string
  testId: string
  contentVersion: string
  parentAttemptId?: string
  startedAt: number
  submittedAt: number
  /** Since Phase 2. Older records have none: show them as no timer, finished. */
  mode?: 'timed' | 'untimed' | 'practice' | 'quest' | 'speaking' | 'words'
  deadlineAt?: number
  reason?: SubmitReason
  /** A full-track recording failed at least once in this round. */
  audioIssue?: true
  answers: Record<string, GroupAnswer>
  /** `sections` since Phase 2; Phase 1 records have `subjects` (english / science) instead. */
  score: Tally & { wrong: number; blank: number; sections?: Record<string, Tally>; subjects?: Record<string, Tally> }
  /** Since Phase 2; older records are Discovery Garden. */
  title?: string
  notAssessed?: string[]
  /** `section` and row `image` (a path, never picture data) since Phase 2. */
  groups: { id: string; title: string; subject: string; section?: string; rows: (ReviewRow & { image?: string })[] }[]
  /** Practice Garden rounds (mode 'practice'): the lesson, the round, its card numbers in the lesson, and every card as it was. */
  lessonId?: string
  round?: number
  cardRange?: [number, number]
  sourceAttemptId?: string
  cards?: CardRow[]
  /** Garden Quest stages (mode 'quest'): the quest, the stage and its part of the snapshot. */
  quest?: QuestTag
}

export interface CardRow {
  id: string
  kind: 'closed' | 'oral'
  prompt: string
  image?: string
  /** Closed cards: the answer at the first and the last Check. */
  first?: string
  final?: string
  /** The key, or the model answer of a spoken card. */
  answer: string
  explain?: string
  outcome: Outcome
  rater?: Rater
  example?: boolean
  /** Garden Quest stage 7 with the Speaking Coach: the AI's result beside the grown-up's outcome (never scored). */
  ai?: AiResult
}

export type SubmitReason = 'finished' | 'time-up'

export const attemptKey = (profileId: string, attemptId: string) => `${profileId}:attempt:${attemptId}`
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Text for each item, frozen at submit time. */
function rows(g: Group, answer: GroupAnswer | undefined, statuses: Status[]): ReviewRow[] {
  const row = (i: number, given: string | null, key: string, prompt?: string): ReviewRow => ({
    id: g.items[i].id,
    label: prompt ? `${i + 1}. ${prompt}` : `Question ${i + 1}`,
    given: statuses[i] === 'blank' ? null : given,
    answer: key,
    status: statuses[i],
  })
  if (g.type === 'spell') return g.items.map((it, i) => row(i, answerText(g, it, answer), it.key))
  if (g.type === 'choice' || g.type === 'write') return g.items.map((it, i) => row(i, answerText(g, it, answer), it.key, it.prompt))
  const map = (answer as MapAnswer | undefined) ?? {}
  return g.items.map((it, i) => {
    const ref = it.ref!
    const given = map[ref]
    let text: (value: string) => string
    let label = `Question ${i + 1}`
    if (g.type === 'match') {
      const person = (id: string) => g.people.find((p) => p.id === id)?.label ?? id
      text = (v) => `${ref} · ${person(v)}`
    } else if (g.type === 'colour') {
      const lorry = g.targets.find((t) => t.id === ref)?.label ?? ref
      text = (v) => `${cap(v)} · ${lorry}`
    } else {
      label = g.slots.find((s) => s.id === ref)?.label ?? ref
      text = (v) => g.labels.find((l) => l.id === v)?.word ?? v
    }
    return { id: it.id, label, given: given === undefined ? null : text(given), answer: text(g.key[ref]), status: statuses[i] }
  })
}

/** Every card of a practice round, frozen at submit time. */
function cardRows(d: Draft, round: PracticeRound): CardRow[] {
  return round.cards.map((c) => {
    const log = d.practice!.log[c.id]
    const done = outcome(c, log) ?? 'skipped'
    if (c.kind === 'oral') {
      const l = (log ?? {}) as OralLog
      const image = Array.isArray(c.image) ? c.image[0] : c.image
      return { id: c.id, kind: 'oral', prompt: c.prompt, ...(image && { image }), answer: c.example, outcome: done, ...(l.rater && { rater: l.rater }), example: !!l.example, ...(l.ai && { ai: l.ai }) }
    }
    const checks = (log as ClosedLog | undefined)?.checks ?? []
    const it = c.group.items[0]
    return {
      id: c.id, kind: 'closed', prompt: ('prompt' in it && it.prompt) || c.group.title, ...(it.image && { image: it.image }),
      ...(checks.length && { first: checks[0].given, final: checks[checks.length - 1].given }), answer: it.key, explain: c.explain, outcome: done,
    }
  })
}

export function buildRecord(d: Draft, content: Content, now: number, reason: SubmitReason = 'finished'): AttemptRecord {
  const { groups, ...totals } = score(content, d.answers)
  const round = d.practice && 'cards' in content ? (content as PracticeRound) : null
  const quest = content.quest
  // A mock test Speaking part (mt37-pack3 D4): rated cards like a practice round, but no lesson, no practice mode.
  const exam = 'pack' in content
  // A Word Garden round (word-garden-science D3): practice cards, but its own mode, so Practice progress never reads it.
  const words = !!round?.words
  return {
    attemptId: d.attemptId,
    profileId: d.profileId,
    testId: d.testId,
    contentVersion: content.contentVersion, // the version scored, even for a draft started before an upgrade
    ...(d.parentAttemptId ? { parentAttemptId: d.parentAttemptId } : {}),
    startedAt: d.startedAt,
    submittedAt: reason === 'time-up' && d.deadlineAt !== undefined ? d.deadlineAt : now,
    mode: quest ? 'quest' : words ? 'words' : round && !exam ? 'practice' : (d.mode ?? 'untimed'),
    ...(d.deadlineAt !== undefined ? { deadlineAt: d.deadlineAt } : {}),
    reason,
    ...(Object.values(d.audio ?? {}).some((t) => t.errors) ? { audioIssue: true as const } : {}),
    answers: d.answers,
    score: totals,
    title: content.title,
    ...(content.notAssessed ? { notAssessed: content.notAssessed } : {}),
    groups: content.groups.map((g) => ({
      id: g.id,
      title: g.title,
      subject: g.subject,
      section: g.section,
      rows: rows(g, d.answers[g.id], groups[g.id]).map((row, i) => {
        const image = (g.items[i] as { image?: string }).image
        return image ? { ...row, image } : row
      }),
    })),
    ...(words && { lessonId: round!.lessonId }),
    ...(round && !quest && !exam && !words && {
      lessonId: round.lessonId,
      round: round.round,
      cardRange: cardRange(round),
      ...(d.practice!.sourceAttemptId && { sourceAttemptId: d.practice!.sourceAttemptId }),
    }),
    ...(round && { cards: cardRows(d, round) }),
    ...(quest && { quest }),
  }
}

/** Marks the draft of this record as submitted, once the record itself is on the device. */
function markDraft(store: Store, r: AttemptRecord) {
  const key = draftKey(r.profileId, r.testId)
  const d = store.read<Draft>(key)
  if (d?.attemptId === r.attemptId && d.status === 'in-progress') store.write(key, { ...d, status: 'submitted', submittedAt: r.submittedAt })
}

export type SubmitResult = 'stale' | { record: AttemptRecord; saved: boolean }

/** Writes the record first, then the draft. Never writes over an existing record. */
export function submit(store: Store, d: Draft, content: Content, now = Date.now(), reason: SubmitReason = 'finished'): SubmitResult {
  if (d.status !== 'in-progress' || store.status().stale) return 'stale'
  const key = attemptKey(d.profileId, d.attemptId)
  if (store.read(key)) {
    store.externalChange(PREFIX + draftKey(d.profileId, d.testId)) // another tab submitted: this page is out of date
    return 'stale'
  }
  const record = buildRecord(d, content, now, reason)
  const result = store.write(key, record)
  if (result === 'stale') return 'stale'
  if (result === 'ok') markDraft(store, record)
  return { record, saved: result === 'ok' }
}

/** Retries a record that only lives in this page. True when it is now on the device. */
export function saveAgain(store: Store, r: AttemptRecord): boolean {
  if (store.write(attemptKey(r.profileId, r.attemptId), r) !== 'ok') return false
  markDraft(store, r)
  return true
}

export const isSubmitted = (store: Store, d: Draft) => store.read(attemptKey(d.profileId, d.attemptId)) !== null

/** This player's rounds of every test, newest first; rounds are counted per test. */
export function listAttempts(store: Store, profileId: string): { record: AttemptRecord; round: number }[] {
  return store
    .keys(`${profileId}:attempt:`)
    .map((k) => store.read<AttemptRecord>(k))
    // A Speaking Coach round (mode 'speaking', p6-coach-ui-games UI-D5) is not a Phase 1–5 round: its own report reads it.
    .filter((r): r is AttemptRecord => r?.profileId === profileId && typeof r.submittedAt === 'number' && Array.isArray(r.groups) && r.mode !== 'speaking')
    .sort((a, b) => a.submittedAt - b.submittedAt)
    .map((record, i, all) => ({ record, round: all.slice(0, i + 1).filter((x) => x.testId === record.testId).length }))
    .reverse()
}
