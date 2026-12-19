// Item evidence (p4-quest-generator design D9): per item or card id, when it was last asked directly and whether the
// latest counted answer needed help. Rebuilt from submitted records every time; never stored.
import type { AttemptRecord } from './attempts.ts'
import type { Content } from './content/types.ts'
import type { Outcome } from './session.ts'

export type Result = 'independent' | 'help' | 'none'
export interface ItemEvent { itemId: string; at: number; attemptId: string; result: Result }
export type Seen = Map<string, { at: number; weak: boolean }>

const byStatus = { correct: 'independent', wrong: 'help', blank: 'none' } as const
const byOutcome: Record<Outcome, Result> = {
  'first-try': 'independent', own: 'independent',
  corrected: 'help', 'answer-shown': 'help', help: 'help', practice: 'help',
  skipped: 'none', 'not-assessed': 'none',
}

/** Every time an item was asked, oldest first (by submit time, then attempt id). Order of `records` does not matter. */
export function itemEvents(records: AttemptRecord[], tests: Content[]): ItemEvent[] {
  const sorted = [...records].sort((a, b) => a.submittedAt - b.submittedAt || (a.attemptId < b.attemptId ? -1 : a.attemptId > b.attemptId ? 1 : 0))
  const out: ItemEvent[] = []
  for (const r of sorted) {
    const push = (itemId: string, result: Result) => out.push({ itemId, at: r.submittedAt, attemptId: r.attemptId, result })
    if (r.cards) {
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
  return out
}

/** Latest counted result per item: 'none' never makes an item seen and never clears an earlier result. */
export function seenIndex(events: ItemEvent[]): Seen {
  const seen: Seen = new Map()
  for (const e of events) if (e.result !== 'none') seen.set(e.itemId, { at: e.at, weak: e.result === 'help' })
  return seen
}
