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
import { questItems, reviewCard, type Queue, type QueueRow, type speakingReview } from '../review.ts'
import type { Settings } from '../settings.ts'
import type { Step, Today } from '../today.ts'
import { coachEnabled } from '../speaking/flag.ts'
import { Dialog, Icon } from '../ui/index.tsx'
import { subjectName } from './Garden.tsx'
import { LABEL, tallyText } from './Practice.tsx'
import { when } from './Results.tsx'
import { mainLabel } from './Today.tsx'

export type Section = 'Overview' | 'Results' | 'Practice progress' | 'Local Speaking Coach' | 'Speaking report' | 'Quest report' | 'Review plan' | 'Backup' | 'Device check' | 'Settings' | 'About'

/** Stops a tap by mistake, not a person: a times-table question a Grade 1 child has not learnt yet (D4). */
export function Gate(props: { onPass: () => void; onClose: () => void }) {
  const [[a, b]] = useState(() => [...crypto.getRandomValues(new Uint32Array(2))].map((n) => 3 + (n % 7)))
  const [value, setValue] = useState('')
  const [wrong, setWrong] = useState(false)
  return (
    <Dialog title="A quick grown-up check" kicker="For parents" onClose={props.onClose}>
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

/** Panel head (PHASE-5 p5-d-04): "Parent Hub · {player}" over the section title. The side nav is the way back. */
export function Head(props: { title: string; note?: string }) {
  return (
    <div className="hub-head">
      <h2>{props.title}</h2>
      {props.note && <p className="hub-note">{props.note}</p>}
    </div>
  )
}

const EMOJI: Record<Section, string> = {
  Overview: '📊', Results: '📝', 'Practice progress': '🌱', 'Local Speaking Coach': '🎙️', 'Speaking report': '🗣️', 'Quest report': '🗺️', 'Review plan': '🌼', Backup: '💾', 'Device check': '🔊', Settings: '⚙️', About: 'ℹ️',
}

/** Parent Hub as one screen (D6): a side nav of sections and a panel with the open one. Changing section never asks the check again. */
export function HubShell(props: { player: Profile | null; section: Section; onSection: (s: Section) => void; onBack: () => void; children: ReactNode }) {
  // The Speaking Coach sections only while its flag is on (p6-local-inference D7): with it off the Hub is as before Phase 6.
  // The Speaking report is one player's (p6-history-parent-hub D3).
  const coach: Section[] = coachEnabled() ? ['Local Speaking Coach'] : []
  const list: Section[] = props.player
    ? ['Overview', 'Results', 'Practice progress', ...coach, ...(coach.length ? ['Speaking report' as const] : []), 'Quest report', 'Review plan', 'Backup', 'Device check', 'Settings', 'About']
    : [...coach, 'Backup', 'Device check', 'Settings', 'About']
  return (
    <div className="parent-shell">
      <nav className="side card" aria-label="Parent Hub">
        <button type="button" className="flat child-home" onClick={props.onBack}>
          <Icon name="back" /> {props.player ? 'Child home' : 'Back'}
        </button>
        {list.map((s) => (
          <button key={s} type="button" aria-current={props.section === s ? 'page' : undefined} onClick={() => props.onSection(s)}>
            <span className="emoji" aria-hidden="true">
              {EMOJI[s]}
            </span>
            <span className="name">{s}</span>
          </button>
        ))}
      </nav>
      <section className="panel card stack" aria-label={props.section}>
        <div className="panel-top">
          <p className="kicker">Parent Hub · {props.section}</p>
          {props.player && <span className="tag who">{props.player.displayName}</span>}
        </div>
        {props.children}
      </section>
    </div>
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

export function Overview(props: { today: Today; recent: AttemptRecord[]; garden: Garden; onOpen: (attemptId: string) => void }) {
  const { primary, open } = props.today
  const g = props.garden
  const next = (s: Step) => `${mainLabel(s)} · ${s.label}`
  return (
    <>
      <Head title="Overview" note="See what to practise next and why." />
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
      {props.recent.length === 0 && (
        <div className="review-empty">
          <span className="emoji-art" aria-hidden="true">🌱</span>
          <p>No finished rounds yet.</p>
        </div>
      )}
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
      <p>{g.seeds + g.flowers + g.stickers.length + g.speaking.length ? `${plural(g.seeds, 'seed')} · ${plural(g.flowers, 'flower')} · ${plural(g.stickers.length + g.speaking.length, 'sticker')}` : 'No seeds yet.'}</p>
    </>
  )
}

const deckName = (itemId: string) => lessons.find((l) => l.cards.some((c) => c.id === itemId))?.title ?? ''
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dueText = (due: number, now: number) => (due <= new Date(now).setHours(23, 59, 59, 999) ? 'Due today' : `Due ${DAY.format(due)}`)

/** Read only (D4): what My review list and Practice progress would ask next. Never writes a review. */
export function ReviewPlan(props: {
  queue: Queue
  records: AttemptRecord[]
  reviews: ReviewRecord[]
  progress: Progress
  now: number
  onOpen: (attemptId: string) => void
  /** Speaking Coach on (p6-history-parent-hub D4): its cards to practise and its "Needs a check" list, apart from the rest. */
  speaking?: ReturnType<typeof speakingReview> | null
}) {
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
    <>
      <Head title="Review plan" note="What My review list and Practice Garden will ask next. Nothing here changes a score." />
      {block('Try again', queue['try-again'].map((r) => row(r.itemId, `${r.itemId} · ${r.reason}`, quest(r), r.source.attemptId)))}
      {block('Memory check', queue['memory-check'].map((r) => row(r.itemId, `${r.itemId} · Due today`, quest(r), r.source.attemptId)))}
      {block('Coming up', coming.map((r) => row(r.itemId, `${r.itemId} · ${dueText(r.due!, now)}`, quest(r), r.source.attemptId)))}
      {block('Finish later', queue['finish-later'].map((r) => row(r.itemId, `${r.itemId} · ${r.reason}`, quest(r), r.source.attemptId)))}
      {block('Cards to practise', practice(props.progress.toPractise))}
      {block('Not checked yet', practice(props.progress.notChecked))}
      {props.speaking && block('Speaking to practise', props.speaking.practise.map((r) => row(r.itemId, `${r.itemId} · ${r.due === undefined || r.due <= now ? 'Due today' : dueText(r.due, now)}`, deckName(r.itemId))))}
      {props.speaking && block('Needs a check', props.speaking.check.map((r) => row(r.itemId, `${r.itemId} · ${r.verdict === 'uncertain' ? 'Needs a check' : 'Parent check'}`, deckName(r.itemId))))}
    </>
  )
}

const CHOICES: { name: string; note: string; key: keyof Settings; options: [Settings[keyof Settings], string][] }[] = [
  { name: 'Text size', note: 'Make labels and questions easier to read.', key: 'text', options: [['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']] },
  { name: 'Motion', note: 'Reduce movement and reward animations.', key: 'motion', options: [['device', 'Follow this device'], ['reduce', 'Reduce motion']] },
  { name: 'Sound effects', note: 'Extra sounds only. Listening tracks and Listen buttons still play.', key: 'effects', options: [[true, 'On'], [false, 'Off']] },
  { name: 'Technical log', note: 'Keep a short list of errors on this device, to help fix problems. No names or answers. Nothing is sent.', key: 'log', options: [[true, 'On'], [false, 'Off']] },
]

export function SettingsScreen(props: { settings: Settings; onChange: (s: Settings) => void }) {
  return (
    <>
      <Head title="Settings" note="These settings are for this browser. They change how the app looks, never a score." />
      {CHOICES.map((c) => (
        <div key={c.key} className="setting">
          <div>
            <h3>{c.name}</h3>
            <p>{c.note}</p>
          </div>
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
    </>
  )
}

export function About() {
  return (
    <>
      <Head title="About" />
      <p>Your child picks their player, then chooses a game or a practice test. There are four games and three practice tests: Mock Test 1, Mock Test 2 and the Science Mini Test.</p>
      <p>Work is saved in this browser on this device. Use the same web address each time.</p>
      <p>Safari may clear saved work if this site is not opened for 7 days. Save a backup file in Backup to keep it safe.</p>
      <p>On iPhone and iPad, the Home Screen app keeps its own data. Use a backup file to move it.</p>
      <p>Choosing a player is not a password. Anyone using this device can open any player.</p>
      <p>Only a name and a buddy picture are kept. Nothing is sent off this device.</p>
    </>
  )
}
