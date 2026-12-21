// Mock Test 3–7 compiler (openspec change mt37-compiler, design D1–D6). Offline tool, never imported by the app.
// Pure: blueprint + banks + fact registry + asset registry + seed in, Content JSON + provenance + reports out. No model,
// no clock, no Math.random: the same inputs give the same bytes. Every item comes from a versioned template over bank
// entries or registry facts (each fact has a source and a reviewer field); nothing is free-written.
import { createHash } from 'node:crypto'
import { checkContent, checkLinks, keyAnswers } from '../check.ts'
import { discoveryGarden, mockTest1, mockTest2, scienceMiniTest } from '../index.ts'
import { bankIds, english, lessons, pictureWords, science, speaking } from '../practice.ts'
import { joinOral, rng } from '../../quest.ts'
import { joinTiles, score } from '../../scoring.ts'
import type { ChoiceGroup, ChoiceItem, ColourGroup, Content, Group, LabelGroup, Lesson, MatchGroup, OralCard, OralExam, Point, Source, SpellGroup, SpellItem, Spot, WriteGroup, WriteItem } from '../types.ts'

// ---------- Authoring schema (design D2) ----------

export type FactSource = { doc: Source['doc']; where: string } | { bank: string } | { asset: string }
export interface Fact {
  id: string
  kind: 'scene' | 'word' | 'sentence' | 'qa' | 'science' | 'oral'
  entity: string
  attribute: string
  /** scene: the value in the picture; sentence: the tiles in order; qa pair: [q, a]; qa compatible: [[q, a]…]. */
  value: string | number | string[] | string[][]
  /** Values a false statement may swap in (DOMAINS), when the slot gives no `false`. */
  domain?: string
  /** R3/R7: the statement with `{value}`, from a source structure. */
  frame?: string
  /** L1/L2/A3: where the hotspot is. The label never holds the answer. */
  spot?: { label: string; at: Point; tag?: Point }
  source: FactSource
  reviewer: string | null
  status: 'draft' | 'approved'
}
export interface AssetEntry {
  id: string
  /** Served path under /content/mock-tests/v1/m{n}/, e.g. scene-1 + .svg (neutral name, never an answer). Written in parts here: build-offline treats every whole /content/… file path in src/ as used. */
  path: string
  sha256: string
  origin: 'self-made' | 'reused'
  reusedFrom?: string
  licence: string
  tool?: string
  alt?: string
  /** The facts this picture shows. */
  facts: string[]
  status: 'draft' | 'approved'
}
/** A slot of a task, filled by one fact (null = not written yet). */
export interface FactSlot { slot: string; fact: string | null; false?: string }
export interface Ref { slot?: string; bank?: string; alt?: number; fact?: string | null }
export type EnglishTask = 'L1' | 'L2' | 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7'
export type ScienceTask = 'A1' | 'A2' | 'A3' | 'B1' | 'B2' | 'C1' | 'C2' | 'C3'
export interface EnglishSpec {
  template: string
  image?: string | null
  audio?: string | null
  /** L1/L2: the example's fact; R2: an unscored word id; R5/R6: an unscored sentence or pair. */
  example?: string | Ref | null
  slots?: (FactSlot & Ref)[]
  words?: string[]
  masks?: string[]
  distractor?: string | null
  distractors?: Record<string, string>
  matrix?: string | null
  scene?: string | null
  /** Why an item of this task may repeat one of an earlier pack or an original test (cross-pack scan, C08). */
  reuseReason?: string
}
export interface ScienceSpec {
  template: string
  from?: string[]
  /** Asset ids that replace the bank pictures (a variant picture); null = still to make. */
  images?: (string | null)[]
  prompt?: false
  reuseReason?: string
  image?: string | null
  slots?: FactSlot[]
}
export interface OralSpec { slot: string; cards: string[]; image?: string | null }
export interface Blueprint {
  pack: string
  n: number
  title: string
  theme: string
  seed: number
  templateVersion: number
  version: number
  english: Partial<Record<EnglishTask, EnglishSpec>>
  science: Partial<Record<ScienceTask, ScienceSpec>>
  oral: OralSpec[]
  links?: Record<string, string[]>
}
export interface Provenance {
  itemId: string
  templateId: string
  generatedFrom: FactSource[]
  sourceCardIds: string[]
  factIds: string[]
  contentVersion: string
  reviewer: string | null
  reuseReason?: string
  fingerprint: string
}
export interface Cell { part: 'English' | 'Science' | 'Speaking'; task: string; template: string; items: number; problems: string[] }
export interface Compiled {
  pack: string
  english: Content | null
  science: Content | null
  oral: OralExam | null
  provenance: Provenance[]
  cells: Cell[]
  errors: string[]
  facts: string[]
  assets: string[]
  links: Record<string, string[]>
  /** Every group and card that compiled, also when its part still has a gap (for the review sheet and reports). */
  parts: { english: Group[]; science: Group[]; oral: OralCard[] }
}
export interface Registry { facts: Fact[]; assets: AssetEntry[] }
/** One row of content-authoring/mock-tests/listening/tracks.json per MP3 (mt37-pack3 3.1–3.3). */
export interface TrackRow {
  path: string; sha256: string; durationSec: number; voices: string[]; tool: string; licence: string; sceneVersion: string; scriptVersion: string; reviewer: string | null
  maxVolumeDb?: number; meanVolumeDb?: number; wer?: { model: string; value: number; words: number }
}
/** A listening script, content-authoring/mock-tests/listening/m{n}-l{1,2}.json: lines spoken by tools/mock-audio/make.mjs. */
export interface Script { track: string; file: string; group: string; scene: string; scriptVersion: number; lines: { voice: string; text: string; factIds?: string[]; pauseAfterSec: number }[] }
export interface Listening { tracks: TrackRow[]; scripts: Script[] }
export interface Io { exists: (src: string) => boolean; read: (src: string) => Uint8Array | null }

// ---------- Fixed matrix (plan §3) ----------

