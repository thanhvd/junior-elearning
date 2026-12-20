// p6-coverage-evaluation 5.1, 6.1, 6.2 (PHASE-6 §4.1, §11.1): every inventory item has a classified rubric, 15/15 PC,
// 207/207 PW, no item both missing and auto, every auto rubric tested with one right and one wrong example built from its
// own data; calibration on the synthetic held-out transcripts of the 6.1 bench (when test-results/bench or BENCH_DIR has
// them: a dev machine only). `COVERAGE_REPORT=1 npx vitest run src/speaking/coverage.test.ts` writes coverage.md.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lessons } from '../content/practice.ts'
import overlay from '../content/speaking-rubrics.json'
import { questBlueprint } from '../quest.ts'
import type { AssessmentPolicy, AsrEvidence, RubricFamily, SpeakingAssessment, VoiceContext } from './contracts.ts'
import { evaluate } from './assessment/evaluate.ts'
import { buildRubrics, type BuiltRubric, type Overlay } from './assessment/rubrics.ts'
import { FAMILIES, policy } from './flag.ts'
import { baselineDiff, speakingInventory } from './inventory.ts'
import { cleanText, guardOutput } from './silenceGate.ts'

const items = speakingInventory(lessons, questBlueprint)
const rubrics = buildRubrics(lessons, overlay as unknown as Overlay)
const voice: VoiceContext = { requestId: 'c', profileId: 'c', roundId: 'c', itemId: 'c', stepId: 'main', attemptId: 'c', epoch: 1 }
const DEVICE = 'desktop-wasm'
/** Every family calibrated, retry allowed: shows what the rules decide before the guard. */
const open = (modelId: string): AssessmentPolicy => ({
  policyVersion: 'calibration',
  cohorts: FAMILIES.filter((f) => f !== 'manual').map((family) => ({ modelId, family, device: DEVICE, level: 'pilot', evidence: 'synthetic', allow: ['verified', 'partial', 'retry'] })),
  devicePolicy: { [DEVICE]: { autoEligible: true } },
})
const judge = (r: BuiltRubric, rawText: string, modelId = 'm', more: Partial<AsrEvidence> = {}): SpeakingAssessment =>
  evaluate({ context: voice, rawText, usable: true, signals: [], modelId, modelRevision: '', engineVersion: '', backend: 'wasm', processingMs: 0, ...more }, r, { contextSnapshot: voice, hintBeforeAttempt: false, assessmentPolicy: open(modelId), expected: voice, device: DEVICE })

/** One right and one wrong answer, built from the rubric's own data (never free-written). */
function examples(r: BuiltRubric): { valid: string; invalid: string } {
  const c = r.criteria
  const fill = (frame: string) => frame.replace(/\*/g, 'it')
  switch (c.kind) {
    case 'exact-concept': return { valid: c.concept.aliases[0], invalid: c.others[0]?.aliases[0] ?? `not ${c.concept.aliases[0]}` }
    case 'number': return { valid: String(c.expectedNumber), invalid: String((c.expectedNumber % 20) + 1) }
    case 'closed-polarity': {
      const no = c.shortAnswers.find((s) => s.startsWith('no')) ?? 'no'
      const yes = c.shortAnswers.find((s) => s.startsWith('yes')) ?? 'yes'
      return c.expectedPolarity === null ? { valid: c.shortAnswers[0], invalid: 'maybe' } : c.expectedPolarity === 'yes' ? { valid: yes, invalid: no } : { valid: no, invalid: yes }
    }
    case 'personal-pattern': return { valid: c.patterns.slice(0, c.minPatterns).map(fill).join('. '), invalid: c.patterns[0].split(' ').filter((w) => w !== '*').reverse().join(' ') }
    case 'role-turn': return { valid: c.rolePairs.map((p) => fill(p.replies[0])).join('. '), invalid: 'maybe' }
    case 'ordered-slots': {
      const say = (pairs: { slot: string; value: string }[]) => pairs.map((s) => `${s.value} ${s.slot}`).join(' and ')
      const swapped = c.orderedSlots.length > 1 ? c.orderedSlots.map((s, i) => ({ ...s, value: c.orderedSlots[(i + 1) % c.orderedSlots.length].value })) : null
      return r.proposedMode === 'language-only'
        ? { valid: c.orderedSlots.map((s) => `${s.slot} the ${s.value}`).join(' '), invalid: 'it is there' }
        : { valid: say(c.orderedSlots), invalid: swapped ? say(swapped) : 'it is there' }
    }
    case 'concept-set': {
      const pick = Object.entries(c.requiredGroupCounts ?? {}).flatMap(([g, k]) => c.concepts.filter((x) => x.group === g).slice(0, k))
      for (const x of c.concepts) if (pick.length < c.minDistinct && !pick.includes(x)) pick.push(x)
      return { valid: pick.map((k) => k.aliases[0]).join(', '), invalid: pick.slice(0, -1).map((k) => k.aliases[0]).join(', ') || `not ${pick[0].aliases[0]}` }
    }
    case 'picture-facts': return { valid: c.facts.slice(0, c.minFacts).map((f) => f.aliases[0]).join('. '), invalid: c.contradictions[0]?.aliases[0] ?? 'it is there' }
    case 'manual-context': return { valid: '', invalid: '' }
  }
}
/** The rule set once signed (draft rubrics are tested on what they would do; they stay manual until then). */
const asSigned = (r: BuiltRubric): BuiltRubric => (r.status === 'draft' && r.proposedMode !== 'manual' ? { ...r, status: 'approved', mode: r.proposedMode } : r)

