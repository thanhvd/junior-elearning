// Garden Quest generator (PHASE-4 §5, openspec change p4-quest-generator design D2–D7, D11).
// Pure: blueprint + banks + quest number + seed + evidence in, a snapshot of ids out. Never reads storage, the clock
// or Math.random. Same inputs → same snapshot. Stages are rebuilt from the snapshot with the existing group and card
// types, so score(), applyAction() and the play screens work unchanged.
import bp from './content/quest.json'
import { mockTest1, mockTest2, scienceMiniTest } from './content/index.ts'
import { contentVersion as practiceVersion, lessons } from './content/practice.ts'
import { checkContent, QUEST_SIZES, questSources, SINGLE_FIELDS, usableItem, usableOral } from './content/check.ts'
import type { ChoiceGroup, ChoiceItem, Content, Group, Item, OralCard, QuestBanks, QuestBlueprint, QuestSnapshot, QuestStage } from './content/types.ts'
import type { Seen } from './evidence.ts'

// Shape is checked by checkQuest in content.test.ts, which runs before every build.
export const questBlueprint = bp as QuestBlueprint
export const questBanks: QuestBanks = { tests: [mockTest1, mockTest2, scienceMiniTest], lessons, practiceVersion }

export class QuestError extends Error {
  constructor(public slot: string, reason: string) {
    super(`${slot}: ${reason}`)
  }
}

/** mulberry32: a 32-bit PRNG, enough to order a few dozen candidates. */
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
}
const keyOf = (item: Item) => (item as { key?: string }).key ?? ''
/** 'C. I’m making a puppet.' → 'I’m making a puppet.' */
const unletter = (s: string) => s.replace(/^[A-Z]\. /, '')
/** 'a king' and 'King' are the same answer. */
const sameAnswer = (s: string) => s.toLowerCase().replace(/^(a|an) /, '')
const LAB_CRITERION = 'Does each step as in the example.'

export interface QuestInput {
  blueprint: QuestBlueprint
  banks: QuestBanks
  questNo: number
  seed: number
  seen: Seen
  fileExists: (src: string) => boolean
}

/** One quest. Throws QuestError naming the slot when it has too few usable candidates: never a quest with a missing type. */
export function buildQuest({ blueprint, banks, questNo, seed, seen, fileExists }: QuestInput): QuestSnapshot {
  const rnd = rng(seed)
  const used = new Set<string>()
  const odd = questNo % 2 === 1
  // Not tried → weak → tried longest ago → seeded draw. One draw per candidate, in source order, used or not (D3).
  const ranked = <T>(list: T[], id: (x: T) => string) =>
    list
      .map((x, i) => { const s = seen.get(id(x)); return { x, i, p: s ? (s.weak ? 1 : 2) : 0, at: s?.at ?? 0, r: rnd() } })
      .sort((a, b) => a.p - b.p || a.at - b.at || a.r - b.r)

  const stages = blueprint.stages.map((st): QuestSnapshot['stages'][number] => {
    if (st.tasks) {
      for (const t of st.tasks) for (const src of t.image ?? []) if (!fileExists(src)) throw new QuestError(t.id, `missing file ${src}`)
      return { stage: st.stage, cards: st.tasks.map((t) => t.id) }
    }
    if (st.cards)
      return {
        stage: st.stage,
        cards: st.cards.map((c) =>
          c.parts.map((part) => {
            const { cards, missing } = questSources(part, banks)
            if (missing.length) throw new QuestError(c.id, `no source ${missing.join(', ')}`)
            const pick = ranked(cards, (x) => x.id).find(({ x }) => x.kind === 'oral' && !used.has(x.id) && usableOral(x, fileExists))
            if (!pick) throw new QuestError(c.id, 'no usable speaking card')
            used.add(pick.x.id)
            return pick.x.id
          }).join('+')),
      }
    return {
      stage: st.stage,
      groups: (st.slots ?? []).flatMap((slot) => {
        if (slot.bundle || slot.fixed) {
          const groups = slot.fixed
            ? (banks.tests.find((t) => t.testId === slot.fixed)?.groups ?? [])
            : (odd ? slot.bundle!.odd : slot.bundle!.even).map((n) => banks.tests.flatMap((t) => t.groups).find((g) => g.id === n))
          if (!groups.length || groups.some((g) => !g)) throw new QuestError(slot.id, 'missing task')
          return (groups as Group[]).map((g) => {
            const errors = checkContent({ testId: g.id, title: '', contentVersion: 'q', groups: [g] }, fileExists)
            if (errors.length) throw new QuestError(slot.id, errors[0])
            g.items.forEach((it) => used.add(it.id))
            return { id: g.id, slot: slot.id, from: [g.id], items: g.items.map((it) => it.id) }
          })
        }
        const from = slot.pick ? [odd ? slot.pick.odd : slot.pick.even] : (slot.from ?? [])
        const { items, missing } = questSources(from, banks)
        if (missing.length) throw new QuestError(slot.id, `no source ${missing.join(', ')}`)
        // Same answer twice in a slot only matters when the answer is a word of its own, not a shared option (✓/✗, is/are…).
        const opts = new Set(items.map(({ group, item }) => JSON.stringify((item as ChoiceItem).options ?? (group as ChoiceGroup).options)))
        const distinct = items.some(({ group }) => group.type !== 'choice') || opts.size > 1
        const answers = new Set<string>()
        const chosen: typeof items = []
        for (const { x } of ranked(items, (x) => x.item.id)) {
          if (chosen.length === slot.take) break
          const a = sameAnswer(unletter(keyOf(x.item)))
          if (used.has(x.item.id) || (distinct && answers.has(a)) || !usableItem(x.group, x.item, fileExists)) continue
          chosen.push(x)
          answers.add(a)
        }
        if (chosen.length < (slot.take ?? 0)) throw new QuestError(slot.id, `needs ${slot.take} items, found ${chosen.length}`)
        chosen.sort((a, b) => items.indexOf(a) - items.indexOf(b)) // source order (D2)
        chosen.forEach((x) => used.add(x.item.id))
        const ids = chosen.map((x) => x.item.id)
        let options: string[] | undefined
        if (slot.pairs) {
          if (new Set(chosen.map((x) => unletter(keyOf(x.item)))).size !== ids.length) throw new QuestError(slot.id, 'two answers are the same')
          options = ids.map((id) => ({ id, r: rnd() })).sort((a, b) => a.r - b.r).map((o) => o.id)
        }
        return [{ id: `q${st.stage}.${slot.id}`, slot: slot.id, from, items: ids, ...(options && { options }) }]
      }),
    }
  })
  const contentVersion = [blueprint.blueprintId, ...banks.tests.map((t) => t.contentVersion), banks.practiceVersion].join('|')
  return { blueprintId: blueprint.blueprintId, questNo, seed, contentVersion, stages }
}

