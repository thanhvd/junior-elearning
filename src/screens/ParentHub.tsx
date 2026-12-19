// Parent Hub (p5-today-parent-hub D4): a grown-up check, a list of sections, and the two new read-only sections
// (Overview, Review plan) plus Settings and About. Results, Practice progress and Quest report reuse their screens.
import { useState, type ReactNode } from 'react'
import type { AttemptRecord } from '../attempts.ts'
import { lessons } from '../content/practice.ts'
import { schedule, type ReviewRecord } from '../evidence.ts'
import type { Profile } from '../profiles.ts'
import { sourceText, type Progress, type ProgressRow } from '../progress.ts'
import { questBanks, stageLabel } from '../quest.ts'
import type { Garden } from '../rewards.ts'
import { questItems, reviewCard, type Queue, type QueueRow } from '../review.ts'
import type { Settings } from '../settings.ts'
import type { Step, Today } from '../today.ts'
import { Dialog, Icon } from '../ui/index.tsx'
import { subjectName } from './Garden.tsx'
import { LABEL, tallyText } from './Practice.tsx'
import { when } from './Results.tsx'
import { mainLabel } from './Today.tsx'

export type Section = 'Overview' | 'Results' | 'Practice progress' | 'Quest report' | 'Review plan' | 'Settings' | 'About'

/** Stops a tap by mistake, not a person: a times-table question a Grade 1 child has not learnt yet (D4). */
export function Gate(props: { onPass: () => void; onClose: () => void }) {
  const [[a, b]] = useState(() => [...crypto.getRandomValues(new Uint32Array(2))].map((n) => 3 + (n % 7)))
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  return (
    <Dialog title="A quick grown-up check" onClose={props.onClose}>
      <p>This is not a password.</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim() !== '' && Number(value.trim()) === a * b) return props.onPass()
          setWrong(true)
          setValue('')
        }}
      >
        <label>
          <span className="label">
            What is {a} × {b}?
          </span>
          <span className="entry">
            <input inputMode="numeric" autoComplete="off" data-autofocus value={value} aria-invalid={wrong} onChange={(e) => setValue(e.target.value)} />
          </span>
        </label>
        {wrong && (
          <p className="error" role="alert">
            That’s not right. Try again.
          </p>
        )}
        <button type="submit" className="action">
          Open Parent Hub <Icon name="arr" />
        </button>
      </form>
    </Dialog>
  )
}

function Head(props: { title: string; onHub: () => void }) {
  return (
    <div className="between">
      <div>
        <p className="kicker">Parent Hub</p>
        <h2>{props.title}</h2>
      </div>
      <button type="button" className="ghost" onClick={props.onHub}>
        <Icon name="back" /> Parent Hub
      </button>
    </div>
  )
}

