import { useState } from 'react'
import type { AttemptRecord } from '../attempts.ts'
import type { Content } from '../content/types.ts'
import { progress, totalItems, totalProgress, type Draft } from '../session.ts'
import { practiceScore } from '../scoring.ts'
import { Art, Icon } from '../ui/index.tsx'
import { flowerIcon, seedIcon } from '../ui/art.ts'
import { subjectName } from './Garden.tsx'
import { rangeText, tallyText } from './Practice.tsx'
import { lessons, testLinks } from '../content/practice.ts'
import { packOf, packs, partTitle, shownPacks } from '../content/index.ts'

type Listed = { record: AttemptRecord; round: number }
const lessonTitle = (id: string) => lessons.find((l) => l.id === id)?.title ?? id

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
  const label = content.quest ? 'Finish stage' : 'Finish test'
  if (confirm)
    return (
      <>
        <h3>{label}?</h3>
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
      <p>{left === 0 ? 'All done! Ready to finish?' : `${left} left. Tap a task to go back.`}</p>
      <div className="checklist">
        {content.groups.map((g, i) => (
          <button key={g.id} type="button" className="person" onClick={() => props.onOpen(g.id)}>
            <span>
              {i + 1}. {g.title}
            </span>
            <b>
              {progress(g, draft)}/{g.items.length}
            </b>
          </button>
        ))}
      </div>
      <div className="dialog-foot">
        <button type="button" className="action finish" onClick={() => setConfirm(true)}>
          {label} <Icon name="check" />
        </button>
        <button type="button" className="ghost start" onClick={props.onBack}>
          Back to test
        </button>
      </div>
    </>
  )
}