describe('coverage (§11.1: 100 % classified, 15/15 PC, 207/207 PW)', () => {
  it('every inventory item has exactly one rubric with a kind, mode and status; same 27 decks / 320 items as the baseline', () => {
    expect(rubrics.map((r) => r.itemId)).toEqual(items.map((i) => i.itemId))
    expect(baselineDiff(items)).toEqual([])
    for (const r of rubrics) {
      expect(r.kind, r.itemId).toBeTruthy()
      expect(['auto', 'language-only', 'manual']).toContain(r.mode)
      expect(['draft', 'approved']).toContain(r.status)
      expect(r.rubricVersion).toBe('p6-r1')
    }
  })

  it('15/15 PC and 207/207 PW are there', () => {
    expect(rubrics.filter((r) => /^PC[123]-/.test(r.itemId))).toHaveLength(15)
    expect(rubrics.filter((r) => /^PW\d\d-/.test(r.itemId))).toHaveLength(207)
  })

  it('no item is both missing and auto: a draft is manual, an item not in the inventory has no rubric', () => {
    const ids = new Set(items.map((i) => i.itemId))
    for (const r of rubrics) {
      expect(ids.has(r.itemId)).toBe(true)
      if (r.status === 'draft') expect(r.mode, r.itemId).toBe('manual')
    }
  })

  it('every auto or language-only rubric (and every draft, on what it would do once signed) passes its right example and refuses its wrong one', () => {
    const tested = rubrics.map(asSigned).filter((r) => r.mode !== 'manual')
    expect(tested.length).toBeGreaterThan(280)
    for (const r of tested) {
      const { valid, invalid } = examples(r)
      expect(judge(r, valid).verdict, `${r.itemId} valid "${valid}"`).toBe('verified')
      expect(judge(r, invalid).verdict, `${r.itemId} invalid "${invalid}"`).not.toBe('verified')
    }
  })
})

// ---------- Calibration on synthetic held-out transcripts (6.1, D6) ----------

interface Row { id: string; set: string; family?: string; condition: string; label: string; text: string; rawText: string; seconds: number }
interface Bench { synthetic: boolean; model: string; backend: string; rows: Row[]; latency?: { warmMedianMs: number; warmP95Ms: number; n: number; warm3to8sMedianMs: number; warm3to8sP95Ms: number; n3to8s: number } }
const BENCH = process.env.BENCH_DIR ?? 'test-results/bench'
const utterances = JSON.parse(readFileSync('fixtures/voice/utterances.json', 'utf8')).utterances as { id: string; itemId?: string; label: string }[]
// Chromium and WebKit WASM on a desktop: both are the desktop-wasm class of the cohorts.
const benches: (Bench & { browser: string })[] = existsSync(BENCH)
  ? readdirSync(BENCH).filter((f) => /-(chromium|webkit)-wasm\.json$/.test(f)).sort().map((f) => ({ ...JSON.parse(readFileSync(`${BENCH}/${f}`, 'utf8')), browser: f.includes('webkit') ? 'WebKit' : 'Chromium' }))
  : []
const itemOf = (id: string) => utterances.find((u) => u.id === id)?.itemId

interface Stat { model: string; family: RubricFamily; set: string; n: number; correct: number; verified: number; verifiedRight: number; retryOnCorrect: number; decided: number; transcriptErrors: number; ruleErrors: number; pass: boolean }
const PASS = { minCorrect: 3, precision: 0.95, falseRejection: 0.05, coverage: 0.8 }

