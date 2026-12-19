// Report for grown-ups (p4-garden-report D3): one block per stage, the latest four quests, and Tried / Mastered / To review.
// Every row opens the stage result it comes from. Never a percentage.
import type { QuestReport, ReportRow, StageReport } from '../report.ts'
import { Icon } from '../ui/index.tsx'
import { when } from './Results.tsx'

const TYPE_NAME: Record<string, string> = {
  match: 'Match', colour: 'Colour', choice: 'Choose', spell: 'Make the word', write: 'Write', label: 'Label', rated: 'Rated cards',
}

function rowText(s: StageReport, r: ReportRow): string {
  if (r.score) return `${r.score.correct}/${r.score.total}`
  const rest = `${r.notAssessed} Not assessed · ${r.skipped} Skipped`
  return r.ownRatio ? `On my own ${r.ownRatio.own}/${r.ownRatio.rated} rated · ${rest}` : `${s.label} · Not assessed · ${rest}`
}

export function Report(props: { report: QuestReport; onRow: (attemptId: string) => void; onMap: () => void }) {
  const { report } = props
  return (
    <section className="card stack">
      <div className="between">
        <div>
          <p className="kicker">For grown-ups</p>
          <h2>Report</h2>
        </div>
        <button type="button" className="ghost" onClick={props.onMap}>
          <Icon name="home" /> Map
        </button>
      </div>
      {report.empty ? (
        <>
          <p>No quest results yet.</p>
          <button type="button" className="action start" onClick={props.onMap}>
            Open the map <Icon name="arr" />
          </button>
        </>
      ) : (
        <>
          <ul className="progress-list">
            <li>
              Game types tried: {report.types.length} of 7
              {report.types.length > 0 && <small> ({report.types.map((t) => TYPE_NAME[t]).join(', ')})</small>}
            </li>
            <li>
              Items asked: {report.asked} of {report.pool}
            </li>
          </ul>
          <div className="grid">
            {report.stages.map((s) => (
              <section key={s.stage} className="progress-area stack" aria-label={s.label}>
                <h3>{s.label}</h3>
                <p className="report-counts">
                  <span>Tried {s.tried}</span> · <span>Mastered {s.mastered}</span> · <span>To review {s.toReview}</span>
                </p>
                {s.rows.length === 0 ? (
                  <p>Not finished yet</p>
                ) : (
                  s.rows.map((r) => (
                    <button key={r.attemptId} type="button" className="person report-row" onClick={() => props.onRow(r.attemptId)}>
                      <span>
                        <b>
                          Quest {r.questNo} · {rowText(s, r)}
                        </b>
                        <small>
                          {when(r.submittedAt)}
                          {r.review && ' · Review · same questions'}
                        </small>
                      </span>
                      <Icon name="arr" />
                    </button>
                  ))
                )}
              </section>
            ))}
          </div>
          <p>Counts come from finished stages and My review list. Mastered means right on their own two times in a row.</p>
        </>
      )}
    </section>
  )
}