export const ENGLISH: EnglishTask[] = ['L1', 'L2', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']
export const ENGLISH_SIZES = [5, 5, 8, 5, 5, 5, 5, 5, 5]
export const SCIENCE: ScienceTask[] = ['A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'C2', 'C3']
export const SCIENCE_SIZES = [3, 2, 4, 7, 4, 4, 4, 2]
export const ORAL = ['O1', 'O2', 'O3', 'O4', 'O5', 'O6', 'O7', 'O8', 'O9']
export const HEADINGS = ['About me', 'Colours and numbers', 'Name it', 'One or many', 'Ask and answer', 'Describe a picture', 'Living things', 'Sound', 'Materials']
/**
 * The heading of one card (plan §3.3, mt37-pack3 decision B2): slots with two skills take the one its card practises —
 * O3 "Name it" / "First sound" (P5B), O4 "One or many" (P5M) / "Where is it?" (P5W), O5 "Ask and answer" / "Role play" (P4R).
 */
export function headingOf(slot: string, cards: string[]): string {
  const from = (prefix: string) => cards.some((id) => id.startsWith(prefix))
  if (slot === 'O3' && from('P5B-')) return 'First sound'
  if (slot === 'O4' && from('P5W-')) return 'Where is it?'
  if (slot === 'O5' && from('P4R-')) return 'Role play'
  return HEADINGS[ORAL.indexOf(slot)]
}
const TEMPLATES: Record<string, string[]> = {
  L1: ['listen-match-v1'], L2: ['listen-colour-v1'], R1: ['word-choice-v1'], R2: ['spell-letters-v1'], R3: ['picture-statement-v1'],
  R4: ['mask-v1'], R5: ['word-order-v1'], R6: ['qa-match-v1'], R7: ['shared-scene-yesno-v1'],
  A1: ['science-bank-v1'], A2: ['science-bank-v1'], A3: ['plant-label-v1', 'science-bank-v1'], B1: ['science-bank-v1'], B2: ['science-bank-v1'],
  C1: ['science-bank-v1'], C2: ['science-bank-v1'], C3: ['bend-twist-v1', 'science-bank-v1'],
}
/** Practice lessons per task (mt37-pack3 2.1, plan §6.3); a blueprint may override a task. */
const TASK_LINKS: Record<string, string[]> = {
  L1: ['PW09', 'P4'], L2: ['P5W', 'P2C'], R1: ['EV2', 'EV1', 'EV3', 'EV4'], R2: ['E2'], R3: ['E8', 'EA'], R4: ['E3', 'E4'], R5: ['E7'], R6: ['E6', 'P4'], R7: ['E9', 'E5'],
  A1: ['S1B', 'PC1'], A2: ['S1C', 'PC1'], A3: ['S1D', 'PC1'], B1: ['S2B', 'PC2'], B2: ['S2D', 'PC2'], C1: ['S3B', 'PC3'], C2: ['S3C', 'PC3'], C3: ['S3F', 'PC3'],
}
const O1_CRITERION = 'Answers in a sentence like the example, with their own answer. Any true answer is right.'

// ---------- Banks ----------

export interface Banks {
  english: typeof english
  science: typeof science
  speaking: typeof speaking
  lessons: Lesson[]
  pictureWords: Record<string, string[]>
  bankIds: string[]
  originals: Content[]
}
export const realBanks = (): Banks => ({ english, science, speaking, lessons, pictureWords: pictureWords(), bankIds: bankIds(), originals: [discoveryGarden, mockTest1, mockTest2, scienceMiniTest] })

const pad = (n: number) => String(n).padStart(2, '0')
const bare = (text: string) => text.replace(/^(a|an) /, '')
export const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/^[a-f]\. /, '').replace(/[.?!,]/g, '').replace(/\s+/g, ' ').trim()
export const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex')
export const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}`
  : JSON.stringify(v)
const shuffle = <T>(list: T[], r: () => number) => list.map((x) => ({ x, k: r() })).sort((a, b) => a.k - b.k).map((e) => e.x)
const taskSeed = (seed: number, task: string) => [...task].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, seed)
const cardOf = (b: Banks, id: string) => b.lessons.flatMap((l) => l.cards).find((c) => c.id === id)
const lessonOf = (b: Banks, id: string) => b.lessons.find((l) => l.cards.some((c) => c.id === id))?.id
/** A derived item names its source without a printed question number (plan §5.1). */
const derived = (s: Source): Source => ({ doc: s.doc, where: `${s.where} · derived` })

/** Bank-derived value sets a false statement may swap in (plan §4.3 rule 1). */
export function domains(b: Banks): Record<string, string[]> {
  return {
    colour: b.speaking.colours.map((c) => c.text),
    position: b.speaking.positions.map((p) => p.replace(/ (a|an|two) .*$/, '')),
    shape: b.english.words.filter((w) => /^EV4-0[1-5]$/.test(w.id)).map((w) => bare(w.text)),
    count: b.speaking.numbers.slice(0, 10).map((x) => x.text),
    material: b.science.exercises.S3B.options ?? [],
  }
}

/** A word bank id → its text, picture and Learn card source. EV (English words), PW (Speaking words) or E4 (workbook). */
export function wordOf(b: Banks, id: string): { id: string; text: string; image: string; group: string; source: Source } | null {
  const card = cardOf(b, id)
  const ew = b.english.words.find((w) => w.id === id)
  if (ew && card) return { id, text: ew.text, image: ew.image, group: id.slice(0, 3), source: card.source }
  const sg = b.speaking.groups.find((g) => g.entries.some((e) => e.id === id))
  const se = sg?.entries.find((e) => e.id === id)
  if (sg && se && card) return { id, text: se.text, image: se.image, group: sg.id, source: card.source }
  const m = /^E4-(\d+)$/.exec(id)
  const e4 = m && b.english.ex4.find((x) => x.n === Number(m[1]))
  if (e4 && card) return { id, text: e4.word, image: e4.image, group: 'E4', source: card.source }
  return null
}
const groupWords = (b: Banks, group: string): string[] =>
  group === 'E4' ? b.english.ex4.map((x) => `E4-${pad(x.n)}`)
  : group.startsWith('EV') ? b.english.words.filter((w) => w.id.startsWith(group)).map((w) => w.id)
  : b.speaking.groups.find((g) => g.id === group)?.entries.map((e) => e.id) ?? []

// ---------- Registry checks (task 2.2) ----------

const KINDS = ['scene', 'word', 'sentence', 'qa', 'science', 'oral']
/** One message per problem, each naming the fact or asset id. */
export function checkRegistry(reg: Registry, b: Banks, io: Io): string[] {
  const errors: string[] = []
  const assetIds = new Set(reg.assets.map((a) => a.id))
  const bank = new Set([...b.bankIds, ...b.lessons.flatMap((l) => l.cards.map((c) => c.id))])
  const seen = new Set<string>()
  const what = new Map<string, string>()
  for (const f of reg.facts) {
    const at = `fact ${f.id}`
    if (!f.id) { errors.push('fact without id'); continue }
    if (seen.has(f.id)) errors.push(`${at}: duplicate id`)
    seen.add(f.id)
    if (!KINDS.includes(f.kind)) errors.push(`${at}: unknown kind "${f.kind}"`)
    if (!f.entity || !f.attribute || f.value === undefined || f.value === '') errors.push(`${at}: needs entity, attribute and value`)
    const ea = `${f.entity}|${f.attribute}`
    if (what.has(ea)) errors.push(`${at}: same entity and attribute as fact ${what.get(ea)}`)
    else what.set(ea, f.id)
    if (!('reviewer' in f) || (f.reviewer !== null && typeof f.reviewer !== 'string')) errors.push(`${at}: missing reviewer (null until reviewed)`)
    if (f.status !== 'draft' && f.status !== 'approved') errors.push(`${at}: status must be draft or approved`)
    if (f.status === 'approved' && !f.reviewer?.trim()) errors.push(`${at}: approved without a reviewer`)
    const s = f.source as Partial<{ doc: string; where: string; bank: string; asset: string }> | undefined
    if (!s) errors.push(`${at}: missing source`)
    else if (s.doc !== undefined) { if (!['E', 'P', 'S', 'M1', 'M2'].includes(s.doc) || !s.where?.trim()) errors.push(`${at}: source doc must be E, P, S, M1 or M2 with a place`) }
    else if (s.bank !== undefined) { if (!bank.has(s.bank)) errors.push(`${at}: no bank entry ${s.bank}`) }
    else if (s.asset !== undefined) { if (!assetIds.has(s.asset)) errors.push(`${at}: no asset ${s.asset}`) }
    else errors.push(`${at}: missing source`)
  }
  const aseen = new Set<string>()
  for (const a of reg.assets) {
    const at = `asset ${a.id}`
    if (aseen.has(a.id)) errors.push(`${at}: duplicate id`)
    aseen.add(a.id)
    if (!a.licence?.trim()) errors.push(`${at}: missing licence`)
    if (a.origin !== 'self-made' && a.origin !== 'reused') errors.push(`${at}: origin must be self-made or reused`)
    if (a.origin === 'reused' && !a.reusedFrom) errors.push(`${at}: reused without reusedFrom`)
    if (a.status !== 'draft' && a.status !== 'approved') errors.push(`${at}: status must be draft or approved`)
    for (const id of a.facts ?? []) if (!seen.has(id)) errors.push(`${at}: no fact ${id}`)
    const data = io.read(a.path)
    if (!data) errors.push(`${at}: missing file ${a.path}`)
    else if (sha256(data) !== a.sha256) errors.push(`${at}: sha256 does not match ${a.path}`)
  }
  return errors
}

/** Blueprint shape (spec "Ma trận cố định"): every task and slot is there, with a known template and a seed. */
export function checkBlueprint(bp: Blueprint): string[] {
  const errors: string[] = []
  const at = bp.pack || '(no pack)'
  if (!/^m\d+$/.test(bp.pack ?? '')) errors.push(`${at}: pack must look like m3`)
  if (!Number.isInteger(bp.seed)) errors.push(`${at}: missing seed`)
  if (bp.templateVersion !== 1) errors.push(`${at}: unknown templateVersion ${bp.templateVersion}`)
  if (!Number.isInteger(bp.version) || bp.version < 1) errors.push(`${at}: missing version`)
  for (const [part, tasks, specs] of [['English', ENGLISH, bp.english], ['Science', SCIENCE, bp.science]] as const)
    for (const t of tasks) {
      const s = (specs ?? {})[t as never] as { template?: string } | undefined
      if (!s) errors.push(`${at} ${part}: ${t} missing`)
      else if (!TEMPLATES[t].includes(s.template ?? '')) errors.push(`${at} ${part}: ${t} has template "${s.template}", expected ${TEMPLATES[t].join(' or ')}`)
    }
  const slots = (bp.oral ?? []).map((o) => o.slot)
  for (const o of ORAL) if (!slots.includes(o)) errors.push(`${at} Speaking: ${o} missing`)
  if (slots.join() !== ORAL.filter((o) => slots.includes(o)).join() || slots.length !== new Set(slots).size) errors.push(`${at} Speaking: slots must be O1–O9 in order`)
  return errors
}

/** Across all packs (C04): each of the 15 Parent Check questions is an O7–O9 card exactly once; pack ids and seeds differ. */
export function checkPacks(bps: Blueprint[], b: Banks): string[] {
  const errors: string[] = []
  const pcs = b.science.parentCheck.map((p) => p.id)
  const used = bps.flatMap((bp) => bp.oral.filter((o) => ['O7', 'O8', 'O9'].includes(o.slot)).flatMap((o) => o.cards))
  // Exactly once when the packs have the 15 O7–O9 slots between them; a partial set may only not repeat one.
  for (const id of pcs) { const n = used.filter((x) => x === id).length; if (n > 1 || (n === 0 && used.length >= pcs.length)) errors.push(`${id}: used ${n} times in O7–O9, expected once`) }
  for (const id of used) if (!pcs.includes(id)) errors.push(`${id}: not a Parent Check question`)
  for (const k of ['pack', 'seed'] as const) {
    const vals = bps.map((bp) => bp[k])
    if (new Set(vals).size !== vals.length) errors.push(`two packs share a ${k}`)
  }
  return errors
}

// ---------- Compiling one pack ----------

interface Ctx {
  bp: Blueprint
  b: Banks
  reg: Registry
  io: Io
  P: string
  problems: string[]
  facts: Set<string>
  assets: Set<string>
  /** Part + fact id → the slot it fills: one fact backs one scored item of a part (else one item gives another away). */
  slotOf: Map<string, string>
  prov: Provenance[]
}

const fact = (c: Ctx, where: string, id: string | null | undefined, what = 'fact'): Fact | null => {
  if (!id) { c.problems.push(`${where}: missing ${what}`); return null }
  const f = c.reg.facts.find((x) => x.id === id)
  if (!f) { c.problems.push(`${where}: no fact ${id}`); return null }
  c.facts.add(f.id)
  return f
}
const asset = (c: Ctx, where: string, id: string | null | undefined, what = 'asset'): AssetEntry | null => {
  if (!id) { c.problems.push(`${where}: missing ${what}`); return null }
  const a = c.reg.assets.find((x) => x.id === id)
  if (!a) c.problems.push(`${where}: no asset ${id}`)
  else c.assets.add(a.id)
  return a ?? null
}
/** The registry picture that shows a fact. */
const pictureOf = (c: Ctx, where: string, f: Fact) => {
  const a = c.reg.assets.find((x) => x.facts.includes(f.id))
  if (!a) c.problems.push(`${where}: fact ${f.id} has no picture in the asset registry`)
  else c.assets.add(a.id)
  return a ?? null
}
/** Marks the facts of a task's slots (and its example) as used in this part; a fact already used fails. */
const claimSlots = (c: Ctx, part: string, gid: string, ids: (string | null | undefined)[]) => {
  for (const id of ids) {
    if (!id) continue
    const prev = c.slotOf.get(`${part}|${id}`)
    if (prev && prev !== gid) c.problems.push(`${gid}: fact ${id} is already used by ${prev}`)
    else if (prev) c.problems.push(`${gid}: fact ${id} is used twice`)
    else c.slotOf.set(`${part}|${id}`, gid)
  }
}
const reviewerOf = (fs: Fact[]) => (fs.length && fs.every((f) => f.reviewer) ? [...new Set(fs.map((f) => f.reviewer))].join(', ') : null)
function addProv(c: Ctx, itemId: string, templateId: string, p: { from?: FactSource[]; cards?: string[]; facts?: Fact[]; reuseReason?: string; contentVersion: string }) {
  c.prov.push({
    itemId, templateId, generatedFrom: p.from ?? [], sourceCardIds: p.cards ?? [], factIds: (p.facts ?? []).map((f) => f.id),
    contentVersion: p.contentVersion, reviewer: reviewerOf(p.facts ?? []), ...(p.reuseReason && { reuseReason: p.reuseReason }), fingerprint: '',
  })
}
const fromFact = (f: Fact): FactSource => f.source
const itemSource = (fs: Fact[], fallback: Source): Source => {
  const s = fs.map((f) => f.source).find((x): x is { doc: Source['doc']; where: string } => 'doc' in x)
  return s ? derived(s) : derived(fallback)
}
/** The M1 or Mini Test group a new task copies its type, section, title and instruction from. */
const formatOf = (b: Banks, task: string) => {
  const id = (ENGLISH as string[]).includes(task) ? `M1.${task}` : `S.${task}`
  return b.originals.flatMap((t) => t.groups).find((g) => g.id === id)!
}
function base<G extends Group>(c: Ctx, task: string, type: G['type'], extra: Partial<G>): G {
  const f = formatOf(c.b, task)
  const sci = (SCIENCE as string[]).includes(task)
  return { id: `${c.P}.${sci ? 'S.' : ''}${task}`, type, subject: f.subject, section: f.section, title: f.title, instruction: f.instruction, source: { doc: f.source.doc, where: `${f.source.where} · format` }, items: [], ...extra } as unknown as G
}

/** Statement value + key for R3/R7 from one fact (plan §4.3 rule 1): a false one swaps exactly one value of the same domain. */
function statement(c: Ctx, where: string, f: Fact, truth: boolean, slot: FactSlot, r: () => number): { text: string; truth: boolean } | null {
  if (!f.frame?.includes('{value}')) { c.problems.push(`${where}: fact ${f.id} has no frame with {value}`); return null }
  const actual = String(f.value)
  let shown = actual
  if (!truth) {
    const pool = (domains(c.b)[f.domain ?? ''] ?? []).filter((v) => v !== actual && !agreement(f.frame!.replace('{value}', v)))
    const pick = slot.false ?? (pool.length ? pool[Math.floor(r() * pool.length)] : undefined)
    if (!pick) { c.problems.push(`${where}: no false value (fact ${f.id} has no domain)`); return null }
    if (f.domain && domains(c.b)[f.domain] && !domains(c.b)[f.domain].includes(pick)) c.problems.push(`${where}: false value "${pick}" is not in domain ${f.domain}`)
    shown = pick
  }
  const text = f.frame.replace('{value}', shown)
  const agree = agreement(text)
  if (agree) c.problems.push(`${where}: ${agree}`)
  // The key is computed from the fact, never taken from the plan.
  return { text, truth: shown === actual }
}
/** is/are agreement on generated sentences: "There are one …" or "is three …" fail. ponytail: word lists, not a parser. */
export function agreement(text: string): string | null {
  if (/\b(are|They’re|They're) (a|an|one)\b/i.test(text)) return `"${text}": are with one thing`
  if (/\bis (two|three|four|five|six|seven|eight|nine|ten)\b/i.test(text)) return `"${text}": is with many things`
  // A plural noun ends in s, but not in ss or us (dress, glass, bus are one thing).
  if (/^(They|We|You|The \w*[^\Wsu]s|The (children|people|men|women|mice|feet|teeth)) is\b/.test(text) || /^(I|He|She|It) are\b/.test(text) || /^I is\b/.test(text)) return `"${text}": is/are does not agree`
  return null
}

/** Number of tile orders that make the key; a word-order item must have exactly one. */
export function tileOrders(item: SpellItem, join: SpellGroup['join'], order: string[] = []): number {
  const text = joinTiles(item, order, join)
  if (!item.key.startsWith(text)) return 0
  if (order.length === item.tiles.length) return text === item.key ? 1 : 0
  return item.tiles.filter((t) => !order.includes(t.id)).reduce((n, t) => n + tileOrders(item, join, [...order, t.id]), 0)
}
/** Number of perfect matchings of questions to answers in a compatibility matrix (rows = questions). */
export function matchings(ok: boolean[][], row = 0, used: boolean[] = []): number {
  if (row === ok.length) return 1
  return ok[row].reduce((n, fits, j) => (fits && !used[j] ? n + matchings(ok, row + 1, Object.assign([...used], { [j]: true })) : n), 0)
}
/** Verb of a short answer → the first word of the questions it fits ("can't" → ca, "won't" → wo, "I am" ↔ "Are you"). */
const SHORT_VERB: Record<string, string> = { ca: 'can', wo: 'will', am: 'are' }
/** A short Yes/No answer fits every question with the same first word ("Yes, I can." ↔ "Can you …?"). */
export const shortFits = (q: string, a: string) => {
  const m = /^(?:yes|no), \w+ (\w+?)(?:n['’]t)?\.?$/i.exec(a.trim())
  const verb = m?.[1].toLowerCase()
  return !!verb && q.trim().split(' ')[0].toLowerCase() === (SHORT_VERB[verb] ?? verb)
}
const tilesOf = (texts: string[], r: () => number) => {
  let order = shuffle(texts.map((t, i) => ({ t, i })), r)
  if (order.every((x, i) => x.i === i) && order.length > 1) order = [...order.slice(1), order[0]]
  return order.map((x, i) => ({ id: `t${i + 1}`, text: x.t }))
}

function englishPart(c: Ctx): { groups: Group[]; cells: Cell[] } {
  const { bp, b, P } = c
  const cv = `${bp.pack}-en-v${bp.version}`
  const groups: Group[] = []
  const cells: Cell[] = []
  const trues = { R3: bp.n % 2 ? 3 : 2, R7: bp.n % 2 ? 2 : 3 }
  const keyWords = new Set([...(['R1', 'R2', 'R4'] as const).flatMap((t) => bp.english[t]?.words ?? []), String(bp.english.R2?.example ?? '')])
  ENGLISH.forEach((task, ti) => {
    const spec = bp.english[task]
    const before = c.problems.length
    const size = ENGLISH_SIZES[ti]
    const r = rng(taskSeed(bp.seed, task))
    const gid = `${P}.${task}`
    const id = (i: number) => `${gid}.${pad(i + 1)}`
    let g: Group | null = null
    if (!spec) { c.problems.push(`${bp.pack} English: ${task} missing`); cells.push({ part: 'English', task, template: '-', items: 0, problems: c.problems.slice(before) }); return }
    const slots = spec.slots ?? []
    claimSlots(c, 'English', gid, [...slots.map((s) => s.fact), typeof spec.example === 'string' && !spec.template.startsWith('spell') ? spec.example : (spec.example as Ref | null | undefined)?.fact])
    const need = (list: unknown[] | undefined, what: string) => { if ((list?.length ?? 0) !== size) c.problems.push(`${gid}: needs ${size} ${what}, has ${list?.length ?? 0}`) }
    switch (spec.template) {
      case 'listen-match-v1':
      case 'listen-colour-v1': {
        const colour = spec.template === 'listen-colour-v1'
        need(slots, 'slots')
        const img = asset(c, gid, spec.image, 'picture')
        const audio = asset(c, gid, spec.audio, 'recording')
        const ex = fact(c, `${gid} example`, spec.example as string | null, 'example fact')
        const fs = slots.map((s, i) => fact(c, `${id(i)} (${s.slot})`, s.fact))
        if (!img || !audio || !ex || fs.some((f) => !f)) break
        const all = [ex, ...(fs as Fact[])]
        const spot = (f: Fact): Spot => ({ id: f.entity.split(':').pop()!, label: f.spot?.label ?? '', at: f.spot?.at ?? [-1, -1], ...(f.spot?.tag && { tag: f.spot.tag }) })
        for (const f of all) {
          if (!f.spot?.label) c.problems.push(`${gid}: fact ${f.id} has no hotspot`)
          if (f.attribute !== (colour ? 'colour' : 'name')) c.problems.push(`${gid}: fact ${f.id} must be a ${colour ? 'colour' : 'name'}`)
          if (!img.facts.includes(f.id)) c.problems.push(`${gid}: fact ${f.id} is not in picture ${img.id}`)
        }
        const items = (fs as Fact[]).map((f, i) => ({ id: id(i), source: itemSource([f], formatOf(b, task).source), ref: colour ? spot(f).id : String(f.value) }))
        const common = { image: { src: img.path, alt: img.alt ?? '' }, audio: { src: audio.path }, items }
        if (colour) {
          const used = new Set(all.map((f) => String(f.value)))
          g = base<ColourGroup>(c, task, 'colour', {
            ...common, colours: b.speaking.colours.map((x) => x.text).filter((x) => used.has(x)), targets: (fs as Fact[]).map(spot),
            example: { target: spot(ex), colour: String(ex.value) }, key: Object.fromEntries((fs as Fact[]).map((f) => [spot(f).id, String(f.value)])),
          })
          for (const f of all) if (!used.has(String(f.value)) || !b.speaking.colours.some((x) => x.text === f.value)) c.problems.push(`${gid}: "${f.value}" is not a bank colour`)
        } else {
          if (!spec.distractor) c.problems.push(`${gid}: missing distractor name`)
          const names = (fs as Fact[]).map((f) => String(f.value))
          if (new Set([...names, String(ex.value), spec.distractor]).size !== 7) c.problems.push(`${gid}: the example, 5 names and the distractor must be 7 different names`)
          g = base<MatchGroup>(c, task, 'match', {
            ...common, names: shuffle([...names, spec.distractor ?? ''], r), people: (fs as Fact[]).map(spot),
            example: { name: String(ex.value), person: spot(ex) }, key: Object.fromEntries((fs as Fact[]).map((f) => [String(f.value), spot(f).id])),
          })
        }
        items.forEach((it, i) => addProv(c, it.id, spec.template, { from: [fromFact(fs[i]!), fromFact(ex)], facts: [fs[i]!, ex], contentVersion: cv }))
        break
      }
      case 'word-choice-v1': {
        need(spec.words, 'words')
        const ws = (spec.words ?? []).map((w, i) => wordOf(b, w) ?? (c.problems.push(`${id(i)}: no word ${w}`), null))
        if (ws.some((w) => !w)) break
        const keys = new Set([...keyWords].map((w) => bare(wordOf(b, w)?.text ?? w)))
        const pos = shuffle([0, 0, 0, 0, 1, 1, 1, 1], r)
        const items: ChoiceItem[] = []
        ws.forEach((w, i) => {
          const article = /^(a|an) /.test(w!.text)
          const pool = groupWords(b, w!.group).map((x) => wordOf(b, x)!).filter((x) => x && x.id !== w!.id && !keys.has(bare(x.text)) && /^(a|an) /.test(x.text) === article)
          const fixed = spec.distractors?.[w!.id]
          const d = fixed ? wordOf(b, fixed) : pool[Math.floor(r() * pool.length)]
          if (!d) { c.problems.push(`${id(i)}: missing distractor for ${w!.id}`); return }
          const options = pos[i] ? [d.text, w!.text] : [w!.text, d.text]
          items.push({ id: id(i), source: derived(w!.source), image: w!.image, options, key: w!.text })
          addProv(c, id(i), spec.template, { from: [{ bank: w!.id }, { bank: d.id }], cards: [w!.id, d.id], contentVersion: cv })
        })
        g = base<ChoiceGroup>(c, task, 'choice', { items })
        break
      }
      case 'spell-letters-v1': {
        need(spec.words, 'words')
        const ws = (spec.words ?? []).map((w, i) => wordOf(b, w) ?? (c.problems.push(`${id(i)}: no word ${w}`), null))
        const ex = typeof spec.example === 'string' ? wordOf(b, spec.example) : null
        if (!ex) c.problems.push(`${gid}: missing example word`)
        if (ws.some((w) => !w) || !ex) break
        const items: SpellItem[] = ws.map((w, i) => {
          const key = bare(w!.text)
          addProv(c, id(i), spec.template, { from: [{ bank: w!.id }], cards: [w!.id], contentVersion: cv })
          return { id: id(i), source: derived(w!.source), image: w!.image, tiles: tilesOf([...key].filter((ch) => /\p{L}/u.test(ch)), r), key }
        })
        const exKey = bare(ex.text)
        g = base<SpellGroup>(c, task, 'spell', { join: 'letters', example: `${tilesOf([...exKey], r).map((t) => t.text).join(' ')} → ${exKey}`, items })
        break
      }
      case 'mask-v1': {
        need(spec.words, 'words')
        need(spec.masks, 'masks')
        const short = new Set([...b.english.phonics.u, ...b.english.phonics.e].map((x) => x.text))
        const items: WriteItem[] = []
        ;(spec.words ?? []).forEach((wid, i) => {
          const w = wordOf(b, wid)
          const mask = spec.masks?.[i]
          if (!w || !mask) { c.problems.push(`${id(i)}: no word ${wid} or mask`); return }
          const key = bare(w.text)
          const blanks = [...mask].filter((ch) => ch === '_').length
          const workbook = b.english.ex3.some((x) => x.word === wid && x.mask === mask)
          if (blanks > 3 && !workbook) c.problems.push(`${id(i)}: mask "${mask}" has ${blanks} blanks; more than 3 only for a workbook mask`)
          items.push({ id: id(i), source: derived(w.source), image: w.image, mask, key })
          addProv(c, id(i), spec.template, { from: [{ bank: wid }], cards: [wid], contentVersion: cv })
        })
        if (items.filter((it) => short.has(it.key)).length < 2) c.problems.push(`${gid}: needs 2 or more short u/e words from E (Page 4 phonics)`)
        g = base<WriteGroup>(c, task, 'write', { items })
        break
      }
      case 'picture-statement-v1':
      case 'shared-scene-yesno-v1': {
        const shared = spec.template === 'shared-scene-yesno-v1'
        need(slots, 'slots')
        const scene = shared ? asset(c, gid, spec.scene, 'scene picture') : null
        const fs = slots.map((s, i) => fact(c, `${id(i)} (${s.slot})`, s.fact))
        if (fs.some((f) => !f) || (shared && !scene)) break
        const n = trues[task as 'R3' | 'R7']
        const truth = shuffle([...Array(size)].map((_, i) => i < n), r)
        const opts = shared ? ['YES', 'NO'] : ['✓', '✗']
        const items: ChoiceItem[] = []
        fs.forEach((f, i) => {
          const at = id(i)
          const st = statement(c, at, f!, truth[i], slots[i], r)
          const pic = shared ? null : pictureOf(c, at, f!)
          if (shared && !scene!.facts.includes(f!.id)) c.problems.push(`${at}: fact ${f!.id} is not in scene ${scene!.id}`)
          if (!st || (!shared && !pic)) return
          items.push({ id: at, source: itemSource([f!], formatOf(b, task).source), prompt: st.text, ...(pic && { image: pic.path }), key: st.truth ? opts[0] : opts[1] })
          addProv(c, at, spec.template, { from: [fromFact(f!)], facts: [f!], contentVersion: cv })
        })
        g = base<ChoiceGroup>(c, task, 'choice', { options: opts, items, ...(scene && { image: { src: scene.path, alt: scene.alt ?? '' } }) })
        break
      }
      case 'word-order-v1': {
        need(slots, 'slots')
        const sentence = (ref: Ref, at: string): { tiles: string[]; key: string; src: FactSource; facts: Fact[]; cards: string[] } | null => {
          if (ref.bank === 'E7-ex') return { ...b.english.ex7.example, src: { bank: 'E7-01' }, facts: [], cards: ['E7-01'] }
          if (ref.bank) {
            const m = /^E7-(\d+)$/.exec(ref.bank)
            const it = m && b.english.ex7.items.find((x) => x.n === Number(m[1]))
            if (!it) { c.problems.push(`${at}: no E7 sentence ${ref.bank}`); return null }
            return { tiles: it.tiles, key: it.key, src: { bank: ref.bank }, facts: [], cards: [ref.bank] }
          }
          const f = fact(c, at, ref.fact)
          if (!f) return null
          if (f.kind !== 'sentence' || !Array.isArray(f.value)) { c.problems.push(`${at}: fact ${f.id} must be a sentence with tiles`); return null }
          const tiles = f.value as string[]
          return { tiles, key: tiles.join(' ').replace(/ ([?.!,])/g, '$1'), src: f.source, facts: [f], cards: [] }
        }
        const got = slots.map((s, i) => sentence(s, `${id(i)} (${s.slot})`))
        const ex = spec.example && typeof spec.example === 'object' ? sentence(spec.example, `${gid} example`) : null
        if (got.some((x) => !x)) break
        const items: SpellItem[] = got.map((s, i) => {
          const it: SpellItem = { id: id(i), source: s!.facts.length ? itemSource(s!.facts, formatOf(b, task).source) : derived(cardOf(b, s!.cards[0])!.source), tiles: tilesOf(s!.tiles, r), key: s!.key }
          const orders = tileOrders(it, 'words')
          if (orders !== 1) c.problems.push(`${id(i)}: tiles make "${s!.key}" in ${orders} orders, expected exactly one`)
          const agree = agreement(s!.key)
          if (agree) c.problems.push(`${id(i)}: ${agree}`)
          addProv(c, id(i), spec.template, { from: [s!.src], facts: s!.facts, cards: s!.cards, contentVersion: cv })
          return it
        })
        g = base<SpellGroup>(c, task, 'spell', { join: 'words', items, ...(ex && { example: `${tilesOf(ex.tiles, r).map((t) => t.text).join(' / ')} → ${ex.key}` }) })
        break
      }
      case 'qa-match-v1': {
        need(slots, 'slots')
        const pair = (ref: Ref, at: string): { q: string; a: string; src: FactSource; facts: Fact[]; cards: string[] } | null => {
          if (ref.bank) {
            const id6 = /^E6-(\d+)$/.exec(ref.bank)
            const e6 = id6 && b.english.ex6.items.find((x) => x.n === Number(id6[1]))
            if (e6) return { q: e6.q, a: b.english.ex6.answers[e6.key], src: { bank: ref.bank }, facts: [], cards: [ref.bank] }
            const card = cardOf(b, ref.bank)
            if (card?.kind === 'oral' && /^(P4|EA)-/.test(ref.bank)) {
              const a = card.example.split(' / ')[ref.alt ?? 0]
              if (a && !a.includes('…') && !/\w\/\w/.test(a)) return { q: card.prompt, a, src: { bank: ref.bank }, facts: [], cards: [ref.bank] }
            }
            c.problems.push(`${at}: no question–answer pair ${ref.bank}${ref.alt ? ` (answer ${ref.alt})` : ''}`)
            return null
          }
          const f = fact(c, at, ref.fact)
          if (!f) return null
          const v = f.value as string[]
          if (f.kind !== 'qa' || f.attribute !== 'pair' || !Array.isArray(v) || v.length !== 2) { c.problems.push(`${at}: fact ${f.id} must be a qa pair [question, answer]`); return null }
          return { q: v[0], a: v[1], src: f.source, facts: [f], cards: [] }
        }
        const ps = slots.map((s, i) => pair(s, `${id(i)} (${s.slot})`))
        const ex = spec.example && typeof spec.example === 'object' ? pair(spec.example, `${gid} example`) : (c.problems.push(`${gid}: missing example pair`), null)
        const mx = fact(c, `${gid}`, spec.matrix, 'compatibility matrix fact')
        if (ps.some((p) => !p) || !ex || !mx) break
        const compat = (mx.value as string[][]).filter((x) => Array.isArray(x) && x.length === 2)
        if (mx.kind !== 'qa' || mx.attribute !== 'compatible') c.problems.push(`${gid}: fact ${mx.id} must be a qa compatibility matrix`)
        const listed = (q: string, a: string) => compat.some(([x, y]) => norm(x) === norm(q) && norm(y) === norm(a))
        for (const p of ps) if (!listed(p!.q, p!.a)) c.problems.push(`${gid}: matrix ${mx.id} does not list "${p!.q}" → "${p!.a}"`)
        const ok = ps.map((p) => ps.map((o) => listed(p!.q, o!.a) || shortFits(p!.q, o!.a)))
        const n = matchings(ok)
        if (n !== 1) c.problems.push(`${gid}: ${n} ways to match the questions and answers, expected exactly one`)
        if (ps.some((p) => listed(p!.q, ex.a) || shortFits(p!.q, ex.a))) c.problems.push(`${gid}: the example answer also fits a question`)
        const letters = 'ABCDEF'
        const order = shuffle([ex, ...ps.map((p) => p!)], r)
        const label = (p: { a: string }) => `${letters[order.indexOf(p as never)]}. ${p.a}`
        const items: ChoiceItem[] = ps.map((p, i) => {
          addProv(c, id(i), spec.template, { from: [p!.src, mx.source], facts: [...p!.facts, mx], cards: p!.cards, contentVersion: cv })
          return { id: id(i), source: p!.facts.length ? itemSource(p!.facts, formatOf(b, task).source) : derived(cardOf(b, p!.cards[0])?.source ?? formatOf(b, task).source), prompt: p!.q, key: label(p!) }
        })
        g = base<ChoiceGroup>(c, task, 'choice', { example: `${ex.q} → ${label(ex)}`, options: order.filter((p) => p !== ex).map(label), unique: true, items })
        break
      }
      default:
        c.problems.push(`${gid}: unknown template ${spec.template}`)
    }
    if (g && g.items.length !== size) c.problems.push(`${gid}: has ${g.items.length} items, expected ${size}`)
    if (g && c.problems.length === before) groups.push(g)
    cells.push({ part: 'English', task, template: spec.template, items: c.problems.length === before ? size : 0, problems: c.problems.slice(before) })
  })
  return { groups, cells }
}

function scienceItems(c: Ctx, task: ScienceTask, spec: ScienceSpec, g: Group, cv: string): (ChoiceItem | WriteItem)[] | null {
  const { b, P } = c
  const id = (i: number) => `${P}.S.${task}.${pad(i + 1)}`
  const target = formatOf(b, task)
  const out: (ChoiceItem | WriteItem)[] = []
  const ok = (spec.from ?? []).map((src, i) => {
    const at = id(i)
    const orig = /^S\.[ABC]\d\.\d\d$/.test(src) ? b.originals.flatMap((t) => t.groups).flatMap((x) => x.items.map((it) => ({ g: x, it }))).find((x) => x.it.id === src) : null
    const card = orig ? null : cardOf(b, src)
    const from = orig ? orig : card?.kind === 'closed' ? { g: card.group, it: card.group.items[0] } : null
    if (!from) { c.problems.push(`${at}: no science item ${src}`); return false }
    if (orig && !spec.reuseReason) { c.problems.push(`${at}: ${src} is a Mini Test item and needs a reuseReason`); return false }
    const it = from.it as ChoiceItem
    const imgId = spec.images?.[i]
    const pic = spec.images ? asset(c, at, imgId, 'variant picture') : null
    if (spec.images && !pic) return false
    const opts = it.options ?? (from.g as ChoiceGroup).options ?? []
    let key = it.key
    if (g.type === 'choice' && (g as ChoiceGroup).options) {
      const k = (g as ChoiceGroup).options!.find((o) => o.toLowerCase() === key.toLowerCase() || o.toLowerCase().endsWith(` · ${key.toLowerCase()}`))
      if (!k) { c.problems.push(`${at}: key "${key}" of ${src} is not a ${target.id} option`); return false }
      key = k
    } else if (g.type === 'write') key = key.toLowerCase()
    const prompt = spec.prompt === false ? undefined : it.prompt?.replace(/:$/, '')
    const image = pic?.path ?? it.image
    const item = g.type === 'write'
      ? { id: at, source: it.source, ...(prompt && { prompt }), ...(image && { image }), key }
      : { id: at, source: it.source, ...(prompt && { prompt }), ...(image && { image }), ...(!(g as ChoiceGroup).options && { options: opts }), key }
    out.push(item)
    addProv(c, at, spec.template, { from: [{ bank: src }, ...(pic ? [{ asset: pic.id }] : [])], cards: [src], contentVersion: cv, reuseReason: orig ? spec.reuseReason : undefined })
    return true
  }).every(Boolean)
  return ok ? out : null
}

function sciencePart(c: Ctx): { groups: Group[]; cells: Cell[] } {
  const { bp, b, P } = c
  const cv = `${bp.pack}-sc-v${bp.version}`
  const groups: Group[] = []
  const cells: Cell[] = []
  SCIENCE.forEach((task, ti) => {
    const spec = bp.science[task]
    const before = c.problems.length
    const size = SCIENCE_SIZES[ti]
    const gid = `${P}.S.${task}`
    const id = (i: number) => `${gid}.${pad(i + 1)}`
    if (!spec) { c.problems.push(`${bp.pack} Science: ${task} missing`); cells.push({ part: 'Science', task, template: '-', items: 0, problems: c.problems.slice(before) }); return }
    const target = formatOf(b, task)
    let g: Group | null = null
    claimSlots(c, 'Science', gid, (spec.slots ?? []).map((s) => s.fact))
    if (spec.template === 'science-bank-v1') {
      if ((spec.from?.length ?? 0) !== size) c.problems.push(`${gid}: needs ${size} items, has ${spec.from?.length ?? 0}`)
      const shell = target.type === 'write'
        ? base<WriteGroup>(c, task, 'write', { bank: task === 'C1' ? [...(b.science.exercises.S3B.options ?? [])] : (target as WriteGroup).bank })
        : base<ChoiceGroup>(c, task, 'choice', (target as ChoiceGroup).options ? { options: (target as ChoiceGroup).options } : {})
      const items = scienceItems(c, task, spec, shell, cv)
      if (items) g = { ...shell, items } as Group
    } else if (spec.template === 'plant-label-v1') {
      const img = asset(c, gid, spec.image, 'plant picture')
      const fs = (spec.slots ?? []).map((s, i) => fact(c, `${id(i)} (${s.slot})`, s.fact))
      if ((spec.slots?.length ?? 0) !== size) c.problems.push(`${gid}: needs ${size} slots`)
      if (img && fs.every(Boolean)) {
        const t = target as LabelGroup
        const slots = (fs as Fact[]).map((f) => ({ id: f.entity.split(':').pop()!, label: f.spot?.label ?? '', at: f.spot?.at ?? ([-1, -1] as Point) }))
        for (const f of fs as Fact[]) {
          if (!t.labels.some((l) => l.id === f.value)) c.problems.push(`${gid}: fact ${f.id} value "${f.value}" is not a plant part`)
          if (!img.facts.includes(f.id)) c.problems.push(`${gid}: fact ${f.id} is not in picture ${img.id}`)
        }
        if (new Set((fs as Fact[]).map((f) => f.value)).size !== 4) c.problems.push(`${gid}: needs flower, leaf, stem and roots once each`)
        const items = slots.map((s, i) => ({ id: id(i), ref: s.id, source: itemSource([fs[i]!], target.source) }))
        g = base<LabelGroup>(c, task, 'label', { image: { src: img.path, alt: img.alt ?? '' }, labels: t.labels, slots, key: Object.fromEntries((fs as Fact[]).map((f, i) => [slots[i].id, String(f.value)])), items })
        items.forEach((it, i) => addProv(c, it.id, spec.template, { from: [fromFact(fs[i]!)], facts: [fs[i]!], contentVersion: cv }))
      }
    } else if (spec.template === 'bend-twist-v1') {
      const fs = (spec.slots ?? []).map((s, i) => fact(c, `${id(i)} (${s.slot})`, s.fact))
      if ((spec.slots?.length ?? 0) !== size) c.problems.push(`${gid}: needs ${size} slots`)
      if (fs.every(Boolean)) {
        const items: WriteItem[] = []
        ;(fs as Fact[]).forEach((f, i) => {
          const pic = pictureOf(c, id(i), f)
          if (!['bent', 'twisted'].includes(String(f.value))) c.problems.push(`${id(i)}: fact ${f.id} must be bent or twisted`)
          if (pic) items.push({ id: id(i), source: itemSource([f], target.source), image: pic.path, key: String(f.value) })
          addProv(c, id(i), spec.template, { from: [fromFact(f)], facts: [f], contentVersion: cv })
        })
        g = base<WriteGroup>(c, task, 'write', { bank: (target as WriteGroup).bank, items })
      }
    } else c.problems.push(`${gid}: unknown template ${spec.template}`)
    if (g && g.items.length !== size) c.problems.push(`${gid}: has ${g.items.length} items, expected ${size}`)
    if (g && c.problems.length === before) groups.push(g)
    cells.push({ part: 'Science', task, template: spec.template, items: c.problems.length === before ? size : 0, problems: c.problems.slice(before) })
  })
  return { groups, cells }
}

function oralPart(c: Ctx): { cards: OralCard[]; headings: string[]; cells: Cell[] } {
  const { bp, b, P } = c
  const cv = `${bp.pack}-or-v${bp.version}`
  const cards: OralCard[] = []
  const headings: string[] = []
  const cells: Cell[] = []
  ORAL.forEach((slot, k) => {
    const spec = bp.oral.find((o) => o.slot === slot)
    const before = c.problems.length
    const cid = `${P}.${slot}`
    if (!spec) { c.problems.push(`${bp.pack} Speaking: ${slot} missing`); cells.push({ part: 'Speaking', task: slot, template: '-', items: 0, problems: c.problems.slice(before) }); return }
    const found = spec.cards.map((id) => { const x = cardOf(b, id); if (x?.kind !== 'oral') c.problems.push(`${cid}: no speaking card ${id}`); return x?.kind === 'oral' ? x : null })
    if (slot === 'O2' ? spec.cards.length !== 2 : spec.cards.length !== 1) c.problems.push(`${cid}: needs ${slot === 'O2' ? 'two cards' : 'one card'}`)
    if (k >= 6 && !spec.cards.every((id) => id.startsWith(`PC${k - 5}-`))) c.problems.push(`${cid}: must be a PC${k - 5} Parent Check card`)
    const pic = spec.image !== undefined ? asset(c, cid, spec.image, 'picture') : null
    if (found.every(Boolean) && (spec.image === undefined || pic)) {
      const j = joinOral(found as OralCard[])
      const card: OralCard = {
        ...j, id: cid, bank: j.bank,
        ...(slot === 'O6' && { prompt: 'Look and describe.' }),
        ...(slot === 'O1' && { criterion: O1_CRITERION }),
        ...(pic && { image: pic.path }),
      }
      cards.push(card)
      headings.push(headingOf(slot, spec.cards))
      addProv(c, cid, 'oral-card-v1', { from: spec.cards.map((bank) => ({ bank })), cards: spec.cards, contentVersion: cv })
    }
    cells.push({ part: 'Speaking', task: slot, template: 'oral-card-v1', items: c.problems.length === before ? 1 : 0, problems: c.problems.slice(before) })
  })
  return { cards, headings, cells }
}

/** Every item's semantic fingerprint (design D5): skill, template, concept, fact, picture and key; never order, number or id. */
export function semantic(g: Group, it: { id: string; prompt?: string; mask?: string; image?: string; key?: string; ref?: string }) {
  const key = it.key ?? (g.type === 'match' || g.type === 'colour' || g.type === 'label' ? `${it.ref}=${g.key[it.ref!]}` : '')
  return { concept: norm(it.prompt ?? it.mask ?? ''), visual: it.image ?? g.image?.src ?? '', key: norm(key) }
}
const fingerprintOf = (skill: string, templateId: string, facts: string[], s: ReturnType<typeof semantic>) => sha256(canonical({ skill, templateId, fact: [...facts].sort(), ...s }))

/** One pack: the three parts, provenance, the cell list of the skeleton and every problem. Parts with a gap are null. */
export function compilePack(bp: Blueprint, reg: Registry, io: Io, b: Banks = realBanks()): Compiled {
  const P = bp.pack.toUpperCase()
  const c: Ctx = { bp, b, reg, io, P, problems: [], facts: new Set(), assets: new Set(), slotOf: new Map(), prov: [] }
  const shape = checkBlueprint(bp)
  if (shape.length) return { pack: bp.pack, english: null, science: null, oral: null, provenance: [], cells: [], errors: shape, facts: [], assets: [], links: {}, parts: { english: [], science: [], oral: [] } }
  const en = englishPart(c)
  const sc = sciencePart(c)
  const or = oralPart(c)
  const n = bp.n
  const done = (cells: Cell[]) => cells.every((x) => !x.problems.length)
  const englishC: Content | null = done(en.cells) ? { testId: `mock-test-${n}-english`, title: `Mock Test ${n} · English`, contentVersion: `${bp.pack}-en-v${bp.version}`, timeLimitMin: 40, soundCheck: '/content/sound-check.mp3', groups: en.groups } : null
  const scienceC: Content | null = done(sc.cells) ? { testId: `mock-test-${n}-science`, title: `Mock Test ${n} · Science`, contentVersion: `${bp.pack}-sc-v${bp.version}`, groups: sc.groups } : null
  const oralC: OralExam | null = done(or.cells) ? { testId: `mock-test-${n}-oral`, title: `Mock Test ${n} · Speaking`, contentVersion: `${bp.pack}-or-v${bp.version}`, pack: bp.pack, groups: [], cards: or.cards, headings: or.headings } : null
  // Fingerprints for every scored item that compiled.
  for (const g of [...en.groups, ...sc.groups])
    for (const it of g.items) {
      const p = c.prov.find((x) => x.itemId === it.id)
      if (p) p.fingerprint = fingerprintOf(g.id.split('.').pop()!, p.templateId, p.factIds, semantic(g, it as never))
    }
  for (const card of or.cards) { const p = c.prov.find((x) => x.itemId === card.id); if (p) p.fingerprint = sha256(canonical({ skill: card.id.split('.').pop(), templateId: p.templateId, cards: p.sourceCardIds })) }
  const links: Record<string, string[]> = {}
  for (const g of [...en.groups, ...sc.groups]) links[g.id] = bp.links?.[g.id.split('.').pop()!] ?? TASK_LINKS[g.id.split('.').pop()!]
  or.cards.forEach((card, k) => { links[card.id] = [...new Set(bp.oral[k].cards.map((id) => lessonOf(b, id)!))] })
  return { pack: bp.pack, english: englishC, science: scienceC, oral: oralC, provenance: c.prov, cells: [...en.cells, ...sc.cells, ...or.cells], errors: c.problems, facts: [...c.facts].sort(), assets: [...c.assets].sort(), links, parts: { english: en.groups, science: sc.groups, oral: or.cards } }
}

// ---------- Validators on compiled packs (task 3.4) ----------

const TAG_RE = /<\s*(text|title|desc|script)\b/i
/** The build fails on any message (C01–C06, D5): matrix, checkContent, provenance, duplicates, answer leaks, unsafe SVG, id clashes, key balance. */
export function checkMockPacks(packs: Compiled[], originals: Content[], io: Io, b: Banks = realBanks()): string[] {
  const errors: string[] = []
  const exists = (src: string) => io.exists(src)
  const ids = new Map<string, string>()
  for (const t of originals) { ids.set(t.testId, t.testId); for (const g of t.groups) { ids.set(g.id, t.testId); for (const it of g.items) ids.set(it.id, t.testId) } }
  const claim = (id: string, owner: string) => { if (ids.has(id) && ids.get(id) !== owner) errors.push(`${id}: id already used by ${ids.get(id)}`); ids.set(id, owner) }
  const r3 = new Map<number, number>()
  for (const p of packs) {
    const n = Number(p.pack.slice(1))
    for (const c of [p.english, p.science]) {
      if (!c) continue
      claim(c.testId, c.testId)
      for (const g of c.groups) { claim(g.id, c.testId); for (const it of g.items) claim(it.id, c.testId) }
      for (const e of checkContent(c, exists)) errors.push(`${c.testId}: ${e}`)
      const full = score(c, keyAnswers(c))
      if (full.correct !== full.total) errors.push(`${c.testId}: the key answers score ${full.correct}/${full.total}`)
      const fps = new Map<string, string>()
      for (const g of c.groups) {
        const keys = g.type === 'match' ? Object.keys(g.key) : g.type === 'colour' || g.type === 'label' ? Object.values(g.key) : g.items.map((it) => (it as ChoiceItem).key)
        const words = new Set(keys.flatMap((k) => norm(k).split(' ')).filter((w) => w.length > 2 && !['yes', 'the'].includes(w)))
        const leaks = (where: string, text: string | undefined) => {
          if (!text) return
          const ws = norm(text.replace(/[-_/]/g, ' ').replace(/\.\w+$/, '')).split(' ')
          // Also a word that starts the key or that the key starts, from 4 letters: twist ↔ twisted, root ↔ roots.
          const hit = (w: string) => [...words].find((k) => k === w || (Math.min(k.length, w.length) >= 4 && (k.startsWith(w) || w.startsWith(k))))
          for (const w of ws) { const k = hit(w); if (k) errors.push(`${g.id}: ${where} "${text}" contains the key "${k}"`) }
        }
        for (const src of [g.image?.src, g.audio?.src, ...g.items.map((it) => (it as { image?: string }).image)]) {
          if (!src) continue
          if (/\/content\/mock-tests\//.test(src)) leaks('file name', src.split('/').pop())
          if (src.endsWith('.svg')) {
            const svg = new TextDecoder().decode(io.read(src) ?? new Uint8Array())
            if (TAG_RE.test(svg)) errors.push(`${g.id}: ${src} has a text, title, desc or script element`)
            if (/(?:xlink:)?href\s*=\s*["'](?!#)/i.test(svg)) errors.push(`${g.id}: ${src} links outside the file`)
          }
        }
        leaks('alt text', g.image?.alt)
        for (const s of [...(g.type === 'match' ? g.people : []), ...(g.type === 'colour' ? g.targets : []), ...(g.type === 'label' ? g.slots : [])]) { leaks('label', s.label); leaks('hotspot id', s.id) }
        if (g.type === 'write') for (const it of g.items) if (it.prompt && !it.mask && norm(it.prompt).split(' ').includes(norm(it.key))) errors.push(`${it.id}: the prompt "${it.prompt}" shows the key`)
        if (g.id.endsWith('.R1')) {
          const first = g.items.filter((it) => (it as ChoiceItem).options?.[0] === (it as ChoiceItem).key).length
          if (first !== 4) errors.push(`${g.id}: the key is the first option ${first} times, expected 4 of 8`)
        }
        if (g.id.endsWith('.R3') || g.id.endsWith('.R7')) {
          const t = g.items.filter((it) => ['✓', 'YES'].includes((it as ChoiceItem).key)).length
          if (t !== 2 && t !== 3) errors.push(`${g.id}: ${t} true statements, expected 2 or 3`)
          if (g.id.endsWith('.R3')) r3.set(n, t)
        }
        for (const it of g.items) {
          const pv = p.provenance.find((x) => x.itemId === it.id)
          if (!pv || !pv.templateId || !(pv.generatedFrom.length || pv.factIds.length || pv.sourceCardIds.length)) { errors.push(`${it.id}: missing provenance`); continue }
          if (fps.has(pv.fingerprint)) errors.push(`${it.id}: same fingerprint as ${fps.get(pv.fingerprint)}`)
          fps.set(pv.fingerprint, it.id)
        }
      }
    }
    if (p.english) {
      const sizes = p.english.groups.map((g) => g.items.length).join()
      if (p.english.groups.map((g) => g.id.split('.').pop()).join() !== ENGLISH.join() || sizes !== ENGLISH_SIZES.join()) errors.push(`${p.english.testId}: groups must be ${ENGLISH.join(', ')} with ${ENGLISH_SIZES.join(', ')} items`)
      const sec = (s: string) => p.english!.groups.filter((g) => g.section === s).reduce((x, g) => x + g.items.length, 0)
      if (sec('Listening') !== 10 || sec('Reading & Writing') !== 38) errors.push(`${p.english.testId}: needs Listening 10 and Reading & Writing 38`)
      if (p.english.timeLimitMin !== 40 || !p.english.soundCheck) errors.push(`${p.english.testId}: needs 40 minutes and a sound check`)
      const said = p.english.groups.filter((g) => /\.R[357]$/.test(g.id)).flatMap((g) => g.items.map((it) => (it as ChoiceItem).prompt ?? (it as ChoiceItem).key))
      const pos = domains(b).position
      if (!said.some((s) => pos.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(s)))) errors.push(`${p.english.testId}: R3, R5–R7 need a position sentence`)
      if (!said.some((s) => /\b\w+ing\b/.test(s))) errors.push(`${p.english.testId}: R3, R5–R7 need an action sentence`)
      if (!said.some((s) => /\bare\b/i.test(s)) || !said.some((s) => /\bis\b/i.test(s))) errors.push(`${p.english.testId}: R3, R5–R7 need is and are sentences`)
    }
    if (p.science) {
      const c = p.science
      if (c.groups.map((g) => g.id.split('.').pop()).join() !== SCIENCE.join() || c.groups.map((g) => g.items.length).join() !== SCIENCE_SIZES.join()) errors.push(`${c.testId}: groups must be ${SCIENCE.join(', ')} with ${SCIENCE_SIZES.join(', ')} items`)
      const sec = (s: string) => c.groups.filter((g) => g.section === s).reduce((x, g) => x + g.items.length, 0)
      if (sec('Living things') !== 9 || sec('Sound') !== 11 || sec('Materials') !== 10) errors.push(`${c.testId}: needs Living things 9, Sound 11, Materials 10`)
      if (c.timeLimitMin || c.soundCheck || c.groups.some((g) => g.audio)) errors.push(`${c.testId}: Science has no timer and no audio`)
    }
    if (p.oral) {
      claim(p.oral.testId, p.oral.testId)
      for (const card of p.oral.cards) claim(card.id, p.oral.testId)
      if (p.oral.cards.length !== 9 || p.oral.headings.length !== 9) errors.push(`${p.oral.testId}: needs 9 cards with headings`)
      const sci = p.oral.cards.filter((x) => x.source.doc === 'S').length
      if (sci !== 3) errors.push(`${p.oral.testId}: needs 6 English and 3 Science cards, has ${sci} Science`)
      for (const card of p.oral.cards) {
        if (!card.example.trim() || !card.criterion.trim()) errors.push(`${card.id}: needs an example and a criterion`)
        for (const src of [card.image ?? []].flat()) if (!exists(src)) errors.push(`${card.id}: missing file ${src}`)
        if (!p.provenance.some((x) => x.itemId === card.id)) errors.push(`${card.id}: missing provenance`)
      }
    }
    const tests = [p.english, p.science].filter((x): x is Content => !!x)
    const linked = Object.fromEntries(Object.entries(p.links).filter(([k]) => tests.some((t) => t.groups.some((g) => g.id === k))))
    for (const e of checkLinks(tests, b.lessons, linked, [], b.bankIds)) errors.push(`${p.pack} links: ${e}`)
    for (const card of p.oral?.cards ?? []) for (const l of p.links[card.id] ?? []) if (!b.lessons.some((x) => x.id === l)) errors.push(`${card.id}: no lesson ${l}`)
  }
  // R3 true counts alternate from pack to pack (plan §3.1).
  const ns = [...r3.keys()].sort((x, y) => x - y)
  for (let i = 1; i < ns.length; i++) if (ns[i] === ns[i - 1] + 1 && r3.get(ns[i]) === r3.get(ns[i - 1])) errors.push(`M${ns[i]}.R3: same true/false pattern count as M${ns[i - 1]}.R3`)
  return errors
}

const TRACK_FIELDS = ['sha256', 'durationSec', 'voices', 'tool', 'licence', 'sceneVersion', 'scriptVersion'] as const
/** Every MP3 of a written pack (task 3.3): a full tracks.json row whose sha256 is the file's. Each message names the MP3. */
export function checkTracks(rows: TrackRow[], packs: Compiled[], io: Io): string[] {
  const errors: string[] = []
  for (const p of packs)
    for (const g of p.english?.groups ?? []) {
      const src = g.audio?.src
      if (!src?.startsWith('/content/mock-tests/')) continue
      const row = rows.find((r) => r.path === src)
      if (!row) { errors.push(`${src}: no row in tracks.json`); continue }
      for (const k of TRACK_FIELDS) {
        const v = row[k] as unknown
        if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) errors.push(`${src}: tracks.json row has no ${k}`)
      }
      if (!('reviewer' in row)) errors.push(`${src}: tracks.json row has no reviewer (null until reviewed)`)
      const data = io.read(src)
      if (!data) errors.push(`${src}: missing file`)
      else if (sha256(data) !== row.sha256) errors.push(`${src}: sha256 does not match tracks.json`)
    }
  return errors
}
/**
 * A listening script says only what its picture shows (task 3.2): every fact it names is in the group's picture, every key
 * fact (and the example) is said, each line says the values of its facts, and the script belongs to the group's MP3.
 */
export function checkScripts(scripts: Script[], packs: Compiled[], reg: Registry): string[] {
  const errors: string[] = []
  for (const p of packs)
    for (const g of p.english?.groups ?? []) {
      if (!g.audio?.src.startsWith('/content/mock-tests/')) continue
      const sc = scripts.find((x) => x.group === g.id)
      if (!sc) { errors.push(`${g.id}: no listening script`); continue }
      if (`/content/mock-tests/v1/${sc.file}` !== g.audio.src) errors.push(`${g.id} script: speaks ${sc.file}, the group plays ${g.audio.src}`)
      const pic = reg.assets.find((a) => a.path === g.image?.src)
      if (!pic || pic.id !== sc.scene) errors.push(`${g.id} script: scene ${sc.scene} is not the group's picture`)
      const said = new Set(sc.lines.flatMap((l) => l.factIds ?? []))
      for (const id of said) if (!pic?.facts.includes(id)) errors.push(`${g.id} script: fact ${id} is not in the picture`)
      const keyFacts = new Set(g.items.flatMap((it) => p.provenance.find((x) => x.itemId === it.id)?.factIds ?? []))
      for (const id of keyFacts) if (!said.has(id)) errors.push(`${g.id} script: never says fact ${id}`)
      for (const l of sc.lines)
        for (const id of l.factIds ?? []) {
          const f = reg.facts.find((x) => x.id === id)
          if (f && !l.text.toLowerCase().includes(String(f.value).toLowerCase())) errors.push(`${g.id} script: "${l.text}" does not say "${f.value}" (fact ${id})`)
        }
    }
  return errors
}

