// Pure scoring: answers + answer key in, right / wrong / blank out.
// No DOM, no time, no click order, no rewards.
import type { ChoiceItem, Content, Group, GroupAnswer, Item, MapAnswer, SpellAnswer, SpellGroup, SpellItem, WriteItem } from './content/types.ts'

export type Status = 'correct' | 'wrong' | 'blank'

const isLetter = (ch: string) => /\p{L}/u.test(ch)

/**
 * The text the placed tiles make. letters: tiles fill the letter boxes of the key in order,
 * non-letters ('-' in T-shirt) are fixed; stops at the first empty box. words: one space between tiles, none before . ? ! ,
 */
export function joinTiles(item: SpellItem, tileIds: string[], join: SpellGroup['join']): string {
  const texts = tileIds.map((id) => item.tiles.find((t) => t.id === id)?.text ?? '?')
  if (join === 'words') return texts.join(' ').replace(/ ([?.!,])/g, '$1')
  let out = ''
  let i = 0
  for (const ch of item.key) {
    if (!isLetter(ch)) out += ch
    else if (i < texts.length) out += texts[i++]
    else break
  }
  return out
}

/** 'b__ts' + 'oo' -> 'boots'. Missing letters stay '_'. */
export function fillMask(mask: string, letters: string): string {
  let i = 0
  return mask.replace(/_/g, () => letters[i++] ?? '_')
}

/** Pick many: the picked options in option order, joined by ' + ', so one set is always one string. '' when none. */
export const pickMany = (options: string[], picked: string[]) => options.filter((o) => picked.includes(o)).join(' + ')

/** One spell, choice or write answer as text, as the record shows it: the word the tiles make, the filled pattern, the option. */
export function answerText(g: Group, item: Item, answer: GroupAnswer | undefined): string {
  if (g.type === 'spell') return joinTiles(item as SpellItem, (answer as SpellAnswer | undefined)?.[item.id] ?? [], g.join)
  const v = (answer as MapAnswer | undefined)?.[item.id] ?? ''
  const mask = g.type === 'write' ? (item as WriteItem).mask : undefined
  return mask ? fillMask(mask, v) : v
}

export const blanks = (mask: string) => mask.split('_').length - 1

export function itemStatus(g: Group, item: Item, answer: GroupAnswer | undefined): Status {
  if (g.type === 'spell') {
    const it = item as SpellItem
    const tiles = (answer as SpellAnswer | undefined)?.[it.id] ?? []
    if (tiles.length < it.tiles.length) return 'blank'
    return joinTiles(it, tiles, g.join) === it.key ? 'correct' : 'wrong'
  }
  const map = (answer as MapAnswer | undefined) ?? {}
  if (g.type === 'choice') {
    const given = map[item.id]
    if (!given) return 'blank'
    return given === (item as ChoiceItem).key ? 'correct' : 'wrong'
  }
  if (g.type === 'write') {
    const { mask, key } = item as WriteItem
    const raw = map[item.id] ?? ''
    if (mask ? raw.length < blanks(mask) : raw.trim() === '') return 'blank'
    const word = mask ? fillMask(mask, raw) : raw.trim()
    return word.toLowerCase() === key.toLowerCase() ? 'correct' : 'wrong'
  }
  const given = map[item.ref!]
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
  /** section name -> tally, in the order of the paper */
  sections: Record<string, Tally>
  /** group id -> one status per item */
  groups: Record<string, Status[]>
}

export function score(content: Content, answers: Record<string, GroupAnswer>): Score {
  const s: Score = { correct: 0, wrong: 0, blank: 0, total: 0, sections: {}, groups: {} }
  for (const g of content.groups) {
    const statuses = g.items.map((it) => itemStatus(g, it, answers[g.id]))
    const sec = (s.sections[g.section] ??= { correct: 0, total: 0 })
    for (const st of statuses) {
      s[st]++
      s.total++
      sec.total++
      if (st === 'correct') sec.correct++
    }
    s.groups[g.id] = statuses
  }
  return s
}

/** Practice score of one English section out of 10, one decimal: 31/38 → "8.2". Never a combined score. */
export const practiceScore = (correct: number, total: number) => (Math.round((100 * correct) / total) / 10).toFixed(1)
