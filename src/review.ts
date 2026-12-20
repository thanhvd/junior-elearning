// My review list (PHASE-4 §6, openspec change p4-review-queue D2, D4–D6). Pure: quest records + review records + now in,
// three groups out. A review card is the item exactly as in its quest; a Check writes a new review record, never a score.
import { buildRecord, type AttemptRecord } from './attempts.ts'
import type { Content, Item, OralCard, QuestBanks, Source } from './content/types.ts'
import { byOutcome, byStatus, schedule, type ItemEvent, type Result, type ReviewRecord, type Tag } from './evidence.ts'
import { newId } from './profiles.ts'
import { questBlueprint, questGroup, stageContent } from './quest.ts'
import type { Draft, Level } from './session.ts'

export type ReviewGroup = ReviewRecord['group']
export interface QueueRow {
  itemId: string
  kind: ReviewRecord['kind']
  group: ReviewGroup
  /** The newest quest stage record with a counted result for the item (else the newest holding it): opened read-only
   *  from the list, and the key of its flower. */
  source: AttemptRecord
  /** The latest counted result, else the latest one. */
  previous: Tag
  reason: string
  due?: number
  latestAt: number
  /** Stage, then place in the stage. */
  order: number
  /** Every result of the item, oldest first, for the next due time. */
  events: ItemEvent[]
}
export type Queue = Record<ReviewGroup, QueueRow[]>

export const REASON: Record<Tag, string> = {
  wrong: 'Wrong answer', help: 'With help', practice: 'Needs practice', blank: 'Skipped', skipped: 'Skipped', 'not-assessed': 'Not assessed',
  right: 'Memory check', own: 'Memory check',
}
const reviewTag = (v: ReviewRecord): Tag => (v.kind === 'card' ? (v.answer as Tag) : v.outcome === 'independent' ? 'right' : 'wrong')

export type QuestItem = { kind: QueueRow['kind']; source: AttemptRecord; order: number; events: (ItemEvent & { tag: Tag })[] }

/** Every item (row id or card id) of the quest stage records with its source record and all its results, oldest first. */
export function questItems(records: AttemptRecord[], reviews: ReviewRecord[]): Map<string, QuestItem> {
  const items = new Map<string, QuestItem>()
  const quest = records.filter((r) => r.mode === 'quest' && r.quest).sort((a, b) => a.submittedAt - b.submittedAt)
  for (const r of quest) {
    const list: [string, Result, Tag][] = r.cards
      ? r.cards.map((c) => [c.id, byOutcome[c.outcome], (c.outcome === 'first-try' ? 'right' : c.outcome) as Tag])
      : r.groups.flatMap((g) => g.rows.filter((row) => row.id).map((row): [string, Result, Tag] => [row.id!, byStatus[row.status], row.status === 'correct' ? 'right' : row.status]))
    list.forEach(([id, result, tag], i) => {
      const was = items.get(id)
      const event = { itemId: id, at: r.submittedAt, attemptId: r.attemptId, result, tag }
      // A later blank keeps the record that holds the item's latest result: its reason and flower belong there.
      const keep = was && result === 'none' && was.events.some((e) => e.result !== 'none')
      const at = keep ? was : { kind: r.cards ? 'card' as const : 'item' as const, source: r, order: r.quest!.stage * 1000 + i }
      items.set(id, { kind: at.kind, source: at.source, order: at.order, events: [...(was?.events ?? []), event] })
    })
  }
  for (const v of reviews) items.get(v.itemId)?.events.push({ itemId: v.itemId, at: v.at, attemptId: v.reviewId, result: v.outcome, tag: reviewTag(v) })
  for (const it of items.values()) it.events.sort((a, b) => a.at - b.at) // stable: a review saved in the same ms stays after its source
  return items
}

/** Only Garden Quest stage records count (D2); test and practice records are left out. Each item → one card, or none. */
export function reviewQueue(records: AttemptRecord[], reviews: ReviewRecord[], now: number): Queue {
  const queue: Queue = { 'try-again': [], 'memory-check': [], 'finish-later': [] }
  for (const [itemId, it] of questItems(records, reviews)) {
    const events = it.events
    const s = schedule(events)
    const counted = events.filter((e) => e.result !== 'none')
    const previous = (counted.at(-1) ?? events.at(-1)!).tag
    const group: ReviewGroup | null =
      s.latest === 'help' ? 'try-again' : s.latest === null ? 'finish-later' : s.due !== undefined && now >= s.due ? 'memory-check' : null
    if (!group) continue
    queue[group].push({
      itemId, kind: it.kind, group, source: it.source, previous, reason: group === 'memory-check' ? 'Memory check' : REASON[previous],
      ...(s.due !== undefined && { due: s.due }), latestAt: s.latestAt, order: it.order, events: events.map(({ tag: _, ...e }) => e),
    })
  }
  queue['try-again'].sort((a, b) => b.latestAt - a.latestAt || a.order - b.order)
  queue['memory-check'].sort((a, b) => a.due! - b.due! || a.order - b.order)
  queue['finish-later'].sort((a, b) => a.order - b.order)
  return queue
}

export type ReviewCard =
  | { kind: 'item'; content: Content; item: Item; title: string; source: Source }
  | { kind: 'card'; card: OralCard; title: string; source: Source }
  | { error: string[] }

/**
 * The item of a quest record as it was asked (D5): its whole group (picture, hotspots, MP3, options) with only that item,
 * so only it is scored. A card of stage 6 / 7 as it was rated. An id no longer in the banks → { error }.
 */
