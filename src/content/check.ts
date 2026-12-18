import type { Content, Group, GroupAnswer, SpellGroup, SpellItem, Spot } from './types.ts'
import { blanks, joinTiles } from '../scoring.ts'

/** Every file a content set uses: group pictures, item pictures, audio, sound check. */
export function contentFiles(c: Content): string[] {
  const files = c.groups.flatMap((g) => [g.image?.src, g.audio?.src, ...g.items.map((it) => (it as { image?: string }).image)])
  return [...files, c.soundCheck].filter((f): f is string => !!f)
}

/** Returns one message per problem; empty means the content can ship. */
export function checkContent(c: Content, fileExists: (src: string) => boolean): string[] {
  const errors: string[] = []
  const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`)
  const seen = new Set<string>()
  const unique = (where: string, id: string) => {
    if (seen.has(id)) fail(where, `duplicate id "${id}"`)
    seen.add(id)
  }
  const spot = (where: string, s: Spot) => {
    unique(where, s.id)
    for (const pt of [s.at, s.tag ?? s.at])
      if (!pt.every((v) => v >= 0 && v <= 1)) fail(where, `"${s.id}" is outside the picture (${pt})`)
  }

  if (!c.contentVersion) fail(c.testId, 'missing contentVersion')
  if (c.soundCheck && !fileExists(c.soundCheck)) fail(c.testId, `missing file ${c.soundCheck}`)

  for (const g of c.groups) {
    unique(g.id, g.id)
    for (const src of [g.image?.src, g.audio?.src]) if (src && !fileExists(src)) fail(g.id, `missing file ${src}`)
    for (const it of g.items) {
      unique(g.id, it.id)
      if (it.clip && !(it.clip.start >= 0 && it.clip.start < it.clip.end)) fail(it.id, 'clip start must be before end')
      const img = (it as { image?: string }).image
      if (img && !fileExists(img)) fail(it.id, `missing file ${img}`)
    }
    for (const msg of checkKey(g, spot)) fail(g.id, msg)
  }
  return errors
}

function checkKey(g: Group, spot: (where: string, s: Spot) => void): string[] {
  const errors: string[] = []
  const refs = g.items.map((i) => i.ref)
  const keyed = (keys: string[]) => {
    for (const k of keys) {
      const n = refs.filter((r) => r === k).length
      if (n !== 1) errors.push(`key "${k}" must be scored by exactly one item (found ${n})`)
    }
    for (const r of refs) if (r === undefined || !keys.includes(r)) errors.push(`item ref "${r}" has no key`)
  }
  if ((g.type === 'match' || g.type === 'colour' || g.type === 'label') && !g.image) errors.push('missing picture')

  switch (g.type) {
    case 'match': {
      g.people.forEach((p) => spot(g.id, p))
      if (g.example.person) spot(g.id, g.example.person)
      const ids = g.people.map((p) => p.id)
      for (const [name, person] of Object.entries(g.key)) {
        if (!g.names.includes(name)) errors.push(`key name "${name}" is not in names`)
        if (!ids.includes(person)) errors.push(`key person "${person}" does not exist`)
      }
      if (new Set(Object.values(g.key)).size !== Object.keys(g.key).length) errors.push('two names share one person')
      if (g.example.name in g.key || (g.example.person && ids.includes(g.example.person.id))) errors.push('example must not be scored')
      keyed(Object.keys(g.key))
      break
    }
    case 'colour': {
      g.targets.forEach((t) => spot(g.id, t))
      if (g.example.target) spot(g.id, g.example.target)
      const ids = g.targets.map((t) => t.id)
      for (const [target, colour] of Object.entries(g.key)) {
        if (!ids.includes(target)) errors.push(`key target "${target}" does not exist`)
        if (!g.colours.includes(colour)) errors.push(`key colour "${colour}" is not in colours`)
      }
      if (g.example.target && ids.includes(g.example.target.id)) errors.push('example must not be scored')
      keyed(Object.keys(g.key))
      break
    }
    case 'label': {
      g.slots.forEach((s) => spot(g.id, s))
      const labels = g.labels.map((l) => l.id)
      for (const [slot, label] of Object.entries(g.key)) {
        if (!g.slots.some((s) => s.id === slot)) errors.push(`key slot "${slot}" does not exist`)
        if (!labels.includes(label)) errors.push(`key label "${label}" does not exist`)
      }
      keyed(Object.keys(g.key))
      break
    }
    case 'choice': {
      for (const it of g.items) {
        const opts = it.options ?? g.options ?? []
        if (opts.length < 2 || new Set(opts).size !== opts.length) errors.push(`${it.id}: needs two or more different options`)
        if (!opts.includes(it.key)) errors.push(`${it.id}: key "${it.key}" is not an option`)
      }
      const keys = g.items.map((it) => it.key)
      if (g.unique) for (const k of new Set(keys)) if (keys.filter((x) => x === k).length > 1) errors.push(`two items share the key "${k}"`)
      break
    }
    case 'write': {
      for (const it of g.items) {
        if (!it.key) errors.push(`${it.id}: missing key`)
        else if (it.mask !== undefined) {
          const fits = it.mask.length === it.key.length && blanks(it.mask) > 0 && [...it.mask].every((ch, i) => ch === '_' || ch === it.key[i])
          if (!fits) errors.push(`${it.id}: mask "${it.mask}" does not fit key "${it.key}"`)
        } else if (g.bank && !g.bank.includes(it.key)) errors.push(`${it.id}: key "${it.key}" is not in the word bank`)
      }
      break
    }
    case 'spell': {
      for (const it of g.items) {
        if (new Set(it.tiles.map((t) => t.id)).size !== it.tiles.length) errors.push(`${it.id}: duplicate tile id`)
        if (it.tiles.length > 7) errors.push(`${it.id}: too many tiles`)
        else if (!spellOrder(it, g.join)) errors.push(`${it.id}: tiles cannot make "${it.key}" exactly`)
      }
      break
    }
  }
  return errors
}

/** A tile order that makes the item's key, or null when none does. Every tile must be used. */
export function spellOrder(item: SpellItem, join: SpellGroup['join'], order: string[] = []): string[] | null {
  const text = joinTiles(item, order, join)
  if (!item.key.startsWith(text)) return null
  if (order.length === item.tiles.length) return text === item.key ? order : null
  for (const t of item.tiles) {
    if (order.includes(t.id)) continue
    const found = spellOrder(item, join, [...order, t.id])
    if (found) return found
  }
  return null
}

/** The fully correct answers, built from the key. For tests and dev tools. */
export function keyAnswers(c: Content): Record<string, GroupAnswer> {
  const out: Record<string, GroupAnswer> = {}
  for (const g of c.groups) {
    if (g.type === 'match' || g.type === 'colour' || g.type === 'label') out[g.id] = { ...g.key }
    else if (g.type === 'choice') out[g.id] = Object.fromEntries(g.items.map((it) => [it.id, it.key]))
    else if (g.type === 'write')
      out[g.id] = Object.fromEntries(g.items.map((it) => [it.id, it.mask ? [...it.key].filter((_, i) => it.mask![i] === '_').join('') : it.key]))
    else out[g.id] = Object.fromEntries(g.items.map((it) => [it.id, spellOrder(it, g.join)!]))
  }
  return out
}
