import type { Content, Group, GroupType, Spot } from './types.ts'

const TYPES: GroupType[] = ['match', 'colour', 'spell', 'label']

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
  for (const t of TYPES) if (!c.groups.some((g) => g.type === t)) fail(c.testId, `missing game type "${t}"`)

  for (const g of c.groups) {
    unique(g.id, g.id)
    for (const src of [g.image.src, g.audio?.src]) if (src && !fileExists(src)) fail(g.id, `missing file ${src}`)
    for (const it of g.items) {
      unique(g.id, it.id)
      if (it.clip && !(it.clip.start >= 0 && it.clip.start < it.clip.end)) fail(it.id, 'clip start must be before end')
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

  switch (g.type) {
    case 'match': {
      g.people.forEach((p) => spot(g.id, p))
      spot(g.id, g.example.person)
      const ids = g.people.map((p) => p.id)
      for (const [name, person] of Object.entries(g.key)) {
        if (!g.names.includes(name)) errors.push(`key name "${name}" is not in names`)
        if (!ids.includes(person)) errors.push(`key person "${person}" does not exist`)
      }
      if (new Set(Object.values(g.key)).size !== Object.keys(g.key).length) errors.push('two names share one person')
      if (g.example.name in g.key || ids.includes(g.example.person.id)) errors.push('example must not be scored')
      keyed(Object.keys(g.key))
      break
    }
    case 'colour': {
      g.targets.forEach((t) => spot(g.id, t))
      spot(g.id, g.example.target)
      const ids = g.targets.map((t) => t.id)
      for (const [target, colour] of Object.entries(g.key)) {
        if (!ids.includes(target)) errors.push(`key target "${target}" does not exist`)
        if (!g.colours.includes(colour)) errors.push(`key colour "${colour}" is not in colours`)
      }
      if (ids.includes(g.example.target.id)) errors.push('example must not be scored')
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
    case 'spell': {
      const letters = g.tiles.map((t) => t.letter).sort().join('')
      if ([...g.key].sort().join('') !== letters) errors.push(`tiles cannot spell "${g.key}" exactly`)
      if (g.items.length !== 1) errors.push('a spell group scores exactly one item')
      break
    }
  }
  return errors
}
