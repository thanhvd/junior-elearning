// The Today block (PHASE-5 §4, openspec change p5-today-parent-hub D2). Pure: one player's drafts, records, review
// records and now in; the one next thing, every round in progress and a short plan out. Nothing here is ever saved.
import type { AttemptRecord } from './attempts.ts'
import { lessonRounds } from './content/practice.ts'
import type { Lesson, PracticeRound } from './content/types.ts'
import type { ReviewRecord } from './evidence.ts'
import { progressOf } from './progress.ts'
import { stageLabel } from './quest.ts'
import { reviewQueue, type QueueRow } from './review.ts'
import type { Draft } from './session.ts'

export interface Step {
  kind: 'test' | 'continue' | 'review' | 'round' | 'speak' | 'speak-review'
  testId?: string
  /** A Speaking Coach round in progress ('speak'). */
  roundId?: string
  review?: { group: QueueRow['group']; itemId: string }
  label: string
  reason: string
  minutesLeft?: number
}
export interface Today {
  primary: Step | null
  /** Every round in progress, newest first. */
  open: Step[]
  plan: Step[]
  doneToday: boolean
}
export interface TodayInput {
  drafts: Draft[]
  records: AttemptRecord[]
  reviews: ReviewRecord[]
  lessons: Lesson[]
  /** Name and progress of a round in progress ("Mock Test 2", "3/43 answered"). */
  describe: (d: Draft) => { title: string; progress: string }
  now: number
  /** "With a grown-up": spoken and rated cards may join the plan. */
  together: boolean
  /**
   * The Speaking Coach, only when it may listen for this player (flag, consent, browser, model; p6-coach-ui-games 7.2, A3):
   * its rounds in progress ("Continue speaking") and how many cards ask for more practice ("Review speaking"). Absent → no AI step.
   */
  speaking?: { open: { roundId: string; title: string; n: number; of: number; updatedAt: number }[]; review: number } | null
}

const startOfDay = (now: number) => new Date(now).setHours(0, 0, 0, 0)
const reviewStep = (row: QueueRow, reason: string): Step => ({
  kind: 'review',
  review: { group: row.group, itemId: row.itemId },
  label: `Garden Quest ${row.source.quest!.questNo} · ${stageLabel(row.source.quest!.stage)}`,
  reason,
})

// ponytail: rebuilt on every render of the Garden (reviewQueue + progressOf over a few hundred records, a few ms). Cache by record count if it ever shows.
export function todayOf(input: TodayInput): Today {
  // Word Garden rounds (mode 'words', drafts words-…) stay out of Today: no Continue step, no plan, no "done today" (word-garden-science).
  const i = { ...input, drafts: input.drafts.filter((d) => !d.testId.startsWith('words-')), records: input.records.filter((r) => r.mode !== 'words') }
  const rounds = i.drafts.map((d): [number, Step] => {
    const { title, progress } = i.describe(d)
    if (d.deadlineAt === undefined || d.deadlineAt <= i.now) return [d.updatedAt, { kind: 'continue', testId: d.testId, label: title, reason: progress }]
    const minutesLeft = Math.ceil((d.deadlineAt - i.now) / 60_000)
    return [d.updatedAt, { kind: 'test', testId: d.testId, label: title, reason: `${minutesLeft} min left`, minutesLeft }]
  })
  const speaking = (i.speaking?.open ?? []).map((r): [number, Step] => [r.updatedAt, { kind: 'speak', testId: `speak-${r.roundId}`, roundId: r.roundId, label: r.title, reason: `Card ${r.n} of ${r.of}` }])
  const open = [...rounds, ...speaking].sort((a, b) => b[0] - a[0]).map(([, s]) => s)
  const { plan, doneToday } = planOf(i)
  const review = i.speaking?.review ?? 0
  if (review) plan.push({ kind: 'speak-review', testId: 'speak-review', label: 'Review speaking', reason: `${review} card${review === 1 ? '' : 's'} to practise` })
  return { primary: open.find((s) => s.kind === 'test') ?? open[0] ?? plan[0] ?? null, open, plan, doneToday }
}

