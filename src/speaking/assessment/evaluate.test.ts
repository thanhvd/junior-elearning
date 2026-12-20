// B01–B15 (PHASE-6 §11.2) and the §4.4 examples, verbatim, on the real rubrics. Every parser: positive, negative,
// uncertain, alias and negation cases. `open` = a test policy where every family is calibrated (retry allowed), so the
// rules themselves are seen; the policy guard is tested apart with the real policy.json and an empty one.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lessons } from '../../content/practice.ts'
import overlay from '../../content/speaking-rubrics.json'
import type { AssessmentPolicy, AsrEvidence, EvaluationContext, VoiceContext } from '../contracts.ts'
import { FAMILIES, policy } from '../flag.ts'
import { evaluate } from './evaluate.ts'
import { guard } from './policy.ts'
import { feedbackText } from './feedback.ts'
import { buildRubrics, type BuiltRubric, type Overlay } from './rubrics.ts'

const real = buildRubrics(lessons, overlay as unknown as Overlay)
/** The same overlay with every draft and alias signed: to test the rules of rubrics that wait for the owner. */
const signedOverlay = structuredClone(overlay) as unknown as Overlay
for (const d of ['P3', 'PC1', 'PC2', 'PC3']) signedOverlay.decks[d] = { status: 'approved', reviewedBy: 'owner' }
for (const a of signedOverlay.aliases) a.status = 'approved'
const signed = buildRubrics(lessons, signedOverlay)
const rubric = (id: string, list = real) => list.find((r) => r.itemId === id)!

const voice: VoiceContext = { requestId: 'q1', profileId: 'p1', roundId: 'r1', itemId: 'x', stepId: 'main', attemptId: 'a1', epoch: 3 }
const open: AssessmentPolicy = {
  policyVersion: 'test',
  cohorts: FAMILIES.filter((f) => f !== 'manual').map((family) => ({ modelId: 'm', family, device: 'desktop-wasm', level: 'pilot', evidence: 'synthetic', allow: ['verified', 'partial', 'retry'] })),
  devicePolicy: { 'desktop-wasm': { autoEligible: true }, 'phone-wasm': { autoEligible: false } },
}
const evidence = (rawText: string, more: Partial<AsrEvidence> = {}): AsrEvidence =>
  ({ context: voice, rawText, usable: true, signals: [], modelId: 'm', modelRevision: 'r', engineVersion: 'e', backend: 'wasm', processingMs: 900, ...more })
const ctx = (assessmentPolicy = open, device = 'desktop-wasm'): EvaluationContext => ({ contextSnapshot: voice, hintBeforeAttempt: false, assessmentPolicy, expected: voice, device })
const run = (id: string, text: string, opts: { list?: BuiltRubric[]; policy?: AssessmentPolicy; device?: string; ev?: Partial<AsrEvidence> } = {}) =>
  evaluate(evidence(text, opts.ev), rubric(id, opts.list), ctx(opts.policy, opts.device))
const verdict = (id: string, text: string, list?: BuiltRubric[]) => run(id, text, { list }).verdict

