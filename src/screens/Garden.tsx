import type { ReactNode } from 'react'
import { tests } from '../content/index.ts'
import type { Profile } from '../profiles.ts'
import { progress, totalItems, totalProgress, type Draft } from '../session.ts'
import { Avatar, Icon, ProgressBar } from '../ui/index.tsx'

const tints = ['#e5f3ff', '#fff0d7', '#f0eaff', '#e5f8e9']
export const questLabel = (q: { complete: boolean } | null) => (!q ? 'Start quest' : q.complete ? 'New quest' : 'Continue quest')
export const subjectName = (s: string) => (s === 'science' ? 'Science' : 'English')

export function Garden(props: {
  /** The Today block (p5-today-parent-hub D1), always first. */
  today: ReactNode
  player: Profile
  drafts: Record<string, Draft>
  onOpen: (testId: string, stageId?: string) => void
  onReview: () => void
  onHistory: () => void
  onPractice: () => void
  /** Opens the practice round touched last; null when there is none. */
  onContinuePractice: (() => void) | null
  /** The open (or last) Garden Quest; null before the first one. */
  quest: { finished: number; complete: boolean } | null
  onQuest: () => void
  onMyGarden: () => void
}) {
  const q = props.quest
  const { player, drafts } = props
  const [content, ...practice] = tests
  const draft = drafts[content.testId] ?? null
  const done = totalProgress(content, draft)
  const all = done === totalItems(content)
  return (
    <section className="card stack">
      {props.today}
      <div className="title">
        <Avatar id={player.avatarId} />
        <div style={{ minWidth: 0 }}>
          <h2>Hi, {player.displayName}!</h2>
          <p>Try all four games!</p>
        </div>
        <button type="button" className="flat push-end" onClick={props.onHistory}>
          <Icon name="clock" /> My results
        </button>
      </div>
      <div className="banner">
        <ProgressBar label="My progress" done={done} total={totalItems(content)} />
        <button type="button" className="action" onClick={() => (draft && all ? props.onReview() : props.onOpen(content.testId))}>
          {draft && all ? 'Review my answers' : draft ? 'Continue' : 'Start'} <Icon name="arr" />
        </button>
      </div>
      <div className="grid">
        {content.groups.map((g, i) => {
          const n = draft ? progress(g, draft.answers[g.id]) : 0
          return (
            <button key={g.id} type="button" className="lesson" style={{ ['--tint' as string]: tints[i] }} onClick={() => props.onOpen(content.testId, g.id)}>
              <div>
                <span className="kicker">Game {i + 1}</span>
                <b>{g.title}</b>
                <small>
                  {subjectName(g.subject)} · {n}/{g.items.length} done
                </small>
              </div>
              <Icon name={n === g.items.length ? 'check' : 'arr'} />
            </button>
          )
        })}
      </div>
      {draft && !all && (
        <button type="button" className="ghost" onClick={props.onReview}>
          Review my answers <Icon name="arr" />
        </button>
      )}
      <h3>Garden Quest</h3>
      <div className="banner">
        <p>{q && !q.complete ? `${q.finished} of 7 stages finished` : 'Seven stages. Play them in any order.'}</p>
        <div className="row wrap">
          <button type="button" className="flat" onClick={props.onMyGarden}>
            <Icon name="leaf" /> My garden
          </button>
          <button type="button" className="action" onClick={props.onQuest}>
            {questLabel(q)} <Icon name="arr" />
          </button>
        </div>
      </div>
      <h3>Practice Garden</h3>
      <div className="banner">
        <p>Practise words, sentences and science, one card at a time.</p>
        <div className="row wrap">
          {props.onContinuePractice && (
            <button type="button" className="action" onClick={props.onContinuePractice}>
              Continue <Icon name="arr" />
            </button>
          )}
          <button type="button" className={props.onContinuePractice ? 'flat' : 'action'} onClick={props.onPractice}>
            Quick practice <Icon name="arr" />
          </button>
        </div>
      </div>
      <h3>Practice tests</h3>
      <div className="grid">
        {practice.map((c, i) => {
          const d = drafts[c.testId]
          const total = totalItems(c)
          return (
            <button key={c.testId} type="button" className="lesson" style={{ ['--tint' as string]: tints[i] }} onClick={() => props.onOpen(c.testId)}>
              <div>
                <span className="kicker">{subjectName(c.groups[0].subject)}</span>
                <b>{c.title}</b>
                <small>
                  {d
                    ? `${totalProgress(c, d)}/${total} answered${d.deadlineAt ? ` · ${Math.max(0, Math.ceil((d.deadlineAt - Date.now()) / 60_000))} min left` : ''}`
                    : `${total} questions · ${c.timeLimitMin ? `${c.timeLimitMin} min or no timer` : 'No timer'}`}
                </small>
              </div>
              {d ? <span className="go">Continue</span> : <Icon name="arr" />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