export function HubMenu(props: { player: Profile | null; onSection: (s: Section) => void; onBack: () => void }) {
  const list: Section[] = props.player
    ? ['Overview', 'Results', 'Practice progress', 'Quest report', 'Review plan', 'Settings', 'About']
    : ['Settings', 'About']
  return (
    <section className="card stack">
      <div className="between">
        <div>
          <p className="kicker">Parent Hub</p>
          <h2>{props.player?.displayName ?? 'Parent Hub'}</h2>
        </div>
        <button type="button" className="ghost" onClick={props.onBack}>
          <Icon name="home" /> {props.player ? 'Back to Garden' : 'Back'}
        </button>
      </div>
      {list.map((s) => (
        <button key={s} type="button" className="person" onClick={() => props.onSection(s)}>
          <span>{s}</span>
          <Icon name="arr" />
        </button>
      ))}
    </section>
  )
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const recordTitle = (r: AttemptRecord) => (r.quest ? `Garden Quest ${r.quest.questNo} · ${r.title}` : (r.title ?? 'Discovery Garden'))
/** Never one number across English, Science and Speaking: one part per section, Not assessed named. */
function scoreText(r: AttemptRecord) {
  if (r.cards) return r.quest ? `${r.cards.filter((c) => ['own', 'help', 'practice'].includes(c.outcome)).length}/${r.cards.length} rated` : tallyText(r.cards)
  const parts = Object.entries(r.score.sections ?? r.score.subjects ?? {}).map(([name, t]) => `${r.score.sections ? name : subjectName(name)} ${t.correct}/${t.total}`)
  return [...parts, ...(r.notAssessed ?? []).map((name) => `${name} · Not assessed`)].join(' · ') || `${r.score.correct}/${r.score.total}`
}

export function Overview(props: { today: Today; recent: AttemptRecord[]; garden: Garden; onOpen: (attemptId: string) => void; onHub: () => void }) {
  const { primary, open } = props.today
  const g = props.garden
  const next = (s: Step) => `${mainLabel(s)} · ${s.label}`
  return (
    <section className="card stack">
      <Head title="Overview" onHub={props.onHub} />
      <div className="banner">
        <div>
          <b>{primary ? `Next · ${next(primary)}` : 'Next · All done for today!'}</b>
          {primary && <p>{primary.reason}</p>}
        </div>
      </div>
      <h3>Not finished</h3>
      {open.length === 0 ? (
        <p>Nothing in progress.</p>
      ) : (
        <ul className="progress-list">
          {open.map((s) => (
            <li key={s.testId}>
              {s.label} · {s.reason}
            </li>
          ))}
        </ul>
      )}
      <h3>Latest finished rounds</h3>
      {props.recent.length === 0 && <p>No finished rounds yet.</p>}
      {props.recent.map((r) => (
        <button key={r.attemptId} type="button" className="person round" onClick={() => props.onOpen(r.attemptId)}>
          <span>
            {recordTitle(r)}
            <br />
            <small>
              {when(r.submittedAt)} · {scoreText(r)}
            </small>
          </span>
          <Icon name="arr" />
        </button>
      ))}
      <h3>Garden</h3>
      <p>{g.seeds + g.flowers + g.stickers.length ? `${plural(g.seeds, 'seed')} · ${plural(g.flowers, 'flower')} · ${plural(g.stickers.length, 'sticker')}` : 'No seeds yet.'}</p>
    </section>
  )
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dueText = (due: number, now: number) => (due <= new Date(now).setHours(23, 59, 59, 999) ? 'Due today' : `Due ${DAY.format(due)}`)

/** Read only (D4): what My review list and Practice progress would ask next. Never writes a review. */
export function ReviewPlan(props: { queue: Queue; records: AttemptRecord[]; reviews: ReviewRecord[]; progress: Progress; now: number; onOpen: (attemptId: string) => void; onHub: () => void }) {
  const { queue, now } = props
  const quest = (row: Pick<QueueRow, 'itemId' | 'source'>) => {
    const card = reviewCard(row.source, row.itemId, questBanks)
    const q = row.source.quest!
    return [!('error' in card) && sourceText(card.source), `Garden Quest ${q.questNo} · ${stageLabel(q.stage)}`].filter(Boolean).join(' · ')
  }
  const coming = [...questItems(props.records, props.reviews)]
    .map(([itemId, it]) => ({ itemId, source: it.source, due: schedule(it.events).due }))
    .filter((x) => x.due !== undefined && x.due > now)
    .sort((a, b) => a.due! - b.due!)
  const latest = (cardId: string) => props.records.filter((r) => r.mode === 'practice' && r.cards?.some((c) => c.id === cardId)).sort((a, b) => b.submittedAt - a.submittedAt)[0]
  const row = (key: string, text: string, small: string, attemptId?: string) => (
    <button key={key} type="button" className="person round" disabled={!attemptId} onClick={() => attemptId && props.onOpen(attemptId)}>
      <span>
        {text}
        <br />
        <small>{small}</small>
      </span>
      <Icon name="arr" />
    </button>
  )
  const block = (title: string, rows: ReactNode[]) => (
    <section key={title} className="stack" aria-label={title}>
      <h3>
        {title} · {rows.length}
      </h3>
      {rows.length ? rows : <p>Nothing here right now.</p>}
    </section>
  )
  const practice = (rows: ProgressRow[]) =>
    rows.map((x) => row(x.cardId, `${x.cardId} · ${LABEL[x.reason]}`, [lessons.find((l) => l.id === x.lessonId)?.title, x.source && sourceText(x.source)].filter(Boolean).join(' · '), latest(x.cardId)?.attemptId))
  return (
    <section className="card stack">
      <Head title="Review plan" onHub={props.onHub} />
      <p>What My review list and Practice Garden will ask next. Nothing here changes a score.</p>
      {block('Try again', queue['try-again'].map((r) => row(r.itemId, `${r.itemId} · ${r.reason}`, quest(r), r.source.attemptId)))}
      {block('Memory check', queue['memory-check'].map((r) => row(r.itemId, `${r.itemId} · Due today`, quest(r), r.source.attemptId)))}
      {block('Coming up', coming.map((r) => row(r.itemId, `${r.itemId} · ${dueText(r.due!, now)}`, quest(r), r.source.attemptId)))}
      {block('Finish later', queue['finish-later'].map((r) => row(r.itemId, `${r.itemId} · ${r.reason}`, quest(r), r.source.attemptId)))}
      {block('Cards to practise', practice(props.progress.toPractise))}
      {block('Not checked yet', practice(props.progress.notChecked))}
    </section>
  )
}

const CHOICES: { name: string; key: keyof Settings; options: [Settings[keyof Settings], string][] }[] = [
  { name: 'Text size', key: 'text', options: [['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']] },
  { name: 'Motion', key: 'motion', options: [['device', 'Follow this device'], ['reduce', 'Reduce motion']] },
  { name: 'Sound effects', key: 'effects', options: [[true, 'On'], [false, 'Off']] },
]

export function SettingsScreen(props: { settings: Settings; onChange: (s: Settings) => void; onHub: () => void }) {
  return (
    <section className="card stack">
      <Head title="Settings" onHub={props.onHub} />
      <p>These settings are for this browser. They change how the app looks, never a score.</p>
      {CHOICES.map((c) => (
        <div key={c.key} className="stack">
          <h3>{c.name}</h3>
          <div className="filters" role="group" aria-label={c.name}>
            {c.options.map(([value, label]) => (
              <button
                key={label}
                type="button"
                className="chip"
                aria-pressed={props.settings[c.key] === value}
                onClick={() => props.onChange({ ...props.settings, [c.key]: value })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}

export function About(props: { onHub: () => void }) {
  return (
    <section className="card stack">
      <Head title="About" onHub={props.onHub} />
      <p>Your child picks their player, then chooses a game or a practice test. There are four games and three practice tests: Mock Test 1, Mock Test 2 and the Science Mini Test.</p>
      <p>Work is saved in this browser on this device. Use the same web address each time.</p>
      <p>Safari may clear saved work if this site is not opened for 7 days.</p>
      <p>Choosing a player is not a password. Anyone using this device can open any player.</p>
      <p>Only a name and a buddy picture are kept. Nothing is sent off this device.</p>
    </section>
  )
}
