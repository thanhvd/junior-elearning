// Parent Report for Garden Quest (PHASE-4 §7.2, openspec change p4-garden-report D2). Pure: quest records + review
// records + now in. Tried / Mastered / To review come from the same items and schedule as My review list, so they match.
import type { AttemptRecord } from './attempts.ts'
import type { ReviewRecord } from './evidence.ts'
import { schedule } from './evidence.ts'
import { questBanks, questBlueprint, questGroup, questPool, stageLabel } from './quest.ts'
import { questItems, reviewQueue } from './review.ts'
import type { Tally } from './scoring.ts'

export interface ReportRow {
  questNo: number
  attemptId: string
  submittedAt: number
  /** Stages 1–5. */
  score?: Tally
  /** Stages 6–7, only when at least one card was rated own / help / practice: never a division by 0. */
  ownRatio?: { own: number; rated: number }
  notAssessed?: number
  skipped?: number
  /** Science from the second quest on: the same 30 questions again. */
  review: boolean
}
export interface StageReport { stage: number; label: string; rows: ReportRow[]; tried: number; mastered: number; toReview: number }
export interface QuestReport {
  stages: StageReport[]
  /** Game types with at least one real answer or one rated card, of TYPES. */
  types: string[]
  asked: number
  pool: number
  empty: boolean
}

/** The 6 scored group types + rated cards. */
export const TYPES = ['match', 'colour', 'choice', 'spell', 'write', 'label', 'rated'] as const
const RATED = ['own', 'help', 'practice']
const poolIds = new Set(questPool())

// ponytail: rebuilt on every open of the Report; a few hundred records take a few ms. Cache by record + review count if it shows.
export function questReport(records: AttemptRecord[], reviews: ReviewRecord[], now: number): QuestReport {
  const quest = records.filter((r) => r.mode === 'quest' && r.quest)
  const items = questItems(quest, reviews)
  const queue = reviewQueue(quest, reviews, now)
  const due = [...queue['try-again'], ...queue['memory-check']]

  const types = new Set<string>()
  for (const r of quest) {
    if (r.cards) {
      if (r.cards.some((c) => c.outcome !== 'skipped')) types.add('rated')
      continue
    }
    for (const g of r.groups) {
      const sg = r.quest!.snapshot.groups?.find((x) => x.id === g.id)
      if (sg && g.rows.some((row) => row.status !== 'blank')) types.add(questGroup(sg, '', questBanks)?.type ?? '')
    }
  }

  const asked = new Set<string>()
  const counts = new Map<number, { tried: number; mastered: number }>()
  for (const [id, it] of items) {
    const s = schedule(it.events)
    if (s.latest === null) continue // only blank, Skipped or Not assessed: not tried
    id.split('+').forEach((x) => poolIds.has(x) && asked.add(x))
    const k = it.source.quest!.stage
    const c = counts.get(k) ?? { tried: 0, mastered: 0 }
    counts.set(k, { tried: c.tried + 1, mastered: c.mastered + (s.mastered ? 1 : 0) })
  }

  const stages = questBlueprint.stages.map(({ stage }): StageReport => {
    const rows = quest
      .filter((r) => r.quest!.stage === stage)
      .sort((a, b) => b.quest!.questNo - a.quest!.questNo || b.submittedAt - a.submittedAt)
      .slice(0, 4)
      .map((r): ReportRow => {
        const base = { questNo: r.quest!.questNo, attemptId: r.attemptId, submittedAt: r.submittedAt, review: stage === 5 && r.quest!.questNo > 1 }
        if (!r.cards) return { ...base, score: { correct: r.score.correct, total: r.score.total } }
        const n = (f: (o: string) => boolean) => r.cards!.filter((c) => f(c.outcome)).length
        const rated = n((o) => RATED.includes(o))
        return { ...base, ...(rated > 0 && { ownRatio: { own: n((o) => o === 'own'), rated } }), notAssessed: n((o) => o === 'not-assessed'), skipped: n((o) => o === 'skipped') }
      })
    return { stage, label: stageLabel(stage), rows, ...(counts.get(stage) ?? { tried: 0, mastered: 0 }), toReview: due.filter((x) => x.source.quest!.stage === stage).length }
  })
  return { stages, types: TYPES.filter((t) => types.has(t)), asked: asked.size, pool: poolIds.size, empty: quest.length === 0 }
}