// ---------- Reports (task 4.2) ----------

/** Baseline fingerprints of the original tests (design D5): concept, picture, key per item. */
export function baseline(originals: Content[]) {
  return originals.filter((t) => t.testId !== 'discovery-garden').flatMap((t) => t.groups.flatMap((g) => g.items.map((it) => ({ itemId: it.id, task: g.id, ...semantic(g, it as never) }))))
}
const triple = (s: { concept: string; visual: string; key: string }) => `${s.concept}|${s.visual}|${s.key}`

export function noveltyReport(packs: Compiled[], originals: Content[]): string {
  const base = baseline(originals)
  const seen = new Set(base.filter((x) => /^M[12]\.R/.test(x.task)).map(triple))
  const keysM = new Set(base.filter((x) => /^M[12]\.R/.test(x.task)).map((x) => x.key))
  const scienceBase = new Set(base.filter((x) => x.task.startsWith('S.')).map(triple))
  const lines = ['# Novelty (generated by `npm run mock-tests`, do not edit)', '', 'English R1–R7: an item is new when its (prompt, picture, key) is not in Mock 1 or Mock 2 (design D5). Target ≥ 80 %; a lower rate needs a written exception before release (plan §5.3).', '']
  lines.push('| Pack | R1–R7 compiled | New | Rate | Same key word as M1/M2 (info) |', '|---|---:|---:|---:|---|')
  const details: string[] = []
  for (const p of packs) {
    const items = p.parts.english.filter((g) => /\.R\d$/.test(g.id)).flatMap((g) => g.items.map((it) => ({ g, it, s: semantic(g, it as never) })))
    const novel = items.filter((x) => !seen.has(triple(x.s)))
    const same = items.filter((x) => keysM.has(x.s.key)).map((x) => `${x.it.id} "${x.s.key}"`)
    const rate = items.length ? `${Math.round((novel.length / items.length) * 100)} %` : '–'
    lines.push(`| ${p.pack} | ${items.length}/38${items.length < 38 ? ' (so far)' : ''} | ${novel.length} | ${rate} | ${same.join(', ') || '–'} |`)
    const sci = p.parts.science.flatMap((g) => g.items.map((it) => ({ g, it, s: semantic(g, it as never) })))
    const reused = p.provenance.filter((x) => x.reuseReason)
    details.push(`## ${p.pack}`, '', `- Science items compiled: ${sci.length}/30; same as the Mini Test (prompt, picture, key): ${sci.filter((x) => scienceBase.has(triple(x.s))).length}; unique facts: ${p.facts.length}; unique pictures: ${new Set(sci.map((x) => x.s.visual).filter(Boolean)).size}`)
    details.push(`- Reused source items: ${reused.length ? reused.map((x) => `${x.itemId} ← ${x.sourceCardIds.join(', ')} (${x.reuseReason})`).join('; ') : 'none'}`, '')
  }
  return [...lines, '', ...details].join('\n') + '\n'
}

