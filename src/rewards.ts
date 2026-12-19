// Garden Quest rewards (PHASE-4 §7.1, openspec change p4-garden-report D1). Pure and rebuilt from records every time:
// nothing here is ever saved, so a reload, a second tab or opening a result again can never add a seed.
import type { AttemptRecord } from './attempts.ts'
import type { ReviewRecord } from './evidence.ts'

export interface Garden {
  /** Seeds per stage 1–7. */
  beds: Record<number, number>
  seeds: number
  flowers: number
  /** One per quest whose 7 stages all have a seed. */
  stickers: { questId: string; questNo: number }[]
  /** attemptIds of stage records that gave a seed. */
  seeded: Set<string>
}

/** A seed for a finished stage with at least one answer or one card not Skipped (Not assessed counts as taking part). */
export function gardenOf(records: AttemptRecord[], reviews: ReviewRecord[]): Garden {
  const byStage = new Map<string, AttemptRecord>() // `${questId}:${stage}` → its first seeded record
  for (const r of records) {
    const q = r.quest
    if (r.mode !== 'quest' || !q) continue
    const tried = r.cards ? r.cards.some((c) => c.outcome !== 'skipped') : r.groups.some((g) => g.rows.some((row) => row.status !== 'blank'))
    const k = `${q.questId}:${q.stage}`
    if (tried && !byStage.has(k)) byStage.set(k, r)
  }
  const seededRecords = [...byStage.values()]
  const beds: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 }
  const perQuest = new Map<string, { questNo: number; n: number }>()
  for (const r of seededRecords) {
    const q = r.quest!
    beds[q.stage] = (beds[q.stage] ?? 0) + 1
    const p = perQuest.get(q.questId) ?? { questNo: q.questNo, n: 0 }
    perQuest.set(q.questId, { ...p, n: p.n + 1 })
  }
  return {
    beds,
    seeds: seededRecords.length,
    // Two tabs can save the same flower twice: count each reward id once.
    flowers: new Set(reviews.map((v) => v.rewardId).filter(Boolean)).size,
    stickers: [...perQuest].filter(([, p]) => p.n === 7).map(([questId, p]) => ({ questId, questNo: p.questNo })).sort((a, b) => a.questNo - b.questNo),
    seeded: new Set(seededRecords.map((r) => r.attemptId)),
  }
}