function planOf({ drafts, records, reviews, lessons, now, together }: TodayInput): { plan: Step[]; doneToday: boolean } {
  const rounds = lessons.flatMap(lessonRounds)
  const title = (r: PracticeRound) => r.title + (lessonRounds(lessons.find((l) => l.id === r.lessonId)!).length > 1 ? ` · Round ${r.round}` : '')
  const roundStep = (r: PracticeRound, reason: string): Step => ({ kind: 'round', testId: r.testId, label: title(r), reason })

  if (!records.length && !reviews.length && !drafts.length) {
    const first = rounds.find((r) => r.testId === (together ? 'practice-P1-r1' : 'practice-E5-r1'))
    return { plan: first ? [roundStep(first, 'New round')] : [], doneToday: false }
  }
  const q = reviewQueue(records, reviews, now)
  const today = startOfDay(now)
  const doneToday =
    !q['try-again'].length && !q['memory-check'].length && (records.some((r) => r.submittedAt >= today) || reviews.some((v) => v.at >= today))
  if (doneToday) return { plan: [], doneToday }

  // "On my own" leaves out spoken cards and rated cards: they need a grown-up to listen (PHASE-5 §4.2).
  const ok = (row: QueueRow) => together || row.kind !== 'card'
  const fits = (r: PracticeRound) => together || r.cards.every((c) => c.kind !== 'oral')
  const used = new Set<string>()
  const take = <T>(list: T[], key: (x: T) => string, n: number) => {
    const out: T[] = []
    for (const x of list) if (out.length < n && !used.has(key(x))) used.add(key(x)), out.push(x)
    return out
  }

  const tryAgain = q['try-again'].filter(ok).sort((a, b) => a.latestAt - b.latestAt || a.order - b.order)
  const fix = take(tryAgain, (r) => r.itemId, 2).map((r) => reviewStep(r, `Try again · ${r.reason}`))
  const practise = progressOf(records, lessons)
    .toPractise.map((x) => rounds.find((r) => r.lessonId === x.lessonId && r.cards.some((c) => c.id === x.cardId)))
    .filter((r): r is PracticeRound => !!r && fits(r))
  fix.push(...take(practise, (r) => r.testId, 2 - fix.length).map((r) => roundStep(r, 'Cards to practise')))

  const area = lessons.find((l) => l.id === rounds.find((r) => r.testId === fix[0]?.testId)?.lessonId)?.area ?? 'english'
  const met = new Set([...records.map((r) => r.testId), ...drafts.map((d) => d.testId)])
  const areaOf = (r: PracticeRound) => lessons.find((l) => l.id === r.lessonId)!.area
  const unseen = rounds.filter((r) => !met.has(r.testId) && fits(r)).sort((a, b) => Number(areaOf(b) === area) - Number(areaOf(a) === area))
  const fresh = take(unseen, (r) => r.testId, 1).map((r) => roundStep(r, 'New round'))
  const due = q['memory-check'].filter(ok)
  const check = take(due, (r) => r.itemId, 1).map((r) => reviewStep(r, 'Memory check'))

  const speak: Step[] = []
  if (together) {
    const card = take(q['finish-later'].filter((r) => r.kind === 'card'), (r) => r.itemId, 1)
    if (card.length) speak.push(reviewStep(card[0], `With a grown-up · ${card[0].reason}`))
    else speak.push(...take(unseen.filter((r) => areaOf(r) === 'speaking'), (r) => r.testId, 1).map((r) => roundStep(r, 'With a grown-up · Speaking')))
  }
  // A missing part is made up with new rounds, then with other cards that are due. The spoken step stays last.
  let missing = 4 - fix.length - fresh.length - check.length + (together ? 1 - speak.length : 0)
  const more = take(unseen, (r) => r.testId, missing).map((r) => roundStep(r, 'New round'))
  missing -= more.length
  const moreDue = take(due, (r) => r.itemId, missing).map((r) => reviewStep(r, 'Memory check'))
  return { plan: [...fix, ...fresh, ...more, ...check, ...moreDue, ...speak], doneToday }
}