/**
 * Across packs (C08): an item whose (prompt, picture, key) is already in an original test or an earlier pack needs a reuseReason
 * (its provenance or its task in the blueprint); the listening pictures and tracks must all differ (sha256 of the bytes).
 */
export function crossPack(packs: Compiled[], bps: Blueprint[], originals: Content[], io: Io): { errors: string[]; repeats: string[] } {
  const errors: string[] = []
  const repeats: string[] = []
  const seen = new Map(baseline(originals).map((x) => [triple(x), x.itemId]))
  const files = new Map<string, { src: string; test: string }>()
  const fileOnce = (src: string | undefined, test: string, owner: string) => {
    const bytes = src && io.read(src)
    if (!bytes) return
    const h = sha256(bytes)
    const first = files.get(h)
    if (first && first.test !== test) errors.push(`${owner}: ${src} is the same file (sha256) as ${first.src} of ${first.test}`)
    else files.set(h, { src, test })
  }
  for (const t of originals) for (const g of t.groups) if (g.audio) { fileOnce(g.image?.src, 'the original tests', g.id); fileOnce(g.audio.src, 'the original tests', g.id) }
  for (const p of packs) {
    const bp = bps.find((x) => x.pack === p.pack)
    for (const g of [...p.parts.english, ...p.parts.science]) {
      const task = g.id.split('.').pop()!
      if (g.audio) { fileOnce(g.image?.src, p.pack, g.id); fileOnce(g.audio.src, p.pack, g.id) }
      for (const it of g.items) {
        const k = triple(semantic(g, it as never))
        const first = seen.get(k)
        if (!first) { seen.set(k, it.id); continue }
        const why = p.provenance.find((x) => x.itemId === it.id)?.reuseReason ?? (bp?.english[task as EnglishTask] ?? bp?.science[task as ScienceTask])?.reuseReason
        if (why) repeats.push(`| ${it.id} | ${first} | ${why} |`)
        else errors.push(`${it.id}: same prompt, picture and key as ${first} and no reuseReason`)
      }
    }
  }
  return { errors, repeats }
}

