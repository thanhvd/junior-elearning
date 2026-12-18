// Pure scoring: answers + answer key in, right / wrong / blank out.
// No DOM, no time, no click order, no rewards.
import type { Content, Group, GroupAnswer, Item, MapAnswer, SpellAnswer } from './content/types.ts'

export type Status = 'correct' | 'wrong' | 'blank'

export function itemStatus(g: Group, item: Item, answer: GroupAnswer | undefined): Status {
  if (g.type === 'spell') {
    const tiles = (answer as SpellAnswer | undefined) ?? []
    if (tiles.length < g.key.length) return 'blank'
    const word = tiles.map((id) => g.tiles.find((t) => t.id === id)?.letter ?? '?').join('')
    return word === g.key ? 'correct' : 'wrong'
  }
  const given = (answer as MapAnswer | undefined)?.[item.ref!]
  if (given === undefined) return 'blank'
  return given === g.key[item.ref!] ? 'correct' : 'wrong'
}

/** One flag per item: does it have an answer? Answers that score no item (Dan, the lorry in the tree) don't count. */
export const answered = (g: Group, answer: GroupAnswer | undefined) => g.items.map((it) => itemStatus(g, it, answer) !== 'blank')

export interface Tally {
  correct: number
  total: number
}
export interface Score extends Tally {
  wrong: number
  blank: number
  subjects: Record<string, Tally>
  /** group id -> one status per item */
  groups: Record<string, Status[]>
}

export function score(content: Content, answers: Record<string, GroupAnswer>): Score {
  const s: Score = { correct: 0, wrong: 0, blank: 0, total: 0, subjects: {}, groups: {} }
  for (const g of content.groups) {
    const statuses = g.items.map((it) => itemStatus(g, it, answers[g.id]))
    const sub = (s.subjects[g.subject] ??= { correct: 0, total: 0 })
    for (const st of statuses) {
      s[st]++
      s.total++
      sub.total++
      if (st === 'correct') sub.correct++
    }
    s.groups[g.id] = statuses
  }
  return s
}
