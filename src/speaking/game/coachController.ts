// Coach card state machine (p6-coach-ui-games UI-D4, PHASE-6 §5.2): Ready → Requesting → Listening (recording) →
// Checking (processing) → Feedback, with the cancel and error edges of §5.2. One controller per card; everything it
// touches comes in through `deps` (microphone, audio check, recognition, rubric, evaluator, storage), so the whole
// machine is tested without a browser. Every Tap to speak takes a fresh VoiceContext; a result counts only while its
// token and epoch are still the current ones (a card, player, hidden page or Coach off starts a new epoch).
// Never logs or stores what was heard; the recording lives in memory for Hear myself only.
import type { AsrEvidence, AssessmentPolicy, CommitResult, EvaluationContext, PreparedAudio, SpeakingAssessment, SpeakingAttemptV1, VoiceContext } from '../contracts.ts'
import type { BuiltRubric } from '../assessment/rubrics.ts'
import type { Capture } from '../audio/capture.ts'
import { MAX_MS } from '../audio/capture.ts'
import type { CoachCard } from './games.ts'

export type Phase = 'ready' | 'requesting' | 'recording' | 'processing' | 'feedback'
export type Verdict = SpeakingAssessment['verdict']
/** What keeps the Coach from listening right now (A5): each has its English block and a way to Speak together. */
export type CoachError = 'mic-off' | 'model' | 'memory' | 'unsupported'

export interface Result {
  assessment: SpeakingAssessment
  /** "I heard …" (UI-D6): the words, cut to 80 characters, only on a safe closed card; never stored. */
  heard: string | null
  mode: 'local-ai' | 'parent'
}
/** One item's last result in this card (a Garden Quest card has two items: one result each, one card result). */
export interface StepResult { verdict: Verdict; scope: SpeakingAssessment['scope']; mode: 'local-ai' | 'parent'; attemptIds: string[] }
/** The card as the round keeps it (draft, round record). */
export interface CardResult extends StepResult { hintBeforeAttempt: boolean; skipped: boolean }

export interface CardView {
  phase: Phase
  /** Which item of the card is being spoken. */
  step: number
  /** Speak together (manual) instead of the microphone. */
  together: boolean
  result: Result | null
  showExample: boolean
  /** The example was opened before a verified answer: the next tries are assisted (§3.6, B03). */
  hintUsed: boolean
  /** Automatic tries in a row without Verified; from 3 the feedback suggests the example or a grown-up (§3.5, A6). */
  tries: number
  error: CoachError | null
  /** The device refused to save the last try: "Not saved…" (the result stays on screen). */
  notSaved: boolean
}

export interface Deps {
  profileId: string
  roundId: string
  /** The Coach may listen (flag, consent, model ready, browser support). Off → Speak together only. */
  ai: boolean
  rubric(itemId: string): BuiltRubric | undefined
  policy: AssessmentPolicy
  /** Device class (flag.ts DEVICE_CLASSES) for the policy guard. */
  device(): string
  epoch(): number
  newEpoch(): void
  startCapture(ctx: VoiceContext, maxMs: number): Promise<Capture>
  cancelAll(): void
  prepareAudio(blob: Blob, maxMs: number): Promise<PreparedAudio>
  transcribe(ctx: VoiceContext, pcm: Float32Array, signal: AbortSignal, flags: string[]): Promise<AsrEvidence>
  evaluate(evidence: AsrEvidence, rubric: BuiltRubric, ctx: EvaluationContext): SpeakingAssessment
  commit(attempt: SpeakingAttemptV1 & { policyVersion: string }): CommitResult
  setReplay(blob: Blob): void
  clearReplay(): void
  log(code: string, detail: string): void
  now(): number
  id(): string
}

/** Rubric kinds with a closed answer: their words may be shown as "I heard …" (UI-D6). */
const SAFE = new Set<BuiltRubric['kind']>(['exact-concept', 'number', 'closed-polarity', 'ordered-slots', 'concept-set', 'picture-facts'])
/** Results that came from the machine checking an answer (not a grown-up, not a device problem). */
const AUTO = new Set<Verdict>(['verified', 'partial', 'retry', 'uncertain'])
/** Worst first when a card has two items. */
const ORDER: Verdict[] = ['verified', 'partial', 'retry', 'uncertain', 'parent-required']
export const SUGGEST_AFTER = 3