export function coverageReport(packs: Compiled[], b: Banks): string {
  const lines = ['# Coverage (generated by `npm run mock-tests`, do not edit)', '', 'Scored items and speaking cards only: examples and distractors are not counted (plan §5.3, C09).', '']
  const topicOf = (bank: string) => { const l = b.lessons.find((x) => x.cards.some((c) => c.id === bank || c.bank.includes(bank))); return l ? `${l.area} · ${l.topic}` : '–' }
  const used = new Set<string>()
  lines.push('| Pack | Item | Task | Source | Topic |', '|---|---|---|---|---|')
  for (const p of packs)
    for (const pv of p.provenance) {
      const main = pv.sourceCardIds[0]
      const task = pv.itemId.replace(/^M\d+\.(S\.)?/, '').replace(/\.\d+$/, '')
      if (task === 'R1') used.add(pv.sourceCardIds[0])
      else pv.sourceCardIds.forEach((x) => used.add(x))
      p.oral?.cards.find((c) => c.id === pv.itemId)?.bank.forEach((x) => used.add(x))
      const src = pv.factIds.length ? `facts ${pv.factIds.join(', ')}` : pv.sourceCardIds.join(', ')
      lines.push(`| ${p.pack} | ${pv.itemId} | ${task} | ${src} | ${main ? topicOf(main) : '–'} |`)
    }
  lines.push('', '## Speaking word groups (P · 2A–2B)', '', '| Group | Covered by | Learn |', '|---|---|---|')
  for (const g of b.speaking.groups) {
    const hits = g.entries.filter((e) => used.has(e.id)).map((e) => e.id)
    lines.push(`| ${g.id} ${g.name} | ${hits.length ? hits.join(', ') : 'not covered'} | ${g.id} |`)
  }
  lines.push('', '## Counts per pack', '', '| Pack | English | Science | Speaking cards |', '|---|---:|---:|---:|')
  for (const p of packs) {
    const n = (part: Cell['part']) => p.cells.filter((c) => c.part === part).reduce((x, c) => x + c.items, 0)
    lines.push(`| ${p.pack} | ${n('English')}/48 | ${n('Science')}/30 | ${n('Speaking')}/9 |`)
  }
  return lines.join('\n') + '\n'
}

