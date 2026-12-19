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

/** Screen 08, shown in a dialog: every task with its count, then a second step to finish. Never shows right or wrong. */
export function CheckAnswers(props: { content: Content; draft: Draft; onOpen: (stageId: string) => void; onFinish: () => void; onBack: () => void }) {
  const { content, draft } = props
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const left = totalItems(content) - totalProgress(content, draft)
  if (confirm)
    return (
      <>
        <h3>Finish test?</h3>
        <p>
          {left === 0 ? 'All questions answered.' : `${left} question${left === 1 ? '' : 's'} left.`} Once you finish, you can’t change your
          answers.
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
        <button type="button" className="ghost" onClick={() => setConfirm(false)}>
          Go back
        </button>
      </>
    )
  return (
    <>
      {content.groups.map((g, i) => (
        <button key={g.id} type="button" className="person" onClick={() => props.onOpen(g.id)}>
          <span>
            {i + 1}. {g.title}
          </span>
          <b>
            {progress(g, draft.answers[g.id])}/{g.items.length}
          </b>
          <Icon name="arr" />
        </button>
      ))}
      <p>{left === 0 ? 'All done! Ready to finish?' : `${left} left. Tap a task to go back.`}</p>
      <div className="dialog-foot">
        <button type="button" className="action" onClick={() => setConfirm(true)}>
          Finish test <Icon name="arr" />
        </button>
        <button type="button" className="ghost" onClick={props.onBack}>
          Back
        </button>
      </div>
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
