// Speaking rubrics (p6-coverage-evaluation D1, D2, PHASE-6 §4.2, §7.1). A rubric = a function of the banks plus the reviewed
// overlay `src/content/speaking-rubrics.json`. The machine part comes from the bank only (colour words, numbers, Look and Say
// entries, plurals, positions, model answers, picture facts, the entry a picture shows); the overlay holds only what a person
// must review (frames, Science concept sets, aliases, reviews), each with a source. Nothing comes from ASR, file names, alt
// text or read-aloud. Every rubric is `draft` (so `manual`) until reviewed (D5). Loaded only with the Coach.
import { science, speaking } from '../../content/practice.ts'
import type { Lesson, OralCard } from '../../content/types.ts'
import { sourceText } from '../../progress.ts'
import type { Concept, RubricCriteria, RubricFamily, SpeakingRubric } from '../contracts.ts'
import { norm } from './normalize.ts'

export type Reviewer = 'source-check' | 'plan' | 'owner'
type Mode = SpeakingRubric['mode']
type Kind = SpeakingRubric['kind']

export interface BuiltRubric extends SpeakingRubric {
  deck: string
  family: RubricFamily
  /** The mode once approved; `mode` is `manual` while the rubric is a draft. */
  proposedMode: Mode
  reviewedBy: Reviewer | null
  /** Why it is a draft, or what the review checked. */
  note: string
  /** The bank text the keys and frames come from, built at run time (never stored): every key must be found in it. */
  sourceText: string
  /** A data question for a part not said yet (concept id → question of the card's prompt). */
  hints?: Record<string, string>
}

interface Review { status?: 'draft' | 'approved'; reviewedBy?: Reviewer; note?: string }
export interface OverlayItem extends Review {
  kind?: Kind
  proposedMode?: Mode
  /** personal-pattern frames / role-turn replies, from the item's source text. */
  patterns?: string[]
  minPatterns?: number
  criteria?: RubricCriteria
}
export interface OverlayAlias { concept: string; items: string[]; aliases: string[]; status: 'draft' | 'approved'; reviewedBy?: Reviewer; reason: string }
export interface Overlay {
  rubricVersion: string
  decks: Record<string, Review>
  items: Record<string, OverlayItem>
  aliases: OverlayAlias[]
}

/** The real-name question: never speech recognition (§7.4, B13). */
export const PRIVATE_PROMPTS = new Set(['P1-01'])

/** Items about the child or the real world (P1, real objects, actions, own pictures, own life): never `auto` (D2, §4.1). */
export const LEARNER_SPECIFIC = new Set([
  'P1-01', 'P1-02', 'P1-03', 'P1-04', 'P1-05', 'P1-06', 'P2T-01', 'P2T-02', 'P2T-03', 'P2T-04', 'P3-05', 'P3-06', 'P3-07',
  'P4-05', 'P4-08', 'P4-09', 'P4-10', 'P4-14', 'P4R-01', 'P4R-02', 'P4R-03', 'P4R-04', 'P4R-05',
  'P5W-01', 'P5W-02', 'P5W-03', 'P5W-04', 'P5W-05', 'P5W-06', 'P5W-07', 'P5D-03', 'P5D-04', 'P6-05', 'PC3-02', 'PC3-04',
])

/** A frame keeps its "*" (one or more words): "I’m *" → "i am *". */
export const normFrame = (s: string) => s.split('*').map(norm).join(' * ').trim()
const concept = (text: string): Concept => {
  const aliases = text.split(' / ').map(norm)
  return { id: aliases[0], aliases }
}
const alternatives = (a: string) => a.split(' / ').map(norm)
const entries = speaking.groups.flatMap((g) => g.entries)
const entry = (id: string) => entries.find((e) => e.id === id)!
const groupOf = (id: string) => speaking.groups.find((g) => g.entries.some((e) => e.id === id))!
const colours = speaking.colours.map((c) => concept(c.text))
/** "It’s a robot." → the same sentence with another colour or number 1–20: a fact that contradicts the picture. */
function swaps(fact: string): Concept[] {
  const toks = fact.split(' ')
  return toks.flatMap((t, i) => {
    const pool = colours.some((c) => c.id === t) ? colours.map((c) => c.id) : /^\d+$/.test(t) ? Array.from({ length: 20 }, (_, n) => String(n + 1)) : []
    return pool.filter((x) => x !== t).map((x) => {
      const s = [...toks.slice(0, i), x, ...toks.slice(i + 1)].join(' ')
      return { id: s, aliases: [s] }
    })
  })
}
const questions = (prompt: string) => prompt.split(/(?<=\?)\s*/).filter(Boolean)