function calibrate(b: Bench) {
  const stats = new Map<string, Stat>()
  let noiseVerified = 0
  let adversarialVerified = 0
  const auto = rubrics.filter((r) => r.mode !== 'manual')
  for (const row of b.rows) {
    const text = cleanText(row.rawText)
    const { usable, signals } = guardOutput(text, row.seconds)
    if (row.condition === 'silence' || row.condition === 'noise') {
      for (const r of auto) if (judge(r, text, b.model, { usable, signals }).verdict === 'verified') noiseVerified++
      continue
    }
    const r = rubrics.find((x) => x.itemId === itemOf(row.id))
    if (!r || r.mode === 'manual') continue
    const a = judge(r, text, b.model, { usable, signals })
    const ref = judge(r, row.text, b.model)
    const correct = (utterances.find((u) => u.id === row.id)?.label ?? row.label) === 'correct' // the fixture file's label wins over the bench snapshot
    if (!correct && a.verdict === 'verified') adversarialVerified++
    if (row.condition !== 'clean' || !usable) continue
    const key = `${row.set} ${r.family}`
    const s = stats.get(key) ?? { model: b.model, family: r.family, set: row.set, n: 0, correct: 0, verified: 0, verifiedRight: 0, retryOnCorrect: 0, decided: 0, transcriptErrors: 0, ruleErrors: 0, pass: false }
    s.n++
    if (correct) s.correct++
    if (a.verdict === 'verified') (s.verified++, correct && s.verifiedRight++)
    if (correct && a.verdict === 'retry') s.retryOnCorrect++
    if (['verified', 'partial', 'retry'].includes(a.verdict)) s.decided++
    const right = (x: SpeakingAssessment) => (x.verdict === 'verified') === correct
    if (!right(a)) right(ref) ? s.transcriptErrors++ : s.ruleErrors++
    stats.set(key, s)
  }
  for (const s of stats.values())
    s.pass = s.correct >= PASS.minCorrect && s.verified > 0 && s.verifiedRight / s.verified >= PASS.precision
      && s.retryOnCorrect / s.correct <= PASS.falseRejection && s.decided / s.n >= PASS.coverage && s.ruleErrors === 0
  return { stats: [...stats.values()].sort((a, b) => a.set.localeCompare(b.set) || a.family.localeCompare(b.family)), noiseVerified, adversarialVerified }
}
const calibrations = benches.map((b) => ({ bench: b, ...calibrate(b) }))

describe.skipIf(!benches.length)('calibration on synthetic transcripts (dev machine: needs the 6.1 bench output)', () => {
  it('0 verified on silence, noise and the adversarial set (negation, swaps, near numbers), on every rubric', () => {
    for (const c of calibrations) {
      expect(c.bench.synthetic).toBe(true)
      expect(c.noiseVerified, c.bench.model).toBe(0)
      expect(c.adversarialVerified, c.bench.model).toBe(0)
    }
  })

  it('every cohort of policy.json passes on the held-out set of its model (desktop WASM)', () => {
    for (const co of policy.cohorts) {
      for (const c of calibrations.filter((x) => x.bench.model === co.modelId)) {
        expect(co.device).toBe(DEVICE)
        expect(c.stats.find((s) => s.set === 'heldout' && s.family === co.family)?.pass, `${co.modelId} ${co.family} ${c.bench.browser}`).toBe(true)
      }
    }
  })
})

describe('policy.json cohorts (6.2)', () => {
  it('pilot level, synthetic evidence, verified/partial only (retry waits for real voices), models of the lock, flag On since 1.1.0-rc.1', () => {
    const lock = JSON.parse(readFileSync('speaking-models.lock.json', 'utf8')) as { models: { id: string }[] }
    expect(policy.enabled).toBe(true) // 1.1.0-rc.1 (p6-verification-pilot D6); consent per player stays Off
    expect(policy.policyVersion).toBe('p6-policy-3')
    for (const c of policy.cohorts) {
      expect(c).toMatchObject({ level: 'pilot', evidence: 'synthetic', allow: ['verified', 'partial'] })
      expect(lock.models.map((m) => m.id)).toContain(c.modelId)
      expect(['science', 'manual', 'qa', 'word', 'plural', 'compare', 'phonics']).not.toContain(c.family) // these did not pass (coverage.md)
    }
  })
})

// ---------- coverage.md ----------

