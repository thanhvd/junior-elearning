// Play: one Coach card (p6-coach-ui-games 4.2–4.5, inventory P01–P44, B03–B06, S01–S17), drawn as docs/PHASE-6.html's
// drawPlay() with the real-mode words of deviations L6–L10. One main action per state: Ready (Tap to speak / Speak
// together), Listening, Checking, Feedback. The controller (coachController.ts) owns the state; this file only draws it.
// Every word on screen is rendered as text (G19): what was heard is never HTML.
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { audioState, micIsOn, speak, subscribeAudio } from '../audio.ts'
import { FEEDBACK, feedbackText } from '../speaking/assessment/feedback.ts'
import { hasReplay, playLatest } from '../speaking/audio/replay.ts'
import { CoachController, type CardResult, type CoachError, type Deps } from '../speaking/game/coachController.ts'
import { gameOfItem, questionOf, type CoachCard as Card } from '../speaking/game/games.ts'

/** Feedback tag per verdict (prototype statusNames). */
export const STATUS: Record<string, string> = {
  verified: 'Verified', partial: 'Keep practising', retry: 'Try again', uncertain: 'Needs a check', 'parent-required': 'Parent check', skipped: 'Skipped', 'technical-error': 'Audio issue',
}
/** The A5 blocks: what keeps the Coach from listening, and the way on (PHASE-6 §3.4). */
const ERROR: Record<CoachError, { title: string; message?: string; retry?: true }> = {
  'mic-off': { ...FEEDBACK['speaking.mic-off'], retry: true },
  model: FEEDBACK['speaking.model-missing'],
  memory: { title: 'This device needs a lighter model.' },
  unsupported: { title: 'Speaking coach is not available in this browser.' },
}
const WAVE = [12, 27, 44, 33, 17, 48, 31, 41, 25, 12]
const NOT_SAVED = 'Not saved. Ask a grown-up to free some space or export a backup.'
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce'
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

export interface RoundView {
  cards: Card[]
  position: number
}

export function CoachCard(props: {
  round: RoundView
  deps: () => Deps
  /** The Coach may listen for this player (flag, consent, model ready, browser). Off: Speak together, Open speaking setup. */
  ai: boolean
  onNext: (r: CardResult) => void
  onSkip: (c: CoachController | null) => void
  onSaveExit: (r: CardResult | null) => void
  onChoose: (i: number) => void
  onSetup: () => void
  /** Garden Quest stage 7 (A4): the stage's "Finish stage", which the Coach card keeps beside Save & exit and Skip card. */
  onFinishStage?: () => void
  /** A Mock Test Speaking part (p6-coach-every-card D7): no example before the grown-up rates, "Finish speaking". */
  exam?: boolean
}) {
  const { round, ai } = props
  const card = round.cards[round.position]
  const [ctl, setCtl] = useState<CoachController | null>(null)
  const deps = useRef(props.deps)
  deps.current = props.deps
  useEffect(() => {
    const c = new CoachController(card, deps.current())
    setCtl(c)
    return () => c.dispose()
  }, [card, ai])
  if (!ctl || ctl.card !== card) return null
  return <Play key={ctl.card.id} ctl={ctl} {...props} />
}

