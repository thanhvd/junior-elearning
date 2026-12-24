// Item evidence (p4-quest-generator design D9): per item or card id, when it was last asked directly and whether the
// latest counted answer needed help. Rebuilt from submitted records every time; never stored.
import type { AttemptRecord } from './attempts.ts'
import type { Content } from './content/types.ts'
import type { Outcome } from './session.ts'

export type Result = 'independent' | 'help' | 'none'
export interface ItemEvent { itemId: string; at: number; attemptId: string; result: Result }
export type Seen = Map<string, { at: number; weak: boolean }>

/** One Check or rating in "My review list" (p4-review-queue D1), saved once at `{profileId}:review:{reviewId}`. */
export interface ReviewRecord {
  schemaVersion: 1
  reviewId: string
  profileId: string
  sourceAttemptId: string
  sourceStage: number
  questNo: number
  /** A row id, a card id (joined by '+') or LAB-n. */
  itemId: string
  kind: 'item' | 'card'
  group: 'try-again' | 'memory-check' | 'finish-later'
  previous: Tag
  /** The answer as text, or the level of a card. */
  answer: string
  key?: string
  outcome: Result
  rater?: 'parent'
  at: number
  nextDue?: number
  rewardId?: string
}
/** What happened to an item, as the review list words it. */
export type Tag = 'wrong' | 'help' | 'practice' | 'blank' | 'skipped' | 'not-assessed' | 'right' | 'own'

export const byStatus = { correct: 'independent', wrong: 'help', blank: 'none' } as const
export const byOutcome: Record<Outcome, Result> = {
  'first-try': 'independent', own: 'independent',
  corrected: 'help', 'answer-shown': 'help', help: 'help', practice: 'help',
  skipped: 'none', 'not-assessed': 'none',
}

const byTime = (a: { at: number; attemptId: string }, b: { at: number; attemptId: string }) =>
  a.at - b.at || (a.attemptId < b.attemptId ? -1 : a.attemptId > b.attemptId ? 1 : 0)

/**
 * Every time an item was asked, oldest first (by time, then attempt or review id). Order of `records` does not matter.
 * Review records count like submitted ones; a joined card counts for each of its cards.
 */
export function itemEvents(records: AttemptRecord[], tests: Content[], reviews: ReviewRecord[] = []): ItemEvent[] {
  const sorted = [...records].sort((a, b) => byTime({ at: a.submittedAt, attemptId: a.attemptId }, { at: b.submittedAt, attemptId: b.attemptId }))
  const out: ItemEvent[] = []
  for (const r of sorted) {
    const push = (itemId: string, result: Result) => out.push({ itemId, at: r.submittedAt, attemptId: r.attemptId, result })
    if (r.cards) {
      // A mock test Speaking part (mt37-pack3 D4) is an exam rated by a grown-up: never practice evidence.
      if (/^mock-test-\d+-oral$/.test(r.testId)) continue
      // A Word Garden round (word-garden-science D3) is its own practice: never item evidence.
      if (r.mode === 'words') continue
      // Practice round: the cards hold every outcome (closed cards are also rows; count them once).
      for (const c of r.cards) for (const id of c.id.split('+')) push(id, byOutcome[c.outcome])
      continue
    }
    for (const g of r.groups) {
      // Records before Phase 4 have no row ids: take them by position when the current group has as many items.
      const items = tests.flatMap((t) => t.groups).find((x) => x.id === g.id)?.items
      const ids = g.rows.map((row, i) => row.id ?? (items?.length === g.rows.length ? items[i].id : undefined))
      g.rows.forEach((row, i) => ids[i] && push(ids[i], byStatus[row.status]))
    }
  }
  for (const v of reviews) for (const id of v.itemId.split('+')) out.push({ itemId: id, at: v.at, attemptId: v.reviewId, result: v.outcome })
  return reviews.length ? out.sort(byTime) : out // stable: events of one record keep their order
}

/** Latest counted result per item: 'none' never makes an item seen and never clears an earlier result. */
export function seenIndex(events: ItemEvent[]): Seen {
  const seen: Seen = new Map()
  for (const e of events) if (e.result !== 'none') seen.set(e.itemId, { at: e.at, weak: e.result === 'help' })
  return seen
}

const HOUR = 3_600_000
const GAP = [0, 24, 72, 168]
export interface Schedule {
  /** Independent results in a row since the latest 'help'. */
  streak: number
  /** Latest independent result + 24 / 72 / 168 hours. None at streak 0. */
  due?: number
  mastered: boolean
  latest: Result | null
  latestAt: number
}

/** Pure (D3): one item's events, in any order (same-time events keep theirs). 'none' changes nothing. The caller compares `due` with its own now. */
export function schedule(events: ItemEvent[]): Schedule {
  let streak = 0, lastOwn = 0, latestAt = 0
  let latest: Result | null = null
  for (const e of [...events].sort((a, b) => a.at - b.at)) {
    if (e.result === 'none') continue
    latest = e.result
    latestAt = e.at
    if (e.result === 'help') streak = 0
    else (streak++, (lastOwn = e.at))
  }
  return { streak, mastered: streak >= 2, latest, latestAt, ...(streak > 0 ? { due: lastOwn + GAP[Math.min(streak, 3)] * HOUR } : {}) }
}

/**
 * "Answer checked by AI" (p6-history-parent-hub D4, PHASE-6 §7.3): items the Speaking Coach verified on the answer with the
 * example not opened first. Its own kind of evidence: never On my own or With help, never mastery from an unchecked try.
 */
export const aiChecked = (tries: { itemId: string; hintBeforeAttempt: boolean; assessment: { verdict: string; scope: string } }[]) =>
  new Set(tries.filter((t) => t.assessment.verdict === 'verified' && t.assessment.scope === 'answer' && !t.hintBeforeAttempt).map((t) => t.itemId))
