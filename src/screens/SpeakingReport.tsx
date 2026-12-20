// Parent Hub · Speaking report (p6-history-parent-hub D3, inventory R01–R16, S19–S21): docs/PHASE-6.html's "For parents"
// screen inside the Hub panel, with the real-mode words (L12, L13) and the additions of the spec under the summary line
// (filters, every §7.3 measure, model and rubric per row). A level is a new review record (D1): the round, its tries and
// the AI's verdict never change. Loaded only when a grown-up opens it.
import { useReducer, useState } from 'react'
import { listAttempts } from '../attempts.ts'
import { lessons } from '../content/practice.ts'
import { newId, type Profile } from '../profiles.ts'
import { reviewKey } from '../review.ts'
import type { Store } from '../storage.ts'
import { policy } from '../speaking/flag.ts'
import {
  cardRows,
  KINDS,
  LEVELS,
  measureRows,
  RANGES,
  selectSpeakingMetrics,
  STATUS_NAMES,
  type Filter,
  type Kind,
  type Row,
} from '../speaking/reports/speakingMetrics.ts'
import { storeAdapter, type Level, type ParentMark } from '../speaking/speakingAdapter.ts'
import { Metrics } from './CoachSummary.tsx'

const deckOf = new Map(lessons.flatMap((l) => l.cards.map((c) => [c.id, l.id] as const)))
const deckTitle = new Map(lessons.map((l) => [l.id, l.title]))
const LEVEL_NAME = Object.fromEntries(LEVELS) as Record<Level, string>

export function SpeakingReport(props: { store: Store; player: Profile; onSettings: () => void }) {
  const { store, player } = props
  const pid = player.profileId
  const a = storeAdapter(store)
  const [filter, setFilter] = useState<Filter>({
    days: 7,
    deck: 'all',
    kind: 'all',
  })
  const [msg, setMsg] = useState('')
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  // "All speaking measures" is open on a wide screen, folded on a narrow one (design, Risks).
  const [wide] = useState(() => typeof matchMedia === 'undefined' || matchMedia('(min-width: 851px)').matches)

  const records = listAttempts(store, pid).map((x) => x.record)
  const all = cardRows(
    a.rounds(pid),
    a.drafts(pid),
    records.filter((r) => r.mode === 'quest'),
  )
  const attempts = a.attempts(pid)
  const marks = a.marks(pid)
  const report = selectSpeakingMetrics({
    rows: all,
    attempts,
    marks,
    practice: records,
    filter,
    now: Date.now(),
    deckOf: (id) => deckOf.get(id),
    remembered: policy.rememberedPolicy === true,
  })
  const decks = [...new Set(all.map((r) => deckOf.get(r.id.split('+')[0])).filter((d): d is string => !!d))]
  const markOf = (r: Row) => marks.filter((m) => m.attemptId === r.roundId && m.itemId === r.id).at(-1)
  const versionOf = (r: Row) => attempts.filter((t) => r.result.attemptIds.includes(t.attemptId)).at(-1)

  function mark(r: Row, level: Level) {
    const m: ParentMark = {
      schemaVersion: 1,
      kind: 'speaking-parent',
      reviewId: newId(),
      profileId: pid,
      attemptId: r.roundId,
      itemId: r.id,
      level,
      outcome: level === 'own' ? 'independent' : 'help',
      aiVerdict: r.result.verdict,
      at: Date.now(),
    }
    store.write(reviewKey(pid, m.reviewId), m) // 'failed' keeps it in this page, with the can't-save notice
    rerender()
  }
  function clear() {
    a.clearText(pid)
    setMsg('Saved speaking text cleared.')
  }
  const set = (p: Partial<Filter>) => setFilter({ ...filter, ...p })

  return (
    <div className="p6 coach-report stack">
      <div className="between">
        <div>
          <span className="tag">For parents</span>
          <h1 style={{ marginTop: 9 }}>Speaking report</h1>
          <p>
            {player.displayName} · {RANGES.find(([d]) => d === filter.days)![1]}
          </p>
        </div>
        <button type="button" className="secondary" onClick={props.onSettings}>
          Speaking settings
        </button>
      </div>
      <Metrics results={report.results} />
      {/* The additions of D3 once there is something to filter: with no card yet the screen is the prototype's empty state (S19) */}
      {all.length > 0 && (
        <>
          <div className="row report-filters">
            <select aria-label="Dates" value={filter.days} onChange={(e) => set({ days: Number(e.target.value) })}>
              {RANGES.map(([d, name]) => (
                <option key={d} value={d}>
                  {name}
                </option>
              ))}
            </select>
            <select aria-label="Deck" value={filter.deck} onChange={(e) => set({ deck: e.target.value })}>
              <option value="all">All decks</option>
              {decks.map((d) => (
                <option key={d} value={d}>
                  {d} · {deckTitle.get(d)}
                </option>
              ))}
            </select>
            <select aria-label="Results" value={filter.kind} onChange={(e) => set({ kind: e.target.value as Kind })}>
              {KINDS.map(([k, name]) => (
                <option key={k} value={k}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <details className="subtle measures" open={wide}>
            <summary>All speaking measures</summary>
            <div className="table">
              {measureRows(report.measures).map(([name, value]) => (
                <div key={name} className="entry">
                  <span>{name}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      <div className="table">
        <h3>Card results</h3>
        {report.rows.length ? (
          report.rows.map((r) => {
            const m = markOf(r)
            const t = versionOf(r)
            const v = r.result.verdict
            return (
              <article key={r.id} className="entry">
                <div>
                  <b>
                    {r.title} · {r.id}
                  </b>
                  <p className="small">
                    {r.result.mode === 'parent' ? 'Speaking together: ' : 'AI: '}
                    {STATUS_NAMES[v]}
                    {r.result.scope === 'language-only' ? ' · Language only' : ''}
                    {r.result.hintBeforeAttempt ? ' · Example opened before success' : ''}
                  </p>
                  <p className="small">Parent: {m ? LEVEL_NAME[m.level] : 'Not assessed'}</p>
                  {t && (
                    <p className="small">
                      Model {t.model?.id ?? 'not used'} · Rubric {t.rubricVersion || 'none'}
                    </p>
                  )}
                </div>
                <div className="row">
                  <span className={`badge ${v}`}>{STATUS_NAMES[v]}</span>
                  {!r.result.skipped &&
                    LEVELS.map(([level, name]) => (
                      <button key={level} type="button" className="plain small" aria-pressed={m?.level === level} onClick={() => mark(r, level)}>
                        {name}
                      </button>
                    ))}
                </div>
              </article>
            )
          })
        ) : (
          <div className="subtle">No cards yet. Complete a round to see the report.</div>
        )}
      </div>
      <div className="subtle">
        <h3>Privacy</h3>
        <p className="small">Your voice is processed on this device. Recordings are not saved. Results are kept separately for each player.</p>
      </div>
      <button type="button" className="secondary" onClick={clear}>
        Clear saved speaking text
      </button>
      {msg && (
        <p className="small" role="status">
          {msg}
        </p>
      )}
    </div>
  )
}
