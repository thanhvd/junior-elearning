// Phase 6 contracts (p6-inventory-compat, PHASE-6 §7.1 and §8). Types only, plus the default assessment policy of an
// item. Later changes fill RubricCriteria (p6-coverage-evaluation) and implement the interfaces below.

// ---------- PHASE-6 §7.1, verbatim ----------

export type VoiceContext = {
  requestId: string
  profileId: string
  roundId: string
  itemId: string
  stepId: string
  attemptId: string
  epoch: number
}

export type SpeakingRubric = {
  itemId: string
  sourceRef: string
  rubricVersion: string
  kind: 'exact-concept' | 'number' | 'closed-polarity' |
        'personal-pattern' | 'ordered-slots' | 'concept-set' |
        'picture-facts' | 'role-turn' | 'manual-context'
  mode: 'auto' | 'language-only' | 'manual'
  status: 'draft' | 'approved'
  privatePrompt: boolean
  requiresFullSentence: boolean
  // Typed per kind; schema-validated rules, never executable code.
  criteria: RubricCriteria
}

export type AsrEvidence = {
  context: VoiceContext
  rawText: string // transient, in memory
  usable: boolean
  signals: string[]
  modelId: string
  modelRevision: string
  engineVersion: string
  backend: 'webgpu' | 'wasm'
  processingMs: number
}

export type SpeakingAssessment = {
  verdict: 'verified' | 'partial' | 'retry' | 'uncertain' |
           'parent-required' | 'technical-error' | 'skipped'
  scope: 'answer' | 'language-only' | 'none'
  content: 'correct' | 'partial' | 'incorrect' | 'unknown' | 'not-applicable'
  grammar: 'acceptable' | 'needs-model' | 'unknown' | 'not-required'
  reasonCodes: string[]
  matchedConceptIds: string[]
  feedbackKey: string
  pronunciation: null // MVP; no score fabricated
}

export type SpeakingAttemptV1 = {
  schemaVersion: 1
  attemptId: string
  profileId: string
  roundId: string
  itemId: string
  stepId: string
  sequence: number
  completedAt: string // UTC ISO timestamp
  durationMs: number
  mode: 'local-ai' | 'parent' | 'self'
  rubricVersion: string
  model?: {
    id: string
    revision: string
    engineVersion: string
    backend: 'webgpu' | 'wasm'
    assessmentPolicyVersion: string
  }
  hintBeforeAttempt: boolean
  assessment: SpeakingAssessment
  safeTranscript?: string // optional, allowlisted structured prompts only
  // Legacy parent/self observation stays in the existing domain record.
}

// ---------- Supporting types (§8) ----------

/** One idea the child may say: its id and the words that count for it (bank text first, then approved aliases). */
export interface Concept { id: string; aliases: string[] }

/**
 * Discriminated union by rubric kind (p6-coverage-evaluation D1, PHASE-6 §4.2, §7.1): data only, never code. `kind` repeats
 * the rubric's kind so a mismatch is caught at build time. Phrases are compared after `normalize` (assessment/normalize.ts).
 */
export type RubricCriteria =
  /** One word or phrase; `others` = the deck's other keys (negative evidence: said instead → a wrong candidate). */
  | { kind: 'exact-concept'; concept: Concept; others: Concept[] }
  | { kind: 'number'; expectedNumber: number }
  /** Yes/No: the polarity keyed from the picture, or null (language only: any true answer). `shortAnswers`: the source's. */
  | { kind: 'closed-polarity'; expectedPolarity: 'yes' | 'no' | null; shortAnswers: string[] }
  /** Sentence frames of the source ("i like *"; "*" = one or more words); at least `minPatterns` of them. */
  | { kind: 'personal-pattern'; patterns: string[]; minPatterns: number }
  /**
   * Each slot (A, in front of, …) bound to its value. `slots` and `values` = every marker and value the card knows (the
   * longest wins, so "in" never matches inside "in front of"; a value bound to the wrong slot is a swap).
   */
  | { kind: 'ordered-slots'; orderedSlots: { slot: string; value: string }[]; slots: Concept[]; values: Concept[] }
  /** Different ideas: `minDistinct` of `concepts` (an alias never counts twice), `requiredGroupCounts` per group if set. */
  | { kind: 'concept-set'; concepts: (Concept & { group?: string })[]; requiredGroupCounts?: Record<string, number>; minDistinct: number; others: Concept[] }
  /** Facts of the picture from the bank; at least `minFacts`, none of `contradictions`. */
  | { kind: 'picture-facts'; facts: Concept[]; minFacts: number; contradictions: Concept[] }
  /** One turn of a role play: the frames of each role, from the source. */
  | { kind: 'role-turn'; rolePairs: { role: 'question' | 'answer'; replies: string[] }[] }
  /** Needs eyes or private data: never auto-scored. */
  | { kind: 'manual-context'; manualReason: 'private' | 'real-object' | 'action' | 'own-picture' | 'real-life' | 'own-question' | 'needs-data' }

