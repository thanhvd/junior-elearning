// Speaking report numbers (p6-history-parent-hub D2, PHASE-6 §6.3, §7.3, inventory S3, S4, R05, R15). Pure: records in,
// rows and numbers out; no DOM, store or clock. Each source stays apart (AI, language only, grown-up, self, skipped,
// technical): never one score, never "independent". Pronunciation is never scored in this version.
import type { AttemptRecord } from '../../attempts.ts'
import { lessons } from '../../content/practice.ts'
import { questBlueprint } from '../../quest.ts'
import type { CardResult, Verdict } from '../game/coachController.ts'
import type { Level, ParentMark, SpeakDraft, SpeakRound, StoredAttempt } from '../speakingAdapter.ts'

/** The prototype's status names (badge, "AI: …"). */
export const STATUS_NAMES: Record<string, string> = { verified: 'Verified', partial: 'Keep practising', retry: 'Try again', uncertain: 'Needs a check', 'parent-required': 'Parent check', skipped: 'Skipped', technical: 'Audio issue' }

/** Round finished and the report's three boxes and line (§6.3, prototype counts()): each card's final result. */
export function summaryOf(results: CardResult[]) {
  const n = (...v: Verdict[]) => results.filter((r) => v.includes(r.verdict)).length
  const answer = results.filter((r) => r.scope === 'answer')
  return {
    verified: n('verified'),
    practise: n('partial', 'retry'),
    check: n('uncertain', 'parent-required'),
    skipped: n('skipped'),
    /** "AI-verified answers: {v} of {a} checked": cards the AI could conclude on the answer; a microphone problem never counts. */
    v: answer.filter((r) => r.verdict === 'verified').length,
    a: answer.filter((r) => ['verified', 'partial', 'retry'].includes(r.verdict)).length,
  }
}

export const LEVELS: [Level, string][] = [['own', 'On my own'], ['help', 'With help'], ['practice', 'Needs practice']]

/** One card's result in one round. */
export interface Row { id: string; title: string; roundId: string; at: number; result: CardResult }

const lessonTitle = (id?: string) => lessons.find((l) => l.id === id)?.title ?? 'Practice'
/** A spoken card's heading in a stage-7 or practice record: the stage heading, or the lesson's title (p6-coach-every-card D8). */
const headingOf = (r: AttemptRecord, i: number) => (r.mode === 'quest' ? questBlueprint.stages[6].cards?.[i]?.title ?? 'Speaking Challenge' : lessonTitle(r.lessonId))

/**
 * Every card result of Coach rounds (finished and open), Garden Quest stage 7 and Practice rounds spoken with the Coach in the
 * card (records with an AI result on a card), then the latest one per card (R15). A Mock Test Speaking part never keeps one.
 */
export function cardRows(rounds: SpeakRound[], drafts: SpeakDraft[], records: AttemptRecord[]): Row[] {
  const all: Row[] = [
    ...rounds.flatMap((r) => r.cards.map((c) => ({ id: c.id, title: c.title, roundId: r.attemptId, at: r.submittedAt, result: { ...c.ai, mode: c.mode, hintBeforeAttempt: c.hintBeforeAttempt, skipped: c.skipped } as CardResult }))),
    ...drafts.flatMap((d) => d.cards.filter((c) => d.results[c.id]).map((c) => ({ id: c.id, title: c.title, roundId: d.roundId, at: d.updatedAt, result: d.results[c.id] }))),
    ...records.filter((r) => r.mode === 'quest' || r.mode === 'practice').flatMap((r) => (r.cards ?? []).flatMap((c, i) => (c.ai ? [{ id: c.id, title: headingOf(r, i), roundId: r.attemptId, at: r.submittedAt, result: { ...c.ai, skipped: false } as CardResult }] : []))),
  ]
  const last = new Map<string, Row>()
  for (const r of all.sort((a, b) => a.at - b.at)) last.set(r.id, r) // the prototype's lastRecords(): first place, latest result
  return [...last.values()]
}