/** Joins the Speaking cards of one quest card: ids by '+', prompts by a space, examples and criteria by ' · ' (D7). */
function joinOral(cards: OralCard[]): OralCard {
  if (cards.length === 1) return cards[0]
  const image = cards.flatMap((c) => [c.image ?? []].flat())
  const single = Object.fromEntries(SINGLE_FIELDS.flatMap((f) => cards.filter((c) => c[f] !== undefined).map((c) => [f, c[f]])))
  return {
    id: cards.map((c) => c.id).join('+'), source: cards[0].source, kind: 'oral', bank: [...new Set(cards.flatMap((c) => c.bank))],
    prompt: cards.map((c) => c.prompt).join(' '), example: cards.map((c) => c.example).join(' · '), criterion: cards.map((c) => c.criterion).join(' · '),
    ...(image.length && { image: image.length === 1 ? image[0] : image }), ...single,
  }
}

/**
 * One stage of a snapshot as content: stages 1–5 → scored groups (section = stage label), stages 6–7 → rated cards.
 * Never uses evidence. An id that is no longer in the banks → { error } naming it; nothing is swapped in.
 */
export function stageContent(snap: QuestSnapshot, stage: number, banks: QuestBanks, blueprint: QuestBlueprint = questBlueprint): Content | { cards: OralCard[] } | { error: string[] } {
  const st: QuestStage | undefined = blueprint.stages.find((s) => s.stage === stage)
  const sn = snap.stages.find((s) => s.stage === stage)
  if (!st || !sn) return { error: [`no stage ${stage}`] }
  const error: string[] = []
  if (sn.cards) {
    const oral = banks.lessons.flatMap((l) => l.cards).filter((c): c is OralCard => c.kind === 'oral')
    const cards = sn.cards.flatMap((id): OralCard[] => {
      if (st.tasks) {
        const t = st.tasks.find((x) => x.id === id)
        const ls = t?.lessons.map((l) => banks.lessons.find((x) => x.id === l))
        if (!t || !ls || ls.some((l) => !l)) return (error.push(id), [])
        return [{
          id, source: { doc: 'S', where: t.source }, kind: 'oral', bank: ls.flatMap((l) => l!.cards.map((c) => c.id)),
          prompt: t.prompt, example: t.example, ...(t.image && { image: t.image }), criterion: LAB_CRITERION,
        }]
      }
      const parts = id.split('+').map((p) => oral.find((c) => c.id === p))
      id.split('+').forEach((p, i) => !parts[i] && error.push(p))
      return parts.every(Boolean) ? [joinOral(parts as OralCard[])] : []
    })
    return error.length ? { error } : { cards }
  }
  const groups = (sn.groups ?? []).map((sg): Group => {
    const { items } = questSources(sg.from, banks)
    const found = sg.items.map((id) => items.find((x) => x.item.id === id) ?? (error.push(id), null))
    const task = banks.tests.flatMap((t) => t.groups).find((g) => g.id === sg.from[0])
    const base = task ?? found.find(Boolean)?.group
    if (!base || found.some((x) => !x)) return base as Group
    // Items from another group (the other test, a Phase 3 card) keep their own options.
    let list: Item[] = found.map((x) => (base.type === 'choice' && x!.group !== base && (x!.group as ChoiceGroup).options
      ? { ...x!.item, options: (x!.item as ChoiceItem).options ?? (x!.group as ChoiceGroup).options }
      : x!.item))
    const extra: Partial<ChoiceGroup> = {}
    if (sg.options) {
      const key = (id: string) => unletter(keyOf(list.find((it) => it.id === id) ?? (error.push(id), { id } as Item)))
      extra.options = sg.options.map(key).filter(Boolean) // an item with no key makes no option: checkContent reports it
      list = list.map((it) => (keyOf(it) ? { ...it, key: unletter(keyOf(it)) } : it))
      const ex = (base as ChoiceGroup).example
      if (ex) extra.example = ex.replace(/→ [A-Z]\. /, '→ ')
    }
    return { ...base, ...extra, id: sg.id, section: st.label, items: list } as Group
  })
  return error.length ? { error } : { testId: `quest-s${stage}`, title: st.label, contentVersion: snap.contentVersion, groups }
}