interface Base {
  kind: Kind
  criteria?: RubricCriteria
  proposedMode: Mode
  family?: RubricFamily
  privatePrompt?: boolean
  requiresFullSentence?: boolean
  sourceText: string
  hints?: Record<string, string>
  note?: string
}
const manual = (manualReason: Extract<RubricCriteria, { kind: 'manual-context' }>['manualReason'], sourceText: string, note = ''): Base =>
  ({ kind: 'manual-context', criteria: { kind: 'manual-context', manualReason }, proposedMode: 'manual', sourceText, note })
/** Frames come from the overlay (reviewed); the build check finds their fixed words in `sourceText`. */
const frames = (kind: 'personal-pattern' | 'role-turn', sourceText: string): Base => ({ kind, proposedMode: 'language-only', sourceText })

/** D2: the rubric of one card, from the banks; null for a deck with no rule (only the overlay can then give one). */
function fromBank(card: OralCard, deck: string): Base | null {
  const id = card.id
  const n = +id.slice(-2)
  if (deck === 'P1') {
    const x = speaking.about.find((a) => a.id === id)!
    return id === 'P1-01' ? { ...manual('private', x.q), privatePrompt: true } : frames('personal-pattern', x.a)
  }
  if (deck === 'P2C') {
    const key = concept(speaking.colours[n - 1].text)
    return { kind: 'exact-concept', criteria: { kind: 'exact-concept', concept: key, others: colours.filter((c) => c.id !== key.id) }, proposedMode: 'auto', family: 'colour', sourceText: speaking.colours[n - 1].text }
  }
  if (deck === 'P2N') {
    const x = speaking.numbers[n - 1]
    return { kind: 'number', criteria: { kind: 'number', expectedNumber: x.n }, proposedMode: 'auto', family: 'number', sourceText: `${x.n} ${x.text}` }
  }
  if (deck === 'P2T') {
    const x = speaking.yourTurn.find((a) => a.id === id)!
    return x.a ? manual('real-object', `${x.q} ${x.a}`) : frames('personal-pattern', x.q)
  }
  if (/^PW\d\d$/.test(deck)) {
    const g = groupOf(id)
    const key = concept(entry(id).text)
    return { kind: 'exact-concept', criteria: { kind: 'exact-concept', concept: key, others: g.entries.filter((e) => e.id !== id).map((e) => concept(e.text)) }, proposedMode: 'auto', family: 'word', sourceText: entry(id).text }
  }
  if (deck === 'P3') {
    const x = speaking.describe.find((d) => d.id === id)
    if (!x) return manual('real-life', card.prompt)
    const name = concept(x.label)
    const colour = x.example ? colours.find((c) => norm(x.example!).split(' ').includes(c.id)) : undefined
    const [qName, qColour] = questions(speaking.describeAsk)
    return {
      kind: 'picture-facts', proposedMode: 'auto', family: 'picture', sourceText: `${x.label} ${x.example ?? ''}`,
      criteria: { kind: 'picture-facts', facts: colour ? [name, colour] : [name], minFacts: colour ? 2 : 1, contradictions: colour ? colours.filter((c) => c !== colour) : [] },
      hints: colour ? { [name.id]: qName, [colour.id]: qColour } : undefined,
      note: colour ? '' : 'The bank names the picture but not its colour: the colour part waits for the owner (review.md).',
    }
  }
  if (deck === 'P4') {
    const x = speaking.patterns[n - 1]
    const src = `${x.q} ${x.a}${x.image ? ` ${entry(x.image).text}` : ''}`
    if (x.image) {
      const shown = concept(entry(x.image).text)
      if (/^(is|are) /i.test(x.q)) {
        // The key comes from the entry the picture shows: the question names it → yes, another thing → no.
        const yes = shown.aliases.some((a) => ` ${norm(x.q)} `.includes(` ${a} `))
        return { kind: 'closed-polarity', criteria: { kind: 'closed-polarity', expectedPolarity: yes ? 'yes' : 'no', shortAnswers: alternatives(x.a) }, proposedMode: 'auto', family: 'qa', sourceText: src }
      }
      const others = groupOf(x.image).entries.filter((e) => e.id !== x.image).map((e) => concept(e.text))
      return { kind: 'exact-concept', criteria: { kind: 'exact-concept', concept: shown, others }, proposedMode: 'auto', family: 'qa', sourceText: src }
    }
    if (/^yes,/i.test(x.a) && !x.a.includes('I like')) return { kind: 'closed-polarity', criteria: { kind: 'closed-polarity', expectedPolarity: null, shortAnswers: alternatives(x.a) }, proposedMode: 'language-only', sourceText: src }
    return frames('personal-pattern', src)
  }
  if (deck === 'P4R') {
    const x = speaking.activities.find((a) => a.id === id)
    if (id === 'P4R-01') return { kind: 'role-turn', criteria: { kind: 'role-turn', rolePairs: [{ role: 'answer', replies: alternatives(x!.a!) }] }, proposedMode: 'language-only', sourceText: `${x!.q} ${x!.a}` }
    if (id === 'P4R-02') return manual('action', `${x!.q} ${x!.a}`)
    if (id === 'P4R-04') return manual('own-question', x!.q)
    if (id === 'P4R-03') return frames('personal-pattern', `${x!.q} ${x!.a}`)
    return frames('role-turn', card.example) // P4R-05: the child's own animal question; the frame is the source's animal row
  }
  if (deck === 'P5B') {
    const x = speaking.sounds[n - 1]
    return { kind: 'concept-set', criteria: { kind: 'concept-set', concepts: x.words.map((w) => concept(entry(w).text)), minDistinct: x.words.length, others: [] }, proposedMode: 'auto', family: 'phonics', sourceText: x.words.map((w) => entry(w).text).join(', '), note: 'Checks the words said, never the first sound (§4.1); "another word" is not checked.' }
  }
  if (deck === 'P5M') {
    const x = speaking.plurals[n - 1]
    const many = concept(x.many)
    const one = concept(x.one.replace(/^(a|an) /, ''))
    return { kind: 'exact-concept', criteria: { kind: 'exact-concept', concept: many, others: one.id === many.id ? [] : [one] }, proposedMode: 'auto', family: 'plural', sourceText: `${x.one} ${x.many}` }
  }
  if (deck === 'P5W') {
    const split = (p: string) => {
      const t = norm(p).split(' ')
      const d = t.findIndex((w, i) => i > 0 && ['a', 'an', 'the', '2'].includes(w))
      return { slot: t.slice(0, d).join(' '), value: t.slice(d + 1).join(' ') }
    }
    const all = speaking.positions.map(split)
    const mine = all[n - 1]
    const uniq = (xs: string[]) => [...new Set(xs)].map((s) => ({ id: s, aliases: [s] }))
    return {
      kind: 'ordered-slots', proposedMode: 'language-only', sourceText: speaking.positions[n - 1],
      criteria: { kind: 'ordered-slots', orderedSlots: [mine], slots: uniq(all.map((p) => p.slot)), values: uniq(all.map((p) => p.value)) },
      note: 'A real rubber: the microphone cannot see where it is (B09). Only the phrase is practised.',
    }
  }
  if (deck === 'P5D') {
    const x = speaking.compare.find((c) => c.id === id)!
    if (!x.a) return manual('real-object', x.q)
    // One sentence per caption; the value is the word that differs between the two sentences (not the caption, not is/are).
    const sentences = x.a.split(/(?<=\.)\s+/).map((s) => norm(s).split(' '))
    const caps = x.captions!.map((c) => c.toLowerCase())
    const rows = caps.map((c) => {
      const s = sentences.find((t) => t.includes(c))!
      const i = s.indexOf(c)
      const other = sentences.find((t) => t !== s)!
      const value = s.find((w, k) => w !== other[k] && !caps.includes(w) && !['is', 'are'].includes(w))!
      const slot = ['in', 'on', 'at'].includes(s[i - 1]) ? `${s[i - 1]} ${c}` : c
      return { slot, value }
    })
    const hints = Object.fromEntries(questions(x.q).map((q) => {
      const t = norm(q).split(' ')
      const r = rows.find((r) => t.includes(r.value) || t.includes(r.slot.split(' ').at(-1)!))
      return [r?.slot ?? q, q]
    }))
    return {
      kind: 'ordered-slots', proposedMode: 'auto', family: 'compare', sourceText: `${x.a} ${x.captions!.join(' ')}`, hints,
      criteria: { kind: 'ordered-slots', orderedSlots: rows, slots: rows.map((r) => ({ id: r.slot, aliases: [r.slot] })), values: rows.map((r) => ({ id: r.value, aliases: [r.value] })) },
    }
  }
  if (deck === 'P6') {
    const x = speaking.pictures[n - 1]
    if (!x) return manual('own-picture', card.prompt)
    const facts = x.example.map((s) => ({ id: norm(s), aliases: [norm(s)] }))
    return { kind: 'picture-facts', criteria: { kind: 'picture-facts', facts, minFacts: 1, contradictions: facts.flatMap((f) => swaps(f.id)) }, proposedMode: 'auto', family: 'picture', requiresFullSentence: true, sourceText: x.example.join(' ') }
  }
  if (/^PC[123]$/.test(deck)) {
    const pc = science.parentCheck.find((p) => p.id === id)!
    return { kind: 'manual-context', proposedMode: 'auto', family: 'science', sourceText: [pc.q, ...pc.refs.map(refText)].join(' ') }
  }
  return null
}

