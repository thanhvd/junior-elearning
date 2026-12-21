// The Speaking Coach area (p6-coach-ui-games UI-D2, 3.1–3.2, inventory G02, H01–H12): docs/PHASE-6.html's nav (in the app's
// own header, L1/L23), Speaking home, Play (CoachCard) and Round finished (CoachSummary). "For parents" and "Setup" go through
// the grown-up check (L2). Loaded only when the flag is on and a player opens it, so none of this is in the first download.
// Rounds are saved after every confirmed action (UI-D5): the round at `…:draft:speak-{roundId}`, each try at
// `…:speak:{attemptId}`, the finished round once at `…:attempt:{roundId}` with mode 'speaking'.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { contentVersion, lessonRounds, lessons } from '../content/practice.ts'
import overlay from '../content/speaking-rubrics.json'
import type { QuestSnapshot } from '../content/types.ts'
import { logEvent, type LogCode } from '../log.ts'
import type { Profile } from '../profiles.ts'
import type { Store } from '../storage.ts'
import { evaluate } from '../speaking/assessment/evaluate.ts'
import { buildRubrics, type Overlay } from '../speaking/assessment/rubrics.ts'
import { safeText } from '../speaking/assessment/safeText.ts'
import { cancelAll, startCapture } from '../speaking/audio/capture.ts'
import { prepareAudio } from '../speaking/audio/prepare.ts'
import { clear as clearReplay, setLatest } from '../speaking/audio/replay.ts'
import { asr } from '../speaking/asr/asrClient.ts'
import { AsrError, deviceClass } from '../speaking/asr/backend.ts'
import { modelState, refreshModel, subscribeModels, supported } from '../speaking/asr/modelCache.ts'
import { speakingReview } from '../review.ts'
import { readCoach } from '../speaking/coachSettings.ts'
import type { AsrEvidence, VoiceContext } from '../speaking/contracts.ts'
import { coachEnabled, policy } from '../speaking/flag.ts'
import { skippedResult, type CardResult, type Deps } from '../speaking/game/coachController.ts'
import { challengeCards, GAMES, game, lessonCards, nextRound, pool, reviewCards, toCard, type CoachCard as Card, type RoundSource } from '../speaking/game/games.ts'
import { cleanText, gateInput, guardOutput } from '../speaking/silenceGate.ts'
import { storeAdapter, type SpeakDraft } from '../speaking/speakingAdapter.ts'
import { fakeAsr } from '../speaking/testSeam.ts'
import { CoachCard } from './CoachCard.tsx'
import { CoachSummary } from './CoachSummary.tsx'
import type { StageCoachSlot } from './Practice.tsx'

const RUBRICS = new Map(buildRubrics(lessons, overlay as unknown as Overlay).map((r) => [r.itemId, r]))
const RUBRIC_VERSION = (overlay as unknown as Overlay).rubricVersion

type View = 'home' | 'play' | 'summary'
/** Where the grown-up check leads: the Speaking report ("For parents", "Review my cards") or Local Speaking Coach ("Setup"). */
export type CoachGate = 'report' | 'setup'

const testIdOf = (s: RoundSource) =>
  s.kind === 'game' ? `speak-${s.game}` : s.kind === 'lesson' ? `speak-practice-${s.lessonId}-r${s.round}` : s.kind === 'review' ? 'speak-review' : `speak-quest-s${s.stage}`