/** Time limit by answer shape (p6-audio-recorder D2): a word, a phrase, an open answer. */
export function maxMsOf(rubric: BuiltRubric | undefined): number {
  const k = rubric?.kind
  if (k === 'exact-concept' || k === 'number' || k === 'closed-polarity') return MAX_MS.word
  if (!k || k === 'picture-facts' || k === 'manual-context') return MAX_MS.open
  return MAX_MS.phrase
}

const technical = (reason: string): SpeakingAssessment => ({
  verdict: 'technical-error', scope: 'none', content: 'unknown', grammar: 'unknown', reasonCodes: [reason], matchedConceptIds: [], feedbackKey: 'speaking.quiet', pronunciation: null,
})
const spokenTogether: SpeakingAssessment = {
  verdict: 'parent-required', scope: 'none', content: 'not-applicable', grammar: 'not-required', reasonCodes: ['TOGETHER'], matchedConceptIds: [], feedbackKey: 'speaking.parent', pronunciation: null,
}

export class CoachController {
  private v: CardView
  private token = 0
  private seq = 0
  private capture: Capture | null = null
  private abort: AbortController | null = null
  private steps: (StepResult | null)[]
  private listeners = new Set<() => void>()
  private readonly deps: Deps
  readonly card: CoachCard

  constructor(card: CoachCard, deps: Deps) {
    this.card = card
    this.deps = deps
    this.steps = card.items.map(() => null)
    this.v = { phase: 'ready', step: 0, together: !this.aiAllowed(0), result: null, showExample: false, hintUsed: false, tries: 0, error: null, notSaved: false }
  }

  get view(): CardView {
    return this.v
  }
  get item() {
    return this.card.items[this.v.step]
  }
  get rubric() {
    return this.deps.rubric(this.item.id)
  }
  get lastStep() {
    return this.v.step === this.card.items.length - 1
  }
  /** The live recording (Listening): its level and time drive the wave and the clock. */
  get live(): Capture | null {
    return this.capture
  }
  /** "I have spoken" (P16) and Tap to speak may run on this item: the Coach is on and it is not the real-name question. */
  aiAllowed(step = this.v.step): boolean {
    return this.deps.ai && !this.deps.rubric(this.card.items[step].id)?.privatePrompt
  }
  /** Feedback offers "Next →" (never on Audio issue, B04). */
  get canNext() {
    return this.v.phase === 'feedback' && this.v.result?.assessment.verdict !== 'technical-error'
  }
  /** From the third automatic try without Verified, the feedback suggests the example or a grown-up. Never a lock. */
  get suggest() {
    return this.v.tries >= SUGGEST_AFTER
  }

  subscribe(l: () => void) {
    this.listeners.add(l)
    return () => void this.listeners.delete(l)
  }
  private set(p: Partial<CardView>) {
    this.v = { ...this.v, ...p }
    this.listeners.forEach((l) => l())
  }
  /**
   * True when this try no longer counts: another action took over (nothing to do), or a new epoch began meanwhile (a
   * hidden page, another player, Coach off): then whatever is live stops and the card is back at Ready.
   */
  private gone(token: number, ctx: VoiceContext) {
    if (token !== this.token) return true
    if (ctx.epoch === this.deps.epoch()) return false
    this.endPending()
    this.set({ phase: 'ready' })
    return true
  }
  /** Ends what is live: the microphone, a permission prompt, a recognition. Results still on their way are dropped. */
  private endPending() {
    this.token++
    this.abort?.abort()
    this.abort = null
    if (this.capture) this.capture.cancel()
    this.capture = null
    this.deps.cancelAll()
  }

