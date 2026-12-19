// Garden Quest map (p4-quest-play D7): seven stops in order, the way back in, and the quest so far. Never a score out of 90.
import type { Content, QuestRound } from '../content/types.ts'
import { questStage, type QuestDraft, type QuestStatus } from '../quest.ts'
import { outcome, totalItems, totalProgress } from '../session.ts'
import { Icon } from '../ui/index.tsx'

export const CANT_OPEN = 'This stage can’t open right now.'

/** "Not started", "4/30 answered", "2/9 done", "Finished" or the can't-open line. */
export function stopText(quest: QuestDraft, s: QuestStatus['stages'][number]): string {
  if (s.record) return 'Finished'
  const c = questStage(quest, s.stage)
  if ('error' in c) return CANT_OPEN
  if (!s.draft) return 'Not started'
  if ('cards' in c) {
    const r = c as QuestRound
    return `${r.cards.filter((x) => outcome(x, s.draft!.practice?.log[x.id])).length}/${r.cards.length} done`
  }
  return `${totalProgress(c as Content, s.draft)}/${totalItems(c as Content)} answered`
}

export function QuestMap(props: {
  quest: QuestDraft | null
  status: QuestStatus | null
  /** The generator could not make a quest: the slot or check that failed, for a grown-up. */
  error: string | null
  /** The open quest no longer passes its checks: offer a new one instead of leaving the family stuck. */
  broken: boolean
  onStart: () => void
  onStage: (stage: number) => void
  onHistory: () => void
  onHome: () => void
  onReview: () => void
  onGarden: () => void
  onReport: () => void
  /** attemptIds of stage records that gave a seed (rewards.ts). */
  seeded: Set<string>
}) {
  const { quest, status: st } = props
  const next = st?.next !== undefined ? st.stages[st.next - 1] : undefined
  const canStart = !quest || st!.complete || props.broken
  const noSeed = st ? st.stages.filter((s) => s.record && !props.seeded.has(s.record.attemptId)).map((s) => s.label) : []
  return (
    <section className="card stack">
      <div className="between">
        <div>
          <p className="kicker">{quest ? `Garden Quest ${quest.snapshot.questNo}` : 'Garden Quest'}</p>
          <h2>{st?.complete ? 'Quest complete!' : 'Garden Quest'}</h2>
        </div>
        <div className="row wrap">
          <button type="button" onClick={props.onReview}>
            <Icon name="undo" /> My review list
          </button>
          <button type="button" onClick={props.onHistory}>
            <Icon name="clock" /> My results
          </button>
          <button type="button" onClick={props.onGarden}>
            <Icon name="leaf" /> My garden
          </button>
          <button type="button" onClick={props.onReport}>
            <Icon name="chart" /> Report
          </button>
          <button type="button" className="ghost" onClick={props.onHome}>
            <Icon name="home" /> Garden
          </button>
        </div>
      </div>
      {props.error && (
        <p className="error" role="alert">
          We couldn’t make a new quest. Please ask a grown-up. <small>({props.error})</small>
        </p>
      )}
      {quest && st?.complete && (
        <p className={noSeed.length ? '' : 'sticker'}>
          {noSeed.length ? (
            `A sticker needs a seed in every stage. No seed this time: ${noSeed.join(', ')}.`
          ) : (
            <>
              <Icon name="star" /> Sticker · Quest {quest.snapshot.questNo}
            </>
          )}
        </p>
      )}
      {quest && st && (
        <div className="quest-body">
          <ol className="quest-map" aria-label="Stages">
            {st.stages.map((s) => {
              const text = stopText(quest, s)
              const isNext = s.stage === st.next
              return (
                <li key={s.stage}>
                  <button type="button" className={'quest-stop' + (isNext ? ' next' : '')} disabled={text === CANT_OPEN} onClick={() => props.onStage(s.stage)}>
                    <span className="stop-no">{s.stage}</span>
                    <span>
                      <b>{s.label}</b>
                      <small>{text}</small>
                    </span>
                    {isNext && <span className="go">Next</span>}
                    {s.record && <Icon name="check" />}
                  </button>
                </li>
              )
            })}
          </ol>
          <div className="stack quest-side">
            {next && (
              <div className="banner">
                <div>
                  <b>{next.label}</b>
                  <p>{stopText(quest, next)}</p>
                </div>
                {stopText(quest, next) !== CANT_OPEN && (
                  <button type="button" className="action" onClick={() => props.onStage(next.stage)}>
                    Continue <Icon name="arr" />
                  </button>
                )}
              </div>
            )}
            <ul className="progress-list quest-sum">
              <li>{st.english ? `English ${st.english.correct}/${st.english.total}` : `${st.englishDone} of 4 English stages finished`}</li>
              <li>{st.science ? `Science ${st.science.correct}/${st.science.total}` : 'Science not finished'}</li>
              <li>{st.rated.lab !== undefined ? `Try It Out ${st.rated.lab}/8 rated` : 'Try It Out not finished'}</li>
              <li>{st.rated.talk !== undefined ? `Speaking ${st.rated.talk}/9 rated` : 'Speaking not finished'}</li>
            </ul>
            {props.broken && !st.complete && <p>Some of this quest can’t open right now. You can start a new one.</p>}
          </div>
        </div>
      )}
      {canStart && (
        <button type="button" className="action start" onClick={props.onStart}>
          {!quest ? 'Start quest' : st!.complete ? 'New quest' : 'Start a new quest'} <Icon name="arr" />
        </button>
      )}
    </section>
  )
}
