import type { Content, Group, GroupAnswer, Item, MapAnswer, SpellAnswer, Lesson, OralCard, OralExam, PracticeRound, QuestBanks, QuestBlueprint, SpellGroup, SpellItem, Spot } from './types.ts'
import { blanks, joinTiles, pickMany } from '../scoring.ts'
import type { Concept, RubricCriteria } from '../speaking/contracts.ts'
import type { BuiltRubric, Overlay } from '../speaking/assessment/rubrics.ts'
import { norm } from '../speaking/assessment/normalize.ts'

/** Every file a content set uses: group pictures, item pictures, audio, sound check, and the pictures of a practice round's speaking cards. */
export function contentFiles(c: Content | PracticeRound): string[] {
  const files = c.groups.flatMap((g) => [g.image?.src, g.audio?.src, ...g.items.map((it) => (it as { image?: string }).image), ...Object.values((g as { pictures?: Record<string, string> }).pictures ?? {})])
  const oral = 'cards' in c ? c.cards.flatMap((card) => (card.kind === 'oral' ? [card.image ?? []].flat() : [])) : []
  return [...files, ...oral, c.soundCheck].filter((f): f is string => !!f)
}

/**
 * Practice Garden checks on top of checkContent for every round (design D8): one id per card in the whole catalogue,
 * hint and explanation on closed cards, example and criterion on speaking cards, pictures that show a bank word only on
 * cards that say that word, printed examples never used as cards, and every bank entry used by some card.
 */