  /** "Tap to speak" (P13): asks for the microphone in this tap (A01), then listens. */
  async tap() {
    if (this.v.phase !== 'ready' || this.v.together || !this.aiAllowed()) return
    this.endPending()
    const token = this.token
    const item = this.item
    const rubric = this.deps.rubric(item.id)
    const maxMs = maxMsOf(rubric)
    const ctx: VoiceContext = {
      requestId: this.deps.id(), profileId: this.deps.profileId, roundId: this.deps.roundId, itemId: item.id, stepId: this.card.items.length > 1 ? item.id : 'main',
      attemptId: this.deps.id(), epoch: this.deps.epoch(),
    }
    this.deps.clearReplay()
    this.set({ phase: 'requesting', result: null, error: null, notSaved: false })
    let cap: Capture
    try {
      cap = await this.deps.startCapture(ctx, maxMs)
    } catch (e) {
      if (this.gone(token, ctx)) return
      const code = (e as { code?: string }).code
      return this.set({ phase: 'ready', error: code === 'cancelled' ? null : code === 'unsupported' ? 'unsupported' : 'mic-off' })
    }
    if (this.gone(token, ctx)) return cap.cancel() // the permission came back after Cancel or a new epoch
    this.capture = cap
    this.set({ phase: 'recording' })
    let blob: Blob
    try {
      blob = await cap.ended
    } catch (e) {
      if (this.gone(token, ctx)) return
      this.capture = null
      if ((e as { code?: string }).code === 'too-large') return this.finish(ctx, technical('TOO_LARGE'), cap.elapsedMs(), null, rubric)
      return this.set({ phase: 'ready' })
    }
    if (this.gone(token, ctx)) return
    const durationMs = Math.round(cap.elapsedMs())
    this.capture = null
    this.set({ phase: 'processing' })
    this.deps.setReplay(blob)
    const prep = await this.deps.prepareAudio(blob, maxMs)
    if (this.gone(token, ctx)) return
    // No voice, too short, unreadable: an Audio issue, never a wrong answer, and the recognition never hears it (A12).
    if (!prep.ok) return this.finish(ctx, technical(prep.error.toUpperCase().replace('-', '_')), durationMs, null, rubric)
    if (!rubric) return this.finish(ctx, { ...spokenTogether, reasonCodes: ['NO_RUBRIC'] }, durationMs, null, rubric)
    const abort = (this.abort = new AbortController())
    let evidence: AsrEvidence
    try {
      evidence = await this.deps.transcribe(ctx, prep.pcm, abort.signal, prep.qualityFlags)
    } catch (e) {
      if (this.gone(token, ctx)) return
      const code = (e as { code?: string }).code ?? 'failed'
      if (code === 'cancelled' || code === 'stale') return this.set({ phase: 'ready' })
      this.deps.log('asr-error', `${code} · ${this.deps.device()}`)
      return this.set({ phase: 'ready', error: code === 'out-of-memory' ? 'memory' : 'model' })
    }
    if (this.gone(token, ctx)) return
    this.abort = null
    const assessment = this.deps.evaluate(evidence, rubric, { contextSnapshot: ctx, expected: ctx, hintBeforeAttempt: this.v.hintUsed, assessmentPolicy: this.deps.policy, device: this.deps.device() })
    const safe = SAFE.has(rubric.kind) && !rubric.privatePrompt && assessment.verdict !== 'technical-error' && evidence.usable && evidence.rawText.trim() !== ''
    this.finish(ctx, assessment, durationMs, evidence, rubric, safe ? evidence.rawText.trim().slice(0, 80) : null)
  }

  /** Saves the try once (`…:speak:{attemptId}`), then shows the feedback, also when the device refused to save it. */
  private finish(ctx: VoiceContext, assessment: SpeakingAssessment, durationMs: number, ev: AsrEvidence | null, rubric: BuiltRubric | undefined, heard: string | null = null, mode: 'local-ai' | 'parent' = 'local-ai') {
    const attempt: SpeakingAttemptV1 & { policyVersion: string } = {
      schemaVersion: 1, attemptId: ctx.attemptId, profileId: ctx.profileId, roundId: ctx.roundId, itemId: ctx.itemId, stepId: ctx.stepId, sequence: ++this.seq,
      completedAt: new Date(this.deps.now()).toISOString(), durationMs, mode, rubricVersion: rubric?.rubricVersion ?? '',
      ...(ev && { model: { id: ev.modelId, revision: ev.modelRevision, engineVersion: ev.engineVersion, backend: ev.backend, assessmentPolicyVersion: this.deps.policy.policyVersion } }),
      hintBeforeAttempt: this.v.hintUsed, assessment, policyVersion: this.deps.policy.policyVersion,
    }
    const saved = this.deps.commit(attempt)
    const verdict = assessment.verdict
    if (verdict !== 'technical-error') {
      const prev = this.steps[this.v.step]
      this.steps[this.v.step] = { verdict, scope: assessment.scope, mode, attemptIds: [...(prev?.attemptIds ?? []), ctx.attemptId] }
    }
    const tries = verdict === 'verified' ? 0 : mode === 'local-ai' && AUTO.has(verdict) ? this.v.tries + 1 : this.v.tries
    this.set({ phase: 'feedback', result: { assessment, heard, mode }, tries, notSaved: !saved.ok && saved.error !== 'duplicate' })
  }

  /** "✓ Done speaking" (P24): the recording ends; Checking follows when it has (Done or the time limit). */
  done() {
    if (this.v.phase === 'recording') void this.capture?.stop()
  }

