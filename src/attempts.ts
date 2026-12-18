// Submitted attempts: one immutable record per attemptId, readable without the current content.
import type { Content, Group, GroupAnswer, MapAnswer, SpellAnswer } from './content/types.ts'
import { score, type Status, type Tally } from './scoring.ts'
import { draftKey, type Draft } from './session.ts'
import { PREFIX, type Store } from './storage.ts'

export interface ReviewRow {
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
  answers: Record<string, GroupAnswer>
  score: Tally & { wrong: number; blank: number; subjects: Record<string, Tally> }
  groups: { id: string; title: string; subject: string; rows: ReviewRow[] }[]
}

export const attemptKey = (profileId: string, attemptId: string) => `${profileId}:attempt:${attemptId}`
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** Text for each item, frozen at submit time. */
function rows(g: Group, answer: GroupAnswer | undefined, statuses: Status[]): ReviewRow[] {
  if (g.type === 'spell') {
    const tiles = (answer as SpellAnswer | undefined) ?? []
    const word = tiles.map((id) => g.tiles.find((t) => t.id === id)?.letter ?? '?').join('')
    return [{ label: 'Question 1', given: statuses[0] === 'blank' ? null : word, answer: g.key, status: statuses[0] }]
  }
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
    return { label, given: given === undefined ? null : text(given), answer: text(g.key[ref]), status: statuses[i] }
  })
}

export function buildRecord(d: Draft, content: Content, now: number): AttemptRecord {
  const { groups, ...totals } = score(content, d.answers)
  return {
    attemptId: d.attemptId,
    profileId: d.profileId,
    testId: d.testId,
    contentVersion: d.contentVersion,
    ...(d.parentAttemptId ? { parentAttemptId: d.parentAttemptId } : {}),
    startedAt: d.startedAt,
    submittedAt: now,
    answers: d.answers,
    score: totals,
    groups: content.groups.map((g) => ({ id: g.id, title: g.title, subject: g.subject, rows: rows(g, d.answers[g.id], groups[g.id]) })),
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
export function submit(store: Store, d: Draft, content: Content, now = Date.now()): SubmitResult {
  if (d.status !== 'in-progress' || store.status().stale) return 'stale'
  const key = attemptKey(d.profileId, d.attemptId)
  if (store.read(key)) {
    store.externalChange(PREFIX + draftKey(d.profileId, d.testId)) // another tab submitted: this page is out of date
    return 'stale'
  }
  const record = buildRecord(d, content, now)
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

/** This player's rounds, newest first. */
export function listAttempts(store: Store, profileId: string): { record: AttemptRecord; round: number }[] {
  return store
    .keys(`${profileId}:attempt:`)
    .map((k) => store.read<AttemptRecord>(k))
    .filter((r): r is AttemptRecord => r?.profileId === profileId && typeof r.submittedAt === 'number' && Array.isArray(r.groups))
    .sort((a, b) => a.submittedAt - b.submittedAt)
    .map((record, i) => ({ record, round: i + 1 }))
    .reverse()
}