function Play(props: Parameters<typeof CoachCard>[0] & { ctl: CoachController }) {
  const { ctl, round, ai } = props
  const v = useSyncExternalStore((l) => ctl.subscribe(l), () => ctl.view)
  const sound = useSyncExternalStore(subscribeAudio, audioState)
  const [msg, setMsg] = useState('')
  const asked = useRef(false)
  // Keyboard: a new card whose way in went away (Next →, Skip, a card in the list): "Listen to the question", never the microphone.
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) first.current?.focus()
  }, [])
  const item = ctl.item
  const n = round.cards.length
  const i = round.position
  const busy = v.phase === 'requesting' || v.phase === 'recording' || v.phase === 'processing'
  const together = v.together || !ai
  const r = v.result
  const verdict = r?.assessment.verdict
  const verified = verdict === 'verified'
  const technical = verdict === 'technical-error'

  // "Playing a local voice." until the device says it has no local English voice (B06, L9).
  useEffect(() => {
    if (asked.current && sound === 'error') setMsg('Local English voice is unavailable on this device.')
  }, [sound])
  useEffect(() => setMsg(v.notSaved ? NOT_SAVED : ''), [v.notSaved, v.phase])
  const listen = (text: string) => {
    if (micIsOn()) return
    asked.current = true
    speak(text, 0.86)
    setMsg(audioState() === 'error' ? 'Local English voice is unavailable on this device.' : 'Playing a local voice.')
  }

  // Listening: the wave follows the live microphone level, and a small clock counts up (L7). Still with reduced motion.
  const [live, setLive] = useState({ level: 0, ms: 0 })
  useEffect(() => {
    if (v.phase !== 'recording') return
    let frame = 0
    const tick = () => {
      const cap = ctl.live
      if (cap) setLive({ level: reducedMotion() ? 1 : cap.level(), ms: cap.elapsedMs() })
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [v.phase, ctl])

  const panel = (
    <div className="picture">
      {item.image ? (
        [item.image].flat().map((src) => <img key={src} alt="Illustration for the speaking question" src={src} />)
      ) : item.swatch ? (
        <span className="colour" role="img" aria-label="Colour swatch" style={{ background: item.swatch }} />
      ) : item.id.startsWith('PC') ? (
        <div className="science" aria-hidden="true">
          🌱
        </div>
      ) : (
        <div className="big">{item.big ?? gameOfItem(item.id).emoji}</div>
      )}
    </div>
  )

  let content
  if (v.phase === 'ready' || v.phase === 'requesting') {
    const err = !together && v.error ? ERROR[v.error] : null
    content = (
      <>
        <button ref={first} type="button" className="listen" disabled={v.phase === 'requesting'} onClick={() => listen(questionOf(item))}>
          🔊 Listen to the question
        </button>
        <h2>{questionOf(item)}</h2>
        {together ? (
          <>
            <div className="subtle small">Speak together. Say your answer to a grown-up.</div>
            <button type="button" className="primary mic" onClick={() => ctl.spoken()}>
              I have spoken
            </button>
            {ai ? (
              ctl.aiAllowed() && (
                <button type="button" className="secondary" onClick={() => ctl.useAi()}>
                  Use AI coach
                </button>
              )
            ) : (
              <button type="button" className="secondary" onClick={props.onSetup}>
                Open speaking setup
              </button>
            )}
          </>
        ) : err ? (
          <>
            <div className="feedback blue" role="status">
              <h3>{err.title}</h3>
              {err.message && <p>{err.message}</p>}
            </div>
            {err.retry && (
              <button type="button" className="primary" onClick={() => ctl.tryAgain()}>
                Try again
              </button>
            )}
            <button type="button" className="secondary" onClick={() => ctl.speakTogether()}>
              Speak together
            </button>
          </>
        ) : (
          <>
            <p>When you are ready, tap the microphone.</p>
            <button type="button" className="primary mic" disabled={v.phase === 'requesting'} onClick={() => void ctl.tap()}>
              <span className="orb" aria-hidden="true">
                🎙️
              </span>
              Tap to speak
            </button>
            {v.phase === 'requesting' ? (
              <button type="button" className="plain" onClick={() => ctl.cancel()}>
                Cancel
              </button>
            ) : (
              <button type="button" className="secondary" onClick={() => ctl.speakTogether()}>
                Speak together
              </button>
            )}
          </>
        )}
      </>
    )
  } else if (v.phase === 'recording') {
    const scale = 0.55 + 0.45 * live.level
    content = (
      <>
        <h2>{questionOf(item)}</h2>
        <div className="feedback warm" role="status">
          <span className="tag warm">● Listening…</span>
          <div className="wave" aria-hidden="true">
            {WAVE.map((h, k) => (
              <i key={k} style={{ '--h': `${Math.round(h * scale)}px`, '--d': `${k * 0.08}s` } as CSSProperties} />
            ))}
          </div>
          <p>Speak slowly and clearly.</p>
          <p className="elapsed">{clock(live.ms)}</p>
        </div>
        <button type="button" className="primary mic" onClick={() => ctl.done()}>
          ✓ Done speaking
        </button>
        <button type="button" className="plain" onClick={() => ctl.cancel()}>
          Cancel
        </button>
      </>
    )
  } else if (v.phase === 'processing') {
    content = (
      <>
        <h2>Checking your answer…</h2>
        <div className="feedback blue" role="status">
          <span className="row">
            <span className="spinner" aria-hidden="true" /> Local speaking coach
          </span>
          <p>Your voice stays on this device.</p>
        </div>
        <button type="button" className="plain" onClick={() => ctl.cancel()}>
          Cancel
        </button>
      </>
    )
  } else if (r) {
    const text = feedbackText(r.assessment, ctl.rubric)
    const cls = verified ? '' : verdict === 'partial' || verdict === 'retry' ? ' warm' : ' blue'
    content = (
      <>
        <div className={`feedback${cls}`} role="status">
          <span className={`tag${verified ? '' : ' warm'}`}>
            {verified ? '★ ' : ''}
            {STATUS[verdict!]}
          </span>
          <h3>{text.title}</h3>
          <p>{text.message}</p>
          {ctl.suggest && <p className="small">{FEEDBACK['speaking.hear'].message}</p>}
          {r.heard && (
            <>
              <div className="small">I heard</div>
              <div className="heard">“{r.heard}”</div>
            </>
          )}
        </div>
        <div className="row">
          <button type="button" className="plain" disabled={!hasReplay()} onClick={playLatest}>
            🔊 Hear myself
          </button>
          {!props.exam && (
            <button type="button" className="plain" onClick={() => ctl.toggleExample()}>
              {' '}
              {v.showExample ? 'Hide example' : 'Show an example'}
            </button>
          )}
        </div>
        <div className="row">
          <button type="button" className={verified ? 'secondary' : 'primary'} onClick={() => ctl.tryAgain()}>
            Try again
          </button>
          {!technical && (
            <button type="button" className={verified ? 'primary' : 'secondary'} onClick={() => {
              const res = ctl.next()
              if (res && res !== 'step') props.onNext(res)
            }}>
              Next →
            </button>
          )}
        </div>
        {(verdict === 'uncertain' || technical || ctl.suggest) && r.mode !== 'parent' && (
          <button type="button" className="secondary" onClick={() => ctl.speakTogether()}>
            Speak together
          </button>
        )}
      </>
    )
  }

  return (
    <div className="layout">
      <section className="card">
        <div className="between">
          <div>
            <span className="tag">{ctl.card.title}</span>
            <p className="small" style={{ marginTop: 7 }}>
              Card {i + 1} of {n}
            </p>
          </div>
          <span className="tag blue">{together ? 'Speak together' : 'Local speaking coach'}</span>
        </div>
        <div className="meter" style={{ marginTop: 12 }} role="progressbar" aria-label="Card position" aria-valuenow={i + 1} aria-valuemin={0} aria-valuemax={n}>
          <span style={{ width: `${((i + 1) / n) * 100}%` }} />
        </div>
        <div className="scene">
          {panel}
          <div className="question">
            {content}
            {v.showExample && !props.exam && (
              <div className="subtle stack">
                <div className="small">One example</div>
                <b>{item.example}</b>
                <button type="button" className="plain" disabled={busy} onClick={() => listen(item.example)}>
                  🔊 Listen to the example
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="under">
          <div className="row controls">
            <button type="button" className="plain" onClick={() => {
              const keep = v.phase === 'feedback' && !technical ? ctl.cardResult() : null
              ctl.cancel()
              props.onSaveExit(keep)
            }}>
              Save &amp; exit
            </button>
            {props.onFinishStage && (
              <button type="button" className="plain" disabled={busy} onClick={props.onFinishStage}>
                {props.exam ? 'Finish speaking' : 'Finish stage'}
              </button>
            )}
            <button type="button" className="plain" disabled={busy} onClick={() => props.onSkip(ctl)}>
              Skip card
            </button>
          </div>
          <p className="statusline" aria-live="polite">
            {msg}
          </p>
        </div>
      </section>
      <aside className="card stack">
        <div>
          <h3>Your cards</h3>
          <p className="small">Choose a card.</p>
        </div>
        <div className="options">
          {round.cards.map((c, k) => (
            <button key={`${c.id}-${k}`} type="button" className={`option${k === i ? ' active' : ''}`} onClick={() => props.onChoose(k)}>
              <b>
                {gameOfItem(c.items[0].id).emoji} {c.title}
              </b>
              <span>{c.id}</span>
            </button>
          ))}
        </div>
        <div className="divider stack">
          <div className="subtle small">Pronunciation scores are unavailable in the MVP. A separate acoustic model must be validated first.</div>
        </div>
      </aside>
    </div>
  )
}