if (process.env.COVERAGE_REPORT === '1')
  it('writes coverage.md', () => {
    const count = (f: (r: BuiltRubric) => string) => Object.entries(rubrics.reduce<Record<string, number>>((m, r) => ((m[f(r)] = (m[f(r)] ?? 0) + 1), m), {})).sort().map(([k, n]) => `${k} ${n}`).join(' · ')
    const cell = (s: string) => s.replace(/\|/g, '\\|')
    const pct = (a: number, b: number) => (b ? `${a}/${b}` : '–')
    const lines = [
      '# Coverage — Speaking rubrics `p6-r1`',
      '',
      `Generated by \`COVERAGE_REPORT=1 npx vitest run src/speaking/coverage.test.ts\`. ${rubrics.length} items (inventory ${items.length}; baseline diff: ${baselineDiff(items).length ? JSON.stringify(baselineDiff(items)) : 'none'}), 15/15 PC, 207/207 PW. A draft is always manual.`,
      '',
      `- Mode: ${count((r) => r.mode)}`,
      `- Status: ${count((r) => r.status)}`,
      `- Kind: ${count((r) => r.kind)}`,
      `- Family: ${count((r) => r.family)}`,
      `- Reviewed by: ${count((r) => r.reviewedBy ?? 'none (draft)')}`,
      `- Drafts waiting for the owner (review.md "Cần duyệt"): ${rubrics.filter((r) => r.status === 'draft').map((r) => r.itemId).join(', ')}`,
      '',
      '## Calibration on synthetic transcripts (SYNTHETIC: adult macOS voices, never a child-voice benchmark)',
      '',
    ]
    lines.push(`Few held-out utterances per family (≤ 7) and some families with no wrong-labelled one: by PHASE-6 §11.1 this is **pilot insufficient**, never a certificate. The cohorts below only open the family pilot (\`level: "pilot"\`, \`evidence: "synthetic"\`; the flag stays off); p6-verification-pilot replaces them with real-voice counts and decides \`retry\`.`, '')
    if (!calibrations.length) lines.push('No bench output found (run scripts/make-voice-fixtures.sh and node scripts/bench-speaking.mjs, or set BENCH_DIR).', '')
    for (const c of calibrations) {
      lines.push(`### ${c.bench.model} · ${c.bench.browser} WASM (desktop-wasm) · SYNTHETIC`, '',
        `Silence/noise: ${c.noiseVerified} verified over every auto rubric · adversarial (label incorrect): ${c.adversarialVerified} verified. Pass = held-out, clean, ≥ ${PASS.minCorrect} correct-labelled, precision ≥ 95 %, false rejection ≤ 5 %, coverage ≥ 80 %, 0 rule errors.`, '',
        '| Set | Family | Usable | Correct-labelled | Verified (right/all) | Retry on correct | Decided / usable | Transcript errors | Rule errors | Pass |',
        '|---|---|---:|---:|---:|---:|---:|---:|---:|---|')
      for (const s of c.stats) lines.push(`| ${s.set} | ${s.family} | ${s.n} | ${s.correct} | ${pct(s.verifiedRight, s.verified)} | ${pct(s.retryOnCorrect, s.correct)} | ${pct(s.decided, s.n)} | ${s.transcriptErrors} | ${s.ruleErrors} | ${s.set === 'heldout' ? (s.pass ? 'yes' : 'no') : '(dev)'} |`)
      const h = c.stats.filter((s) => s.set === 'heldout')
      const sum = (f: (s: Stat) => number) => h.reduce((a, s) => a + f(s), 0)
      if (h.length) lines.push('', `Held-out, every family: verified right ${pct(sum((s) => s.verifiedRight), sum((s) => s.verified))} · retry on correct ${pct(sum((s) => s.retryOnCorrect), sum((s) => s.correct))} · decided ${pct(sum((s) => s.decided), sum((s) => s.n))} usable.`)
      const l = c.bench.latency
      if (l) lines.push('', `Warm latency: median ${l.warmMedianMs} ms, P95 ${l.warmP95Ms} ms (n = ${l.n}); 3–8 s audio: median ${l.warm3to8sMedianMs} ms, P95 ${l.warm3to8sP95Ms} ms (n = ${l.n3to8s}).`)
      lines.push('')
    }
    lines.push(`Cohorts in policy.json (${policy.policyVersion}): ${policy.cohorts.map((c) => `${c.modelId} · ${c.family} · ${c.device}`).join('; ') || 'none'}.`, '',
      '## Items', '', '| itemId | deck | kind | mode | status | valid example | invalid example | version | reviewer |', '|---|---|---|---|---|---|---|---|---|')
    for (const r of rubrics) {
      const e = r.mode !== 'manual' || r.proposedMode !== 'manual' ? examples(asSigned(r)) : { valid: '—', invalid: '—' }
      lines.push(`| ${r.itemId} | ${r.deck} | ${r.kind} | ${r.mode}${r.status === 'draft' && r.proposedMode !== 'manual' ? ` (→ ${r.proposedMode})` : ''} | ${r.status} | ${cell(e.valid)} | ${cell(e.invalid)} | ${r.rubricVersion} | ${r.reviewedBy ?? '—'} |`)
    }
    // The change folder, or its archived copy once archived (the owner signs review.md there).
    const active = 'openspec/changes/p6-coverage-evaluation'
    const dir = existsSync(active) ? active : `openspec/changes/archive/${readdirSync('openspec/changes/archive').find((d) => d.endsWith('-p6-coverage-evaluation'))}`
    writeFileSync(process.env.COVERAGE_OUT ?? `${dir}/coverage.md`, lines.join('\n') + '\n') // COVERAGE_OUT: release-check, bench --evaluate
  })
