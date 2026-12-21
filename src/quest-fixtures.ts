// Quest stage records for unit tests (rewards, report), made through the same path as Finish stage.
import { buildRecord, type AttemptRecord } from './attempts.ts'
import { keyAnswers } from './content/check.ts'
import { oralExams } from './content/packContent.ts'
import type { Content, LabelGroup, QuestRound } from './content/types.ts'
import { newQuest, questStage, type QuestDraft } from './quest.ts'
import { applyAction, createDraft, type Level, type OralLog } from './session.ts'

export const quest = (seed = 5, prev?: QuestDraft, records: AttemptRecord[] = []) => newQuest('p1', records, seed, 0, prev) as QuestDraft
export const q1 = quest()

/** Science with the 4 plant labels only (box 1 wrong). */
export function science(q: QuestDraft, at = 10): AttemptRecord {
  const c = questStage(q, 5) as Content
  const g = c.groups.find((x) => x.type === 'label') as LabelGroup
  let d = createDraft('p1', c, at)
  for (const [box, word] of [['box-1', 'leaf'], ['box-2', 'leaf'], ['box-3', 'stem'], ['box-4', 'roots']])
    d = applyAction(d, { type: 'set', groupId: g.id, key: box, value: word }, c, at)
  return buildRecord(d, c, at)
}
/** Stage 1–5 with the key (or blank), stage 6–7 with the given levels on the first cards (the rest skipped). */
export function stage(q: QuestDraft, k: number, opts: { blank?: boolean; levels?: Exclude<Level, 'skipped'>[]; at?: number } = {}): AttemptRecord {
  const at = opts.at ?? 10
  const c = questStage(q, k) as Content | QuestRound
  const d = createDraft('p1', c, at)
  if ('cards' in c) {
    const log: Record<string, OralLog> = Object.fromEntries((opts.levels ?? ['own']).map((l, i) => [c.cards[i].id, { level: l, rater: 'parent' }]))
    return buildRecord({ ...d, practice: { ...d.practice!, log } }, c, at)
  }
  return buildRecord(opts.blank ? d : { ...d, answers: keyAnswers(c) }, c, at)
}

/** A Mock Test 3 Speaking part (mt37-pack3 6.3) made through Finish speaking: the given levels on the first cards, the rest skipped. */
export function oralRecord(at = 10, levels: Exclude<Level, 'skipped'>[] = ['practice', 'practice', 'practice']): AttemptRecord {
  const o = oralExams.find((x) => x.testId === 'mock-test-3-oral')!
  const d = createDraft('p1', o, at)
  const log: Record<string, OralLog> = Object.fromEntries(levels.map((l, i) => [o.cards[i].id, { level: l, rater: 'parent' }]))
  return buildRecord({ ...d, practice: { ...d.practice!, log } }, o, at)
}
