// Garden Quest map (p4-quest-play D7, p5-visual-shell D8/D9, PHASE-4 home): the illustrated map with seven stops in
// order, the next-stage card and My garden. Never a score out of 90.
import { useState } from 'react'
import type { Content, QuestRound } from '../content/types.ts'
import { questStage, stageLabel, type QuestDraft, type QuestStatus } from '../quest.ts'
import type { Garden } from '../rewards.ts'
import { outcome, totalItems, totalProgress } from '../session.ts'
import { Art, Dialog, Icon } from '../ui/index.tsx'
import { flowerIcon, questMapSvg, seedIcon, stageIcons, stagePositions, trophyIcon } from '../ui/art.ts'

export const CANT_OPEN = 'This stage can’t open right now.'
/** One line per stage under its name on the next-stage card (PHASE-4). */
const ABOUT = [
  'Match names and colour pictures.',
  'Find words and spell them.',
  'Make sentences and find pictures.',
  'Look, read and find the clues.',
  'Explore plants, sounds and materials.',
  'Make, draw and explain with a grown-up.',
  'Talk about pictures and science.',
]
const STAGES = [1, 2, 3, 4, 5, 6, 7]

type Stop = QuestStatus['stages'][number]
/** Done and total of an open stage: questions (1–5), missions (6) or cards (7); null when it can't open. */
function stopCount(quest: QuestDraft, s: Stop): { done: number; total: number } | null {
  const c = questStage(quest, s.stage)
  if ('error' in c) return null
  if ('cards' in c) {
    const r = c as QuestRound
    return { done: s.draft ? r.cards.filter((x) => outcome(x, s.draft!.practice?.log[x.id])).length : 0, total: r.cards.length }
  }
  return { done: s.draft ? totalProgress(c as Content, s.draft) : 0, total: totalItems(c as Content) }
}

/** "Not started", "4/30 answered", "2/9 done", "Finished" or the can't-open line. */
export function stopText(quest: QuestDraft, s: Stop): string {
  if (s.record) return 'Finished'
  const n = stopCount(quest, s)
  if (!n) return CANT_OPEN
  if (!s.draft) return 'Not started'
  return 'cards' in questStage(quest, s.stage) ? `${n.done}/${n.total} done` : `${n.done}/${n.total} answered`
}