const keyText = (g: Group, it: { id: string; ref?: string; key?: string }) =>
  g.type === 'match' ? `${it.ref} → ${g.key[it.ref!]}` : g.type === 'colour' || g.type === 'label' ? `${it.ref} → ${g.key[it.ref!]}` : it.key ?? ''
/** Review card per item (plan §5.3): prompt, key, picture or audio, source, distractors. */
export function reviewSheet(p: Compiled, listening?: Listening): string {
  const lines = [`# Review ${p.pack} (generated by \`npm run mock-tests\`, do not edit)`, '', 'Answer each item first without looking at the key, then compare. Mark "Needs fix" in facts.json / blueprints.json, never in this file.', '']
  for (const [title, groups] of [[`Mock Test ${p.pack.slice(1)} · English`, p.parts.english], [`Mock Test ${p.pack.slice(1)} · Science`, p.parts.science]] as const) {
    if (!groups.length) continue
    lines.push(`## ${title}`, '')
    for (const g of groups) {
      lines.push(`### ${g.id} · ${g.title}`, '', `Instruction: ${g.instruction}${g.image ? ` · Picture: ${g.image.src}` : ''}${g.audio ? ` · Audio: ${g.audio.src}` : ''}${'example' in g && g.example ? ` · Example: ${typeof g.example === 'string' ? g.example : JSON.stringify(g.example)}` : ''}`, '')
      const spots = g.type === 'match' ? [...g.people, ...(g.example.person ? [g.example.person] : [])] : g.type === 'colour' ? [...g.targets, ...(g.example.target ? [g.example.target] : [])] : g.type === 'label' ? g.slots : []
      if (spots.length) lines.push(`Hotspots: ${spots.map((x) => `${x.id} "${x.label}" at ${x.at.join(', ')}`).join(' · ')}`, '')
      lines.push('| Item | Prompt / picture | Options or tiles | Key | Source | Template |', '|---|---|---|---|---|---|')
      for (const it of g.items as (ChoiceItem & WriteItem & SpellItem)[]) {
        const pv = p.provenance.find((x) => x.itemId === it.id)
        const opts = it.options ?? (g.type === 'choice' ? g.options : undefined) ?? (it.tiles ? it.tiles.map((t) => t.text) : undefined) ?? (g.type === 'write' ? g.bank : undefined) ?? []
        const says = it.prompt && it.key && norm(it.prompt).split(' ').includes(norm(it.key).split(' ').pop()!) ? ' ⚠ the prompt says the key (source wording?)' : ''
        lines.push(`| ${it.id} | ${[it.prompt, it.mask, it.image].filter(Boolean).join(' · ') || '–'} | ${opts.join(' / ') || '–'} | ${keyText(g, it)}${says} | ${it.source.doc} · ${it.source.where}${pv?.reuseReason ? ` · reuse: ${pv.reuseReason}` : ''} | ${pv?.templateId ?? '–'} |`)
      }
      lines.push('')
    }
  }
  if (p.parts.oral.length) {
    lines.push(`## Mock Test ${p.pack.slice(1)} · Speaking`, '', '| Card | Heading | Prompt | Picture | Example (shown after rating) | Criterion | From |', '|---|---|---|---|---|---|---|')
    p.parts.oral.forEach((card) => lines.push(`| ${card.id} | ${headingOf(card.id.split('.').pop()!, p.provenance.find((x) => x.itemId === card.id)?.sourceCardIds ?? [])} | ${card.prompt} | ${[card.image ?? []].flat().join(', ') || card.big || card.swatch || '–'} | ${card.example} | ${card.criterion} | ${p.provenance.find((x) => x.itemId === card.id)?.sourceCardIds.join(' + ')} |`))
    lines.push('')
  }
  const audio = p.parts.english.filter((g) => g.audio?.src.startsWith('/content/mock-tests/'))
  if (listening && audio.length) {
    lines.push(`## Mock Test ${p.pack.slice(1)} · Listening scripts`, '', 'Listen to the whole MP3 with the picture open: every line, the example and both rounds. The WER is a Whisper tiny.en round trip (machine check only).', '')
    for (const g of audio) {
      const t = listening.tracks.find((x) => x.path === g.audio!.src)
      const sc = listening.scripts.find((x) => x.group === g.id)
      lines.push(`### ${g.id} · ${g.audio!.src}`, '', t ? `${t.durationSec} s · voices ${t.voices.join(', ')} · max ${t.maxVolumeDb} dB · mean ${t.meanVolumeDb} dB · WER ${t.wer?.value} (${t.wer?.words} words) · ${t.tool} · ${t.licence} · ${t.sceneVersion} · ${t.scriptVersion} · reviewer: ${t.reviewer ?? '–'}` : 'No tracks.json row.', '')
      if (sc) lines.push('| # | Voice | Line | Facts | Pause (s) |', '|---|---|---|---|---|', ...sc.lines.map((l, i) => `| ${i + 1} | ${l.voice} | ${l.text} | ${(l.factIds ?? []).join(', ') || '–'} | ${l.pauseAfterSec} |`), '')
    }
  }
  const gaps = p.cells.filter((c) => c.problems.length)
  if (gaps.length) lines.push('## Not compiled yet', '', ...gaps.flatMap((c) => c.problems.map((x) => `- ${c.part} ${c.task}: ${x}`)), '')
  return lines.join('\n')
}