/** The text of a Science reference: a word and its meaning, a fact, or an exercise row (prompt, options, key). */
function refText(ref: string): string {
  const r = science.remember.find((x) => x.id === ref)
  if (r) return `${r.word} ${r.meaning}`
  const f = science.facts.find((x) => x.id === ref)
  if (f) return f.text
  const [ex, k] = ref.split('-')
  const e = science.exercises[ex]
  const it = e?.items[+k - 1]
  return it ? [it.prompt, ...(it.options ?? e.options ?? []), it.key].filter(Boolean).join(' ') : ''
}

function familyOf(b: Base, mode: Mode): RubricFamily {
  if (b.kind === 'manual-context' && b.proposedMode === 'manual') return 'manual'
  if (mode === 'language-only') return 'language'
  return b.family ?? 'manual'
}

/** Approved aliases of the overlay, added to the concept they name in the items they name (never a draft alias). */
function withAliases(c: RubricCriteria, itemId: string, aliases: OverlayAlias[]): RubricCriteria {
  const add = (k: Concept): Concept => {
    const extra = aliases.filter((a) => a.status === 'approved' && a.concept === k.id && a.items.includes(itemId)).flatMap((a) => a.aliases.map(norm))
    return extra.length ? { ...k, aliases: [...new Set([...k.aliases, ...extra])] } : k
  }
  if (c.kind === 'exact-concept') return { ...c, concept: add(c.concept) }
  if (c.kind === 'concept-set') return { ...c, concepts: c.concepts.map((k) => ({ ...add(k), ...(k.group && { group: k.group }) })) }
  if (c.kind === 'picture-facts') return { ...c, facts: c.facts.map(add) }
  return c
}