export function checkPractice(
  lessons: Lesson[], rounds: PracticeRound[], fileExists: (src: string) => boolean,
  bank: { ids: string[]; pictureWords: Record<string, string[]> },
): string[] {
  const errors = rounds.flatMap((r) => checkContent(r, fileExists))
  const seen = new Set<string>()
  const used = new Set<string>()
  const known = new Set(bank.ids)
  const says = (text: string, w: string) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(text)
  for (const l of lessons) {
    const printed = l.cards.flatMap((c) => (c.kind === 'closed' && c.group.example ? c.group.example.split(' · ').map((e) => e.split(' → ')[0]) : []))
    for (const c of l.cards) {
      if (seen.has(c.id)) errors.push(`${c.id}: duplicate card id`)
      seen.add(c.id)
      for (const b of c.bank) if (known.has(b)) used.add(b); else errors.push(`${c.id}: unknown bank entry "${b}"`)
      if (c.kind === 'closed') {
        if (!c.hint.trim()) errors.push(`${c.id}: missing hint`)
        if (!c.explain.trim()) errors.push(`${c.id}: missing explanation`)
        if (c.group.items.length !== 1 || c.group.items[0].id !== c.id || c.group.id !== `g:${c.id}`) errors.push(`${c.id}: a closed card is one group with one item`)
        const prompt = (c.group.items[0] as { prompt?: string }).prompt
        if (prompt && printed.includes(prompt)) errors.push(`${c.id}: the printed example must not be a card`)
        continue
      }
      if (!c.example.trim()) errors.push(`${c.id}: missing example`)
      if (!c.criterion.trim()) errors.push(`${c.id}: missing criterion`)
      for (const src of [c.image ?? []].flat()) {
        if (!fileExists(src)) errors.push(`${c.id}: missing file ${src}`)
        const ws = bank.pictureWords[src]
        if (ws && !ws.some((w) => says(`${c.prompt} ${c.example}`, w))) errors.push(`${c.id}: the picture shows "${ws.join(' / ')}" but the card does not say it`)
      }
    }
  }
  for (const id of bank.ids) if (!used.has(id)) errors.push(`bank entry "${id}" is not used by any card`)
  return errors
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
    for (const src of [g.image?.src, g.audio?.src, ...Object.values((g as { pictures?: Record<string, string> }).pictures ?? {})]) if (src && !fileExists(src)) fail(g.id, `missing file ${src}`)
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
        if (!g.multi) {
          if (!opts.includes(it.key)) errors.push(`${it.id}: key "${it.key}" is not an option`)
          continue
        }
        const parts = it.key.split(' + ')
        if (parts.length < 2 || parts.some((k) => !opts.includes(k))) errors.push(`${it.id}: key "${it.key}" must be two or more options`)
        else if (pickMany(opts, parts) !== it.key) errors.push(`${it.id}: key "${it.key}" must list each option once, in option order`)
      }
      if (g.pictures)
        for (const o of new Set(g.items.flatMap((it) => it.options ?? g.options ?? []))) {
          if (!g.pictures[o]) errors.push(`option "${o}" has no picture`)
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
        if (it.tiles.length > 10) errors.push(`${it.id}: too many tiles`)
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

/** Makes the given items wrong: another option, wrong letters, tiles reversed. For tests and dev tools. */
export function spoil(c: Content, answers: Record<string, GroupAnswer>, itemIds: string[]) {
  const out = structuredClone(answers)
  for (const id of itemIds) {
    const g = c.groups.find((x) => x.items.some((it) => it.id === id))!
    const it = g.items.find((x) => x.id === id)!
    const map = out[g.id] as MapAnswer
    if (g.type === 'match') map[it.ref!] = g.people.find((p) => p.id !== g.key[it.ref!])!.id
    else if (g.type === 'colour') map[it.ref!] = g.colours.find((x) => x !== g.key[it.ref!])!
    else if (g.type === 'label') map[it.ref!] = g.labels.find((l) => l.id !== g.key[it.ref!])!.id
    else if (g.type === 'choice') map[id] = (g.items.find((x) => x.id === id)!.options ?? g.options)!.find((o) => o !== map[id])!
    else if (g.type === 'write') map[id] = map[id].replace(/./g, 'z')
    else (out[g.id] as SpellAnswer)[id].reverse()
  }
  return out
}
/**
 * Test → practice links (design D3, D5): every task of every test has a lesson and every link exists; every test-only word
 * names a real task, points at a real bank entry and/or a lesson that uses it, and appears once per task.
 */
export function checkLinks(
  tests: Content[], lessons: Lesson[], links: Record<string, string[]>,
  words: { term: string; from: string; entry?: string; lesson?: string }[], bankIds: string[],
): string[] {
  const errors: string[] = []
  // A mock test Speaking part (OralExam) links each card, like a task.
  const tasks = new Set(tests.flatMap((t) => [...t.groups.map((g) => g.id), ...('pack' in t ? (t as OralExam).cards.map((c) => c.id) : [])]))
  const lesson = (id: string) => lessons.find((l) => l.id === id)
  const known = new Set(bankIds)
  for (const t of tasks) if (!links[t]?.length) errors.push(`${t}: no practice lesson`)
  for (const [t, ids] of Object.entries(links)) {
    if (!tasks.has(t)) errors.push(`${t}: not a test task`)
    for (const id of ids) if (!lesson(id)) errors.push(`${t}: no lesson ${id}`)
  }
  const seen = new Set<string>()
  for (const w of words) {
    const at = `"${w.term}" (${w.from})`
    if (seen.has(`${w.term}|${w.from}`)) errors.push(`${at}: duplicate`)
    seen.add(`${w.term}|${w.from}`)
    if (!tasks.has(w.from)) errors.push(`${at}: no task ${w.from}`)
    if (w.entry && !known.has(w.entry)) errors.push(`${at}: no bank entry ${w.entry}`)
    if (w.lesson && !lesson(w.lesson)) errors.push(`${at}: no lesson ${w.lesson}`)
    if (w.entry && w.lesson && lesson(w.lesson) && !lesson(w.lesson)!.cards.some((c) => c.bank.includes(w.entry!)))
      errors.push(`${at}: lesson ${w.lesson} has no card for ${w.entry}`)
  }
  return errors
}

// ---------- Garden Quest (p4-quest-generator) ----------

/** Items per group, stage by stage: 5, 5 / 4, 2, 3, 3, 3 / 3, 2, 3, 2, 2 / 3, 3 / Science 3, 2, 4, 7, 4, 4, 4, 2 / 8 tasks / 9 cards (PHASE-4 §10.1). */
export const QUEST_SIZES = [5, 5, 4, 2, 3, 3, 3, 3, 2, 3, 2, 2, 3, 3, 3, 2, 4, 7, 4, 4, 4, 2, 8, 9]
export const QUEST_LABELS = ['Listening', 'Word Hunt', 'Sentence Lab', 'Story Time', 'Science', 'Try It Out', 'Speaking']
/** Fields a joined Speaking card can take from one card only. */
export const SINGLE_FIELDS = ['big', 'swatch', 'tip', 'ipa', 'starters', 'captions'] as const

/** Blueprint source names → a test task's items, a lesson's cards (closed cards also as items), or one card. Unknown names go to `missing`. */
export function questSources(names: string[], banks: QuestBanks) {
  const items: { group: Group; item: Item }[] = []
  const cards: Lesson['cards'] = []
  const missing: string[] = []
  const tasks = banks.tests.flatMap((t) => t.groups)
  for (const n of names) {
    const g = tasks.find((x) => x.id === n)
    if (g) { items.push(...g.items.map((item) => ({ group: g, item }))); continue }
    const lesson = banks.lessons.find((l) => l.id === n)
    const found = lesson ? lesson.cards : banks.lessons.flatMap((l) => l.cards).filter((c) => c.id === n)
    if (!lesson && !found.length) missing.push(n)
    for (const c of found) {
      cards.push(c)
      if (c.kind === 'closed') items.push({ group: c.group, item: c.group.items[0] })
    }
  }
  return { items, cards, missing }
}

/** An item can be asked alone: it has a valid key and its pictures and audio exist. */
export const usableItem = (group: Group, item: Item, fileExists: (src: string) => boolean) =>
  checkContent({ testId: 'q', title: '', contentVersion: 'q', groups: [{ ...group, items: [item] } as Group] }, fileExists).length === 0
export const usableOral = (c: OralCard, fileExists: (src: string) => boolean) =>
  !!c.example.trim() && !!c.criterion.trim() && [c.image ?? []].flat().every(fileExists)

/**
 * Blueprint check before every build (spec "Kiểm blueprint chặn build"): stages in order, every source exists, every slot
 * has enough usable candidates, every task and card picture exists, joined cards never set one single field twice,
 * the item counts are QUEST_SIZES and add up to 90 = 73 scored + 17 rated.
 */
export function checkQuest(bp: QuestBlueprint, banks: QuestBanks, fileExists: (src: string) => boolean): string[] {
  const errors: string[] = []
  const tasks = banks.tests.flatMap((t) => t.groups)
  const sizes: Record<'odd' | 'even', number[]> = { odd: [], even: [] }
  const both = (n: number) => { sizes.odd.push(n); sizes.even.push(n) }
  if (bp.stages.map((s) => s.label).join() !== QUEST_LABELS.join()) errors.push(`stages must be ${QUEST_LABELS.join(', ')}`)
  for (const st of bp.stages) {
    for (const slot of st.slots ?? []) {
      const at = `${bp.blueprintId} ${slot.id}`
      if (slot.bundle || slot.fixed) {
        const sets = slot.bundle ? (['odd', 'even'] as const).map((k) => [k, slot.bundle![k]] as const) : [['odd', [slot.fixed!]] as const, ['even', [slot.fixed!]] as const]
        for (const [k, names] of sets)
          for (const n of names) {
            const groups = slot.fixed ? banks.tests.find((t) => t.testId === n)?.groups : tasks.filter((g) => g.id === n)
            if (!groups?.length) { errors.push(`${at}: no task "${n}"`); continue }
            for (const g of groups) {
              sizes[k].push(g.items.length)
              for (const e of checkContent({ testId: n, title: '', contentVersion: 'q', groups: [g] }, fileExists)) errors.push(`${at}: ${e}`)
            }
          }
        continue
      }
      const take = slot.take ?? 0
      both(take)
      const sets = slot.pick ? [[slot.pick.odd], [slot.pick.even]] : [slot.from ?? []]
      for (const names of sets) {
        const { items, missing } = questSources(names, banks)
        for (const n of missing) errors.push(`${at}: no source "${n}"`)
        const ok = items.filter((x) => usableItem(x.group, x.item, fileExists)).length
        if (ok < take) errors.push(`${at}: needs ${take} items from ${names.join(' + ')}, has ${ok}`)
      }
    }
    for (const t of st.tasks ?? []) {
      for (const src of t.image ?? []) if (!fileExists(src)) errors.push(`${t.id}: missing file ${src}`)
      for (const l of t.lessons) if (!banks.lessons.some((x) => x.id === l)) errors.push(`${t.id}: no lesson "${l}"`)
      if (!t.prompt.trim() || !t.example.trim()) errors.push(`${t.id}: needs a prompt and an example`)
    }
    if (st.tasks) both(st.tasks.length)
    for (const c of st.cards ?? []) {
      const pools = c.parts.map((part) => {
        const { cards, missing } = questSources(part, banks)
        for (const n of missing) errors.push(`${c.id}: no source "${n}"`)
        const oral = cards.filter((x): x is OralCard => x.kind === 'oral')
        for (const o of oral) for (const src of [o.image ?? []].flat()) if (!fileExists(src)) errors.push(`${c.id}: ${o.id}: missing file ${src}`)
        if (!oral.some((o) => usableOral(o, fileExists))) errors.push(`${c.id}: no usable speaking card in ${part.join(' + ')}`)
        return oral
      })
      for (const f of SINGLE_FIELDS)
        if (pools.filter((pool) => pool.some((o) => o[f] !== undefined)).length > 1) errors.push(`${c.id}: two parts set "${f}"`)
    }
    if (st.cards) both(st.cards.length)
  }
  for (const k of ['odd', 'even'] as const) {
    if (sizes[k].join() !== QUEST_SIZES.join()) errors.push(`${k} quests have items ${sizes[k].join(', ')}, expected ${QUEST_SIZES.join(', ')}`)
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
    if (sum(sizes[k].slice(0, -2)) !== 73 || sum(sizes[k].slice(-2)) !== 17) errors.push(`${k} quests must have 73 scored + 17 rated items`)
  }
  return errors
}

// ---------- Speaking rubrics (p6-coverage-evaluation 1.2) ----------

const RUBRIC_KINDS = ['exact-concept', 'number', 'closed-polarity', 'personal-pattern', 'ordered-slots', 'concept-set', 'picture-facts', 'role-turn', 'manual-context']
const MANUAL_REASONS = ['private', 'real-object', 'action', 'own-picture', 'real-life', 'own-question', 'needs-data']
const phrase = (x: unknown): x is string => typeof x === 'string' && x.trim() !== ''
const concept = (x: unknown): x is Concept => {
  const c = x as Concept
  return !!c && phrase(c.id) && Array.isArray(c.aliases) && c.aliases.length > 0 && c.aliases.every(phrase)
}
const concepts = (x: unknown): x is Concept[] => Array.isArray(x) && x.every(concept)
const within = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max

/** Does the criteria have the shape of its kind? (schema only: data, never code) */
function criteriaOk(c: RubricCriteria): boolean {
  switch (c.kind) {
    case 'exact-concept': return concept(c.concept) && concepts(c.others)
    case 'number': return within(c.expectedNumber, 20)
    case 'closed-polarity': return [null, 'yes', 'no'].includes(c.expectedPolarity) && Array.isArray(c.shortAnswers) && c.shortAnswers.length > 0 && c.shortAnswers.every(phrase)
    case 'personal-pattern': return Array.isArray(c.patterns) && c.patterns.length > 0 && c.patterns.every(phrase) && within(c.minPatterns, c.patterns.length)
    case 'ordered-slots': return concepts(c.slots) && concepts(c.values) && Array.isArray(c.orderedSlots) && c.orderedSlots.length > 0
      && c.orderedSlots.every((s) => c.slots.some((x) => x.id === s.slot) && c.values.some((x) => x.id === s.value))
    case 'concept-set': return concepts(c.concepts) && concepts(c.others) && c.concepts.length > 0 && within(c.minDistinct, c.concepts.length)
      && Object.entries(c.requiredGroupCounts ?? {}).every(([g, k]) => within(k, c.concepts.filter((x) => x.group === g).length))
    case 'picture-facts': return concepts(c.facts) && concepts(c.contradictions) && c.facts.length > 0 && within(c.minFacts, c.facts.length)
    case 'role-turn': return Array.isArray(c.rolePairs) && c.rolePairs.length > 0 && c.rolePairs.every((r) => ['question', 'answer'].includes(r.role) && r.replies.length > 0 && r.replies.every(phrase))
    case 'manual-context': return MANUAL_REASONS.includes(c.manualReason)
    default: return false
  }
}

/** The key phrases of a rubric (never its negative evidence): each must be found in the bank text it comes from. */
function keys(c: RubricCriteria): string[] {
  switch (c.kind) {
    case 'exact-concept': return [c.concept.aliases[0]]
    case 'number': return [String(c.expectedNumber)]
    case 'closed-polarity': return c.shortAnswers
    case 'personal-pattern': return c.patterns.flatMap((p) => p.split('*'))
    case 'ordered-slots': return c.orderedSlots.flatMap((s) => [s.slot, s.value])
    case 'concept-set': return c.concepts.map((k) => k.aliases[0])
    case 'picture-facts': return c.facts.map((k) => k.aliases[0])
    case 'role-turn': return c.rolePairs.flatMap((r) => r.replies.flatMap((p) => p.split('*')))
    default: return []
  }
}

/**
 * Speaking rubric checks (the build fails on any): every inventory item has exactly one rubric, a known kind, criteria of
 * that kind, a source, keys found in their bank text, no draft that is not manual, no fact about the child that is auto,
 * the private prompt manual and private, and overlay entries that point at real items and concepts. `code: itemId …`.
 */
export function checkSpeakingRubrics(
  rubrics: BuiltRubric[],
  itemIds: string[],
  overlay: Pick<Overlay, 'items' | 'aliases'>,
  rules: { learnerSpecific: Set<string>; privatePrompts: Set<string> },
): string[] {
  const errors: string[] = []
  const err = (code: string, id: string, detail = '') => errors.push(`${code}: ${id}${detail}`)
  const seen = new Set<string>()
  for (const r of rubrics) {
    if (seen.has(r.itemId)) err('rubric-duplicate', r.itemId)
    seen.add(r.itemId)
    if (!itemIds.includes(r.itemId)) err('rubric-dangling-source', r.itemId, ' (not in the inventory)')
    if (!phrase(r.sourceRef)) err('rubric-dangling-source', r.itemId, ' (no sourceRef)')
    if (!RUBRIC_KINDS.includes(r.kind)) err('rubric-unknown-kind', r.itemId, ` (${r.kind})`)
    else if (!r.criteria || r.criteria.kind !== r.kind || !criteriaOk(r.criteria)) err('rubric-criteria-kind', r.itemId)
    else {
      const text = ` ${norm(r.sourceText)} `
      for (const k of keys(r.criteria).map((x) => x.trim()).filter(Boolean)) if (!text.includes(` ${k} `)) err('rubric-dangling-canonical', r.itemId, ` "${k}"`)
    }
    if ((r.kind === 'manual-context' || r.privatePrompt) && (r.mode !== 'manual' || r.proposedMode !== 'manual')) err('rubric-manual-auto', r.itemId)
    if (r.status === 'draft' && r.mode !== 'manual') err('rubric-draft-auto', r.itemId)
    if (r.status === 'approved' && !r.reviewedBy) err('rubric-unreviewed', r.itemId)
    if (rules.learnerSpecific.has(r.itemId) && (r.mode === 'auto' || r.proposedMode === 'auto')) err('rubric-learner-fact', r.itemId)
    if (rules.privatePrompts.has(r.itemId) !== r.privatePrompt) err('rubric-private', r.itemId)
  }
  for (const id of itemIds) if (!seen.has(id)) err('rubric-missing', id)
  for (const id of Object.keys(overlay.items)) if (!itemIds.includes(id)) err('rubric-dangling-source', id, ' (overlay item not in the inventory)')
  for (const a of overlay.aliases)
    for (const id of a.items) {
      const r = rubrics.find((x) => x.itemId === id)
      const c = r?.criteria
      const ids = !c ? [] : c.kind === 'exact-concept' ? [c.concept.id] : c.kind === 'concept-set' ? c.concepts.map((k) => k.id) : c.kind === 'picture-facts' ? c.facts.map((k) => k.id) : []
      if (!ids.includes(norm(a.concept)) || !phrase(a.reason)) err('rubric-dangling-alias', id, ` "${a.concept}"`)
    }
  return errors
}

/** The key of every item of a group as words (a label's word, a colour, a choice, a spelling), never a hotspot id: what must never show in a picture's text. */
export const keyWords = (g: Group): string[] =>
  g.items.flatMap((it) => {
    const k = (it as { key?: string }).key ?? (g as { key?: Record<string, string> }).key?.[(it as { ref?: string }).ref ?? '']
    const word = (g as { labels?: { id: string; word: string }[] }).labels?.find((l) => l.id === k)?.word ?? k
    return word && word.length > 1 && !/^[pts]\d+$/.test(word) ? [word.toLowerCase().trim()] : []
  })

/**
 * Word Garden registry (word-garden-science): one approved row per `science.remember` entry with its picture, Vietnamese
 * meaning, booklet source and reviewer; what a picture also shows must be words of the bank; each opposite pair has a
 * source, two words of one lesson (same unit) and no word in two pairs; every picture file exists.
 */
export function checkWords(
  reg: { words: { id: string; image: string; vi: string; source: string; reviewer: string | null; status: string; alsoShows: string[] }[]; opposites: { a: string; b: string; source: string }[] },
  fileExists: (src: string) => boolean,
  bank: { id: string; where: string }[],
): string[] {
  const errors: string[] = []
  const ids = new Set(bank.map((r) => r.id))
  const rows = new Map(reg.words.map((w) => [w.id, w]))
  for (const r of bank) {
    const w = rows.get(r.id)
    if (!w) { errors.push(`${r.id}: no Word Garden row`); continue }
    if (!w.vi) errors.push(`${r.id}: no Vietnamese meaning`)
    if (w.source !== `S/${r.where}`) errors.push(`${r.id}: source "${w.source}" is not S/${r.where}`)
    if (!w.reviewer || w.status !== 'approved') errors.push(`${r.id}: picture not approved`)
    if (!w.image || !fileExists(w.image)) errors.push(`${r.id}: missing file ${w.image}`)
    for (const x of w.alsoShows) if (!ids.has(x) || x === r.id) errors.push(`${r.id}: alsoShows "${x}" is not another bank word`)
  }
  for (const w of reg.words) if (!ids.has(w.id)) errors.push(`${w.id}: row without a bank word`)
  if (new Set(reg.words.map((w) => w.image)).size !== reg.words.length) errors.push('two words share a picture')
  const paired = new Set<string>()
  for (const o of reg.opposites) {
    const name = `${o.a}/${o.b}`
    if (!o.source) errors.push(`${name}: pair without a source`)
    if (!ids.has(o.a) || !ids.has(o.b) || o.a.split('-')[0] !== o.b.split('-')[0]) errors.push(`${name}: not two words of one lesson`)
    for (const x of [o.a, o.b]) {
      if (paired.has(x)) errors.push(`${x}: in two pairs`)
      paired.add(x)
    }
  }
  return errors
}