  /** "Cancel" while asking, listening or checking (P25, P30): nothing is saved, back to Ready. */
  cancel() {
    if (this.v.phase !== 'requesting' && this.v.phase !== 'recording' && this.v.phase !== 'processing') return
    this.endPending()
    this.deps.clearReplay()
    this.set({ phase: 'ready' })
  }

  /** "Try again" (P37): the same item, back to Ready. The example stays as it was (prototype retry()). */
  tryAgain() {
    if (this.v.phase !== 'feedback' && !this.v.error) return
    this.endPending()
    this.set({ phase: 'ready', result: null, error: null, notSaved: false })
  }

  /** "Show an example" / "Hide example" (P36). Opened before a verified answer: the next tries are assisted; after: nothing changes. */
  toggleExample() {
    const showExample = !this.v.showExample
    const verified = this.v.result?.assessment.verdict === 'verified'
    this.set({ showExample, hintUsed: this.v.hintUsed || (showExample && !verified) })
  }

  /** "Speak together" (P14, P38): no microphone; a grown-up listens. */
  speakTogether() {
    this.endPending()
    this.set({ phase: 'ready', together: true, result: null, error: null, notSaved: false })
  }

  /** "Use AI coach" (P17). */
  useAi() {
    if (!this.aiAllowed()) return
    this.set({ together: false, error: null })
  }

  /** "I have spoken" (P16): the grown-up heard it; a Parent check result (S16). Saved like any other try. */
  spoken() {
    if (this.v.phase !== 'ready' || !this.v.together) return
    const item = this.item
    const ctx: VoiceContext = {
      requestId: this.deps.id(), profileId: this.deps.profileId, roundId: this.deps.roundId, itemId: item.id, stepId: this.card.items.length > 1 ? item.id : 'main', attemptId: this.deps.id(), epoch: this.deps.epoch(),
    }
    this.finish(ctx, spokenTogether, 0, null, this.deps.rubric(item.id), null, 'parent')
  }

  /**
   * "Next →" (P37). On a card with another item: that item's Ready. On the last item: the card's result for the round,
   * or null when there is nothing to keep yet (Audio issue, B04).
   */
  next(): CardResult | 'step' | null {
    if (!this.canNext) return null
    if (!this.lastStep) {
      this.endPending()
      this.deps.clearReplay()
      const step = this.v.step + 1
      this.set({ phase: 'ready', step, result: null, showExample: false, error: null, notSaved: false, together: this.v.together || !this.aiAllowed(step) })
      return 'step'
    }
    return this.cardResult()
  }

  /** The card's result: its items' last results, the worst one first (one result per card, §3.5). Null before any. */
  cardResult(): CardResult | null {
    const done = this.steps.filter((s): s is StepResult => !!s)
    if (!done.length) return null
    const worst = done.reduce((a, b) => (ORDER.indexOf(b.verdict) > ORDER.indexOf(a.verdict) ? b : a))
    return {
      verdict: worst.verdict, scope: done.every((s) => s.scope === 'answer') ? 'answer' : worst.scope, mode: done.some((s) => s.mode === 'parent') ? 'parent' : 'local-ai',
      attemptIds: done.flatMap((s) => s.attemptIds), hintBeforeAttempt: this.v.hintUsed, skipped: false,
    }
  }

  /** Leaving the card (Next, Skip, Save & exit, another player, Coach off): nothing stays live, a new epoch starts. */
  dispose() {
    this.endPending()
    this.deps.clearReplay()
    this.deps.newEpoch()
    this.listeners.clear()
  }
}

/** Skip card (P40, B04): the card is kept as skipped, with whatever was tried before. */
export const skippedResult = (c: CoachController | null): CardResult => ({ ...(c?.cardResult() ?? { verdict: 'skipped', scope: 'none', mode: 'local-ai', attemptIds: [], hintBeforeAttempt: false }), verdict: 'skipped', scope: 'none', skipped: true })

/** Round finished counts (PHASE-6 §6.3, inventory S3/S4, prototype counts()): each card's final result. */
export function summaryOf(results: CardResult[]) {
  const n = (...v: Verdict[]) => results.filter((r) => v.includes(r.verdict)).length
  const answer = results.filter((r) => r.scope === 'answer')
  return {
    verified: n('verified'),
    practise: n('partial', 'retry'),
    check: n('uncertain', 'parent-required'),
    skipped: n('skipped'),
    /** "AI-verified answers: {v} of {a} checked": cards the AI could conclude on the answer; a microphone problem never counts. */
    v: answer.filter((r) => r.verdict === 'verified').length,
    a: answer.filter((r) => ['verified', 'partial', 'retry'].includes(r.verdict)).length,
  }
}
