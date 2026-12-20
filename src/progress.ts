// Practice progress, rebuilt from submitted practice records every time (design D1, D2). Nothing here is ever saved.
import type { AttemptRecord } from './attempts.ts'
import type { Lesson, Source } from './content/types.ts'
import type { Outcome } from './session.ts'

type Area = Lesson['area']
export interface Ratio { done: number; total: number }
export interface AreaProgress {
  /** Cards checked at least once or given a level, of all the area's cards. */
  seen: Ratio
  /** Closed cards right at the first Check of their first meeting, of closed cards ever checked. */
  firstTry: Ratio
  /** Closed cards fixed at least once before the answer showed. */
  corrected: number
  /** Spoken cards whose latest rating by this rater is On my own, of cards this rater rated own / help / practice. */
  ownSelf: Ratio
  ownParent: Ratio
  /** "Answer checked by AI" (Speaking Coach on): cards of the area the AI verified; apart from Parent and Self. */
  aiChecked?: number
}
export interface ProgressRow { cardId: string; lessonId: string; reason: Outcome; source?: Source }
export interface Progress {
  areas: Record<Area, AreaProgress>
  toPractise: ProgressRow[]
  notChecked: ProgressRow[]
  seeds: number
  seededAttempts: Set<string>
}

const PRACTISE: Outcome[] = ['answer-shown', 'practice', 'help', 'corrected']
const RATED: Outcome[] = ['own', 'help', 'practice']

// ponytail: recomputed on every open; a few hundred small records take a few ms. Cache by record count if it ever shows.
export function progressOf(records: AttemptRecord[], lessons: Lesson[], ai?: Set<string>): Progress {
  const cardHome = new Map(lessons.flatMap((l) => l.cards.map((c) => [c.id, { lesson: l, card: c }] as const)))
  const practice = records
    .filter((r) => r.mode === 'practice' && r.cards)
    .sort((a, b) => a.submittedAt - b.submittedAt || (a.attemptId < b.attemptId ? -1 : a.attemptId > b.attemptId ? 1 : 0))

  const seen = new Set<string>()
  const checked = new Map<string, boolean>() // first meeting with a Check → right first time?
  const corrected = new Set<string>()
  const rated = { self: new Map<string, Outcome>(), parent: new Map<string, Outcome>() }
  const latest = new Map<string, ProgressRow>()
  const area = new Map<string, Area>()
  const seededAttempts = new Set<string>()

  for (const r of practice) {
    if (r.cards!.some((c) => c.outcome !== 'skipped')) seededAttempts.add(r.attemptId)
    for (const c of r.cards!) {
      const home = cardHome.get(c.id)
      const lesson = home?.lesson ?? lessons.find((l) => l.id === r.lessonId)
      if (!lesson) continue // its lesson is gone: the record stays, the card is not counted
      area.set(c.id, lesson.area)
      // Seen only counts cards still in the catalogue, so it never goes past the area's total.
      if (home && (c.outcome !== 'skipped' || c.first !== undefined)) seen.add(c.id)
      if (c.kind === 'closed' && c.first !== undefined && !checked.has(c.id)) checked.set(c.id, c.outcome === 'first-try')
      if (c.outcome === 'corrected') corrected.add(c.id)
      if (c.rater && RATED.includes(c.outcome)) rated[c.rater].set(c.id, c.outcome)
      latest.delete(c.id) // re-insert so the lists run oldest → newest by the card's latest round
      latest.set(c.id, { cardId: c.id, lessonId: lesson.id, reason: c.outcome, ...(home && { source: home.card.source }) })
    }
  }

  const ratio = <T>(m: Map<string, T>, a: Area, ok: (v: T) => boolean): Ratio => {
    const mine = [...m].filter(([id]) => area.get(id) === a)
    return { done: mine.filter(([, v]) => ok(v)).length, total: mine.length }
  }
  const areaOf = (a: Area): AreaProgress => ({
    seen: { done: [...seen].filter((id) => area.get(id) === a).length, total: lessons.filter((l) => l.area === a).reduce((n, l) => n + l.cards.length, 0) },
    firstTry: ratio(checked, a, (ok) => ok),
    corrected: [...corrected].filter((id) => area.get(id) === a).length,
    ownSelf: ratio(rated.self, a, (o) => o === 'own'),
    ownParent: ratio(rated.parent, a, (o) => o === 'own'),
    ...(ai && { aiChecked: [...ai].filter((id) => cardHome.get(id)?.lesson.area === a).length }),
  })
  const rows = [...latest.values()]
  return {
    areas: { speaking: areaOf('speaking'), english: areaOf('english'), science: areaOf('science') },
    toPractise: rows.filter((x) => PRACTISE.includes(x.reason)),
    notChecked: rows.filter((x) => x.reason === 'skipped' || x.reason === 'not-assessed'),
    seeds: seededAttempts.size,
    seededAttempts,
  }
}

/** "P / 6 · Look, think and speak / B" */
export const sourceText = (s: Source) => [s.doc, s.where, s.question].filter(Boolean).join(' / ')
