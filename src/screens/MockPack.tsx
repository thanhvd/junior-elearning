// Mock Test 3–7 packs (mt37-pack3 D5, inventory U4–U11, U19): the part panel and the pack results. Three separate parts,
// each with its own rounds; nothing here adds scores across parts. Lazy, like the other screens that are not on every visit.
import type { AttemptRecord } from '../attempts.ts'
import { allTests, oralExams, type Pack } from '../content/index.ts'
import { outcome, totalItems, totalProgress, type Draft } from '../session.ts'
import { Dialog, Icon } from '../ui/index.tsx'
import { tallyText } from './Practice.tsx'
import { when } from './Results.tsx'

type Listed = { record: AttemptRecord; round: number }
type Part = 'english' | 'science' | 'oral'
const PARTS: [Part, string][] = [['english', 'English'], ['science', 'Science'], ['oral', 'Speaking']]

/** One part of a pack: what it is, its round in progress and its latest submitted round (the list is newest first). */
function partOf(p: Pack, part: Part, drafts: Record<string, Draft>, list: Listed[]) {
  const id = p[part]
  const d = drafts[id]
  const last = list.find((x) => x.record.testId === id)?.record
  if (part === 'oral') {
    const o = oralExams.find((x) => x.testId === id)!
    const done = d ? o.cards.filter((c) => outcome(c, d.practice?.log[c.id])).length : 0
    return { id, d, last, about: `${o.cards.length} cards · With a grown-up`, progress: `${done}/${o.cards.length} done` }
  }
  const c = allTests.find((x) => x.testId === id)!
  const n = totalItems(c)
  const left = d?.deadlineAt ? ` · ${Math.max(0, Math.ceil((d.deadlineAt - Date.now()) / 60_000))} min left` : ''
  return { id, d, last, about: `${n} questions · ${c.timeLimitMin ? `${c.timeLimitMin} min or no timer` : 'No timer'}`, progress: `${totalProgress(c, d ?? null)}/${n} answered${left}` }
}

/** U8: the state chip of a part, as Device check's. */
const STATE = { todo: 'Not started', manual: 'In progress', pass: 'Finished' } as const

/** U4–U11: the parts of one pack, each with its state; opening it never starts a clock. */
export function PackPanel(props: {
  pack: Pack
  drafts: Record<string, Draft>
  list: Listed[]
  onPart: (testId: string) => void
  onResults: (attemptId: string) => void
  onOverview: () => void
  onClose: () => void
}) {
  const p = props.pack
  const parts = PARTS.map(([part, name]) => ({ part, name, ...partOf(p, part, props.drafts, props.list) }))
  const finished = parts.filter((x) => x.last).length
  return (
    <Dialog title={`Mock Test ${p.n} · ${p.title}`} onClose={props.onClose}>
      <div className="stack pack-parts">
        {parts.map((x) => {
          const state = x.d ? 'manual' : x.last ? 'pass' : 'todo'
          return (
            <div key={x.part} className="device-row pack-part">
              <div>
                <b>
                  {x.name} · {x.about}
                </b>
                {x.d && <p>{x.progress}</p>}
              </div>
              <span className={`state ${state}`}>{STATE[state]}</span>
              <div className="row wrap">
                <button type="button" className="action" aria-label={`${x.d ? 'Continue' : x.part === 'oral' ? 'Start' : 'Get ready'}: ${x.name}`} onClick={() => props.onPart(x.id)}>
                  {x.d ? 'Continue' : x.part === 'oral' ? 'Start' : 'Get ready'} <Icon name="arr" />
                </button>
                {x.last && (
                  <button type="button" className="ghost" aria-label={`Results: ${x.name}`} onClick={() => props.onResults(x.last!.attemptId)}>
                    Results
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <p role="status">{finished} of 3 parts finished</p>
      {finished > 0 && (
        <button type="button" className="flat start" onClick={props.onOverview}>
          <Icon name="clock" /> See pack results
        </button>
      )}
    </Dialog>
  )
}

/** "Listening 8/10 · Reading & Writing 30/38", or the levels of the Speaking cards. Never a total across parts. */
const partScore = (r: AttemptRecord) =>
  r.cards ? tallyText(r.cards) : Object.entries(r.score.sections ?? {}).map(([name, t]) => `${name} ${t.correct}/${t.total}`).join(' · ')

/** U19: the latest round of each part with its date; each part is its own try. */
export function PackResults(props: { pack: Pack; list: Listed[]; onOpen: (attemptId: string) => void; onOther: (testId: string) => void; onBack: () => void }) {
  const p = props.pack
  return (
    <section className="card stack results-card">
      <h2>
        Mock Test {p.n} · {p.title} · Results
      </h2>
      <div className="stack pack-parts">
        {PARTS.map(([part, name]) => {
          const last = props.list.find((x) => x.record.testId === p[part])?.record
          return (
            <div key={part} className="device-row pack-part">
              <div>
                <b>{name}</b>
                <p>{last ? when(last.submittedAt) : 'Not started'}</p>
                {last && <p>{partScore(last)}</p>}
              </div>
              {last && (
                <div className="row wrap">
                  <button type="button" className="ghost" aria-label={`Open: ${name}`} onClick={() => props.onOpen(last.attemptId)}>
                    Open <Icon name="arr" />
                  </button>
                  <button type="button" className="flat" aria-label={`Other tries: ${name}`} onClick={() => props.onOther(p[part])}>
                    <Icon name="clock" /> Other tries
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p>Each part is a separate try. Scores are not added up.</p>
      <div className="row results-foot">
        <button type="button" className="action push-end" onClick={props.onBack}>
          Back to Mock Test {p.n} <Icon name="arr" />
        </button>
      </div>
    </section>
  )
}