export interface CaptureHandle {
  stop(): Promise<Blob>
  cancel(): void
  /** Live microphone level 0–1 for the Listening wave (inventory P22). Never a score. */
  level(): number
}

export type PreparedAudio =
  | { ok: true; pcm: Float32Array; durationMs: number; qualityFlags: string[] }
  | { ok: false; error: PrepareError; durationMs: number; qualityFlags: string[] }

/** Why a recording never reaches speech recognition (p6-audio-recorder D3, D4). A technical result, never a wrong answer. */
export type PrepareError = 'empty' | 'too-large' | 'decode-failed' | 'not-finite' | 'too-short' | 'too-long' | 'silent'

/** Question family of a rubric (D6): calibration and cohorts go per family. */
export type RubricFamily = 'colour' | 'number' | 'word' | 'plural' | 'phonics' | 'picture' | 'qa' | 'compare' | 'science' | 'language' | 'manual'

/**
 * One calibrated cohort (model + family + device class, §6.1 step 4, D6). `pilot` + `synthetic`: measured on synthetic adult
 * voices only, good for the family pilot, never a certificate. `allow`: the automatic verdicts this cohort may give.
 */
export interface Cohort {
  modelId: string
  family: RubricFamily
  device: string
  level: 'pilot'
  evidence: 'synthetic'
  allow: ('verified' | 'partial' | 'retry')[]
}

/** Enable table per model, rubric family and device class (§6, §11.1). */
export interface AssessmentPolicy {
  policyVersion: string
  cohorts: Cohort[]
  devicePolicy: Record<string, { autoEligible: boolean }>
}

/** What the pure evaluator gets besides evidence and rubric. Never a player name. */
export interface EvaluationContext {
  contextSnapshot: VoiceContext
  hintBeforeAttempt: boolean
  assessmentPolicy: AssessmentPolicy
  expected: VoiceContext
  /** Device class of this browser (flag.ts DEVICE_CLASSES). */
  device: string
}

export type CommitResult = { ok: true; revision: string } | { ok: false; error: 'stale' | 'duplicate' | 'failed' }

/** Shown in the display time zone, stored as UTC ISO timestamps. */
export interface DateRange { from: string; to: string }

/** Per-profile Coach settings at `…:coach` (inventory B01). Not in backups. */
export interface CoachProfileSettings {
  enabled: boolean
  modelId: string | null
  saveText: boolean
  /** UTC ISO time a grown-up turned the Coach on for this player; null while off. */
  consentAt: string | null
}

export type SpeakingMetrics = Record<string, never> // p6-history-parent-hub

// ---------- Module interfaces (§8) ----------

export interface SpeakingModules {
  startCapture(ctx: VoiceContext, maxMs: number): Promise<CaptureHandle>
  prepareAudio(blob: Blob, maxMs: number): Promise<PreparedAudio>
  transcribe(ctx: VoiceContext, pcm16k: Float32Array, signal: AbortSignal): Promise<AsrEvidence>
  normalize(rawText: string, rubric: SpeakingRubric): string[]
  evaluate(evidence: AsrEvidence, rubric: SpeakingRubric, context: EvaluationContext): SpeakingAssessment
  commitAttempt(attempt: SpeakingAttemptV1, expectedRevision: string): Promise<CommitResult>
  selectSpeakingMetrics(profileId: string, range: DateRange): SpeakingMetrics
}

// ---------- Item policy ----------

export type ItemPolicy = Pick<SpeakingRubric, 'mode' | 'status'>
export const MANUAL_DRAFT: ItemPolicy = Object.freeze({ mode: 'manual', status: 'draft' })

/** The policy of an item: its rubric's only when that rubric is approved; otherwise manual (never auto-scored). */
export function itemPolicy(itemId: string, rubrics: readonly Pick<SpeakingRubric, 'itemId' | 'mode' | 'status'>[] = []): ItemPolicy {
  const r = rubrics.find((x) => x.itemId === itemId)
  return r && r.status === 'approved' ? { mode: r.mode, status: r.status } : MANUAL_DRAFT
}