describe('B01–B03, B14: exact-concept and number', () => {
  it('B01: Red / It’s red / The colour is red (P2C-01) → verified, "You named the colour!"', () => {
    for (const t of ['Red', 'It’s red.', 'The colour is red.', 'red', 'The color is red.']) {
      const a = run('P2C-01', t)
      expect(a, t).toMatchObject({ verdict: 'verified', scope: 'answer', content: 'correct', matchedConceptIds: ['red'], feedbackKey: 'speaking.colour.correct', pronunciation: null })
    }
    expect(feedbackText(run('P2C-01', 'Red'))).toEqual({ title: 'Great job!', message: 'You named the colour!' })
  })

  it('B02: Not red, blue (P2C-01) → never verified (negation and another colour)', () => {
    const a = run('P2C-01', 'Not red, blue.')
    expect(a.verdict).not.toBe('verified')
    expect(a).toMatchObject({ content: 'incorrect', reasonCodes: ['WRONG_CANDIDATE'] })
    expect(verdict('P2C-01', 'not red')).toBe('retry') // negated key only
    expect(run('P2C-01', 'Not red, blue.', { policy: policy }).verdict).toBe('uncertain') // no retry before calibration
  })

  it('B03: Three and 3 are right for P2N-03; thirteen is another number', () => {
    expect(verdict('P2N-03', 'Three')).toBe('verified')
    expect(verdict('P2N-03', '3')).toBe('verified')
    expect(run('P2N-03', 'thirteen')).toMatchObject({ verdict: 'retry', content: 'incorrect' })
    expect(verdict('P2N-13', 'thirteen')).toBe('verified')
    expect(verdict('P2N-03', 'thirty')).toBe('uncertain') // outside 1–20: unknown
    expect(verdict('P2N-03', 'not three')).toBe('retry')
    expect(verdict('P2N-03', 'three, no, four')).toBe('uncertain')
  })

  it('B14: a right word outside the aliases, or two ideas that clash → uncertain, never a made-up verdict', () => {
    expect(run('P2C-01', 'crimson')).toMatchObject({ verdict: 'uncertain', reasonCodes: ['NO_MATCH'] })
    expect(run('P2C-01', 'It’s red. It’s blue.')).toMatchObject({ verdict: 'uncertain', reasonCodes: ['CONFLICT'] })
    expect(run('P2C-01', 'red, no, blue')).toMatchObject({ verdict: 'uncertain', reasonCodes: ['SELF_CORRECTION'] })
    expect(verdict('PW01-03', 'cats')).toBe('uncertain') // a plural is not an alias
  })

  it('token boundaries and the longest phrase first: "ear" is not in "pear", "tennis" is not "table tennis"', () => {
    expect(verdict('PW05-20', 'pear')).toBe('uncertain') // PW05-20 = ear
    expect(verdict('PW05-20', 'my ear')).toBe('verified')
    expect(verdict('PW10-07', 'table tennis')).toBe('retry') // PW10-07 = tennis; PW10-06 = table tennis
    expect(verdict('PW10-06', 'table tennis')).toBe('verified')
    expect(verdict('PW05-13', 'a T-shirt')).toBe('verified')
    expect(verdict('PW05-07', 'T-shirt')).toBe('retry') // PW05-07 = shirt
    expect(verdict('PW11-08', 'listening to music')).toBe('verified')
    expect(verdict('PW11-08', 'music')).toBe('uncertain') // a long phrase stays whole
    expect(verdict('PW11-05', 'flying the kite')).toBe('verified') // a / an / the are free (D2)
  })
})

describe('B04, B05: aliases and plurals', () => {
  it('B04: mum / mother and dad / father are the source entries; grey/gray only once approved, and only there', () => {
    for (const t of ['mum', 'mother', 'my mum']) expect(run('PW02-06', t), t).toMatchObject({ verdict: 'verified', matchedConceptIds: ['mum'] })
    for (const t of ['dad', 'father']) expect(run('PW02-07', t), t).toMatchObject({ verdict: 'verified', matchedConceptIds: ['dad'] })
    expect(verdict('PW02-06', 'mummy')).toBe('uncertain') // draft alias
    expect(verdict('PW02-06', 'mummy', signed)).toBe('verified')
    expect(verdict('P2C-11', 'grey')).toBe('verified')
    expect(verdict('P2C-11', 'gray')).toBe('uncertain')
    expect(run('P2C-11', 'gray', { list: signed })).toMatchObject({ verdict: 'verified', matchedConceptIds: ['grey'] })
    expect(verdict('PW02-06', 'mother father', signed)).toBe('uncertain') // another entry of the deck: no extra concept
    expect(run('PC3-01', 'stone and rock', { list: signed })).toMatchObject({ verdict: 'partial', matchedConceptIds: ['stone'] }) // one concept, two words
  })

  it('B05: two feet / feet are right; two foots is never corrected; fish follows the bank (fishes is not in it)', () => {
    expect(run('P5M-02', 'Two feet')).toMatchObject({ verdict: 'verified', feedbackKey: 'speaking.plural.correct' })
    expect(verdict('P5M-02', 'feet')).toBe('verified')
    expect(run('P5M-02', 'two foots')).toMatchObject({ verdict: 'uncertain', content: 'unknown' })
    expect(verdict('P5M-02', 'two foots')).not.toBe('verified')
    expect(verdict('P5M-02', 'a foot')).toBe('retry') // the singular of the bank
    expect(verdict('P5M-06', 'fish')).toBe('verified')
    expect(verdict('P5M-06', 'fishes')).toBe('uncertain')
    expect(verdict('P5M-05', 'two sheep')).toBe('verified')
  })
})

