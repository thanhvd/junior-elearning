// Coach card state machine (UI-D4, PHASE-6 §5.2) with FAKE devices: a fake microphone, a fake audio check and FAKE
// recognition evidence (labelled 'FAKE'); the real rubrics, evaluator and policy run, plus one test cohort (Base English ·
// colour) so a colour card can be Verified here whatever the live calibration says (that is tested in evaluate.test.ts).
import { describe, expect, it, vi } from 'vitest'
import { lessons } from '../../content/practice.ts'
import overlay from '../../content/speaking-rubrics.json'
import type { AsrEvidence, PreparedAudio, SpeakingAttemptV1, VoiceContext } from '../contracts.ts'
import { evaluate } from '../assessment/evaluate.ts'
import { buildRubrics, type Overlay } from '../assessment/rubrics.ts'
import { policy as live } from '../flag.ts'
import type { Capture } from '../audio/capture.ts'
import type { OralCard } from '../../content/types.ts'
import exam3 from '../../content/mock-tests/mock-test-3-oral.json'
import { CoachController, maxMsOf, skippedResult, summaryOf, type CardResult, type Deps } from './coachController.ts'
import { toCard } from './games.ts'

const policy = { ...live, cohorts: [...live.cohorts, { modelId: 'Xenova/whisper-base.en', family: 'colour' as const, device: 'desktop-wasm', level: 'pilot' as const, evidence: 'synthetic' as const, allow: ['verified' as const, 'partial' as const] }] }
const rubrics = new Map(buildRubrics(lessons, overlay as unknown as Overlay).map((r) => [r.itemId, r]))

/** A promise the test settles by hand. */
function later<T>() {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void
  const promise = new Promise<T>((a, b) => ((resolve = a), (reject = b)))
  promise.catch(() => {})
  return { promise, resolve, reject }
}
const flush = () => new Promise((r) => setTimeout(r, 0))
const err = (code: string) => Object.assign(new Error(code), { code })

