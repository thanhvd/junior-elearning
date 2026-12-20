// Pure evaluator (p6-coverage-evaluation D4, PHASE-6 §6.1 steps 2–5, §6.2). No worker, DOM, storage, time or click order:
// the same evidence, rubric and context always give the same assessment. Content and grammar are judged apart; no WER,
// edit distance or likelihood is ever a score, and `pronunciation` is always null.
import type { AsrEvidence, Concept, EvaluationContext, RubricCriteria, SpeakingAssessment, VoiceContext } from '../contracts.ts'
import type { FeedbackKey } from './feedback.ts'
import { BOUNDARY, normalize } from './normalize.ts'
import { guard } from './policy.ts'
import type { BuiltRubric } from './rubrics.ts'

type Rubric = Pick<BuiltRubric, 'kind' | 'mode' | 'status' | 'family' | 'privatePrompt' | 'requiresFullSentence' | 'criteria'>
type Content = SpeakingAssessment['content']
type Grammar = SpeakingAssessment['grammar']

interface Tok { t: string; neg: boolean }
interface Hit { id: string; alias: string; start: number; end: number; neg: boolean }

const NEGATORS = new Set(['not', 'no', 'never'])
const ARTICLES = new Set(['a', 'an', 'the'])
const COPULA = new Set(['is', 'are', 'am'])
/** What Whisper says on silence or noise ("you", "Thank you for watching"): alone, never an answer (A12). */
const HALLUCINATION = new Set(['you', 'thank', 'thanks', 'bye', 'goodbye', 'okay', 'ok', 'oh', 'so', 'well', 'for', 'watching'])

/** Tokens without clause marks; a word is negated when a negator comes before it in the same clause. */
function analyse(tokens: string[]): Tok[] {
  const out: Tok[] = []
  let neg = false
  for (const t of tokens) {
    if (t === BOUNDARY) neg = false
    else {
      out.push({ t, neg })
      if (NEGATORS.has(t)) neg = true
    }
  }
  return out
}

/** Occurrences of a phrase at token boundaries ("ear" is never in "pear"). `drop`: words left out on both sides (a, the …). */
function find(toks: Tok[], phrase: string, drop?: Set<string>): Omit<Hit, 'id' | 'alias'>[] {
  const idx = toks.map((_, i) => i).filter((i) => !drop?.has(toks[i].t))
  const want = phrase.split(' ').filter((w) => w && !drop?.has(w))
  const out: Omit<Hit, 'id' | 'alias'>[] = []
  if (!want.length) return out
  for (let k = 0; k + want.length <= idx.length; k++)
    if (want.every((w, j) => toks[idx[k + j]].t === w)) {
      const span = idx.slice(k, k + want.length)
      out.push({ start: span[0], end: span.at(-1)!, neg: span.some((i) => toks[i].neg) })
    }
  return out
}

/** Every concept found, the longest phrase first ("in front of" before "in", "table tennis" before "tennis"), never overlapping. */
function hits(toks: Tok[], concepts: Concept[], drop?: Set<string>): Hit[] {
  const all = concepts.flatMap((c) => c.aliases.flatMap((a) => find(toks, a, drop).map((h) => ({ ...h, id: c.id, alias: a }))))
  all.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start)
  const taken: Hit[] = []
  for (const h of all) if (!taken.some((x) => h.start <= x.end && x.start <= h.end)) taken.push(h)
  return taken.sort((a, b) => a.start - b.start)
}

/** "red, no, blue": a "no" after something already said is a self-correction. Without a tested parser → uncertain (§6.1). */
const corrected = (toks: Tok[], found: Hit[]) => found.length > 0 && toks.some((x, i) => x.t === 'no' && i > found[0].start)

/** A sentence frame anywhere in the answer: its words in order and contiguous, "*" = one or more words. */
function frameFound(toks: Tok[], frame: string): boolean {
  const words = toks.map((x) => x.t)
  const parts = frame.split(' ').filter(Boolean)
  const from = (i: number, j: number): boolean => {
    if (j === parts.length) return true
    if (parts[j] === '*') {
      for (let k = i + 1; k <= words.length; k++) if (from(k, j + 1)) return true
      return false
    }
    return words[i] === parts[j] && from(i + 1, j + 1)
  }
  return words.some((_, i) => from(i, 0))
}

