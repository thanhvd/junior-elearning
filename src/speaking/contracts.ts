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

/** Discriminated union by rubric kind; empty until p6-coverage-evaluation adds its members. */
export type RubricCriteria = never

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

/** Enable table per model, rubric kind and device class (§6, §11.1). Filled after calibration. */
export interface AssessmentPolicy {
  policyVersion: string
  cohorts: { modelId: string; rubricKind: SpeakingRubric['kind']; device: string }[]
}

/** What the pure evaluator gets besides evidence and rubric. Never a player name. */
export interface EvaluationContext {
  contextSnapshot: VoiceContext
  hintBeforeAttempt: boolean
  assessmentPolicy: AssessmentPolicy
  expected: VoiceContext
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
