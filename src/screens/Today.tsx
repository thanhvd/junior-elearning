// The Today block inside Home's Today card (p5-today-parent-hub D1, D3; p5-visual-shell D5): one main step, every round
// in progress, a short plan with a reason for each step. It only shows what todayOf worked out; it never opens or plays
// anything by itself.
import { useState } from 'react'
import type { Step, Today as TodayData } from '../today.ts'
import { Icon } from '../ui/index.tsx'

export const mainLabel = (s: Step) =>
  s.kind === 'test' ? 'Continue test' : s.kind === 'continue' ? 'Continue' : s.kind === 'speak' ? 'Continue speaking' : s.kind === 'speak-review' ? 'Review speaking' : 'Start today’s plan'

/** The PHASE-5 picture for a step (decorative): speak, test, quest, review, practice, Discovery Garden. */
export function stepEmoji(s: Step) {
  const id = s.testId ?? ''
  if (s.review) return '🌼'
  if (id.startsWith('quest-s')) return '🗺️'
  if (id === 'discovery-garden') return '🎧'
  if (id.startsWith('speak')) return '🎙️'
  if (id.startsWith('practice-')) return id.startsWith('practice-P') ? '💬' : '📚'
  return '📝'
}

function StepRow({ s, onStep }: { s: Step; onStep: (s: Step) => void }) {
  return (
    <li>
      <button type="button" className="step" onClick={() => onStep(s)}>
        <span className="step-icon" aria-hidden="true">
          {stepEmoji(s)}
        </span>
        <span className="step-text">
          <b>{s.label}</b> <small>{s.reason}</small>
        </span>
        <Icon name="arr" />
      </button>
    </li>
  )
}

export function Today(props: {
  today: TodayData
  together: boolean
  onTogether: (v: boolean) => void
  onStep: (s: Step) => void
  /** This browser keeps work: "Saved on this device", else "Session only". */
  saved: boolean
}) {
  const { primary, open, plan } = props.today
  const [all, setAll] = useState(false)
  return (
    <>
      {primary ? (
        <div className="next">
          <span className="bigicon" aria-hidden="true">
            {stepEmoji(primary)}
          </span>
          <div>
            <h3>{primary.label}</h3>
            <small>{primary.reason}</small>
          </div>
          <button type="button" className="primary" onClick={() => props.onStep(primary)}>
            {mainLabel(primary)} <Icon name="arr" />
          </button>
        </div>
      ) : (
        <p className="next">All done for today! Pick anything you like.</p>
      )}
      {open.length >= 2 && (
        <button type="button" className="ghost start" aria-expanded={all} onClick={() => setAll(!all)}>
          See all <Icon name="down" />
        </button>
      )}
      {all && open.length >= 2 && (
        <ul className="steps" aria-label="Not finished">
          {open.map((s) => (
            <StepRow key={s.testId} s={s} onStep={props.onStep} />
          ))}
        </ul>
      )}
      {plan.length > 0 && (
        <div className="plan">
          <h3 className="kicker">Today’s plan</h3>
          <ol className="steps" aria-label="Today’s plan">
            {plan.map((s) => (
              <StepRow key={s.review?.itemId ?? s.testId} s={s} onStep={props.onStep} />
            ))}
          </ol>
        </div>
      )}
      <div className="pills">
        <div className="pills" role="group" aria-label="Who is playing?">
          {[false, true].map((v) => (
            <button key={String(v)} type="button" className="toggle" aria-pressed={props.together === v} onClick={() => props.onTogether(v)}>
              {v ? 'With a grown-up' : 'On my own'}
            </button>
          ))}
        </div>
        <span className="tag">{props.saved ? 'Saved on this device' : 'Session only'}</span>
      </div>
    </>
  )
}