/** The skeleton (task 4.3): every cell of every pack, compiled or with what it still needs. */
export function skeleton(packs: Compiled[]): string {
  const out: string[] = []
  for (const p of packs) {
    const ok = p.cells.filter((c) => !c.problems.length).length
    out.push(`${p.pack}: ${ok}/${p.cells.length} cells compile`)
    for (const c of p.cells) out.push(`  ${c.part.padEnd(8)} ${c.task.padEnd(3)} ${c.template.padEnd(22)} ${c.problems.length ? `needs: ${c.problems.join('; ')}` : `ok (${c.items})`}`)
  }
  return out.join('\n')
}

// ---------- Whole run (CLI and tests) ----------

export interface Run { packs: Compiled[]; errors: string[]; files: Record<string, string>; written: string[] }
export const OUT_DIR = 'src/content/mock-tests'
export const REPORT_DIR = 'content-authoring/mock-tests/out'
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`

/**
 * Compiles every pack. A pack's JSON is written only when it compiles with no problem and every fact it uses is approved,
 * or when it is named with `pack` (drafts allowed unless `strict`). `files` maps repo paths to their bytes; reports always.
 */
export function runAll(bps: Blueprint[], reg: Registry, io: Io, opts: { strict?: boolean; pack?: string; committed?: string[]; listening?: Listening } = {}, b: Banks = realBanks()): Run {
  const errors = [...checkRegistry(reg, b, io), ...checkPacks(bps, b)]
  const packs = bps.map((bp) => compilePack(bp, reg, io, b))
  const drafts = (p: Compiled) => [
    ...p.facts.filter((id) => reg.facts.find((f) => f.id === id)?.status !== 'approved').map((id) => `fact ${id}`),
    ...p.assets.filter((id) => reg.assets.find((a) => a.id === id)?.status !== 'approved').map((id) => `asset ${id}`),
  ]
  const approved = (p: Compiled) => !drafts(p).length
  const chosen = packs.filter((p) => p.pack === opts.pack || (opts.committed ?? []).includes(p.pack) || (!p.errors.length && approved(p)))
  for (const p of chosen) {
    errors.push(...p.errors)
    if (opts.strict && (!opts.pack || p.pack === opts.pack)) for (const d of drafts(p)) errors.push(`${p.pack}: ${d} is draft (strict)`)
  }
  errors.push(...checkMockPacks(chosen, b.originals, io, b))
  const cross = crossPack(chosen, bps, b.originals, io)
  errors.push(...cross.errors)
  if (opts.listening) errors.push(...checkTracks(opts.listening.tracks, chosen, io), ...checkScripts(opts.listening.scripts, chosen, reg))
  const files: Record<string, string> = {}
  const links: Record<string, string[]> = {}
  const written = errors.length ? [] : chosen.map((p) => p.pack)
  for (const p of packs.filter((x) => written.includes(x.pack))) {
    const n = p.pack.slice(1)
    files[`${OUT_DIR}/mock-test-${n}-english.json`] = json(p.english)
    files[`${OUT_DIR}/mock-test-${n}-science.json`] = json(p.science)
    files[`${OUT_DIR}/mock-test-${n}-oral.json`] = json(p.oral)
    Object.assign(links, p.links)
  }
  files[`${OUT_DIR}/links.json`] = json(links)
  files[`${REPORT_DIR}/baseline-fingerprints.json`] = json(baseline(b.originals).map((x) => ({ ...x, fingerprint: sha256(canonical(x)) })))
  files[`${REPORT_DIR}/novelty.md`] = noveltyReport(packs, b.originals) + ['', '## Across packs', '', 'Items with the same (prompt, picture, key) as an original test or an earlier pack, and why they repeat. Listening pictures and tracks: all different (sha256).', '', '| Item | Same as | Reason |', '|---|---|---|', ...cross.repeats].join('\n') + '\n'
  files[`${REPORT_DIR}/coverage.md`] = coverageReport(packs, b)
  files[`${REPORT_DIR}/provenance.json`] = json(Object.fromEntries(packs.map((p) => [p.pack, p.provenance])))
  for (const p of packs) files[`${REPORT_DIR}/review-${p.pack}.md`] = reviewSheet(p, opts.listening)
  return { packs, errors, files, written }
}