/**
 * Checks a generated quest (spec "Kiểm đề đã sinh", D11): 7 stages, 24 groups with QUEST_SIZES, 90 different ids, every
 * scored stage passes checkContent (keys, slots, tiles, pictures, audio), 73 scored items, 17 rated cards with an example
 * and a criterion, both listening groups from one test, one picture or passage per group.
 */
export function validateQuest(snap: QuestSnapshot, banks: QuestBanks, fileExists: (src: string) => boolean, blueprint: QuestBlueprint = questBlueprint): string[] {
  const errors: string[] = []
  const at = (msg: string) => errors.push(`quest ${snap.questNo} seed ${snap.seed}: ${msg}`)
  if (snap.stages.map((s) => s.stage).join() !== '1,2,3,4,5,6,7') at('needs stages 1 to 7')
  const sizes = snap.stages.flatMap((s) => (s.cards ? [s.cards.length] : (s.groups ?? []).map((g) => g.items.length)))
  if (sizes.join() !== QUEST_SIZES.join()) at(`items per group ${sizes.join(', ')}, expected ${QUEST_SIZES.join(', ')}`)
  const ids = snap.stages.flatMap((s) => s.cards ?? (s.groups ?? []).flatMap((g) => g.items))
  if (new Set(ids).size !== 90 || ids.length !== 90) at(`needs 90 different ids, has ${new Set(ids).size} of ${ids.length}`)
  const listening = snap.stages.find((s) => s.stage === 1)?.groups?.map((g) => g.id).join()
  const bundle = blueprint.stages[0].slots?.[0].bundle
  if (!bundle || ![bundle.odd.join(), bundle.even.join()].includes(listening ?? '')) at(`listening groups ${listening} are not one test`)
  let scored = 0, rated = 0
  for (const s of snap.stages) {
    const c = stageContent(snap, s.stage, banks, blueprint)
    if ('error' in c) { at(`stage ${s.stage}: missing ${c.error.join(', ')}`); continue }
    if ('cards' in c) {
      rated += c.cards.length
      for (const card of c.cards) {
        if (!usableOral(card, fileExists)) at(`${card.id}: needs an example, a criterion and its pictures`)
      }
      continue
    }
    scored += c.groups.reduce((n, g) => n + g.items.length, 0)
    for (const e of checkContent(c, fileExists)) at(e)
    for (const g of c.groups) {
      const from = s.groups!.find((x) => x.id === g.id)!.from
      if ((g.image || (g as ChoiceGroup).passage) && from.length !== 1) at(`${g.id}: one picture or passage per group`)
    }
  }
  if (scored !== 73 || rated !== 17) at(`needs 73 scored + 17 rated, has ${scored} + ${rated}`)
  return errors.map((e) => `${e} (${snap.contentVersion})`)
}