/** FAKE recognition (testSeam.ts, dev and test builds only): the same gates as the real client, the reply instead of Whisper. */
async function fakeTranscribe(ctx: VoiceContext, pcm: Float32Array, signal: AbortSignal, flags: string[]): Promise<AsrEvidence> {
  const f = fakeAsr()!
  const base = { context: ctx, modelRevision: 'FAKE', engineVersion: 'FAKE', backend: 'wasm' as const, processingMs: 0 }
  const gate = gateInput(pcm)
  if (gate) return { ...base, modelId: 'FAKE', rawText: '', usable: false, signals: [...flags, gate] }
  await new Promise((r) => setTimeout(r, f.delayMs ?? 400)) // Checking is on screen for a moment, as with the real model
  if (signal.aborted) throw new AsrError('cancelled')
  if (ctx.epoch !== asr.epoch()) throw new AsrError('stale')
  const r = f.reply(ctx.itemId)
  const { rawText, modelId } = typeof r === 'string' ? { rawText: r, modelId: undefined } : r
  const text = cleanText(rawText)
  const g = guardOutput(text, pcm.length / 16000)
  return { ...base, modelId: modelId ?? 'FAKE', rawText: text, usable: g.usable, signals: [...flags, ...g.signals] }
}

/** The Coach's three switches and model, and the wiring of a card's controller (deps) for one round. */
function useCoach(store: Store, pid: string) {
  const adapter = useMemo(() => storeAdapter(store), [store])
  const gpu = useRef(false)
  // The three switches (flag, consent, browser), and a model that is ready on this device. Otherwise Speak together.
  const settings = readCoach(store, pid)
  const fake = !!fakeAsr()
  const model = useSyncExternalStore(subscribeModels, () => modelState(settings.modelId!))
  useEffect(() => {
    if (coachEnabled() && settings.enabled && !fake) void refreshModel(settings.modelId!)
  }, [settings.enabled, settings.modelId, fake])
  const ai = coachEnabled() && settings.enabled && supported() && (fake || model?.state === 'ready')
  const deps = (roundId: string): Deps => ({
    profileId: pid,
    roundId,
    ai,
    rubric: (id) => RUBRICS.get(id),
    policy,
    device: () => deviceClass(gpu.current),
    epoch: () => asr.epoch(),
    newEpoch: () => void asr.newEpoch(),
    startCapture,
    cancelAll,
    prepareAudio,
    transcribe: async (ctx, pcm, signal, flags) => {
      const ev = fake ? await fakeTranscribe(ctx, pcm, signal, flags) : await asr.transcribe(ctx, pcm, signal, flags)
      gpu.current = ev.backend === 'webgpu'
      return ev
    },
    evaluate,
    commit: (a, heard) => {
      const r = adapter.commitAttempt(a)
      // "Save speaking text" (D7): only when a grown-up turned it on and the words pass the safe-text check; text only, never the try.
      const text = r.ok && heard && readCoach(store, pid).saveText ? safeText(heard, RUBRICS.get(a.itemId), !!toCard(a.itemId, '')?.items[0].image) : null
      if (text) adapter.saveText({ profileId: a.profileId, attemptId: a.attemptId, text })
      return r
    },
    setReplay: setLatest,
    clearReplay,
    log: (code, detail) => logEvent(code as LogCode, detail),
    now: Date.now,
    id: () => crypto.randomUUID(),
  })
  return { adapter, ai, deps }
}

/** What the Coach opens on: an open round (Today's "Continue speaking") or a new one (Learn's "Speak with Little Explorer", "Review speaking"). */
export type CoachOpen = { resume: string } | { source: RoundSource }