interface Raw { content: Content; grammar: Grammar; reasons: string[]; matched: string[] }
const unknown = (reasons: string[] = ['NO_MATCH']): Raw => ({ content: 'unknown', grammar: 'unknown', reasons, matched: [] })

/** One key among the deck's other keys (exact-concept and number). */
function oneOf(toks: Tok[], key: Concept, others: Concept[], drop?: Set<string>): Raw {
  const found = hits(toks, [key, ...others], drop)
  if (corrected(toks, found)) return unknown(['SELF_CORRECTION'])
  const pos = found.filter((h) => !h.neg)
  const right = pos.some((h) => h.id === key.id)
  const wrong = pos.some((h) => h.id !== key.id)
  if (right && wrong) return unknown(['CONFLICT'])
  if (right) return { content: 'correct', grammar: 'not-required', reasons: ['MATCH'], matched: [key.id] }
  if (wrong) return { content: 'incorrect', grammar: 'not-required', reasons: ['WRONG_CANDIDATE'], matched: [] }
  if (found.length) return { content: 'incorrect', grammar: 'not-required', reasons: ['NEGATED'], matched: [] }
  return unknown()
}

const NUMBERS: Concept[] = Array.from({ length: 20 }, (_, i) => ({ id: String(i + 1), aliases: [String(i + 1)] }))