export function QuestMap(props: {
  name: string
  quest: QuestDraft | null
  status: QuestStatus | null
  /** The generator could not make a quest: the slot or check that failed, for a grown-up. */
  error: string | null
  /** The open quest no longer passes its checks: offer a new one instead of leaving the family stuck. */
  broken: boolean
  onStart: () => void
  onStage: (stage: number) => void
  onHome: () => void
  onHistory: () => void
  onReview: () => void
  onGarden: () => void
  garden: Garden
  /** Cards in My review list. */
  reviewCount: number
}) {
  const { quest, status: st } = props
  const [guide, setGuide] = useState(false)
  const [sum, setSum] = useState(true) // the quest summary shows as before; the ghost button folds it away
  const complete = !!st?.complete
  const nextNo = quest ? st?.next : 1 // before the first quest, stage 1 is where it starts (PHASE-4)
  const next: Stop | undefined = nextNo === undefined ? undefined : (st?.stages[nextNo - 1] ?? { stage: nextNo, label: stageLabel(nextNo) })
  const noSeed = st ? st.stages.filter((s) => s.record && !props.garden.seeded.has(s.record.attemptId)).map((s) => s.label) : []
  const count = quest && next && !next.record ? stopCount(quest, next) : null
  const unit = nextNo === 6 ? 'missions' : nextNo === 7 ? 'cards' : 'questions'
  const { seeds, flowers, stickers: questStickers, speaking } = props.garden
  const stickers = [...questStickers, ...speaking]
  return (
    <div className="home-wide quest-home">
      <div className="between top">
        <div>
          <div className="kicker">Mixed challenge · {quest ? `Quest ${quest.snapshot.questNo}` : 'Grade 1'}</div>
          <h2>{complete ? 'Quest complete!' : `Let’s explore, ${props.name}!`}</h2>
        </div>
        <div className="row wrap">
          <button type="button" className="pill resultsbtn" onClick={props.onHistory}>
            <Icon name="clock" /> My results
          </button>
          <button type="button" className="ghost" onClick={props.onHome}>
            <Icon name="home" /> Home
          </button>
        </div>
      </div>
      {props.error && (
        <p className="error quest-note" role="alert">
          We couldn’t make a new quest. Please ask a grown-up. <small>({props.error})</small>
        </p>
      )}
      {quest && complete && (
        <p className={'quest-note' + (noSeed.length ? '' : ' sticker')}>
          {noSeed.length ? (
            `A sticker needs a seed in every stage. No seed this time: ${noSeed.join(', ')}.`
          ) : (
            <>
              <Art svg={trophyIcon} /> Sticker · Quest {quest.snapshot.questNo}
            </>
          )}
        </p>
      )}
      <section className="trailbox">
        <div className="card landscard">
          <div className="between">
            <h3>My adventure map</h3>
            <span className="pct">{st?.finished ?? 0} / 7 stages</span>
          </div>
          <div className="map">
            <Art svg={questMapSvg} className="land" />
            <ol aria-label="Stages">
              {STAGES.map((k) => {
                const s = st?.stages[k - 1]
                const text = quest && s ? stopText(quest, s) : 'Not started'
                const won = !!s?.record
                const isNext = k === nextNo && !won
                const [x, y] = stagePositions[k - 1]
                return (
                  <li key={k}>
                    <button
                      type="button"
                      className={'node' + (won ? ' won' : isNext ? ' next' : '')}
                      style={{ left: `${x}%`, top: `${y}%` }}
                      aria-label={`Stage ${k}, ${stageLabel(k)}, ${text}${isNext ? ', Next' : ''}`}
                      disabled={!quest || text === CANT_OPEN}
                      onClick={() => props.onStage(k)}
                    >
                      <span className="coin">
                        <Art svg={stageIcons[k - 1]} />
                        <i>{won ? <Icon name="check" /> : k}</i>
                      </span>
                      <b>{stageLabel(k)}</b>
                      <small className="stop-status">
                        {text}
                        {isNext && ' · Next'}
                      </small>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
          {/* Phones: the labels on the map keep only the name, so each stage's status is listed here (D8). */}
          <ol className="stop-list" aria-hidden="true">
            {STAGES.map((k) => {
              const s = st?.stages[k - 1]
              return (
                <li key={k}>
                  <b>
                    {k}. {stageLabel(k)}
                  </b>{' '}
                  {quest && s ? stopText(quest, s) : 'Not started'}
                  {k === nextNo && !s?.record && ' · Next'}
                </li>
              )
            })}
          </ol>
          <div className="between footmap">
            <small>Tap any stage. Take a break anytime.</small>
            <button type="button" className="ghost" onClick={() => setGuide(true)}>
              <Icon name="people" /> How to play
            </button>
          </div>
        </div>
        <aside className="grid">
          <div className="card now">
            <div className="row">
              <Art svg={complete || !next ? trophyIcon : stageIcons[next.stage - 1]} className="now-icon" />
              <div>
                <div className="kicker">{complete || !next ? 'Seven stages done' : `Stage ${next.stage} of 7`}</div>
                <h3>{complete || !next ? 'Great exploring!' : next.label}</h3>
              </div>
            </div>
            <p>{complete || !next ? 'See how you did or start a new quest.' : ABOUT[next.stage - 1]}</p>
            {quest && next && !complete && (
              <div>
                {count ? (
                  <small>
                    {count.done} of {count.total} {unit} done
                  </small>
                ) : (
                  <small>{CANT_OPEN}</small>
                )}
                {count && (
                  <div className="bar" aria-hidden="true">
                    <div style={{ width: `${(count.done * 100) / count.total}%` }} />
                  </div>
                )}
              </div>
            )}
            {quest && next && !complete && count && (
              <button type="button" className="action" onClick={() => props.onStage(next.stage)}>
                Continue <Icon name="arr" />
              </button>
            )}
            {(!quest || complete || props.broken) && (
              <button type="button" className="action" onClick={props.onStart}>
                {!quest ? 'Start quest' : complete ? 'New quest' : 'Start a new quest'} <Icon name="arr" />
              </button>
            )}
            {props.broken && !complete && <p>Some of this quest can’t open right now. You can start a new one.</p>}
            {quest && st && (
              <button type="button" className="ghost" aria-expanded={sum} onClick={() => setSum(!sum)}>
                {complete ? 'See results' : 'View progress'}
              </button>
            )}
            {quest && st && sum && (
              <ul className="progress-list quest-sum">
                <li>{st.english ? `English ${st.english.correct}/${st.english.total}` : `${st.englishDone} of 4 English stages finished`}</li>
                <li>{st.science ? `Science ${st.science.correct}/${st.science.total}` : 'Science not finished'}</li>
                <li>{st.rated.lab !== undefined ? `Try It Out ${st.rated.lab}/8 rated` : 'Try It Out not finished'}</li>
                <li>{st.rated.talk !== undefined ? `Speaking ${st.rated.talk}/9 rated` : 'Speaking not finished'}</li>
              </ul>
            )}
          </div>
          <div className="card gardenStats">
            <div className="between">
              <h3>My garden</h3>
              <button type="button" className="ghost" onClick={props.onGarden}>
                <Icon name="leaf" /> See my garden
              </button>
            </div>
            <div className="gardenrow">
              {(
                [
                  [seedIcon, seeds, 'Seeds'],
                  [flowerIcon, flowers, 'Flowers'],
                  [trophyIcon, stickers.length, 'Stickers'],
                ] as const
              ).map(([icon, n, label]) => (
                <div key={label}>
                  <Art svg={icon} />
                  <b>{n}</b>
                  <small>{label}</small>
                </div>
              ))}
            </div>
            <button type="button" className="flat" onClick={props.onReview}>
              <Icon name="undo" /> My review list · {props.reviewCount}
            </button>
          </div>
        </aside>
      </section>
      {guide && (
        <Dialog title="How to play" onClose={() => setGuide(false)}>
          <div className="grid">
            <p>Pick any stage. Finish one at a time and come back whenever you like. There is no timer.</p>
            <p>Listening uses two full recordings. Pick a name or colour, tap the picture, then tap Next.</p>
            <p>English has 43 questions and Science has 30. Check the eight missions and nine speaking cards with a grown-up. There is no microphone.</p>
            <p>Earn a seed for each stage you try and finish. Collect all seven for a sticker. Correct a review card on your own to grow a flower.</p>
            <p>Your work is saved on this device.</p>
            <button type="button" className="action" onClick={() => setGuide(false)}>
              Got it
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