describe('B06: negation and yes/no answers', () => {
  it('I don’t like apples is not I like apples', () => {
    expect(verdict('P2T-04', 'I like apples')).toBe('verified')
    expect(verdict('P2T-04', 'I don’t like apples')).toBe('uncertain')
    expect(run('P4-08', 'I don’t like apples.')).toMatchObject({ verdict: 'verified', scope: 'language-only', content: 'not-applicable' })
  })

  it('closed-polarity keyed from the picture (P4-03 shows a cow): yes is right, no is wrong, both is uncertain', () => {
    expect(run('P4-03', 'Yes, it is.')).toMatchObject({ verdict: 'verified', content: 'correct', grammar: 'acceptable' })
    expect(run('P4-03', 'Yes')).toMatchObject({ verdict: 'verified', grammar: 'not-required' })
    expect(run('P4-03', 'No, it isn’t.')).toMatchObject({ verdict: 'retry', content: 'incorrect' })
    expect(run('P4-03', 'Yes, it isn’t.')).toMatchObject({ verdict: 'uncertain', reasonCodes: ['MIXED_POLARITY'] })
    expect(verdict('P4-03', 'a cow')).toBe('uncertain')
  })

  it('a yes/no question with no picture: language only, the right helping verb (P4-06 Has he got short hair?)', () => {
    expect(run('P4-06', 'No, he hasn’t.')).toMatchObject({ verdict: 'verified', scope: 'language-only', grammar: 'acceptable' })
    expect(verdict('P4-06', 'Yes, he has.')).toBe('verified')
    expect(verdict('P4-06', 'No, it hasn’t.')).toBe('uncertain')
    expect(verdict('P4-05', 'Yes, I am.')).toBe('uncertain')
  })
})

