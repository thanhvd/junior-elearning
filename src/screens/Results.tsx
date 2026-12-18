import { useState } from 'react'
import type { AttemptRecord } from '../attempts.ts'
import type { Content } from '../content/types.ts'
import { progress, totalItems, totalProgress, type Draft } from '../session.ts'
import { Icon } from '../ui/index.tsx'
import { subjectName } from './Garden.tsx'

/** "19 Dec 2026, 14:05", built from two parts so every browser joins them the same way. */
export const when = (ms: number) =>
  new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
  ', ' +
  new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Screen 08, shown in a dialog. Reads the draft only; never shows right or wrong. */
export function CheckAnswers(props: { content: Content; draft: Draft; onOpen: (stageId: string) => void; onFinish: () => void; onBack: () => void }) {
  const { content, draft } = props
  const [busy, setBusy] = useState(false)
  const skipped = totalItems(content) - totalProgress(content, draft)
  return (
    <>
      {content.groups.map((g) => (
        <button key={g.id} type="button" className="person" onClick={() => props.onOpen(g.id)}>
          <span>{g.title}</span>
          <b>
            {progress(g, draft.answers[g.id])}/{g.items.length}
          </b>
          <Icon name="arr" />
        </button>
      ))}
      <p>
        {skipped === 0
          ? 'Ready to see your score?'
          : `You skipped ${skipped} question${skipped === 1 ? '' : 's'}. Tap a game to go back.`}
      </p>
      <button
        type="button"
        className="action"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          props.onFinish()
        }}
      >
        Finish <Icon name="check" />
      </button>
      <button type="button" className="ghost" onClick={props.onBack}>
        Back
      </button>
    </>
  )
}

/** Screen 09. Everything comes from the saved record, never from the current content. */
export function Results(props: {
  record: AttemptRecord
  round: number
  unsaved: boolean
  hasDraft: boolean
  onSaveAgain: () => void
  onHistory: () => void
  onHome: () => void
  onMain: () => void
}) {
  const { record: r } = props
  const s = r.score
  return (
    <section className="card stack">
      <div className="between">
        <div>
          <p className="kicker">
            Round {props.round} · {when(r.submittedAt)}
          </p>
          <h2>{s.correct === s.total ? 'Great job! You got them all right!' : 'Let’s check your answers!'}</h2>
        </div>
        <button type="button" onClick={props.onHistory}>
          <Icon name="clock" /> My results
        </button>
      </div>
      {props.unsaved && (
        <div className="notice inline" role="alert">
          Your score is not saved on this device yet.{' '}
          <button type="button" onClick={props.onSaveAgain}>
            Save again
          </button>
        </div>
      )}
      <div className="summary">
        <div className="score">
          {s.correct}/{s.total}
        </div>
        <div>
          <b>
            {Object.entries(s.sections ?? s.subjects ?? {})
              .map(([name, t]) => `${s.sections ? name : subjectName(name)} ${t.correct}/${t.total}`)
              .join(' · ')}
          </b>
          <p>
            {s.wrong} to practise · {s.blank} skipped
          </p>
        </div>
      </div>
      <div>
        {r.groups.map((g) => (
          <details key={g.id}>
            <summary>
              {g.title}
              <b>
                {g.rows.filter((x) => x.status === 'correct').length}/{g.rows.length}
              </b>
            </summary>
            {g.rows.map((row, i) => (
              <div key={i} className="answer">
                <div className={row.status === 'correct' ? 'good' : 'bad'}>
                  <Icon name={row.status === 'correct' ? 'check' : 'close'} />
                  {row.label} · {row.given ?? 'Skipped'}
                </div>
                <small>{row.status === 'correct' ? 'Well done!' : `Answer · ${row.answer}`}</small>
              </div>
            ))}
          </details>
        ))}
      </div>
      <div className="between">
        <button type="button" className="ghost" onClick={props.onHome}>
          <Icon name="home" /> Home
        </button>
        <button type="button" className="action" onClick={props.onMain}>
          {props.hasDraft ? 'Continue' : 'Try again'} <Icon name="arr" />
        </button>
      </div>
    </section>
  )
}

/** Screen 10: this player's rounds, newest first. */
export function History(props: { list: { record: AttemptRecord; round: number }[]; onOpen: (i: number) => void; onHome: () => void }) {
  return (
    <section className="card stack">
      <div className="between">
        <h2>My results</h2>
        <button type="button" onClick={props.onHome}>
          <Icon name="home" /> Home
        </button>
      </div>
      {props.list.length === 0 && <p>No scores yet. Finish a round to see your score here.</p>}
      {props.list.map(({ record, round }, i) => (
        <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(i)}>
          <span>
            Round {round}
            <br />
            <small>{when(record.submittedAt)}</small>
          </span>
          <b>
            {record.score.correct}/{record.score.total}
          </b>
          <Icon name="arr" />
        </button>
      ))}
    </section>
  )
}
