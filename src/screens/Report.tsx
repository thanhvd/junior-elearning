// Report for grown-ups (p4-garden-report D3): one block per stage, the latest four quests, and Tried / Mastered / To review.
// Every row opens the stage result it comes from. Never a percentage.
import type { QuestReport, ReportRow, StageReport } from '../report.ts'
import { Art, Icon } from '../ui/index.tsx'
import { stageIcons } from '../ui/art.ts'
import { when } from './Results.tsx'

const TYPE_NAME: Record<string, string> = {
  match: 'Match', colour: 'Colour', choice: 'Choose', spell: 'Make the word', write: 'Write', label: 'Label', rated: 'Rated cards',
}

function rowText(s: StageReport, r: ReportRow): string {
  if (r.score) return `${r.score.correct}/${r.score.total}`
  const rest = `${r.notAssessed} Not assessed · ${r.skipped} Skipped`
  return r.ownRatio ? `On my own ${r.ownRatio.own}/${r.ownRatio.rated} rated · ${rest}` : `${s.label} · Not assessed · ${rest}`
}

export function Report(props: { report: QuestReport; onRow: (attemptId: string) => void; onHub?: () => void }) {
  const { report } = props
  const sum = (k: 'tried' | 'mastered' | 'toReview') => report.stages.reduce((n, s) => n + s[k], 0)
  return (
    <section className={(props.onHub ? 'card results-card ' : '') + 'stack report-card'}>
      <div className="between">
        <div>
          {props.onHub && <p className="kicker">For grown-ups</p>}
          <h2>Report</h2>
        </div>
        {props.onHub && (
          <button type="button" className="flat" onClick={props.onHub}>
            <Icon name="back" /> Parent Hub
          </button>
        )}
      </div>
      {report.empty ? (
        <p>No quest results yet.</p>
      ) : (
        <>
          <ul className="stat-boxes" aria-label="All stages">
            <li>
              <b>{sum('tried')}</b> Tried
            </li>
            <li className="stat-good">
              <b>{sum('mastered')}</b> Mastered
            </li>
            <li className="stat-review">
              <b>{sum('toReview')}</b> To review
            </li>
          </ul>
          <ul className="progress-list">
            <li>
              Game types tried: {report.types.length} of 7
              {report.types.length > 0 && <small> ({report.types.map((t) => TYPE_NAME[t]).join(', ')})</small>}
            </li>
            <li>
              Items asked: {report.asked} of {report.pool}
            </li>
          </ul>
          <h3>Stage history</h3>
          <div className="stage-history">
            {report.stages.map((s) => (
              <section key={s.stage} className="stage-block" aria-label={s.label}>
                <div className="stage-line">
                  <Art svg={stageIcons[s.stage - 1]} />
                  <h4>{s.label}</h4>
                  <p className="report-counts">
                    <span>Tried {s.tried}</span> · <span>Mastered {s.mastered}</span> · <span>To review {s.toReview}</span>
                  </p>
                </div>
                {s.rows.length === 0 ? (
                  <p className="not-yet">Not finished yet</p>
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
