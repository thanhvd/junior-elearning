// The Today block at the top of the Garden (p5-today-parent-hub D1, D3): one main button, every round in progress, a
// short plan with a reason for each step. It only shows what todayOf worked out; it never opens or plays anything by itself.
import { useState } from 'react'
import type { Step, Today as TodayData } from '../today.ts'
import { Icon } from '../ui/index.tsx'

export const mainLabel = (s: Step) => (s.kind === 'test' ? 'Continue test' : s.kind === 'continue' ? 'Continue' : 'Start today’s plan')

export function Today(props: {
  today: TodayData
  together: boolean
  onTogether: (v: boolean) => void
  onStep: (s: Step) => void
  onParents: () => void
}) {
  const { primary, open, plan } = props.today
  const [all, setAll] = useState(false)
  return (
    <section className="today stack" aria-label="Today">
      <h2>Today</h2>
      {primary ? (
        <div className="banner">
          <div>
            <b>{primary.label}</b>
            <p>{primary.reason}</p>
          </div>
          <button type="button" className="action" onClick={() => props.onStep(primary)}>
            {mainLabel(primary)} <Icon name="arr" />
          </button>
        </div>
      ) : (
        <p className="banner">All done for today! Pick anything you like.</p>
      )}
      {open.length >= 2 && (
        <button type="button" className="ghost start" aria-expanded={all} onClick={() => setAll(!all)}>
          See all <Icon name="down" />
        </button>
      )}
      {all && open.length >= 2 && (
        <ul className="steps" aria-label="Not finished">
          {open.map((s) => (
            <li key={s.testId}>
              <button type="button" className="person round" onClick={() => props.onStep(s)}>
                <span>
                  {s.label}
                  <br />
                  <small>{s.reason}</small>
                </span>
                <Icon name="arr" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {plan.length > 0 && (
        <>
          <h3>Today’s plan</h3>
          <ol className="steps" aria-label="Today’s plan">
            {plan.map((s) => (
              <li key={s.review?.itemId ?? s.testId}>
                <button type="button" className="person round" onClick={() => props.onStep(s)}>
                  <span>
                    {s.label}
                    <br />
                    <small>{s.reason}</small>
                  </span>
                  <Icon name="arr" />
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
      <div className="between">
        <div className="filters" role="group" aria-label="Who is playing?">
          {[false, true].map((v) => (
            <button key={String(v)} type="button" className="chip" aria-pressed={props.together === v} onClick={() => props.onTogether(v)}>
              {v ? 'With a grown-up' : 'On my own'}
            </button>
          ))}
        </div>
        <button type="button" className="ghost" onClick={props.onParents}>
          <Icon name="people" /> For parents
        </button>
      </div>
    </section>
  )
}