describe('B07–B09: sentences, slots, real objects', () => {
  it('B07: She riding a horse (P6-01, a full sentence) → Try a full sentence; the open picture card P3-02 takes a fragment', () => {
    const a = run('P6-01', 'She riding a horse.')
    expect(a).toMatchObject({ verdict: 'partial', content: 'correct', grammar: 'needs-model', feedbackKey: 'speaking.full-sentence' })
    expect(feedbackText(a)).toEqual({ title: 'Good try!', message: 'Try a full sentence.' })
    expect(run('P6-01', 'She’s riding a horse.')).toMatchObject({ verdict: 'verified', grammar: 'acceptable', matchedConceptIds: ['she is riding a horse'], feedbackKey: 'speaking.picture.correct' })
    expect(verdict('P6-01', 'The horse is brown.')).toBe('verified')
    expect(run('P3-02', 'chair, blue')).toMatchObject({ verdict: 'verified', grammar: 'not-required' })
  })

  it('picture facts: a fact against the picture is wrong; with a right fact it clashes; an equivalent only once approved', () => {
    expect(verdict('P6-01', 'The horse is black.')).toBe('retry')
    expect(verdict('P6-01', 'She’s riding a horse. The horse is black.')).toBe('uncertain')
    expect(verdict('P6-01', 'She isn’t riding a horse.')).toBe('uncertain')
    expect(verdict('P6-01', 'The girl is on a horse.')).toBe('uncertain') // §4.4: only if the owner approves the fact
    expect(verdict('P6-01', 'The girl is on a horse.', signed)).toBe('verified')
    expect(verdict('P6-02', 'It’s got three arms.')).toBe('retry')
    expect(verdict('P3-02', 'It’s a red chair.')).toBe('uncertain')
  })

  it('P3: the name alone is partial with the card’s own question; P3-01 has no colour in the data → never auto-scored', () => {
    const a = run('P3-02', 'It’s a chair.')
    expect(a).toMatchObject({ verdict: 'partial', matchedConceptIds: ['chair'] })
    expect(feedbackText(a, rubric('P3-02'))).toEqual({ title: 'Almost there!', message: 'What colour is it?' })
    expect(run('P3-01', 'A goat. White and brown.')).toMatchObject({ verdict: 'parent-required', reasonCodes: ['DRAFT'] })
    expect(verdict('P3-01', 'Goat')).toBe('parent-required')
  })

  it('B08: P5D-01 with A and B swapped is never verified; the source sentence is', () => {
    expect(run('P5D-01', 'Two in A and one in B')).toMatchObject({ verdict: 'retry', reasonCodes: ['SLOT_SWAP'] })
    expect(verdict('P5D-01', 'There are two sheep in A. There is one sheep in B.')).not.toBe('verified')
    expect(run('P5D-01', 'One sheep in A and two sheep in B')).toMatchObject({ verdict: 'verified', feedbackKey: 'speaking.both.correct' })
    expect(verdict('P5D-01', 'There is one sheep in A. There are two sheep in B.')).toBe('verified')
    expect(verdict('P5D-02', 'Spider C is happy. Spider D is sad.')).toBe('verified')
    expect(verdict('P5D-02', 'Spider C is sad. Spider D is happy.')).toBe('retry')
    const half = run('P5D-01', 'One sheep in A.')
    expect(half).toMatchObject({ verdict: 'partial', matchedConceptIds: ['in a'] })
    expect(feedbackText(half, rubric('P5D-01')).message).toBe('What about B?')
    expect(verdict('P5D-01', 'Not one sheep in A')).toBe('uncertain')
  })

  it('B09: a real rubber (P5W) is language only; a picture the child chose (P6-05) is a grown-up’s check', () => {
    expect(run('P5W-06', 'Behind the box')).toMatchObject({ verdict: 'verified', scope: 'language-only', content: 'not-applicable' })
    expect(verdict('P5W-02', 'It’s in the pencil case.')).toBe('verified')
    expect(verdict('P5W-02', 'In front of the pencil case')).toBe('uncertain') // "in" is never found inside "in front of"
    expect(run('P6-05', 'It’s a dog.')).toMatchObject({ verdict: 'parent-required', content: 'not-applicable', feedbackKey: 'speaking.parent' })
  })
})

