// My review list (p4-review-queue D7): Try again, Memory check, Finish later; one card at a time, one Check, a new review
// record each time. The quest score never changes.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { stopAudio } from '../audio.ts'
import type { ReviewRecord } from '../evidence.ts'
import { sourceText } from '../progress.ts'
import { questBanks, stageLabel } from '../quest.ts'
import { buildReview, reviewCard, type Queue, type QueueRow, type ReviewCard, type ReviewGroup } from '../review.ts'
import { itemStatus } from '../scoring.ts'
import { applyAction, createDraft, type Action, type Draft, type Level, type OralLog } from '../session.ts'
import { Art, Icon } from '../ui/index.tsx'
import { flowerIcon } from '../ui/art.ts'
import { Game } from './games.tsx'
import { LABEL, Spoken, type StageCoachSlot } from './Practice.tsx'
import { when } from './Results.tsx'

const GROUPS: [ReviewGroup, string][] = [
  ['try-again', 'Try again'],
  ['memory-check', 'Memory check'],
  ['finish-later', 'Finish later'],
]
type Card = Exclude<ReviewCard, { error: string[] }>
const questText = (row: QueueRow) => `Garden Quest ${row.source.quest!.questNo} · ${stageLabel(row.source.quest!.stage)}`

export function ReviewList(props: {
  queue: Queue
  reviews: ReviewRecord[]
  onSave: (r: ReviewRecord) => void
  onResult: (attemptId: string) => void
  onMap: () => void
  onPractice: () => void
  /** Opened from a step of Today's plan: that card opens straight away, and leaving it calls onClose (D3). */
  initial?: { group: ReviewGroup; itemId: string } | null
  onClose?: () => void
  /** The Speaking Coach on for this player (p6-coach-every-card D9): a spoken card as a Coach card, tries under the quest round. */
  coach?: (roundId: string) => (slot: StageCoachSlot) => ReactNode
}) {
  const [open, setOpen] = useState<{ row: QueueRow; card: Card } | null>(() => {
    const row = props.initial && props.queue[props.initial.group].find((r) => r.itemId === props.initial!.itemId)
    const card = row && reviewCard(row.source, row.itemId, questBanks)
    return row && card && !('error' in card) ? { row, card } : null
  })
  const fromToday = useRef(!!open)
  const [notice, setNotice] = useState<string[]>([])
  const cards = new Map<QueueRow, ReviewCard>()
  const cardOf = (row: QueueRow) => cards.get(row) ?? cards.set(row, reviewCard(row.source, row.itemId, questBanks)).get(row)!
  const total = GROUPS.reduce((n, [g]) => n + props.queue[g].length, 0)

  if (open)
    return (
      <ReviewItem
        key={`${open.row.group}:${open.row.itemId}`}
        {...open}
        reviews={props.reviews}
        onSave={props.onSave}
        coach={props.coach?.(open.row.source.attemptId)}
        onResult={() => props.onResult(open.row.source.attemptId)}
        onBack={(lines = []) => (fromToday.current && props.onClose ? props.onClose() : (setNotice(lines), setOpen(null)))}
      />
    )
  return (
    <section className="card stack results-card review-card">
      <div className="between">
        <h2>My review list</h2>
        {total > 0 && (
          <button type="button" className="flat" onClick={props.onMap}>
            <Icon name="home" /> Map
          </button>
        )}
      </div>
      <div className="feedback" role="status">
        {notice.map((line, k) => (
          <p key={k} className={k ? '' : 'feedback-head'}>
            {line}
          </p>
        ))}
      </div>
      {total === 0 ? (
        <>
          <div className="review-empty">
            <Art svg={flowerIcon} />
            <p>Nothing to review yet.</p>
          </div>
          <div className="row wrap">
            <button type="button" className="action" onClick={props.onMap}>
              <Icon name="home" /> Map
            </button>
            <button type="button" className="flat" onClick={props.onPractice}>
              Quick practice
            </button>
          </div>
        </>
      ) : (
        <>
          <p>Fix a mistake to grow a flower. Your quest score stays the same.</p>
          {GROUPS.map(([g, title]) => (
            <section key={g} className="stack" aria-label={title}>
              <h3>
                {title} · {props.queue[g].length}
              </h3>
              {props.queue[g].length === 0 && <p>Nothing here right now.</p>}
              <ul className="review-rows">
                {props.queue[g].map((row) => {
                  const card = cardOf(row)
                  const ok = !('error' in card)
                  return (
                    <li key={row.itemId} className="review-row">
                      <button type="button" className="person round" disabled={!ok} onClick={() => ok && (setNotice([]), setOpen({ row, card }))}>
                        <span>
                          <b>{ok ? card.title : 'This card has changed.'}</b>
                          <small className="block">
                            {ok && `${sourceText(card.source)} · `}
                            {questText(row)} · {row.reason}
                          </small>
                        </span>
                        <Icon name="arr" />
                      </button>
                      <button type="button" className="ghost" onClick={() => props.onResult(row.source.attemptId)}>
                        See the quest result
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </>
      )}
    </section>
  )
}

/** One item, as in its quest, checked once; or one card, rated by a parent. */
function ReviewItem(props: {
  row: QueueRow
  card: Card
  reviews: ReviewRecord[]
  onSave: (r: ReviewRecord) => void
  onResult: () => void
  onBack: (notice?: string[]) => void
  coach?: (slot: StageCoachSlot) => ReactNode
}) {
  const { row, card } = props
  /** Coach first, then the grown-up's rating (A4); "Speak with Little Explorer" goes back to the Coach. */
  // A spoken card of stage 7 only: a Try It Out task (stage 6) is hands-on, rated as before.
  const coach = card.kind === 'card' && row.source.quest?.stage === 7 ? props.coach : undefined
  const [coachMode, setCoachMode] = useState(!!coach)
  const [draft, setDraft] = useState<Draft | null>(() => (card.kind === 'item' ? createDraft(row.source.profileId, card.content, Date.now()) : null))
  const [log, setLog] = useState<OralLog>({})
  const [done, setDone] = useState<ReviewRecord | null>(null)
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => stopAudio, [])
  // The card heading on opening and back from the Coach card (its Next → went away); the Coach card focuses its own question.
  useEffect(() => void head.current?.focus(), [coachMode])
  useEffect(() => void (done && head.current?.focus()), [done])

  function save(input: Draft | Exclude<Level, 'skipped'>) {
    const r = buildReview(row, card, input, props.reviews, Date.now())
    props.onSave(r)
    return r
  }
  const flower = (r: ReviewRecord) => (r.rewardId ? ['You grew a flower!'] : [])
  const next = (r: ReviewRecord) => (r.nextDue !== undefined ? [`Next check · ${when(r.nextDue)}`] : [])

  let body
  let check = null
  let feedback: string[] = []
  if (card.kind === 'item') {
    const g = card.content.groups[0]
    const act = (a: Action) => (!done || a.type === 'audio') && setDraft((d) => applyAction(d!, a, card.content))
    // Map games show every spot: say which one is checked. A match item is a name (never the answer); a colour target is not named, as its label gives the answer away.
    const at = g.type === 'match' || g.type === 'colour' || g.type === 'label' ? row.source.groups.flatMap((x) => x.rows).find((x) => x.id === row.itemId)?.label : undefined
    const label = at && g.type === 'match' ? `${at} · ${card.item.ref}` : at
    if (done) feedback = [done.outcome === 'independent' ? 'Well done!' : `Answer · ${done.key}`, ...flower(done), 'Your quest score has not changed.', ...next(done)]
    else
      check = (
        <button type="button" className="action" disabled={itemStatus(g, card.item, draft!.answers[g.id]) === 'blank'} onClick={() => setDone(save(draft!))}>
          Check <Icon name="check" />
        </button>
      )
    body = (
      <>
        <p className="instruction">{g.instruction}</p>
        {'example' in g && typeof g.example === 'string' && <p className="example">Example · {g.example}</p>}
        {label && <p className="prompt">{label}</p>}
        <Game g={g} draft={draft!} act={act} locked={!!done} />
      </>
    )
  } else if (coach && coachMode)
    return (
      <>
        {coach({
          items: [{ id: card.card.id, title: card.title, card: card.card }],
          index: 0,
          onResult: () => setCoachMode(false),
          onSkip: () => props.onBack(),
          onExit: () => props.onBack(),
          onChoose: () => {},
        })}
      </>
    )
  else
    body = (
      <Spoken
        card={card.card}
        log={log}
        n={1}
        rater="parent"
        fixed
        onRated={() => {}}
        act={(a) => {
          if (a.type === 'example') setLog({ ...log, example: true })
          if (a.type !== 'rate') return
          const r = save(a.level)
          props.onBack([`Saved · ${LABEL[a.level]}`, ...flower(r), ...next(r)])
        }}
      />
    )

  return (
    <section className="card stack">
      <div className="between">
        <p className="kicker">
          My review list · {questText(row)} · {row.reason}
        </p>
        <button type="button" className="ghost" onClick={() => props.onBack()}>
          <Icon name="back" /> My list
        </button>
      </div>
      <h2 ref={head} tabIndex={-1} className="card-head">
        {card.title}
      </h2>
      {coach && (
        <div className="p6 row speak-mode">
          <button type="button" className="secondary" onClick={() => setCoachMode(true)}>
            Speak with Little Explorer
          </button>
        </div>
      )}
      {body}
      <div className="feedback" aria-live="polite">
        {feedback.map((line, k) => (
          <p key={k} className={k ? '' : 'feedback-head'}>
            {line}
          </p>
        ))}
      </div>
      <div className="between">
        <button type="button" className="ghost" onClick={props.onResult}>
          See the quest result
        </button>
        {check ??
          (done && (
            <button type="button" className="action" onClick={() => props.onBack()}>
              Back to my list <Icon name="arr" />
            </button>
          ))}
      </div>
    </section>
  )
}