function judge(toks: Tok[], c: RubricCriteria, fullSentence: boolean): Raw {
  switch (c.kind) {
    case 'exact-concept':
      return oneOf(toks, c.concept, c.others, ARTICLES)
    case 'number': {
      const key = NUMBERS[c.expectedNumber - 1]
      return oneOf(toks, key, NUMBERS.filter((n) => n !== key))
    }
    case 'closed-polarity': {
      const yes = toks.some((x) => x.t === 'yes')
      const no = toks.some((x) => x.t === 'no' || x.t === 'not')
      if (yes && no) return unknown(['MIXED_POLARITY'])
      const said = yes ? 'yes' : no ? 'no' : null
      const short = c.shortAnswers.some((s) => find(toks, s).length > 0 && s.startsWith(said ?? '-'))
      if (c.expectedPolarity === null) return short ? { content: 'not-applicable', grammar: 'acceptable', reasons: ['FRAME_MATCH'], matched: [] } : unknown()
      if (!said) return unknown()
      const grammar: Grammar = short ? 'acceptable' : 'not-required'
      return said === c.expectedPolarity
        ? { content: 'correct', grammar, reasons: ['POLARITY_MATCH'], matched: [said] }
        : { content: 'incorrect', grammar, reasons: ['WRONG_CANDIDATE'], matched: [] }
    }
    case 'personal-pattern': {
      const n = c.patterns.filter((p) => frameFound(toks, p)).length
      if (n >= c.minPatterns) return { content: 'not-applicable', grammar: 'acceptable', reasons: ['FRAME_MATCH'], matched: [] }
      return n ? { content: 'not-applicable', grammar: 'needs-model', reasons: ['MISSING_PART'], matched: [] } : unknown()
    }
    case 'role-turn': {
      const n = c.rolePairs.filter((r) => r.replies.some((p) => frameFound(toks, p))).length
      if (n === c.rolePairs.length) return { content: 'not-applicable', grammar: 'acceptable', reasons: ['TURN_MATCH'], matched: [] }
      return n ? { content: 'not-applicable', grammar: 'needs-model', reasons: ['MISSING_PART'], matched: [] } : unknown()
    }
    case 'ordered-slots': {
      const found = hits(toks, [...c.slots.map((s) => ({ ...s, id: `slot:${s.id}` })), ...c.values.map((v) => ({ ...v, id: `value:${v.id}` }))])
      if (found.some((h) => h.neg)) return unknown(['NEGATED'])
      if (corrected(toks, found)) return unknown(['SELF_CORRECTION'])
      // Bind each slot to its value in the order the child used: "one sheep in A" (value first) or "C is happy" (slot first).
      const slotFirst = found[0]?.id.startsWith('slot:')
      const bound = new Map<string, string>()
      let pending: string | null = null
      for (const h of found) {
        const [type, id] = [h.id.slice(0, h.id.indexOf(':')), h.id.slice(h.id.indexOf(':') + 1)]
        if (slotFirst) {
          if (type === 'slot') pending = id
          else if (pending) (bound.set(pending, id), (pending = null))
        } else if (type === 'value') pending = id
        else if (pending) (bound.set(id, pending), (pending = null))
      }
      const right = c.orderedSlots.filter((s) => bound.get(s.slot) === s.value).map((s) => s.slot)
      const wrong = c.orderedSlots.some((s) => bound.has(s.slot) && bound.get(s.slot) !== s.value)
      if (wrong) return { content: 'incorrect', grammar: 'unknown', reasons: ['SLOT_SWAP'], matched: [] }
      if (right.length === c.orderedSlots.length) return { content: 'correct', grammar: 'not-required', reasons: ['SLOTS_MATCH'], matched: right }
      return right.length ? { content: 'partial', grammar: 'not-required', reasons: ['MISSING_PART'], matched: right } : unknown()
    }
    case 'concept-set': {
      const found = hits(toks, [...c.concepts, ...c.others.map((o) => ({ ...o, id: `other:${o.id}` }))], ARTICLES)
      if (corrected(toks, found)) return unknown(['SELF_CORRECTION'])
      const pos = found.filter((h) => !h.neg)
      const distinct = [...new Set(pos.filter((h) => !h.id.startsWith('other:')).map((h) => h.id))]
      const wrong = pos.some((h) => h.id.startsWith('other:'))
      const groupsOk = Object.entries(c.requiredGroupCounts ?? {}).every(([g, k]) => distinct.filter((id) => c.concepts.find((x) => x.id === id)?.group === g).length >= k)
      if (wrong) return distinct.length ? unknown(['CONFLICT']) : { content: 'incorrect', grammar: 'not-required', reasons: ['WRONG_CANDIDATE'], matched: [] }
      if (distinct.length >= c.minDistinct && groupsOk) return { content: 'correct', grammar: 'not-required', reasons: ['CONCEPTS_MATCH'], matched: distinct }
      if (distinct.length) return { content: 'partial', grammar: 'not-required', reasons: ['MISSING_PART'], matched: distinct }
      return found.length ? { content: 'incorrect', grammar: 'not-required', reasons: ['NEGATED'], matched: [] } : unknown()
    }
    case 'picture-facts': {
      // Content: the fact's words in order, articles and is/are/am left out (so "She riding a horse" has the content);
      // grammar of a required full sentence: the same with is/are/am kept.
      const loose = new Set([...ARTICLES, ...COPULA])
      const found = hits(toks, [...c.facts, ...c.contradictions.map((x) => ({ ...x, id: `contra:${x.id}` }))], loose)
      if (corrected(toks, found)) return unknown(['SELF_CORRECTION'])
      const pos = found.filter((h) => !h.neg)
      const factHits = pos.filter((h) => !h.id.startsWith('contra:'))
      const facts = [...new Set(factHits.map((h) => h.id))]
      const contra = pos.some((h) => h.id.startsWith('contra:'))
      if (contra) return facts.length ? unknown(['CONFLICT']) : { content: 'incorrect', grammar: 'unknown', reasons: ['WRONG_CANDIDATE'], matched: [] }
      if (!facts.length) return unknown()
      const grammar: Grammar = !fullSentence ? 'not-required' : factHits.every((h) => find(toks, h.alias, ARTICLES).length) ? 'acceptable' : 'needs-model'
      return facts.length >= c.minFacts
        ? { content: 'correct', grammar, reasons: ['PICTURE_FACT_MATCH'], matched: facts }
        : { content: 'partial', grammar, reasons: ['MISSING_PART'], matched: facts }
    }
    case 'manual-context':
      return { content: 'not-applicable', grammar: 'not-required', reasons: ['MANUAL'], matched: [] }
  }
}

