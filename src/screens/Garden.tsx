import type { Content } from '../content/types.ts'
import type { Profile } from '../profiles.ts'
import { progress, totalItems, totalProgress, type Draft } from '../session.ts'
import { Avatar, Icon, ProgressBar } from '../ui/index.tsx'

const tints = ['#e5f3ff', '#fff0d7', '#f0eaff', '#e5f8e9']
export const subjectName = (s: string) => (s === 'science' ? 'Science' : 'English')

export function Garden(props: { player: Profile; content: Content; draft: Draft | null; onOpen: (stageId?: string) => void }) {
  const { player, content, draft } = props
  return (
    <section className="card stack">
      <div className="title">
        <Avatar id={player.avatarId} />
        <div style={{ minWidth: 0 }}>
          <h2>Hi, {player.displayName}!</h2>
          <p>Try all four games!</p>
        </div>
      </div>
      <div className="banner">
        <ProgressBar label="My progress" done={totalProgress(content, draft)} total={totalItems(content)} />
        <button type="button" className="action" onClick={() => props.onOpen()}>
          {draft ? 'Continue' : 'Start'} <Icon name="arr" />
        </button>
      </div>
      <div className="grid">
        {content.groups.map((g, i) => {
          const done = draft ? progress(g, draft.answers[g.id]) : 0
          return (
            <button key={g.id} type="button" className="lesson" style={{ ['--tint' as string]: tints[i] }} onClick={() => props.onOpen(g.id)}>
              <div>
                <span className="kicker">Game {i + 1}</span>
                <b>{g.title}</b>
                <small>
                  {subjectName(g.subject)} · {done}/{g.items.length} done
                </small>
              </div>
              <Icon name={done === g.items.length ? 'check' : 'arr'} />
            </button>
          )
        })}
      </div>
    </section>
  )
}
