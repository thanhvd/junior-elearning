// Round finished (p6-coach-ui-games 5.1, inventory S1–S5, S18): docs/PHASE-6.html's drawSummary() and metrics(), counted as
// PHASE-6 §6.3: each card's final result; the denominator holds only cards the AI could conclude on (a microphone problem
// never counts). Pronunciation is never scored in this version.
import type { CardResult } from '../speaking/game/coachController.ts'
import { summaryOf } from '../speaking/reports/speakingMetrics.ts'

/** S3/S4 (also the Speaking report's, R05). */
export function Metrics({ results }: { results: CardResult[] }) {
  const c = summaryOf(results)
  return (
    <>
      <div className="stats">
        <div className="stat">
          <strong>{c.verified}</strong>
          <span>Verified by AI</span>
        </div>
        <div className="stat">
          <strong>{c.practise}</strong>
          <span>To practise</span>
        </div>
        <div className="stat">
          <strong>{c.check}</strong>
          <span>Needs a check</span>
        </div>
      </div>
      <div className="subtle small">
        AI-verified answers: {c.a ? `${c.v} of ${c.a} checked` : 'Not assessed'} · {c.skipped} skipped. Pronunciation: Not available in this version.
      </div>
    </>
  )
}

export function CoachSummary(props: { name: string; results: CardResult[]; onAgain: () => void; onReview: () => void; onHome: () => void }) {
  return (
    <section className="card stack">
      <span className="tag" style={{ justifySelf: 'start' }}>
        Round finished
      </span>
      <h1>Well done, {props.name}! 🌱</h1>
      <p>You practised speaking. Every try helps you learn.</p>
      <Metrics results={props.results} />
      <div className="row">
        <button type="button" className="primary" onClick={props.onAgain}>
          Play again
        </button>
        <button type="button" className="secondary" onClick={props.onReview}>
          Review my cards
        </button>
        <button type="button" className="plain" onClick={props.onHome}>
          Home
        </button>
      </div>
    </section>
  )
}
