// Discovery Garden (spec attempt-session "Màn Garden", PHASE-1 home): the four games, opened from Learn.
import { discoveryGarden } from '../content/index.ts'
import type { Profile } from '../profiles.ts'
import { progress, totalItems, totalProgress, type Draft } from '../session.ts'
import { Art, Avatar, Icon, ProgressBar } from '../ui/index.tsx'
import { gameArt } from '../ui/art.ts'

const tints = ['#e5f3ff', '#fff0d7', '#f0eaff', '#e5f8e9']
export const questLabel = (q: { complete: boolean } | null) => (!q ? 'Start quest' : q.complete ? 'New quest' : 'Continue quest')
export const subjectName = (s: string) => (s === 'science' ? 'Science' : 'English')

export function Garden(props: {
  player: Profile
  drafts: Record<string, Draft>
  onOpen: (testId: string, stageId?: string) => void
  onReview: () => void
  onHistory: () => void
  /** Back to Practice Garden, where Discovery Garden opens from. */
  onHome: () => void
}) {
  const { player, drafts } = props
  const content = discoveryGarden
  const draft = drafts[content.testId] ?? null
  const done = totalProgress(content, draft)
  const all = done === totalItems(content)
  return (
    <section className="card home-card">
      <div className="title">
        <Avatar id={player.avatarId} />
        <div style={{ minWidth: 0 }}>
          <h2>Hi, {player.displayName}!</h2>
          <p>Try all four games!</p>
        </div>
        <div className="row wrap push-end">
          <button type="button" className="flat" onClick={props.onHistory}>
            <Icon name="clock" /> My results
          </button>
          <button type="button" className="ghost" onClick={props.onHome}>
            <Icon name="home" /> Home
          </button>
        </div>
      </div>
      <div className="banner">
        <ProgressBar label="My progress" done={done} total={totalItems(content)} />
        <button type="button" className="action" onClick={() => (draft && all ? props.onReview() : props.onOpen(content.testId))}>
          {draft && all ? 'Review my answers' : draft ? 'Continue' : 'Start'} <Icon name="arr" />
        </button>
      </div>
      <div className="grid cols">
        {content.groups.map((g, i) => {
          const n = draft ? progress(g, draft.answers[g.id]) : 0
          return (
            <button key={g.id} type="button" className="lesson" style={{ ['--tint' as string]: tints[i] }} onClick={() => props.onOpen(content.testId, g.id)}>
              <Art svg={gameArt[i]} />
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
        <button type="button" className="ghost review-more" onClick={props.onReview}>
          Review my answers <Icon name="arr" />
        </button>
      )}
    </section>
  )
}