// Records without a title are Phase 1 Discovery Garden rounds; records without a mode had no timer.
const isGame = (r: AttemptRecord) => r.testId === 'discovery-garden'
const titleOf = (r: AttemptRecord) => r.title ?? 'Discovery Garden'
const modeOf = (r: AttemptRecord) => (r.mode === 'timed' && r.deadlineAt ? `${Math.round((r.deadlineAt - r.startedAt) / 60000)} min` : 'No timer')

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
  /** Finished practice rounds started from this round (same player). */
  practised: Listed[]
  onOpen: (attemptId: string) => void
  onPractise: (lessonId: string) => void
  onPractiseSpeaking: () => void
  /** A Garden Quest stage that gave a seed. */
  seeded?: boolean
  /** Replaces "Back to map" when the result was opened from somewhere else. */
  mainLabel?: string
}) {
  const { record: r } = props
  const s = r.score
  const quest = r.quest
  const english = !isGame(r) && !quest && r.groups.every((g) => g.subject === 'english')
  const took = Math.ceil((r.submittedAt - r.startedAt) / 60000)
  return (
    <section className="card stack results-card">
      <div className="between">
        <div>
          <p className="kicker">
            {quest ? `Garden Quest ${quest.questNo} · ${r.title}` : `${isGame(r) ? '' : `${titleOf(r)} · `}Round ${props.round}`} · {when(r.submittedAt)}
          </p>
          <h2>{r.reason === 'time-up' ? 'Time’s up!' : s.correct === s.total ? 'Great job! You got them all right!' : 'Let’s check your answers!'}</h2>
          {props.seeded && (
            <p className="seeds start">
              <Art svg={seedIcon} /> +1 seed
            </p>
          )}
        </div>
        <button type="button" className="flat" onClick={props.onHistory}>
          <Icon name="clock" /> My results
        </button>
      </div>
      {props.unsaved && (
        <div className="notice inline" role="alert">
          Your score is not saved on this device yet.{' '}
          <button type="button" className="flat" onClick={props.onSaveAgain}>
            Save again
          </button>
        </div>
      )}
      <div className="summary">
        {isGame(r) && <Art svg={flowerIcon} className="summary-art" />}
        <div className="score">
          {s.correct}/{s.total}
        </div>
        <div>
          {isGame(r) ? (
            <b className="block">
              {Object.entries(s.sections ?? s.subjects ?? {})
                .map(([name, t]) => `${s.sections ? name : subjectName(name)} ${t.correct}/${t.total}`)
                .join(' · ')}
            </b>
          ) : (
            <b className="block">
              {s.wrong} to practise · {s.blank} skipped
            </b>
          )}
          {isGame(r) ? (
            <p>
              {s.wrong} to practise · {s.blank} skipped
            </p>
          ) : (
            <p>
              {modeOf(r)} · Took {took} min
            </p>
          )}
        </div>
      </div>
      {!isGame(r) && (
        <ul className="section-rows">
          {Object.entries(s.sections ?? {}).map(([name, t]) => (
            <li key={name}>
              {name}{' '}
              <b>
                {t.correct}/{t.total}
                {english && ` · ${practiceScore(t.correct, t.total)}/10`}
              </b>
            </li>
          ))}
          {r.notAssessed?.map((name) => (
            <li key={name}>
              {name} · <b>Not assessed</b>
            </li>
          ))}
        </ul>
      )}
      {r.notAssessed?.includes('Speaking') && (
        <button type="button" className="flat start" onClick={props.onPractiseSpeaking}>
          Practise speaking <Icon name="arr" />
        </button>
      )}
      {english && <p>Practice scores only.</p>}
      {r.audioIssue && <p className="error">There was a sound problem. This is not a standard test result.</p>}
      <div>
        {r.groups.map((g, gi) => (
          <div key={g.id} className="task">
          <details>
            <summary>
              {gi + 1}. {g.title}
              <b>
                {g.rows.filter((x) => x.status === 'correct').length}/{g.rows.length}
              </b>
            </summary>
            {g.rows.map((row, i) => (
              <div key={i} className="answer">
                {row.image && (
                  <img src={row.image} alt={`Picture for question ${i + 1}`} onError={(e) => (e.currentTarget.hidden = true)} />
                )}
                <div className={row.status === 'correct' ? 'good' : 'bad'}>
                  <Icon name={row.status === 'correct' ? 'check' : 'close'} />
                  {row.label} · {row.given ?? 'Skipped'}
                </div>
                <small>{row.status === 'correct' ? 'Well done!' : `Answer · ${row.answer}`}</small>
              </div>
            ))}
          </details>
          {!quest && g.rows.some((x) => x.status !== 'correct') && testLinks[g.id] && (
            <button type="button" className="ghost start" aria-label={`Practise this skill: ${g.title}`} onClick={() => props.onPractise(testLinks[g.id][0])}>
              Practise this skill <Icon name="arr" />
            </button>
          )}
          </div>
        ))}
      </div>
      {props.practised.length > 0 && (
        <div className="stack">
          <h3>Practice from this test</h3>
          {props.practised.map(({ record, round }) => (
            <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(record.attemptId)}>
              <span>
                {lessonTitle(record.lessonId!)} · Round {round}
                <br />
                <small>{tallyText(record.cards!)}</small>
              </span>
              <Icon name="arr" />
            </button>
          ))}
        </div>
      )}
      <div className="between results-foot">
        <button type="button" className="flat" onClick={props.onHome}>
          <Icon name="home" /> Home
        </button>
        <button type="button" className="action" onClick={props.onMain}>
          {props.mainLabel ?? (quest ? 'Back to map' : props.hasDraft ? 'Continue' : 'Try again')} <Icon name="arr" />
        </button>
      </div>
    </section>
  )
}

/** Screen 10: this player's rounds of every test, newest first. */
const FILTERS = ['All', 'Tests', 'Speaking', 'English', 'Science', 'Quest'] as const
/** One filter per shown Mock Test 3–7 pack (mt37-pack3 U20): "Mock Test 3" shows its three parts. */
const PACK_FILTERS = shownPacks.map((p) => `Mock Test ${p.n}`)
/** "Other tries" on the pack results (design D5): one part's rounds ("Mock Test 3 · English"); its chip shows only then. */
const PART_FILTERS = new Map(packs.flatMap((p) => [p.english, p.science, p.oral]).map((id) => [partTitle(id), id]))
type Filter = (typeof FILTERS)[number] | string
// A Word Garden round (word-garden-science) shows under Science.
const area = (r: AttemptRecord) => (r.mode === 'words' ? 'science' : lessons.find((l) => l.id === r.lessonId)?.area)
const showsKind = (f: Filter, r: AttemptRecord) => {
  const pack = packOf(r.testId)
  if (PART_FILTERS.has(f)) return r.testId === PART_FILTERS.get(f)
  if (PACK_FILTERS.includes(f)) return !!pack && `Mock Test ${pack.n}` === f
  return f === 'All' ? true : f === 'Quest' ? !!r.quest : f === 'Tests' ? (!r.cards && !r.quest) || !!pack : !!r.cards && area(r) === f.toLowerCase()
}
const RATED = ['own', 'help', 'practice']
/** Day filter (p5-today-parent-hub D5), by this device's clock and the time the round was finished. */
const DAYS = ['All time', 'Last 7 days', 'Today'] as const
type Days = (typeof DAYS)[number]
const since = (d: Days, now: number) => {
  const day = new Date(now)
  day.setDate(day.getDate() - (d === 'Today' ? 0 : 6)) // calendar days, so a clock change never moves the edge
  return d === 'All time' ? -Infinity : day.setHours(0, 0, 0, 0)
}

