// Practice Tests (spec app-shell "Màn Practice tests", PHASE-2 home): the three fixed tests, each with its cover, then the
// "New mock tests" packs (mt37-pack3 U1–U3): one card per shown pack (released, or a draft on the dev server), never its parts as separate cards.
import { shownPacks, tests } from '../content/index.ts'
import type { Profile } from '../profiles.ts'
import { totalItems, totalProgress, type Draft } from '../session.ts'
import { Art, Avatar, Icon } from '../ui/index.tsx'
import { gameArt } from '../ui/art.ts'
import { subjectName } from './Garden.tsx'

/** Covers as in the prototype (design D11): two scene pictures of the tests, the flower pot for Science. Decorative. */
const COVERS: Record<string, string> = { 'mock-test-1': '/content/mock-test-1/beach.jpg', 'mock-test-2': '/content/mock-test-2/farm.jpg' }

export function Tests(props: {
  player: Profile
  drafts: Record<string, Draft>
  /** testIds with at least one submitted round. */
  submitted: Set<string>
  onOpen: (testId: string) => void
  onPack: (pack: string) => void
  onHistory: () => void
  onHome: () => void
}) {
  return (
    <section className="card home-card shelf">
      <div className="title">
        <Avatar id={props.player.avatarId} />
        <div style={{ minWidth: 0 }}>
          <div className="kicker">Grade 1 · Term 1</div>
          <h2>Pick a test, {props.player.displayName}!</h2>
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
      <div className="testgrid">
        {tests.slice(1).map((c) => {
          const d = props.drafts[c.testId]
          const total = totalItems(c)
          return (
            <button key={c.testId} type="button" className="testbook" onClick={() => props.onOpen(c.testId)}>
              <div className="cover">{COVERS[c.testId] ? <img src={COVERS[c.testId]} alt="" /> : <Art svg={gameArt[3]} />}</div>
              <div className="body">
                <span className="kicker">{subjectName(c.groups[0].subject)}</span>
                <b>{c.title}</b>
                <small>
                  {d
                    ? `${totalProgress(c, d)}/${total} answered${d.deadlineAt ? ` · ${Math.max(0, Math.ceil((d.deadlineAt - Date.now()) / 60_000))} min left` : ''}`
                    : `${total} questions · ${c.timeLimitMin ? `${c.timeLimitMin} min or no timer` : 'No timer'}`}
                </small>
                <span className="between">
                  {d ? 'Continue' : 'Get ready'} <Icon name="arr" />
                </span>
              </div>
            </button>
          )
        })}
      </div>
      {shownPacks.length > 0 && (
        <section className="shelf pack-shelf" aria-labelledby="new-mock-tests">
          <div className="kicker">Term 1 · More practice</div>
          <h3 id="new-mock-tests">New mock tests</h3>
          <div className="testgrid">
            {shownPacks.map((p) => (
              <button key={p.pack} type="button" className="testbook" data-pack={p.pack} onClick={() => props.onPack(p.pack)}>
                <div className="cover">
                  <Art svg={gameArt[p.art]} />
                </div>
                <div className="body">
                  <span className="kicker">English · Science · Speaking</span>
                  <b>
                    Mock Test {p.n} · {p.title}
                  </b>
                  <small>{[p.english, p.science, p.oral].filter((id) => props.submitted.has(id)).length} of 3 parts finished</small>
                  <span className="between">
                    Choose a part <Icon name="arr" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </section>
  )
}