/** One rubric per Speaking card of the catalogue, in catalogue order. Never throws on overlay content: `checkSpeakingRubrics` reports it. */
export function buildRubrics(lessons: Lesson[], overlay: Overlay): BuiltRubric[] {
  return lessons.filter((l) => l.area === 'speaking').flatMap((l) => l.cards.flatMap((card): BuiltRubric[] => {
    const o = overlay.items[card.id] ?? {}
    const b = fromBank(card as OralCard, l.id) ?? (o.kind && o.criteria ? { kind: o.kind, proposedMode: o.proposedMode ?? 'manual', sourceText: `${(card as OralCard).prompt} ${(card as OralCard).example}` } : null)
    if (!b) return [] // no rule and no overlay entry: checkSpeakingRubrics reports rubric-missing
    const d = overlay.decks[l.id] ?? {}
    const kind = o.kind ?? b.kind
    const proposedMode = o.proposedMode ?? b.proposedMode
    let criteria = o.criteria ?? b.criteria
    if (!o.criteria && (kind === 'personal-pattern' || kind === 'role-turn') && o.patterns)
      criteria = kind === 'personal-pattern'
        ? { kind, patterns: o.patterns.map(normFrame), minPatterns: o.minPatterns ?? 1 }
        : { kind, rolePairs: [{ role: 'question', replies: o.patterns.map(normFrame) }] }
    const status = o.status ?? d.status ?? 'draft'
    const mode = status === 'approved' ? proposedMode : 'manual'
    return [{
      itemId: card.id, deck: l.id, sourceRef: card.source.where ? sourceText(card.source) : '',
      rubricVersion: overlay.rubricVersion, kind, mode, status, proposedMode,
      family: familyOf({ ...b, kind, proposedMode }, proposedMode),
      privatePrompt: b.privatePrompt ?? false, requiresFullSentence: b.requiresFullSentence ?? false,
      criteria: (criteria ? withAliases(criteria, card.id, overlay.aliases) : undefined) as RubricCriteria,
      reviewedBy: status === 'approved' ? (o.reviewedBy ?? d.reviewedBy ?? null) : null,
      note: o.note ?? b.note ?? d.note ?? '',
      sourceText: b.sourceText,
      ...(b.hints && { hints: b.hints }),
    }]
  }))
}