export type Kind = 'all' | 'ai' | 'language' | 'check' | 'together' | 'skipped'
export const KINDS: [Kind, string][] = [['all', 'All results'], ['ai', 'Checked by AI'], ['language', 'Language only'], ['check', 'Needs a check'], ['together', 'Speaking together'], ['skipped', 'Skipped']]
export const RANGES: [number, string][] = [[7, 'Last 7 days'], [30, 'Last 30 days'], [0, 'All time']]
export interface Filter { days: number; deck: string; kind: Kind }
const DAY = 86_400_000
const CHECKED = ['verified', 'partial', 'retry']

function kindOf(r: CardResult): Kind[] {
  const k: Kind[] = ['all']
  if (r.skipped) k.push('skipped')
  else if (r.mode === 'parent') k.push('together')
  if (r.scope === 'answer' && CHECKED.includes(r.verdict)) k.push('ai')
  if (r.scope === 'language-only') k.push('language')
  if (r.verdict === 'uncertain' || r.verdict === 'parent-required') k.push('check')
  return k
}

const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  return Math.round(s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2)
}

export interface Measures {
  attempted: number
  checkedByAi: number
  firstTry: { verified: number; of: number; unresolved: number }
  afterPractice: { verified: number; assisted: number }
  languageOnly: number
  needsCheck: number
  parent: { own: number; of: number }
  self: { own: number; of: number }
  tech: { issues: number; taps: number; medianMs: number | null; models: string[] }
  /** "Answer remembered" (§7.3): only when the policy turns it on (rememberedPolicy), else null. */
  remembered: number | null
}

/**
 * The report for one player (D2): rows in the filter, the three boxes' results and the §7.3 measures over the same cards.
 * `practice`: Practice Garden records (legacy grown-up and self ratings of spoken cards); `deckOf`: item id → deck id.
 */