const sameContext = (a: VoiceContext, b: VoiceContext) => (Object.keys(b) as (keyof VoiceContext)[]).every((k) => a[k] === b[k])
const CORRECT_KEY: Partial<Record<BuiltRubric['family'], FeedbackKey>> = { colour: 'speaking.colour.correct', plural: 'speaking.plural.correct', picture: 'speaking.picture.correct', compare: 'speaking.both.correct' }

function result(verdict: SpeakingAssessment['verdict'], scope: SpeakingAssessment['scope'], r: Raw, feedbackKey: FeedbackKey): SpeakingAssessment {
  return { verdict, scope, content: r.content, grammar: r.grammar, reasonCodes: r.reasons, matchedConceptIds: r.matched, feedbackKey, pronunciation: null }
}

export function evaluate(evidence: AsrEvidence, rubric: Rubric, ctx: EvaluationContext): SpeakingAssessment {
  const none = (reasons: string[]): Raw => ({ content: 'not-applicable', grammar: 'not-required', reasons, matched: [] })
  // 1. Private, manual or not yet approved: a grown-up checks; the words are never read (P1-01, B13).
  if (rubric.privatePrompt || rubric.mode === 'manual' || rubric.status !== 'approved' || rubric.kind === 'manual-context') {
    const action = rubric.criteria?.kind === 'manual-context' && rubric.criteria.manualReason === 'action'
    return result('parent-required', 'none', none([rubric.privatePrompt ? 'PRIVATE' : rubric.status !== 'approved' ? 'DRAFT' : 'MANUAL']), action ? 'speaking.action.parent' : 'speaking.parent')
  }
  // 2. Evidence of another card, try or player, or nothing heard: technical, never a wrong answer.
  if (!sameContext(evidence.context, ctx.expected)) return result('technical-error', 'none', none(['STALE_CONTEXT']), 'speaking.quiet')
  if (!evidence.usable) {
    const silent = evidence.signals.includes('empty-output')
    return result(silent ? 'technical-error' : 'uncertain', 'none', { ...unknown([silent ? 'NO_SPEECH' : 'UNUSABLE_TRANSCRIPT']), content: 'unknown' }, silent ? 'speaking.quiet' : 'speaking.uncertain')
  }
  const toks = analyse(normalize(evidence.rawText))
  if (!toks.length || toks.every((x) => HALLUCINATION.has(x.t))) return result('uncertain', 'none', unknown(['LONE_FILLER']), 'speaking.uncertain')
  // 3. Content and grammar per kind.
  const r = judge(toks, rubric.criteria, rubric.requiresFullSentence)
  const scope = rubric.mode === 'language-only' ? 'language-only' : 'answer'
  let raw: SpeakingAssessment
  if (scope === 'language-only') {
    // Only how it is said: the content is never judged (a real rubber, the child's own pet …).
    const lang = (grammar: Grammar): Raw => ({ ...r, content: 'not-applicable', grammar })
    raw = r.grammar === 'acceptable' || r.content === 'correct' ? result('verified', scope, lang('acceptable'), 'speaking.correct')
      : r.grammar === 'needs-model' || r.content === 'partial' ? result('partial', scope, lang('needs-model'), 'speaking.one-more')
      : result('uncertain', scope, lang('unknown'), 'speaking.uncertain')
  }
  else if (r.content === 'correct' && r.grammar === 'needs-model') raw = result('partial', scope, { ...r, reasons: [...r.reasons, 'NEEDS_FULL_SENTENCE'] }, 'speaking.full-sentence')
  else if (r.content === 'correct') raw = result('verified', scope, r, CORRECT_KEY[rubric.family] ?? 'speaking.correct')
  else if (r.content === 'partial') raw = result('partial', scope, r, r.grammar === 'needs-model' ? 'speaking.full-sentence' : 'speaking.one-more')
  else if (r.content === 'incorrect') raw = result('retry', scope, r, 'speaking.retry')
  else raw = result('uncertain', scope, r, 'speaking.uncertain')
  // 4. Abstain unless this model + family + device class is calibrated for that verdict.
  return guard(raw, rubric, ctx.assessmentPolicy, evidence.modelId, ctx.device)
}