/** `onHome` left out: shown inside the Parent Hub panel, which is its own way back. */
export function History(props: { list: Listed[]; onOpen: (i: number) => void; onHome?: () => void; homeLabel?: string; initial?: string }) {
  const [filter, setFilter] = useState<Filter>(props.initial ?? 'All')
  const [days, setDays] = useState<Days>('All time')
  const from = since(days, Date.now())
  const shows = (f: Filter, r: AttemptRecord) => r.submittedAt >= from && showsKind(f, r)
  return (
    <section className={props.onHome ? 'card stack history-card' : 'stack'}>
      <div className="between">
        <h2>{props.onHome ? 'My results' : 'Results'}</h2>
        {props.onHome && (
          <button type="button" className="flat" onClick={props.onHome}>
            <Icon name={props.homeLabel ? 'back' : 'home'} /> {props.homeLabel ?? 'Home'}
          </button>
        )}
      </div>
      {props.list.length === 0 && <p>No scores yet. Finish a round to see your score here.</p>}
      {props.list.length > 0 && (
        <div className="filters" role="group" aria-label="Show">
          {[...FILTERS, ...PACK_FILTERS, ...(props.initial && PART_FILTERS.has(props.initial) ? [props.initial] : [])].map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      )}
      {props.list.length > 0 && (
        <div className="filters" role="group" aria-label="When">
          {DAYS.map((d) => (
            <button key={d} type="button" className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>
              {d}
            </button>
          ))}
        </div>
      )}
      {props.list.length > 0 && !props.list.some((x) => shows(filter, x.record)) && <p>Nothing here yet.</p>}
      {props.list.map(({ record, round }, i) =>
        !shows(filter, record) ? null : record.quest ? (
          <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(i)}>
            <span>
              Garden Quest {record.quest.questNo} · {record.title}
              <br />
              <small>{when(record.submittedAt)}</small>
            </span>
            <b>
              {record.cards
                ? `${record.cards.filter((c) => RATED.includes(c.outcome)).length}/${record.cards.length} rated`
                : `${record.score.correct}/${record.score.total}`}
            </b>
            <Icon name="arr" />
          </button>
        ) : record.mode === 'words' && record.cards ? (
          // A Word Garden round: "Word Garden · Materials · Check", the outcomes of its cards, never a score.
          <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(i)}>
            <span>
              Word Garden · {record.title}
              <br />
              <small>{when(record.submittedAt)}</small>
              <br />
              <small>{tallyText(record.cards)}</small>
            </span>
            <Icon name="arr" />
          </button>
        ) : record.cards && !record.lessonId ? (
          // A mock test Speaking part (U20): the levels of its cards, never a score.
          <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(i)}>
            <span>
              {titleOf(record)} · Round {round}
              <br />
              <small>{when(record.submittedAt)}</small>
              <br />
              <small>{tallyText(record.cards)}</small>
            </span>
            <Icon name="arr" />
          </button>
        ) : record.cards ? (
          <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(i)}>
            <span>
              {titleOf(record)} · {rangeText(record.cardRange!)} · Round {round}
              <br />
              <small>{when(record.submittedAt)}</small>
              <br />
              <small>{tallyText(record.cards)}</small>
            </span>
            <Icon name="arr" />
          </button>
        ) : (
          <button key={record.attemptId} type="button" className="person round" onClick={() => props.onOpen(i)}>
            <span>
              {titleOf(record)} · Round {round}
              <br />
              <small>
                {[when(record.submittedAt), !isGame(record) && modeOf(record), record.reason === 'time-up' && 'Time’s up'].filter(Boolean).join(' · ')}
              </small>
            </span>
            <b>
              {record.score.correct}/{record.score.total}
            </b>
            <Icon name="arr" />
          </button>
        ),
      )}
    </section>
  )
}
