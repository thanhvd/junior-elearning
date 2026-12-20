// Home (spec app-shell "Màn Home", PHASE-5 home): the Today card first, the My garden card, then three activities that
// open the area screens. Opening an activity never makes a draft or a quest.
import type { ReactNode } from 'react'
import type { Profile } from '../profiles.ts'
import type { Garden } from '../rewards.ts'
import { Icon } from '../ui/index.tsx'

const ACTIVITIES = [
  ['📚', 'Learn', 'Speaking, English and Science lessons'],
  ['🗺️', 'Garden Quest', 'A seven-stage mixed challenge'],
  ['📝', 'Practice Tests', 'Two English tests and one Science test'],
] as const

export function Home(props: {
  player: Profile
  /** The Today block (Today.tsx). */
  today: ReactNode
  garden: Garden
  onMyGarden: () => void
  onLearn: () => void
  onQuest: () => void
  onTests: () => void
}) {
  const { seeds, flowers, stickers: questStickers, speaking } = props.garden
  const stickers = [...questStickers, ...speaking]
  const counts = [
    [seeds, 'Seeds'],
    [flowers, 'Flowers'],
    [stickers.length, 'Stickers'],
  ] as const
  const open = [props.onLearn, props.onQuest, props.onTests]
  return (
    <>
      <div className="home-top">
        <section className="card today" aria-label="Today">
          <div>
            <div className="kicker">Today</div>
            <h1>Hello, {props.player.displayName}!</h1>
            <p>Pick a short activity and start your garden.</p>
          </div>
          {props.today}
        </section>
        <section className="card garden-card" aria-label="My garden">
          <div>
            <div className="kicker">My garden</div>
            <h3>{counts.every(([n]) => !n) ? 'Ready to grow' : 'Keep growing!'}</h3>
          </div>
          <div className="garden-art" aria-hidden="true">
            <span>🌱</span>
            <span>🌻</span>
            <span>🌷</span>
          </div>
          <div className="stats">
            {counts.map(([n, label]) => (
              <div key={label}>
                <b>{n}</b>
                <small>{label}</small>
              </div>
            ))}
          </div>
          <button type="button" className="outline" onClick={props.onMyGarden}>
            <Icon name="leaf" /> See my garden
          </button>
        </section>
      </div>
      <section className="quick" aria-labelledby="quick-head">
        <div className="quick-head">
          <div className="kicker">Choose an activity</div>
          <h2 id="quick-head">What shall we do?</h2>
        </div>
        <div className="grid three">
          {ACTIVITIES.map(([emoji, name, line], i) => (
            <button key={name} type="button" className="activity" onClick={open[i]}>
              <span aria-hidden="true">{emoji}</span>
              <div>
                <h3>{name}</h3>
                <small>{line}</small>
              </div>
              <span className="go" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