export function Coach(props: {
  store: Store
  player: Profile
  /** The open Garden Quest's snapshot: Speaking Challenge plays its stage 7 cards. */
  quest: QuestSnapshot | null
  onGate: (to: CoachGate) => void
  /** "All 27 speaking decks": Learn → Speaking. */
  onDecks: () => void
  open?: CoachOpen | null
  /** The header's place for the nav (between the logo and the app's buttons, G02); the nav stays above the card until it is there. */
  navSlot?: HTMLElement | null
}) {
  const { store, player } = props
  const pid = player.profileId
  const { adapter, ai, deps } = useCoach(store, pid)
  const [view, setView] = useState<View>('home')
  const [round, setRound] = useState<SpeakDraft | null>(null)
  const [summary, setSummary] = useState<{ results: CardResult[]; source: RoundSource } | null>(null)

  const cards = useMemo(() => (round ? round.cards.map((c) => toCard(c.id, c.title)).filter((c): c is Card => !!c) : []), [round?.roundId]) // eslint-disable-line react-hooks/exhaustive-deps
  const open = adapter.drafts(pid)[0] ?? null

  function cardsOf(s: RoundSource): Card[] {
    if (s.kind === 'review') return reviewCards(speakingReview(adapter.attempts(pid), adapter.marks(pid), Date.now()).round)
    if (s.kind === 'lesson') {
      const l = lessons.find((x) => x.id === s.lessonId)
      const r = l && lessonRounds(l).find((x) => x.round === s.round)
      return r ? lessonCards(r, l.title) : []
    }
    if (s.kind !== 'game') return [] // a Garden Quest stage plays its cards inside the stage (StageCoach)
    const all = pool(s.game, s.game === 'challenge' ? challengeCards(props.quest) : undefined)
    return s.game === 'challenge' ? all : nextRound(all, adapter.history(pid))
  }
  function start(s: RoundSource) {
    const list = cardsOf(s)
    if (!list.length) return
    const now = Date.now()
    const roundId = crypto.randomUUID()
    const d: SpeakDraft = {
      attemptId: roundId, testId: testIdOf(s), status: 'in-progress', answers: {}, profileId: pid, roundId, source: s,
      title: s.kind === 'game' ? game(s.game).title : s.kind === 'review' ? 'Review speaking' : list[0].title, cards: list.map((c) => ({ id: c.id, title: c.title })),
      position: 0, results: {}, contentVersion, startedAt: now, updatedAt: now,
    }
    adapter.saveDraft(d) // saved before the first card, so every try belongs to a round on this device
    setRound(d)
    setView('play')
  }
  const resume = (d: SpeakDraft) => (setRound(d), setView('play'))
  const play = () => (open ? resume(open) : start({ kind: 'game', game: 'picture' }))
  // Opened from Learn, Today or Home: that round straight away (once, on opening; StrictMode runs effects twice).
  const opened = useRef(false)
  useEffect(() => {
    const o = props.open
    if (!o || opened.current) return
    opened.current = true
    if ('source' in o) return start(o.source)
    const d = adapter.drafts(pid).find((x) => x.roundId === o.resume)
    if (d) resume(d)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const save = (d: SpeakDraft) => {
    const next = { ...d, updatedAt: Date.now() }
    adapter.saveDraft(next)
    setRound(next)
    return next
  }
  function advance(d: SpeakDraft, id: string, r: CardResult) {
    const next = { ...d, results: { ...d.results, [id]: r }, position: d.position + 1 }
    if (next.position < d.cards.length) return void save(next)
    adapter.finishRound({ ...next, position: 0 }, RUBRIC_VERSION, policy.policyVersion, Date.now())
    setSummary({ results: d.cards.map((c) => next.results[c.id] ?? skippedResult(null)), source: d.source })
    setRound(null)
    setView('summary')
  }

  const nav = (
    <nav className="nav" aria-label="Main navigation">
      {(
        [
          ['home', 'Speaking', () => setView('home')],
          ['play', 'Play', () => (view === 'play' ? undefined : play())],
          ['parent', 'For parents', () => props.onGate('report')],
          ['setup', 'Setup', () => props.onGate('setup')],
        ] as const
      ).map(([id, label, go]) => {
        const on = id === view
        return (
          <button key={id} type="button" className={on ? 'active' : ''} aria-current={on ? 'page' : undefined} onClick={go}>
            {label}
          </button>
        )
      })}
    </nav>
  )

  let body
  if (view === 'play' && round && cards[round.position]) {
    const id = cards[round.position].id
    body = (
      <CoachCard
        round={{ cards, position: round.position }}
        deps={() => deps(round.roundId)}
        ai={ai}
        onNext={(r) => advance(round, id, r)}
        onSkip={(c) => advance(round, id, skippedResult(c))}
        onSaveExit={(r) => {
          save(r ? { ...round, results: { ...round.results, [id]: r } } : round)
          setView('home')
        }}
        onChoose={(i) => save({ ...round, position: i })}
        onSetup={() => props.onGate('setup')}
      />
    )
  } else if (view === 'summary' && summary) {
    body = <CoachSummary name={player.displayName} results={summary.results} onAgain={() => start(summary.source)} onReview={() => props.onGate('report')} onHome={() => setView('home')} />
  } else {
    const next = open ? { n: open.position + 1, of: open.cards.length, title: open.cards[open.position]?.title ?? open.title } : { n: 1, of: cardsOf({ kind: 'game', game: 'picture' }).length, title: game('picture').title }
    body = (
      <section className="card stack">
        <div className="between">
          <div>
            <span className="tag">Speaking garden</span>
            <h1 style={{ marginTop: 10 }}>Let’s talk, {player.displayName}!</h1>
            <p>Practise a few cards. Speak, listen and try again.</p>
          </div>
          <button type="button" className="secondary" onClick={() => props.onGate('setup')}>
            ⚙ Speaking setup
          </button>
        </div>
        <div className="subtle between">
          <div>
            <b>Continue speaking</b>
            <p className="small">
              Card {next.n} of {next.of} · {next.title}
            </p>
          </div>
          <button type="button" className="primary" onClick={play}>
            Continue →
          </button>
        </div>
        <div className="grid">
          {GAMES.map((g) => (
            <button key={g.id} type="button" className="game" style={{ '--tile': g.tile } as CSSProperties} onClick={() => start({ kind: 'game', game: g.id })}>
              <span className="emoji">{g.emoji}</span>
              <b>{g.title}</b>
              <p>{g.text}</p>
            </button>
          ))}
        </div>
        <button type="button" className="plain" style={{ justifySelf: 'start' }} onClick={props.onDecks}>
          All 27 speaking decks
        </button>
      </section>
    )
  }
  return (
    <>
      {props.navSlot ? createPortal(nav, props.navSlot) : nav}
      {body}
    </>
  )
}

/**
 * A spoken card of a round with the Coach (p6-coach-ui-games 7.3, A4; p6-coach-every-card D1–D7): the P6 card inside a
 * Garden Quest stage 7, a Practice round of any area, a Mock Test Speaking part or My review list. Its tries are saved as
 * `…:speak:` under the round's id; the card's AI result goes back to the round (`onResult`), where the grown-up still rates
 * it: scores, seeds and ratings never use it. A Mock Test Speaking part (`exam`) listens in memory only: nothing is saved.
 */
export function StageCoach(props: {
  store: Store
  player: Profile
  roundId: string
  slot: StageCoachSlot
  onSetup: () => void
}) {
  const { slot } = props
  const { ai, deps } = useCoach(props.store, props.player.profileId)
  const ids = slot.items.map((x) => x.id).join(' ')
  // From the banks first ("P2C-03+P2N-07" = two items), else the card itself (a Mock Test card, D4).
  const cards = useMemo(() => slot.items.flatMap((x) => toCard(x.id, x.title, x.card) ?? []), [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  const round = useMemo(() => ({ cards, position: slot.index }), [cards, slot.index])
  const keep = (r: CardResult) => slot.onResult({ verdict: r.verdict, scope: r.scope, mode: r.mode, attemptIds: r.attemptIds, hintBeforeAttempt: r.hintBeforeAttempt })
  if (!cards[slot.index]) return null
  return (
    <div className="p6 stage-coach">
      <CoachCard
        round={round}
        deps={() => (slot.exam ? { ...deps(props.roundId), commit: () => ({ ok: true as const, revision: '' }) } : deps(props.roundId))}
        ai={ai}
        exam={slot.exam}
        onNext={keep}
        onSkip={slot.onSkip}
        onSaveExit={(r) => (r && keep(r), slot.onExit())}
        onChoose={slot.onChoose}
        onSetup={props.onSetup}
        onFinishStage={slot.onFinishStage}
      />
    </div>
  )
}
