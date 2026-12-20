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
  /** Speaking Coach stickers by name ("Brave Speaker", "Science Speaker", "Picture Detective"). */
  speaking: string[]
}

/** What the Speaking stickers are rebuilt from: finished Coach rounds and saved tries (p6-history-parent-hub D5). */
export interface SpeakingRecords {
  rounds: { attemptId: string; source: { kind: string; game?: string }; cards: { skipped: boolean }[] }[]
  tries: { itemId: string; assessment: { verdict: string } }[]
}

/**
 * Speaking stickers (PHASE-6 §3.6): rebuilt every time, never saved, so a retry, Next twice, a second tab or a restored copy
 * never adds one. A round counts once by its id, only with a card really spoken. Never a seed, flower or score.
 */
export function speakingStickers(s?: SpeakingRecords): string[] {
  if (!s) return []
  const done = new Map(s.rounds.filter((r) => r.cards.some((c) => !c.skipped)).map((r) => [r.attemptId, r]))
  const decks = new Set(s.tries.filter((t) => t.assessment.verdict !== 'technical-error').map((t) => t.itemId.split('-')[0]))
  return [
    done.size >= 3 && 'Brave Speaker',
    ['PC1', 'PC2', 'PC3'].every((d) => decks.has(d)) && 'Science Speaker',
    [...done.values()].some((r) => r.source.kind === 'game' && r.source.game === 'picture') && 'Picture Detective',
  ].filter((x): x is string => !!x)
}

/** A seed for a finished stage with at least one answer or one card not Skipped (Not assessed counts as taking part). */
export function gardenOf(records: AttemptRecord[], reviews: ReviewRecord[], speaking?: SpeakingRecords): Garden {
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
    speaking: speakingStickers(speaking),
  }
}
