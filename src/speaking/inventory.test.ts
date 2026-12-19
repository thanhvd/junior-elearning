import { describe, expect, it } from 'vitest'
import { lessons } from '../content/practice.ts'
import { questBlueprint } from '../quest.ts'
import type { Lesson, QuestBlueprint } from '../content/types.ts'
import { BASELINE, baselineDiff, InventoryError, speakingInventory } from './inventory.ts'

const items = speakingInventory(lessons, questBlueprint)
const count = (pred: (deck: string) => boolean) => items.filter((it) => pred(it.deck)).length
const PW = ['PW01', 'PW02', 'PW03', 'PW04', 'PW05', 'PW06', 'PW07', 'PW08', 'PW09', 'PW10', 'PW11', 'PW12']

describe('speaking inventory against PHASE-6 §4.1', () => {
  it('has 27 decks and 320 items, the baseline, with no difference', () => {
    expect(new Set(items.map((it) => it.deck)).size).toBe(27)
    expect(Object.keys(BASELINE)).toHaveLength(27)
    expect(Object.values(BASELINE).reduce((a, b) => a + b, 0)).toBe(320)
    expect(items).toHaveLength(320)
    expect(baselineDiff(items)).toEqual([])
  })

  it('counts 207 Look and Say cells by deck, 15 Science questions and 5 Play together cards', () => {
    expect(PW.map((d) => count((x) => x === d))).toEqual([19, 12, 7, 23, 30, 18, 18, 12, 18, 20, 15, 15])
    expect(count((d) => d.startsWith('PW'))).toBe(207)
    expect(count((d) => d.startsWith('PC'))).toBe(15)
    expect(items.filter((it) => it.deck === 'P4R').map((it) => it.itemId)).toEqual(['P4R-01', 'P4R-02', 'P4R-03', 'P4R-04', 'P4R-05'])
  })

  it('reports a deck that differs, and one missing on either side', () => {
    const without = items.filter((it) => it.itemId !== 'P4R-05')
    expect(baselineDiff(without)).toEqual([{ deck: 'P4R', baseline: 5, actual: 4 }])
    expect(baselineDiff([...items, { ...items[0], itemId: 'X-01', deck: 'X' }])).toEqual([{ deck: 'X', baseline: 0, actual: 1 }])
    expect(baselineDiff(items.filter((it) => it.deck !== 'P1'))).toEqual([{ deck: 'P1', baseline: 6, actual: 0 }])
  })

  it('gives every item a unique id, a source and a topic', () => {
    expect(new Set(items.map((it) => it.itemId)).size).toBe(items.length)
    for (const it of items) {
      expect(it.sourceRef).toMatch(/^[PS] \/ \S/)
      expect(it.topic).not.toBe('')
    }
    expect(items.find((it) => it.itemId === 'P4R-05')).toEqual({ itemId: 'P4R-05', deck: 'P4R', sourceRef: 'P / 4 · Ask and answer / 2', topic: 'Ask and Answer', inQuest: false })
  })

  it('marks the items the 9 Speaking cards of Garden Quest can pick', () => {
    const cards = questBlueprint.stages.find((s) => s.stage === 7)!.cards!
    expect(cards).toHaveLength(9)
    const inQuest = new Set(items.filter((it) => it.inQuest).map((it) => it.itemId))
    for (const part of cards.flatMap((c) => c.parts.flat())) expect(items.some((it) => it.itemId === part || it.deck === part)).toBe(true)
    expect(['P4R-01', 'P4R-02', 'P4R-03', 'P1-01', 'PC3-05', 'P5D-02'].every((id) => inQuest.has(id))).toBe(true)
    expect(['P4R-04', 'P4R-05', 'P5D-03', 'PW01-01', 'P4-01'].some((id) => inQuest.has(id))).toBe(false)
    expect(inQuest.size).toBe(6 + 11 + 20 + 4 + 8 + 7 + 3 + 5 + 2 + 15)
  })
})

describe('inventory errors carry a code and the item', () => {
  const deck = (id: string, cardIds: string[], where = 'x'): Lesson =>
    ({ id, area: 'speaking', topic: 't', title: id, instruction: '', cards: cardIds.map((c) => ({ id: c, kind: 'oral', source: { doc: 'P', where }, bank: [], prompt: '', example: '', criterion: '' })) })
  const bp = (parts: string[]): QuestBlueprint => ({ blueprintId: 'b', stages: [{ stage: 7, label: 'Speaking', cards: [{ id: 'c', title: 'c', parts: [parts] }] }] })
  const thrown = (f: () => unknown) => {
    try { f() } catch (e) { return e instanceof InventoryError ? [e.code, e.itemId] : e }
    return null
  }

  it('refuses a duplicate id', () => expect(thrown(() => speakingInventory([deck('A', ['A-01']), deck('B', ['A-01'])], bp([])))).toEqual(['duplicate-item', 'A-01']))
  it('refuses an item without a source', () => expect(thrown(() => speakingInventory([deck('A', ['A-01'], '')], bp([])))).toEqual(['missing-source', 'A-01']))
  it('refuses a quest part that is not an item or a deck', () => expect(thrown(() => speakingInventory([deck('A', ['A-01'])], bp(['A', 'B-02'])))).toEqual(['unknown-quest-part', 'B-02']))
  it('leaves English and Science spoken cards out', () => {
    const other = { ...deck('EV1', ['EV1-01']), area: 'english' as const }
    expect(speakingInventory([deck('A', ['A-01']), other], bp(['A'])).map((it) => it.itemId)).toEqual(['A-01'])
  })
})