describe('B10–B13: Science and private prompts', () => {
  it('Science concept sets wait for the owner: parent check today', () => {
    for (const id of ['PC1-03', 'PC1-04', 'PC3-01', 'PC2-03']) expect(verdict(id, 'roots'), id).toBe('parent-required')
  })

  it('B10: PC1-03 four parts in any order → verified; leaf missing → partial (signed rules)', () => {
    expect(run('PC1-03', 'flower, leaf, roots, stem', { list: signed })).toMatchObject({ verdict: 'verified', matchedConceptIds: ['flower', 'leaf', 'roots', 'stem'] })
    expect(run('PC1-03', 'stem, roots, flower', { list: signed })).toMatchObject({ verdict: 'partial', matchedConceptIds: ['stem', 'roots', 'flower'] })
  })

  it('B11: PC3-01 wood twice + glass, paper = three different materials, partial', () => {
    expect(run('PC3-01', 'Wood, wood, glass, paper', { list: signed })).toMatchObject({ verdict: 'partial', matchedConceptIds: ['wood', 'glass', 'paper'] })
    expect(verdict('PC3-01', 'metal, plastic, rubber, stone', signed)).toBe('verified')
  })

  it('B12: PC1-04 light but not water never passes; sunlight is the approved alias; PC3-04 saying the actions → Parent check', () => {
    expect(run('PC1-04', 'Light but not water.', { list: signed })).toMatchObject({ verdict: 'partial', matchedConceptIds: ['light'] })
    expect(verdict('PC1-04', 'Sunlight and water', signed)).toBe('verified')
    const a = run('PC3-04', 'Bend, twist, stretch, compress', { list: signed })
    expect(a).toMatchObject({ verdict: 'parent-required', feedbackKey: 'speaking.action.parent' })
    expect(feedbackText(a)).toEqual({ title: 'Thanks for sharing!', message: 'Ask a grown-up to check your action.' })
    expect(verdict('PC2-05', 'Turn it up very loud', signed)).toBe('retry')
    expect(verdict('PC3-03', 'Rock is hard and cotton is soft', signed)).toBe('verified')
    expect(verdict('PC3-03', 'Rock is hard', signed)).toBe('partial')
  })

  it('B13: P1-01 (the real name) → Parent check; the words are never read or returned', () => {
    const a = run('P1-01', 'My name’s Ben.')
    expect(a).toMatchObject({ verdict: 'parent-required', reasonCodes: ['PRIVATE'], matchedConceptIds: [] })
    expect(JSON.stringify(a).toLowerCase()).not.toContain('ben')
    expect(rubric('P1-01')).toMatchObject({ privatePrompt: true, kind: 'manual-context', mode: 'manual' })
  })
})

describe('frames and role turns (language only)', () => {
  it('personal-pattern: the source frame, never the child’s facts; two parts asked → both', () => {
    expect(run('P1-04', 'I like bananas.')).toMatchObject({ verdict: 'verified', scope: 'language-only' })
    expect(verdict('P1-02', 'I’m seven.')).toBe('verified')
    expect(verdict('P1-04', 'bananas')).toBe('uncertain')
    expect(run('P4R-03', 'I go to school in the morning.')).toMatchObject({ verdict: 'partial', scope: 'language-only' })
    expect(verdict('P4R-03', 'I go to school in the morning. I watch television in the evening.')).toBe('verified')
  })

  it('role-turn: P4R-01 a reply; P4R-05 the child’s own animal question', () => {
    expect(verdict('P4R-01', 'No, thank you.')).toBe('verified')
    expect(verdict('P4R-01', 'Thank you.')).toBe('uncertain')
    expect(verdict('P4R-05', 'Is it a dog?')).toBe('verified')
    expect(verdict('P4R-05', 'It is a dog.')).toBe('uncertain')
  })
})