export function selectSpeakingMetrics(i: {
  rows: Row[]
  attempts: StoredAttempt[]
  marks: ParentMark[]
  practice: AttemptRecord[]
  filter: Filter
  now: number
  deckOf: (itemId: string) => string | undefined
  remembered?: boolean
}) {
  const from = i.filter.days ? i.now - i.filter.days * DAY : -Infinity
  const rows = i.rows.filter((r) => r.at >= from && (i.filter.deck === 'all' || i.deckOf(r.id.split('+')[0]) === i.filter.deck) && kindOf(r.result).includes(i.filter.kind))
  const items = new Set(rows.flatMap((r) => r.id.split('+')))
  const tries = i.attempts.filter((a) => items.has(a.itemId) && Date.parse(a.completedAt) >= from)
  const byItem = new Map<string, StoredAttempt[]>()
  for (const a of tries) byItem.set(a.itemId, [...(byItem.get(a.itemId) ?? []), a])
  const marks = i.marks.filter((m) => m.at >= from && m.itemId.split('+').some((id) => items.has(id)))

  const attempted = new Set(marks.flatMap((m) => m.itemId.split('+'))) // a grown-up saw it done
  let checkedByAi = 0, languageOnly = 0, needsCheck = 0, remembered = 0
  const firstTry = { verified: 0, of: 0, unresolved: 0 }
  const afterPractice = { verified: 0, assisted: 0 }
  for (const [id, list] of byItem) {
    const done = list.filter((a) => a.assessment.verdict !== 'technical-error')
    if (!done.length) continue
    attempted.add(id)
    const final = done.at(-1)!.assessment
    if (final.scope === 'answer' && CHECKED.includes(final.verdict)) checkedByAi++
    if (final.verdict === 'verified' && final.scope === 'language-only') languageOnly++
    const markedAfter = marks.some((m) => m.itemId.split('+').includes(id) && m.at >= Date.parse(done.at(-1)!.completedAt))
    if ((final.verdict === 'uncertain' || final.verdict === 'parent-required') && !markedAfter) needsCheck++
    // First try: the first try with a result, before any example; a verdict on the answer counts, uncertain is unresolved.
    const first = done[0]
    if (!first.hintBeforeAttempt && first.assessment.scope === 'answer' && CHECKED.includes(first.assessment.verdict)) {
      firstTry.of++
      if (first.assessment.verdict === 'verified') firstTry.verified++
    } else if (!first.hintBeforeAttempt && first.assessment.verdict === 'uncertain') firstTry.unresolved++
    // After practice: verified on the answer after a partial or retry; with the example opened before, assisted by the app.
    const k = done.findIndex((a) => a.assessment.verdict === 'partial' || a.assessment.verdict === 'retry')
    const later = k < 0 ? undefined : done.slice(k + 1).find((a) => a.assessment.verdict === 'verified' && a.assessment.scope === 'answer')
    if (later) (afterPractice.verified++, later.hintBeforeAttempt && afterPractice.assisted++)
    // Remembered: verified on the answer, without the example, in two different rounds.
    if (new Set(done.filter((a) => a.assessment.verdict === 'verified' && a.assessment.scope === 'answer' && !a.hintBeforeAttempt).map((a) => a.roundId)).size >= 2) remembered++
  }

  // Grown-up and self ratings: the latest per card. The AI's verdicts are never among them.
  const rated = { parent: new Map<string, Level>(), self: new Map<string, Level>() }
  for (const r of i.practice.filter((x) => x.mode === 'practice' && x.submittedAt >= from).sort((a, b) => a.submittedAt - b.submittedAt))
    for (const c of r.cards ?? []) if (c.kind === 'oral' && c.rater && items.has(c.id) && ['own', 'help', 'practice'].includes(c.outcome)) rated[c.rater].set(c.id, c.outcome as Level)
  for (const m of [...marks].sort((a, b) => a.at - b.at)) rated.parent.set(m.itemId, m.level)
  const ratio = (m: Map<string, Level>) => ({ own: [...m.values()].filter((l) => l === 'own').length, of: m.size })

  const local = tries.filter((a) => a.mode === 'local-ai')
  return {
    rows,
    results: rows.map((r) => r.result),
    measures: {
      attempted: attempted.size, checkedByAi, firstTry, afterPractice, languageOnly, needsCheck,
      parent: ratio(rated.parent), self: ratio(rated.self),
      tech: {
        issues: local.filter((a) => a.assessment.verdict === 'technical-error').length,
        taps: local.length,
        medianMs: median(local.flatMap((a) => (typeof a.processingMs === 'number' ? [a.processingMs] : []))),
        models: [...new Set(local.flatMap((a) => (a.model ? [`${a.model.id} · ${a.model.backend}`] : [])))],
      },
      remembered: i.remembered ? remembered : null,
    } satisfies Measures,
  }
}

/** The table under "All speaking measures": name and value, in §7.3 order. */
export function measureRows(m: Measures): [string, string][] {
  return [
    ['Attempted speaking cards', String(m.attempted)],
    ['Checked by AI', String(m.checkedByAi)],
    ['Verified first try', m.firstTry.of ? `${m.firstTry.verified} of ${m.firstTry.of} checked · ${m.firstTry.unresolved} not resolved` : `Not assessed · ${m.firstTry.unresolved} not resolved`],
    ['Verified after practice', `${m.afterPractice.verified} · ${m.afterPractice.assisted} after the example`],
    ['Language only', String(m.languageOnly)],
    // §7.3: uncertain and Parent check cards a grown-up has not marked yet. The box above counts every one, as the prototype does.
    ['Needs a check, not marked yet', String(m.needsCheck)],
    ['Pronunciation', 'Not available in this version'],
    ['Parent observations', `Parent: ${m.parent.of ? `${m.parent.own} of ${m.parent.of} On my own` : 'Not assessed'} · Self: ${m.self.of ? `${m.self.own} of ${m.self.of} On my own` : 'Not assessed'}`],
    ['Tech reliability', `${m.tech.issues} audio issue${m.tech.issues === 1 ? '' : 's'} of ${m.tech.taps} tr${m.tech.taps === 1 ? 'y' : 'ies'}${m.tech.medianMs === null ? '' : ` · ${m.tech.medianMs} ms to check`}${m.tech.models.length ? ` · ${m.tech.models.join(', ')}` : ''}`],
    ...(m.remembered === null ? [] : [['Answer remembered', String(m.remembered)] as [string, string]]),
  ]
}