function setup(cardId = 'P2C-01', o: { ai?: boolean; heard?: string; modelId?: string; prep?: PreparedAudio; commitFails?: boolean; card?: OralCard } = {}) {
  let epoch = 0
  let n = 0
  const committed: (SpeakingAttemptV1 & { policyVersion: string })[] = []
  const caps: { ended: ReturnType<typeof later<Blob>>; cancel: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = []
  let perm = later<Capture>()
  let asr = later<AsrEvidence>()
  const deps = {
    profileId: 'player-a', roundId: 'round-1', ai: o.ai ?? true,
    rubric: (id: string) => rubrics.get(id),
    policy,
    device: () => 'desktop-wasm',
    epoch: () => epoch,
    newEpoch: vi.fn(() => void epoch++),
    startCapture: vi.fn((_ctx: VoiceContext) => perm.promise),
    cancelAll: vi.fn(),
    prepareAudio: vi.fn(async (): Promise<PreparedAudio> => o.prep ?? { ok: true, pcm: new Float32Array(16000), durationMs: 1000, qualityFlags: [] }),
    transcribe: vi.fn((...args: [VoiceContext, Float32Array, AbortSignal, string[]]) => (void args, asr.promise)),
    evaluate: vi.fn(evaluate),
    commit: vi.fn((a: SpeakingAttemptV1 & { policyVersion: string }) => (committed.push(a), o.commitFails ? { ok: false as const, error: 'failed' as const } : { ok: true as const, revision: '1' })),
    setReplay: vi.fn(),
    clearReplay: vi.fn(),
    log: vi.fn(),
    now: () => Date.UTC(2026, 11, 20, 3),
    id: () => `id-${++n}`,
  } satisfies Deps
  const card = toCard(cardId, 'Colours & Numbers', o.card)!
  const c = new CoachController(card, deps)
  /** The microphone opens: a fake capture whose recording the test ends. */
  const grant = async () => {
    const ended = later<Blob>()
    const cap = { ended, cancel: vi.fn(() => ended.reject(err('cancelled'))), stop: vi.fn(() => (ended.resolve(new Blob(['x'])), ended.promise)) }
    caps.push(cap)
    perm.resolve({ ended: ended.promise, cancel: cap.cancel, stop: cap.stop, level: () => 0.5, elapsedMs: () => 1800, mimeType: 'audio/webm', settings: {} })
    await flush()
    return cap
  }
  /** FAKE recognition evidence for the try in flight. */
  const hear = async (rawText = o.heard ?? 'It’s red.') => {
    const ctx = deps.transcribe.mock.calls.at(-1)![0]
    asr.resolve({ context: ctx, rawText, usable: true, signals: [], modelId: o.modelId ?? 'Xenova/whisper-base.en', modelRevision: 'FAKE', engineVersion: 'FAKE', backend: 'wasm', processingMs: 5 })
    await flush()
  }
  /** One whole try: tap, the microphone opens, Done, the words come back. */
  const speak = async (rawText?: string) => {
    perm = later<Capture>()
    asr = later<AsrEvidence>()
    void c.tap()
    const cap = await grant()
    c.done()
    await flush()
    if (deps.transcribe.mock.calls.length) await hear(rawText)
    return cap
  }
  return { c, deps, committed, caps, grant, hear, speak, bump: () => void epoch++, newTry: () => ((perm = later<Capture>()), (asr = later<AsrEvidence>())) }
}

describe('Coach card state machine (§5.2)', () => {
  it('Ready → Requesting → Listening → Checking → Feedback: Verified, saved once, "I heard" on a safe card', async () => {
    const t = setup()
    const phases: string[] = []
    t.c.subscribe(() => phases.at(-1) !== t.c.view.phase && phases.push(t.c.view.phase))
    expect(t.c.view.phase).toBe('ready')
    expect(t.deps.startCapture).not.toHaveBeenCalled() // never before the tap (A01)
    await t.speak()
    expect(phases).toEqual(['requesting', 'recording', 'processing', 'feedback'])
    expect(t.c.view.result!.assessment.verdict).toBe('verified')
    expect(t.c.view.result!.assessment.feedbackKey).toBe('speaking.colour.correct')
    expect(t.c.view.result!.heard).toBe('It’s red.')
    expect(t.deps.setReplay).toHaveBeenCalledTimes(1) // Hear myself: the latest recording, in memory only
    expect(t.committed).toHaveLength(1)
    const a = t.committed[0]
    expect(a).toMatchObject({ schemaVersion: 1, profileId: 'player-a', roundId: 'round-1', itemId: 'P2C-01', stepId: 'main', sequence: 1, mode: 'local-ai', durationMs: 1800, rubricVersion: 'p6-r1', policyVersion: live.policyVersion, hintBeforeAttempt: false })
    expect(a.model).toMatchObject({ id: 'Xenova/whisper-base.en', revision: 'FAKE', assessmentPolicyVersion: live.policyVersion })
    expect(a.safeTranscript).toBeUndefined()
    expect(JSON.stringify(a)).not.toMatch(/It.s red/i) // the words are never stored (only concept ids)
    expect(t.c.canNext).toBe(true)
    expect(t.c.next()).toEqual({ verdict: 'verified', scope: 'answer', mode: 'local-ai', attemptIds: [a.attemptId], hintBeforeAttempt: false, skipped: false })
  })

  it('each tap carries its own VoiceContext (new attempt id, the current epoch)', async () => {
    const t = setup()
    await t.speak()
    t.c.tryAgain()
    t.bump()
    await t.speak()
    const [a, b] = t.deps.startCapture.mock.calls.map((x) => x[0])
    expect(a.attemptId).not.toBe(b.attemptId)
    expect([a.epoch, b.epoch]).toEqual([0, 1])
    expect(t.deps.transcribe.mock.calls[1][0]).toBe(b)
  })

  it('Requesting → Ready: denied → "Microphone is off" (mic-off); Cancel while the prompt waits → Ready, a late permission is stopped', async () => {
    const t = setup()
    void t.c.tap()
    expect(t.c.view.phase).toBe('requesting')
    t.c.cancel()
    expect(t.c.view.phase).toBe('ready')
    expect(t.deps.cancelAll).toHaveBeenCalled()
    const late = await t.grant() // the browser answers after Cancel
    expect(late.cancel).toHaveBeenCalled()
    expect(t.c.view.phase).toBe('ready')
    t.deps.startCapture.mockImplementationOnce(() => Promise.reject(err('denied')))
    await t.c.tap()
    expect(t.c.view).toMatchObject({ phase: 'ready', error: 'mic-off' })
    t.deps.startCapture.mockImplementationOnce(() => Promise.reject(err('unsupported')))
    await t.c.tap()
    expect(t.c.view.error).toBe('unsupported')
    expect(t.committed).toHaveLength(0)
  })

  it('Listening → Ready on Cancel: the microphone stops, nothing is saved', async () => {
    const t = setup()
    void t.c.tap()
    const cap = await t.grant()
    expect(t.c.view.phase).toBe('recording')
    expect(t.c.live).not.toBeNull()
    t.c.cancel()
    await flush()
    expect(cap.cancel).toHaveBeenCalled()
    expect(t.c.view.phase).toBe('ready')
    expect(t.deps.prepareAudio).not.toHaveBeenCalled()
    expect(t.committed).toHaveLength(0)
  })

  it('Checking → Ready on Cancel: the recognition is aborted and its late answer dropped', async () => {
    const t = setup()
    void t.c.tap()
    await t.grant()
    t.c.done()
    await flush()
    expect(t.c.view.phase).toBe('processing')
    const signal = t.deps.transcribe.mock.calls[0][2]
    t.c.cancel()
    expect(signal.aborted).toBe(true)
    await t.hear()
    expect(t.c.view.phase).toBe('ready')
    expect(t.committed).toHaveLength(0)
  })

  it('Checking → Ready on a device error: model → "getting ready", out of memory → lighter model; logged without words', async () => {
    const t = setup()
    t.deps.transcribe.mockImplementationOnce(() => Promise.reject(err('timeout')))
    void t.c.tap()
    await t.grant()
    t.c.done()
    await flush()
    await flush()
    expect(t.c.view).toMatchObject({ phase: 'ready', error: 'model' })
    expect(t.deps.log).toHaveBeenCalledWith('asr-error', 'timeout · desktop-wasm')
    t.newTry()
    t.deps.transcribe.mockImplementationOnce(() => Promise.reject(err('out-of-memory')))
    void t.c.tap()
    await t.grant()
    t.c.done()
    await flush()
    await flush()
    expect(t.c.view.error).toBe('memory')
    expect(t.committed).toHaveLength(0)
  })

  it('a new epoch (card, player, hidden page, Coach off) drops the try and goes back to Ready', async () => {
    const t = setup()
    void t.c.tap()
    await t.grant()
    t.c.done()
    await flush()
    t.bump() // e.g. the page was hidden: endCoachWork() starts a new epoch
    await t.hear()
    expect(t.c.view.phase).toBe('ready')
    expect(t.committed).toHaveLength(0)
    t.c.dispose()
    expect(t.deps.newEpoch).toHaveBeenCalled()
    expect(t.deps.clearReplay).toHaveBeenCalled()
  })

  it('silence → Audio issue (technical-error) without speech recognition; no Next; Try again and Speak together stay', async () => {
    const t = setup('P2C-01', { prep: { ok: false, error: 'silent', durationMs: 900, qualityFlags: ['silent'] } })
    await t.speak()
    expect(t.deps.transcribe).not.toHaveBeenCalled()
    expect(t.c.view.result!.assessment).toMatchObject({ verdict: 'technical-error', feedbackKey: 'speaking.quiet' })
    expect(t.c.view.result!.heard).toBeNull()
    expect(t.c.canNext).toBe(false)
    expect(t.c.next()).toBeNull()
    expect(t.committed[0].assessment.verdict).toBe('technical-error') // kept for technical reliability (UI-D5)
    expect(t.c.view.tries).toBe(0) // never a learning try
    expect(t.c.cardResult()).toBeNull()
    t.c.tryAgain()
    expect(t.c.view.phase).toBe('ready')
  })

  it('three automatic tries in a row without Verified → suggest the example or a grown-up; Verified resets; never a lock', async () => {
    const t = setup()
    for (const said of ['Blue.', 'Green.']) {
      await t.speak(said)
      expect(t.c.suggest).toBe(false)
      t.c.tryAgain()
    }
    await t.speak('Blue.')
    expect(t.c.view.result!.assessment.verdict).toBe('uncertain') // no calibrated retry: "I couldn't check that."
    expect(t.c.suggest).toBe(true)
    t.c.tryAgain()
    expect(t.c.view.phase).toBe('ready') // still free to try again
    await t.speak('It’s red.')
    expect(t.c.suggest).toBe(false)
  })

  it('example opened before success → the next try is assisted (hintBeforeAttempt); opened after Verified → result kept (C05)', async () => {
    const t = setup()
    await t.speak()
    expect(t.c.view.result!.assessment.verdict).toBe('verified')
    t.c.toggleExample()
    expect(t.c.view).toMatchObject({ showExample: true, hintUsed: false })
    expect(t.c.view.result!.assessment.verdict).toBe('verified')
    expect(t.c.cardResult()!.hintBeforeAttempt).toBe(false)

    const u = setup()
    u.c.toggleExample() // before any try
    expect(u.c.view.hintUsed).toBe(true)
    u.c.toggleExample()
    expect(u.c.view).toMatchObject({ showExample: false, hintUsed: true })
    await u.speak()
    expect(u.deps.evaluate.mock.calls[0][2].hintBeforeAttempt).toBe(true)
    expect(u.committed[0].hintBeforeAttempt).toBe(true)
    expect(u.c.cardResult()!.hintBeforeAttempt).toBe(true)
  })

  it('Skip → skipped, keeping the tries made', async () => {
    expect(skippedResult(null)).toEqual({ verdict: 'skipped', scope: 'none', mode: 'local-ai', attemptIds: [], hintBeforeAttempt: false, skipped: true })
    const t = setup()
    await t.speak('Blue.')
    expect(skippedResult(t.c)).toMatchObject({ verdict: 'skipped', skipped: true, attemptIds: [t.committed[0].attemptId] })
  })

  it('Speak together → "I have spoken" → Parent check, saved as a parent try; Use AI coach comes back', async () => {
    const t = setup()
    t.c.speakTogether()
    await t.c.tap()
    expect(t.deps.startCapture).not.toHaveBeenCalled()
    t.c.spoken()
    expect(t.c.view.result).toMatchObject({ mode: 'parent', heard: null, assessment: { verdict: 'parent-required', feedbackKey: 'speaking.parent' } })
    expect(t.committed[0]).toMatchObject({ mode: 'parent', assessment: { verdict: 'parent-required' } })
    expect(t.committed[0].model).toBeUndefined()
    t.c.tryAgain()
    t.c.useAi()
    expect(t.c.view.together).toBe(false)
  })

  it('Coach off, or the real-name question (P1-01): Speak together only, never the microphone or recognition', async () => {
    const off = setup('P2C-01', { ai: false })
    expect(off.c.view.together).toBe(true)
    off.c.useAi()
    expect(off.c.view.together).toBe(true)
    const name = setup('P1-01')
    expect(name.c.view.together).toBe(true)
    expect(name.c.aiAllowed()).toBe(false)
    await name.c.tap()
    name.c.useAi()
    expect(name.deps.startCapture).not.toHaveBeenCalled()
    expect(name.deps.transcribe).not.toHaveBeenCalled()
  })

  it('a manual card (PC3-04) → Parent check; a card of two items → one turn each, one result (the worse)', async () => {
    const m = setup('PC3-04')
    await m.speak('Bend, twist, stretch and compress.')
    expect(m.c.view.result!.assessment).toMatchObject({ verdict: 'parent-required', feedbackKey: 'speaking.action.parent' })
    expect(m.c.view.result!.heard).toBeNull() // manual: never "I heard"

    const two = setup('P2C-01+P2N-03')
    await two.speak('It’s red.')
    expect(two.c.next()).toBe('step')
    expect(two.c.view).toMatchObject({ phase: 'ready', step: 1, result: null })
    await two.speak('Five.')
    expect(two.committed.map((a) => [a.itemId, a.stepId])).toEqual([['P2C-01', 'P2C-01'], ['P2N-03', 'P2N-03']])
    const r = two.c.next() as CardResult
    expect(r.verdict).not.toBe('verified')
    expect(r.attemptIds).toHaveLength(2)
  })

  it('the device refuses to save → "Not saved" while the feedback stays', async () => {
    const t = setup('P2C-01', { commitFails: true })
    await t.speak()
    expect(t.c.view).toMatchObject({ phase: 'feedback', notSaved: true })
  })

  it('time limit by answer shape', () => {
    expect(maxMsOf(rubrics.get('P2C-01'))).toBe(6000)
    expect(maxMsOf(rubrics.get('P6-01'))).toBe(20000)
    expect(maxMsOf(rubrics.get('PC1-04'))).toBe(12000)
  })
})

describe('Round finished counts (§6.3, C06)', () => {
  const r = (verdict: CardResult['verdict'], scope: CardResult['scope'] = 'answer'): CardResult => ({ verdict, scope, mode: 'local-ai', attemptIds: [], hintBeforeAttempt: false, skipped: verdict === 'skipped' })
  it('2 verified, 1 partial, 1 uncertain, 1 skipped → 2 · 1 · 1 and "2 of 3 checked · 1 skipped"', () => {
    expect(summaryOf([r('verified'), r('verified'), r('partial'), r('uncertain', 'none'), r('skipped', 'none')])).toEqual({ verified: 2, practise: 1, check: 1, skipped: 1, v: 2, a: 3 })
  })
  it('nothing the AI could conclude → a = 0 ("Not assessed")', () => {
    expect(summaryOf([r('parent-required', 'none'), r('skipped', 'none')])).toMatchObject({ a: 0, check: 1, skipped: 1 })
  })
})

describe('Every spoken card (p6-coach-every-card D5, D6)', () => {
  const mock = (id: string) => (exam3 as unknown as { cards: OralCard[] }).cards.find((c) => c.id === id)!
  const science = lessons.find((l) => l.id === 'S1A')!.cards.find((c) => c.kind === 'oral') as OralCard

  it('a card without a rubric (Science, Mock Test) records for Hear myself, then waits for a grown-up: never recognition', async () => {
    for (const card of [science, mock('M3.O2')]) {
      const t = setup(card.id, { card })
      expect(t.c.aiAllowed()).toBe(true)
      await t.speak()
      expect(t.deps.transcribe).not.toHaveBeenCalled()
      expect(t.deps.setReplay).toHaveBeenCalledTimes(1)
      expect(t.c.view.result).toMatchObject({ heard: null, mode: 'local-ai', assessment: { verdict: 'parent-required', reasonCodes: ['NO_RUBRIC'] } })
      expect(t.c.next()).toMatchObject({ verdict: 'parent-required', scope: 'none' })
    }
  })

  it('the real-name question by bank (M3.O1 = P1-01) is Speak together only: Tap to speak does nothing', async () => {
    const t = setup('M3.O1', { card: mock('M3.O1') })
    expect(t.c.aiAllowed()).toBe(false)
    expect(t.c.view.together).toBe(true)
    await t.c.tap()
    expect(t.deps.startCapture).not.toHaveBeenCalled()
    t.c.useAi()
    expect(t.c.view.together).toBe(true)
    const p1 = setup('P1-01')
    expect(p1.c.aiAllowed()).toBe(false) // by its rubric, as before
  })
})