describe('B15 and abstention: the policy guard, evidence, hallucinations', () => {
  it('a draft rubric is never auto-scored', () => {
    const draft = { ...rubric('P2C-01'), status: 'draft' as const }
    expect(evaluate(evidence('red'), draft, ctx()).verdict).toBe('parent-required')
  })

  it('no cohort (the empty policy) → every verified becomes "I couldn’t check that."', () => {
    const none: AssessmentPolicy = { ...open, cohorts: [] }
    const a = run('P2C-01', 'red', { policy: none })
    expect(a).toMatchObject({ verdict: 'uncertain', feedbackKey: 'speaking.uncertain', content: 'correct' })
    expect(a.reasonCodes).toContain('NO_COHORT')
    expect(feedbackText(a)).toEqual({ title: 'I couldn’t check that.', message: 'Say it once more, or ask a grown-up.' })
    for (const r of real.filter((x) => x.mode !== 'manual')) expect(evaluate(evidence('red'), r, ctx(none)).verdict, r.itemId).not.toMatch(/verified|partial|retry/)
  })

  it('model-policy mismatch, a device class that is not autoEligible, or a verdict the cohort does not allow → uncertain', () => {
    expect(run('P2C-01', 'red', { ev: { modelId: 'other' } }).reasonCodes).toContain('NO_COHORT')
    expect(run('P2C-01', 'red', { device: 'phone-wasm' })).toMatchObject({ verdict: 'uncertain', reasonCodes: ['MATCH', 'DEVICE_NOT_ELIGIBLE'] })
    const noRetry: AssessmentPolicy = { ...open, cohorts: open.cohorts.map((c) => ({ ...c, allow: ['verified', 'partial'] })) }
    expect(run('P2N-03', 'thirteen', { policy: noRetry })).toMatchObject({ verdict: 'uncertain', reasonCodes: ['WRONG_CANDIDATE', 'NOT_ALLOWED'] })
  })

  it('guard: an automatic verdict needs ALL of approved + not manual, autoEligible device, cohort of this model + family + device, verdict allowed', () => {
    const raw = run('P2N-03', 'three')
    const r = rubric('P2N-03')
    const base = { rubric: r as Pick<BuiltRubric, 'status' | 'mode' | 'family'>, policy: open, model: 'm', device: 'desktop-wasm' }
    const g = (x: Partial<typeof base>, verdict = raw) => { const o = { ...base, ...x }; return guard(verdict, o.rubric, o.policy, o.model, o.device) }
    expect(g({})).toEqual(raw)
    expect(raw.verdict).toBe('verified')
    const one = (cohort: Partial<AssessmentPolicy['cohorts'][number]>): AssessmentPolicy => ({ ...open, cohorts: [{ ...open.cohorts.find((c) => c.family === 'number')!, ...cohort }] })
    for (const [why, x] of [
      ['NOT_APPROVED', { rubric: { ...r, status: 'draft' } }],
      ['NOT_APPROVED', { rubric: { ...r, mode: 'manual' } }],
      ['DEVICE_NOT_ELIGIBLE', { device: 'phone-wasm' }],
      ['DEVICE_NOT_ELIGIBLE', { device: 'tablet-wasm' }], // not in this devicePolicy at all
      ['NO_COHORT', { model: 'other' }],
      ['NO_COHORT', { policy: one({ family: 'colour' }) }],
      ['NO_COHORT', { policy: { ...one({ device: 'desktop-webgpu' }), devicePolicy: { ...open.devicePolicy, 'desktop-webgpu': { autoEligible: true } } } }],
      ['NOT_ALLOWED', { policy: one({ allow: ['partial'] }) }],
    ] as [string, Partial<typeof base>][]) expect(g(x), why).toMatchObject({ verdict: 'uncertain', feedbackKey: 'speaking.uncertain', reasonCodes: ['MATCH', why] })
    // Never an automatic verdict changes a parent, technical or uncertain result.
    for (const v of ['parent-required', 'technical-error', 'uncertain'] as const) expect(g({ policy: { ...open, cohorts: [] } }, { ...raw, verdict: v })).toMatchObject({ verdict: v })
  })

  it('the real policy.json (p6-policy-3, p6-verification-pilot D7): a family without a cohort → uncertain; only calibrated model + family + desktop WASM verify', () => {
    const tiny = { ev: { modelId: 'Xenova/whisper-tiny.en' }, policy }
    const base = { ev: { modelId: 'Xenova/whisper-base.en' }, policy }
    expect(run('P2N-03', 'three', base).verdict).toBe('verified') // number: Base only
    expect(run('P2N-03', 'three', tiny).verdict).toBe('uncertain') // Tiny · number missed coverage on WebKit (held-out 4/6)
    expect(run('P6-01', 'She’s riding a horse.', tiny).verdict).toBe('verified') // picture: cohort
    expect(run('P4-06', 'No, he hasn’t.', tiny).verdict).toBe('verified') // language: cohort
    expect(run('PW01-03', 'cat', tiny)).toMatchObject({ verdict: 'uncertain', reasonCodes: ['MATCH', 'NO_COHORT'] }) // word: none
    expect(run('P2C-01', 'red', tiny).verdict).toBe('uncertain') // colour: none
    expect(run('P2C-01', 'red', base)).toMatchObject({ verdict: 'uncertain', reasonCodes: ['MATCH', 'NO_COHORT'] }) // Base · colour missed coverage on WebKit (held-out 3/5)
    expect(run('P5D-01', 'One sheep in A and two sheep in B', tiny).verdict).toBe('uncertain') // compare: none
    expect(run('P2N-03', 'three', { ...base, device: 'desktop-webgpu' }).verdict).toBe('uncertain') // not measured on WebGPU
    expect(run('P2N-03', 'four', base).verdict).toBe('uncertain') // retry is not allowed before real voices
    expect(policy.enabled).toBe(true)
  })

  it('evidence: another card or try → technical error; nothing heard → technical; a broken transcript → uncertain', () => {
    expect(evaluate(evidence('red', { context: { ...voice, attemptId: 'old' } }), rubric('P2C-01'), ctx())).toMatchObject({ verdict: 'technical-error', reasonCodes: ['STALE_CONTEXT'] })
    expect(run('P2C-01', '', { ev: { usable: false, signals: ['empty-output'] } })).toMatchObject({ verdict: 'technical-error', feedbackKey: 'speaking.quiet' })
    expect(run('P2C-01', 'red red red red', { ev: { usable: false, signals: ['repeated-tokens'] } })).toMatchObject({ verdict: 'uncertain', reasonCodes: ['UNUSABLE_TRANSCRIPT'] })
  })

  it('A12: a transcript that is only "you" or filler never gives verified or partial, on any rubric', () => {
    for (const t of ['you', 'You.', 'Thank you.', 'Thank you for watching!', 'Bye-bye.', 'um', 'Oh, okay.'])
      for (const r of signed) expect(['verified', 'partial'], `${r.itemId} "${t}"`).not.toContain(evaluate(evidence(t), r, ctx()).verdict)
  })

  it('pure: the same input twice gives the same assessment; pronunciation is always null', () => {
    for (const [id, t] of [['P6-01', 'She riding a horse.'], ['P5D-01', 'Two in A and one in B'], ['PC3-01', 'wood, glass']] as const) {
      const a = run(id, t, { list: signed })
      expect(run(id, t, { list: signed })).toEqual(a)
      expect(a.pronunciation).toBeNull()
    }
  })

  it('evaluate, policy and normalize import no worker, DOM, storage or clock', () => {
    for (const f of ['evaluate.ts', 'policy.ts', 'normalize.ts']) {
      const src = readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')
      const imports = [...src.matchAll(/^import .* from '([^']+)'/gm)].map((m) => m[1])
      expect(imports.every((p) => ['../contracts.ts', './feedback.ts', './normalize.ts', './policy.ts', './rubrics.ts'].includes(p)), `${f}: ${imports}`).toBe(true)
      expect(src).not.toMatch(/\b(localStorage|sessionStorage|indexedDB|document\.|window\.|Worker|postMessage|Date\.now|new Date|performance\.now|Math\.random)\b/)
    }
    // evaluate's imports of feedback.ts and rubrics.ts are types only.
    expect(readFileSync(new URL('./evaluate.ts', import.meta.url), 'utf8')).toMatch(/import type \{ FeedbackKey \} from '.\/feedback.ts'[\s\S]*import type \{ BuiltRubric \} from '.\/rubrics.ts'/)
  })
})
