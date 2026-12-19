// Phase 6 speaking inventory (p6-inventory-compat D2): every item of the 27 Speaking decks of Practice Garden, built from
// the catalogue (no DOM, no prototype read at run time), with its source and whether Garden Quest stage 7 can pick it,
// compared with the baseline of PHASE-6 §4.1.
import type { Lesson, QuestBlueprint } from '../content/types.ts'
import { sourceText } from '../progress.ts'

export interface SpeakingItem {
  itemId: string
  deck: string
  /** "P / 4 · Ask and answer / 2": document, place and question, as Practice progress shows it. */
  sourceRef: string
  topic: string
  /** A Speaking card of Garden Quest stage 7 points at this item or at its whole deck. */
  inQuest: boolean
}

/**
 * PHASE-6 §4.1: cards per deck, counted in the `decks` array of PHASE-3.html (27 decks, 320 cards; P2C/P2N/P2T, P4/P4R,
 * P5B/P5M split as in that array). Copied here so the check runs without `docs/`.
 */
export const BASELINE: Readonly<Record<string, number>> = {
  P1: 6, P2C: 11, P2N: 20, P2T: 4,
  PW01: 19, PW02: 12, PW03: 7, PW04: 23, PW05: 30, PW06: 18, PW07: 18, PW08: 12, PW09: 18, PW10: 20, PW11: 15, PW12: 15,
  P3: 7, P4: 17, P4R: 5, P5B: 4, P5M: 8, P5W: 7, P5D: 4, P6: 5, PC1: 5, PC2: 5, PC3: 5,
}

export class InventoryError extends Error {
  constructor(readonly code: 'duplicate-item' | 'missing-source' | 'unknown-quest-part', readonly itemId: string) {
    super(`${code}: ${itemId}`)
  }
}

/** The Speaking items of the catalogue, in catalogue order. Throws an InventoryError on a duplicate id, an item without a source, or a quest part that is not here. */
export function speakingInventory(lessons: Lesson[], blueprint: QuestBlueprint): SpeakingItem[] {
  const decks = lessons.filter((l) => l.area === 'speaking')
  const parts = new Set((blueprint.stages.find((s) => s.stage === 7)?.cards ?? []).flatMap((c) => c.parts.flat()))
  const seen = new Set<string>()
  const items = decks.flatMap((l) => l.cards.map((c): SpeakingItem => {
    if (seen.has(c.id)) throw new InventoryError('duplicate-item', c.id)
    seen.add(c.id)
    const sourceRef = c.source?.where ? sourceText(c.source) : ''
    if (!sourceRef) throw new InventoryError('missing-source', c.id)
    return { itemId: c.id, deck: l.id, sourceRef, topic: l.topic, inQuest: parts.has(c.id) || parts.has(l.id) }
  }))
  for (const p of parts) if (!seen.has(p) && !decks.some((l) => l.id === p)) throw new InventoryError('unknown-quest-part', p)
  return items
}

export interface DeckDiff { deck: string; baseline: number; actual: number }

/** Decks whose count differs from the §4.1 baseline (a deck missing on either side counts as 0). Empty = same 27 decks, same 320 items. */
export function baselineDiff(items: SpeakingItem[], baseline: Readonly<Record<string, number>> = BASELINE): DeckDiff[] {
  const actual: Record<string, number> = {}
  for (const it of items) actual[it.deck] = (actual[it.deck] ?? 0) + 1
  return [...new Set([...Object.keys(baseline), ...Object.keys(actual)])]
    .map((deck) => ({ deck, baseline: baseline[deck] ?? 0, actual: actual[deck] ?? 0 }))
    .filter((d) => d.baseline !== d.actual)
}