export function reviewCard(record: AttemptRecord, itemId: string, banks: QuestBanks): ReviewCard {
  const q = record.quest!
  const st = questBlueprint.stages.find((s) => s.stage === q.stage)
  if (!st) return { error: [`no stage ${q.stage}`] }
  const sn = q.snapshot
  if (sn.cards) {
    const i = sn.cards.indexOf(itemId)
    const snap = { blueprintId: q.blueprintId, questNo: q.questNo, seed: q.seed, contentVersion: record.contentVersion, stages: [sn] }
    const c = stageContent(snap, q.stage, banks)
    if (i < 0 || !('cards' in c)) return { error: 'error' in c ? c.error : [itemId] }
    return { kind: 'card', card: c.cards[i], title: (st.tasks ?? st.cards ?? [])[i]?.title ?? st.label, source: c.cards[i].source }
  }
  const sg = sn.groups?.find((g) => g.items.includes(itemId))
  if (!sg) return { error: [itemId] }
  const error: string[] = []
  const g = questGroup(sg, st.label, banks, error)
  const item = g?.items.find((it) => it.id === itemId)
  if (error.length || !item) return { error: error.length ? error : [itemId] }
  const content: Content = { testId: 'review', title: st.label, contentVersion: record.contentVersion, groups: [{ ...g, items: [item] } as typeof g] }
  return { kind: 'item', content, item, title: g.title, source: item.source }
}

/**
 * One Check (a draft holding the answer) or one rating (a level) as a new review record (D6). The flower is for a
 * Try again item fixed on its own, once per source record and item. The source record is never touched.
 */
export function buildReview(row: QueueRow, card: Exclude<ReviewCard, { error: string[] }>, input: Draft | Exclude<Level, 'skipped'>, reviews: ReviewRecord[], now: number): ReviewRecord {
  let outcome: Result, answer: string, key: string | undefined
  if (typeof input === 'string') (outcome = byOutcome[input]), (answer = input)
  else {
    const r = buildRecord(input, (card as Extract<ReviewCard, { kind: 'item' }>).content, now).groups[0].rows[0]
    outcome = byStatus[r.status]
    answer = r.given ?? ''
    key = r.answer
  }
  const rewardId = `flower:${row.source.attemptId}:${row.itemId}`
  const flower = row.group === 'try-again' && outcome === 'independent' && !reviews.some((v) => v.rewardId === rewardId)
  const { due } = schedule([...row.events, { itemId: row.itemId, at: now, attemptId: '', result: outcome }])
  return {
    schemaVersion: 1, reviewId: newId(), profileId: row.source.profileId, sourceAttemptId: row.source.attemptId,
    sourceStage: row.source.quest!.stage, questNo: row.source.quest!.questNo, itemId: row.itemId, kind: row.kind, group: row.group,
    previous: row.previous, answer, ...(key !== undefined && { key }), outcome, ...(typeof input === 'string' && { rater: 'parent' as const }),
    at: now, ...(due !== undefined && { nextDue: due }), ...(flower && { rewardId }),
  }
}

export const reviewKey = (profileId: string, reviewId: string) => `${profileId}:review:${reviewId}`

type SpeakTry = { itemId: string; completedAt: string; hintBeforeAttempt: boolean; assessment: { verdict: string; scope: string } }
/**
 * Speaking Coach cards (p6-history-parent-hub D4, PHASE-6 §7.3). Pure. `practise`: the card's latest counted result asks for
 * more (partial, retry, or a grown-up's With help / Needs practice) or its 1–3–7 day check is due (a verified answer
 * without the example, or a grown-up's On my own, counts as on its own for the schedule, never as a label). `check`: the
 * latest result is uncertain or a parent check with no grown-up level after it. A microphone problem, Skip or cancel adds
 * nothing to either list. `round`: what the Coach's "Review speaking" plays again (today-plan: partial, retry, uncertain).
 */
export function speakingReview(tries: SpeakTry[], marks: { itemId: string; at: number; outcome: Result }[], now: number) {
  const events = new Map<string, ItemEvent[]>()
  const last = new Map<string, { verdict: string; at: number }>()
  const add = (itemId: string, at: number, result: Result) => events.set(itemId, [...(events.get(itemId) ?? []), { itemId, at, attemptId: '', result }])
  for (const t of tries) {
    const v = t.assessment.verdict
    if (v === 'technical-error' || v === 'skipped') continue
    const at = Date.parse(t.completedAt)
    add(t.itemId, at, v === 'verified' && t.assessment.scope === 'answer' ? (t.hintBeforeAttempt ? 'help' : 'independent') : v === 'partial' || v === 'retry' ? 'help' : 'none')
    last.set(t.itemId, { verdict: v, at })
  }
  for (const m of marks) for (const id of m.itemId.split('+')) add(id, m.at, m.outcome)
  const practise: { itemId: string; due?: number }[] = []
  const check: { itemId: string; verdict: string }[] = []
  for (const [itemId, ev] of events) {
    const s = schedule(ev)
    const l = last.get(itemId)
    if (s.latest === 'help' || (s.due !== undefined && now >= s.due)) practise.push({ itemId, ...(s.due !== undefined && { due: s.due }) })
    else if (l && (l.verdict === 'uncertain' || l.verdict === 'parent-required') && !marks.some((m) => m.itemId.split('+').includes(itemId) && m.at >= l.at)) check.push({ itemId, verdict: l.verdict })
  }
  return { practise, check, round: [...practise.map((x) => x.itemId), ...check.filter((c) => c.verdict === 'uncertain').map((c) => c.itemId)] }
}
