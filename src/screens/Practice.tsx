// Practice Garden: lessons by area and topic, the rounds of a lesson, one card per screen, and the result of a round.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { audioSrc, audioState, speak, stopAudio, subscribeAudio } from '../audio.ts'
import type { AttemptRecord, CardRow } from '../attempts.ts'
import { cardRange, coverOf, lessonRounds, lessons, testLinks } from '../content/practice.ts'
import type { Lesson, OralCard, OralExam, PracticeRound, QuestRound } from '../content/types.ts'
import { itemStatus } from '../scoring.ts'
import { outcome, type Action, type AiResult, type ClosedLog, type Draft, type Level, type OralLog, type Outcome } from '../session.ts'
import { Art, Avatar, Dialog, Icon, ZoomPicture } from '../ui/index.tsx'
import { gameArt, seedIcon } from '../ui/art.ts'
import { Game } from './games.tsx'
import { sourceText, type Progress, type ProgressRow, type Ratio } from '../progress.ts'
import { when } from './Results.tsx'

type Area = Lesson['area']
const AREAS: [Area, string][] = [
  ['speaking', 'Speaking'],
  ['english', 'English'],
  ['science', 'Science'],
]
export const LABEL: Record<Outcome, string> = {
  'first-try': 'First try', corrected: 'Corrected', 'answer-shown': 'Answer shown',
  own: 'On my own', help: 'With help', practice: 'Needs practice', 'not-assessed': 'Not assessed', skipped: 'Skipped',
}
const CLOSED: Outcome[] = ['first-try', 'corrected', 'answer-shown', 'skipped']
const ORAL: Outcome[] = ['own', 'help', 'practice', 'not-assessed', 'skipped']
const RATED: Outcome[] = ['own', 'help', 'practice']

const lessonOf = (id: string) => lessons.find((l) => l.id === id)!
/** Each Science unit's last lesson leads to its Parent Check lesson (the same lessons as Speaking → Speak Like a Scientist). */
const TALK: Record<string, string> = { S1E: 'PC1', S2E: 'PC2', S3G: 'PC3' }
const TALK_TOPIC = 'Speak Like a Scientist'
/** The Parent Check lesson to offer after this round: only after the last round of S1E, S2E or S3G. */
export function scienceTalk(round: PracticeRound): Lesson | undefined {
  const pc = TALK[round.lessonId]
  return pc && lessonRounds(lessonOf(round.lessonId)).at(-1)!.testId === round.testId ? lessonOf(pc) : undefined
}
export const seedText = (n: number) => `${n} seed${n === 1 ? '' : 's'}`
export const rangeText = ([a, b]: [number, number]) => `Cards ${a}–${b}`
const cardsDone = (r: PracticeRound, d: Draft) => r.cards.filter((c) => outcome(c, d.practice!.log[c.id])).length
/** "4 first try · 1 corrected": the outcomes of a round, in the order of LABEL, without zeros. */
export const tallyText = (cards: CardRow[]) =>
  (Object.keys(LABEL) as Outcome[])
    .map((o) => [cards.filter((c) => c.outcome === o).length, LABEL[o].toLowerCase()] as const)
    .filter(([n]) => n)
    .map(([n, label]) => `${n} ${label}`)
    .join(' · ')

/** "Try this first" of each tab (PHASE-3): its lesson, the line under it and the label on the postcard. */
const FEATURE: Record<Area, [string, string, string]> = {
  speaking: ['P6', 'Look at a picture. Say one or two sentences.', 'Let’s talk!'],
  english: ['E2', 'Tap the letters to make a word.', 'A B C'],
  science: ['S1C', 'Look at each picture. Is it an animal or a plant?', 'Look!'],
}
/** Topic chips of each tab (PHASE-3 jump links): label, topic, the tab the topic is in. Science talk in the Science tab is the banner. */
const JUMPS: Record<Area, [string, string, Area][]> = {
  speaking: [['About Me', 'Talk about yourself', 'speaking'], ['Picture words', 'Look and Say', 'speaking'], ['Questions', 'Ask and Answer', 'speaking'], ['Science talk', TALK_TOPIC, 'speaking']],
  english: [['Picture words', 'Picture words', 'english'], ['Sentences', 'Say a sentence', 'english'], ['Workbook games', 'Workbook games', 'english']],
  science: [['Living things', 'Living things', 'science'], ['Sound', 'Sound', 'science'], ['Materials', 'Materials', 'science']],
}
const TAB_ART: Record<Area, string> = { speaking: gameArt[0], english: gameArt[2], science: gameArt[3] }
const topicId = (area: Area, topic: string) => `topic-${area}-${topic.toLowerCase().replace(/[^a-z]+/g, '-')}`

/** A lesson card's picture: the design cover, its first picture, or the design's stand-in (fox, paint, "12", tab icon). */
function Thumb({ lesson }: { lesson: Lesson }) {
  const src = coverOf(lesson)
  if (src) return <img src={src} alt="" loading="lazy" />
  if (lesson.id === 'P1') return <Avatar id="fox" />
  if (lesson.id === 'P2C') return <i className="paint" />
  if (lesson.id === 'P2N') return <b>12</b>
  return <Art svg={TAB_ART[lesson.area]} />
}

/** Lessons of one area by topic. No lesson is ever locked. */
export function PracticeGarden(props: {
  name: string
  drafts: Record<string, Draft>
  submitted: Set<string>
  area: Area
  onArea: (a: Area) => void
  onLesson: (l: Lesson) => void
  /** The practice round touched last, to go on with; null when there is none. */
  resume: { title: string; done: number; total: number } | null
  onContinue: (() => void) | null
  onHome: () => void
  seeds: number
  onProgress: () => void
  /** Discovery Garden's answered items, out of `discoveryTotal`. */
  discovery: number
  discoveryTotal: number
  onDiscovery: () => void
}) {
  const topics = [...new Set(lessons.filter((l) => l.area === props.area).map((l) => l.topic))]
  const [target, setTarget] = useState<{ topic: string; at: number } | null>(null)
  useEffect(() => {
    if (target) document.getElementById(topicId(props.area, target.topic))?.focus() // focus scrolls it into view
  }, [target, props.area])
  const jump = (topic: string, area: Area) => {
    if (area !== props.area) props.onArea(area)
    setTarget({ topic, at: Date.now() })
  }
  const [featureId, featureLine, postcard] = FEATURE[props.area]
  const feature = lessonOf(featureId)
  return (
    <div className="home-wide">
      <div className="between top">
        <div>
          <div className="kicker">Practice Garden</div>
          <h2>Hello, {props.name}!</h2>
        </div>
        <div className="row wrap">
          <span className="seeds">
            <Art svg={seedIcon} />
            {seedText(props.seeds)}
          </span>
          <button type="button" className="pill past" onClick={props.onProgress}>
            <Icon name="clock" /> Progress
          </button>
          <button type="button" className="ghost" onClick={props.onHome}>
            <Icon name="home" /> Home
          </button>
        </div>
      </div>
      <section className="card practice-garden">
        {props.resume && props.onContinue && (
          <div className="banner">
            <div>
              <h3>{props.resume.title}</h3>
              <small>
                {props.resume.done} of {props.resume.total} cards done
              </small>
              <div className="bar" aria-hidden="true">
                <div style={{ width: `${(props.resume.done * 100) / props.resume.total}%` }} />
              </div>
            </div>
            <button type="button" className="action" onClick={props.onContinue}>
              <Icon name="play" /> Continue
            </button>
          </div>
        )}
        <button type="button" className="banner discovery-banner" onClick={props.onDiscovery}>
          <Art svg={gameArt[0]} className="banner-art" />
          <span>
            <b>Discovery Garden</b>
            <small>
              Four games · {props.discovery}/{props.discoveryTotal}
            </small>
          </span>
          <Icon name="arr" />
        </button>
        <div className="tabs" role="tablist" aria-label="Practice areas">
          {AREAS.map(([a, name]) => (
            <button key={a} type="button" className="tab" role="tab" aria-selected={a === props.area} onClick={() => props.onArea(a)}>
              <Art svg={TAB_ART[a]} />
              {name}
            </button>
          ))}
        </div>
        <div className={`feature t${AREAS.findIndex(([a]) => a === props.area)}`}>
          <div>
            <div className="kicker">Try this first</div>
            <h2>{feature.title}</h2>
            <p>{featureLine}</p>
            <button type="button" className="action" onClick={() => props.onLesson(feature)}>
              Play now <Icon name="arr" />
            </button>
          </div>
          <div className="postcard" aria-hidden="true">
            <img src={coverOf(feature) ?? ''} alt="" />
            <span>{postcard}</span>
          </div>
        </div>
        <div className="group shortcuts">
          {JUMPS[props.area].map(([label, topic, area]) => (
            <button key={label} type="button" className="flat" onClick={() => jump(topic, area)}>
              {label}
              <Icon name="down" />
            </button>
          ))}
        </div>
        {props.area === 'science' && (
          <div className="banner">
            <b>Talk about science with a grown-up.</b>
            <button type="button" className="action" onClick={() => jump(TALK_TOPIC, 'speaking')}>
              Science talk <Icon name="arr" />
            </button>
          </div>
        )}
        {topics.map((topic) => (
          <section key={topic} className="shelf">
            <h3 id={topicId(props.area, topic)} tabIndex={-1} className="card-head">
              {topic}
            </h3>
            <div className="library">
              {lessons
                .filter((l) => l.area === props.area && l.topic === topic)
                .map((l) => {
                  const rounds = lessonRounds(l)
                  const open = rounds.filter((r) => props.drafts[r.testId]).sort((a, b) => props.drafts[b.testId].updatedAt - props.drafts[a.testId].updatedAt)[0]
                  const done = rounds.filter((r) => props.submitted.has(r.testId)).length
                  return (
                    <button key={l.id} type="button" className="book practice-lesson" onClick={() => props.onLesson(l)}>
                      <span className="thumb" aria-hidden="true">
                        <Thumb lesson={l} />
                      </span>
                      <span>
                        <b>{l.title}</b>
                        <small>
                          {l.cards.length} cards · {done}/{rounds.length} rounds done
                        </small>
                        {open && (
                          <small>
                            {cardsDone(open, props.drafts[open.testId])} of {open.cards.length} cards done
                          </small>
                        )}
                      </span>
                      {open ? <span className="go">Continue</span> : <Icon name={done === rounds.length ? 'check' : 'arr'} />}
                    </button>
                  )
                })}
            </div>
          </section>
        ))}
      </section>
    </div>
  )
}

/**
 * Shown in a dialog over Practice Garden (PHASE-3 p3-d-04): one row per round. With the Speaking Coach on for this player
 * (p6-coach-ui-games 7.1, A1, A2), a Speaking deck first asks how to speak: "Speak with Little Explorer" ("Speak with AI"
 * for Speak Like a Scientist) plays the round's cards as Coach cards; "Speak together" is the Phase 3 round, unchanged.
 */
export function RoundPicker(props: {
  lesson: Lesson
  drafts: Record<string, Draft>
  submitted: Set<string>
  onRound: (testId: string) => void
  coach?: (round: PracticeRound) => void
}) {
  const [ai, setAi] = useState(!!props.coach)
  return (
    <>
      {props.coach && (
        <div className="p6 row speak-mode" role="group" aria-label="How to speak">
          <button type="button" className="secondary" aria-pressed={ai} onClick={() => setAi(true)}>
            {props.lesson.topic === TALK_TOPIC ? 'Speak with AI' : 'Speak with Little Explorer'}
          </button>
          <button type="button" className="plain" aria-pressed={!ai} onClick={() => setAi(false)}>
            Speak together
          </button>
        </div>
      )}
      <p>Pick a round.</p>
      <div className="checklist">
        {lessonRounds(props.lesson).map((r) => {
          const d = ai ? undefined : props.drafts[r.testId]
          const done = !ai && props.submitted.has(r.testId)
          return (
            <button key={r.testId} type="button" className="person round" onClick={() => (ai ? props.coach!(r) : props.onRound(r.testId))}>
              <span>
                {rangeText(cardRange(r))}
                <br />
                <small>{d ? `${cardsDone(r, d)} of ${r.cards.length} cards done` : done ? 'Done' : `${r.cards.length} cards`}</small>
              </span>
              <span className="go">{d ? 'Continue' : done ? 'Play again' : 'Start'}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/** One card: a closed card with Check (two tries) or a spoken card with an example and a rating. */
/**
 * What a round needs to draw one of its spoken cards as a Speaking Coach card (StageCoach, lazy; p6-coach-every-card D2): the
 * round's spoken cards in order (heading, card) and where this one is among them. `exam`: a Mock Test Speaking part (D7).
 */
export interface StageCoachSlot {
  items: { id: string; title: string; card: OralCard }[]
  index: number
  exam?: boolean
  onResult: (ai: AiResult) => void
  onSkip: () => void
  onExit: () => void
  onChoose: (i: number) => void
  onFinishStage?: () => void
}

export function PracticeCard(props: {
  round: PracticeRound | QuestRound | OralExam
  draft: Draft
  act: (a: Action) => void
  onHome: () => void
  onFinish: () => void
  /** The Speaking Coach on for this player (p6-coach-ui-games 7.3, A4; p6-coach-every-card D1): a spoken card as a Coach card. */
  coach?: (slot: StageCoachSlot) => ReactNode
}) {
  const { round, draft, act } = props
  const p = draft.practice!
  const i = p.card
  const n = round.cards.length
  const card = round.cards[i]
  const log = p.log[card.id]
  const out = outcome(card, log)
  const all = round.cards.every((c) => outcome(c, p.log[c.id]))
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  /** Rated cards with a heading each: a Garden Quest stage, or the Speaking part of a mock test (mt37-pack3 D4, U16). */
  const staged = 'headings' in round
  const exam = 'pack' in round
  const quest = staged && !exam
  const head = useRef<HTMLHeadingElement>(null)
  const shown = useRef(-1)
  const opened = !!(log as OralLog | undefined)?.example
  useEffect(() => stopAudio, [i]) // a new card (or leaving the round) stops the voice
  // Coach or by hand, per card (A4): a card starts with the Coach until it has an AI result; the grown-up then rates it.
  const [mode, setMode] = useState<Record<string, 'ai' | 'hand'>>({})
  const ai = (log as OralLog | undefined)?.ai
  // Every spoken card (D1); Garden Quest's Try It Out tasks (stage 6) are hands-on, not spoken: they stay with the grown-up.
  const coachHere = !!props.coach && card.kind === 'oral' && !out && !(quest && (round as QuestRound).quest.stage !== 7)
  const coachNow = coachHere && (mode[card.id] ?? (ai ? 'hand' : 'ai')) === 'ai'
  useEffect(() => {
    // A new card, or the focused button went away or turned off (Skip, Show an example, a rating on the last card, the Coach
    // card's Next →): focus the card heading.
    const at = document.activeElement as HTMLButtonElement | null
    if (shown.current !== i || !at || at === document.body || at.disabled) head.current?.focus()
    shown.current = i
  }, [i, out, opened, coachNow])
  // "Finish stage" (PHASE-4): the same question by hand or with the Coach card (it must never go away in AI mode).
  const finishDialog = confirm && (
    <Dialog title={exam ? 'Finish speaking?' : 'Finish stage?'} onClose={() => setConfirm(false)}>
      <p>
        {(() => {
          const left = round.cards.filter((c) => !outcome(c, p.log[c.id])).length
          return `${left} not done. ${left === 1 ? 'It' : 'They'} will be skipped.`
        })()}
      </p>
      <button
        type="button"
        className="action"
        disabled={busy}
        onClick={() => {
          setBusy(true)
          props.onFinish()
        }}
      >
        Finish <Icon name="check" />
      </button>
      <button type="button" className="ghost" onClick={() => setConfirm(false)}>
        Go back
      </button>
    </Dialog>
  )
  if (coachNow) {
    // The round's spoken cards only (a round can mix closed cards, D3): the Coach card counts and lists those.
    const at = round.cards.flatMap((c, k) => (c.kind === 'oral' ? [k] : []))
    const title = (k: number) => (staged ? round.headings[k] : lessonOf((round as PracticeRound).lessonId).title)
    return (
      <>
        {props.coach!({
          items: at.map((k) => ({ id: round.cards[k].id, title: title(k), card: round.cards[k] as OralCard })),
          index: at.indexOf(i),
          exam,
          // A Mock Test Speaking part keeps no AI result (D7): the card turns to the grown-up's rating, nothing else.
          onResult: (r) => (exam || act({ type: 'ai', cardId: card.id, ai: r }), setMode({ ...mode, [card.id]: 'hand' })),
          onSkip: () => (act({ type: 'skip', cardId: card.id }), forward()),
          onExit: props.onHome,
          onChoose: (k) => act({ type: 'card', index: at[k] }),
          ...(staged && { onFinishStage: () => setConfirm(true) }),
        })}
        {finishDialog}
      </>
    )
  }

  /** The next card; from the last card, the first one not done yet. */
  function forward() {
    if (i < n - 1) return act({ type: 'card', index: i + 1 })
    const open = round.cards.findIndex((c) => !outcome(c, p.log[c.id]))
    if (open >= 0) act({ type: 'card', index: open })
  }
  const skip = () => (act({ type: 'skip', cardId: card.id }), forward())

  let body
  let feedback: string[] = []
  let check = null
  let listen = null
  if (card.kind === 'closed') {
    const g = card.group
    const it = g.items[0]
    const prompt = 'prompt' in it && it.prompt
    const checks = (log as ClosedLog | undefined)?.checks ?? []
    const extra = card.explain === it.key ? [] : [card.explain]
    // Read the explanation when it is a sentence with the answer in it, otherwise the answer.
    const answer = /^[A-Z].*[.?!]$/.test(card.explain) && card.explain.toLowerCase().includes(it.key.toLowerCase()) ? card.explain : it.key
    if (out === 'first-try') feedback = ['Well done!', ...extra]
    else if (out === 'corrected') feedback = ['You fixed it!', ...extra]
    else if (out === 'answer-shown') feedback = [`The answer is ${it.key}.`, ...extra]
    else if (out === 'skipped') feedback = ['Skipped.', `The answer is ${it.key}.`, ...extra]
    else if (checks.length === 1) feedback = ['Not yet.', card.hint]
    if (out) listen = <SpeakButton text={answer} label="Listen" />
    const blank = itemStatus(g, it, draft.answers[g.id]) === 'blank'
    if (!out)
      check = (
        <button type="button" className="action" disabled={blank} onClick={() => act({ type: 'check', cardId: card.id })}>
          Check <Icon name="check" />
        </button>
      )
    body = (
      <div className="closed-card">
        {!prompt && g.title !== g.instruction && <p className="prompt">{g.title}</p>}
        {g.example && <p className="example">Example · {g.example}</p>}
        <Game key={card.id} g={g} draft={{ ...draft, question: 0 }} act={act} locked={!!out} alt={`Picture for card ${i + 1}`} />
      </div>
    )
  } else body = <Spoken key={card.id} card={card} log={log as OralLog | undefined} n={i + 1} rater={p.rater} act={act} onRated={forward} split={staged} fixed={exam} exam={exam} />

  const finished = round.cards.filter((c) => outcome(c, p.log[c.id])).length
  const next =
    check ??
    (out &&
      (all ? (
        <button
          type="button"
          className="action"
          disabled={busy}
          onClick={() => {
            setBusy(true)
            props.onFinish()
          }}
        >
          {exam ? 'Finish speaking' : 'See my results'} <Icon name="arr" />
        </button>
      ) : (
        <button type="button" className="action" onClick={forward}>
          Next <Icon name="arr" />
        </button>
      )))
  return (
    <section className="card stack practice-card">
      <div className="card-top">
        <button type="button" className="flat back-home" onClick={props.onHome}>
          <Icon name="back" /> {quest ? 'Map' : 'Home'}
        </button>
        <div className="card-title">
          <p className="kicker">
            {quest && `Garden Quest ${(round as QuestRound).quest.questNo} · `}{round.title} · Card {i + 1}/{n}
          </p>
          <h2 ref={head} tabIndex={-1} className="card-head">
            {staged ? round.headings[i] : card.kind === 'closed' ? card.group.instruction : lessonOf((round as PracticeRound).lessonId).instruction}
          </h2>
        </div>
        <b className="card-count" aria-hidden="true">
          {i + 1} / {n}
        </b>
      </div>
      <div className="bar" aria-hidden="true">
        <div style={{ width: `${(finished / n) * 100}%` }} />
      </div>
      {coachHere && (
        <div className="p6 row speak-mode">
          <button type="button" className="secondary" onClick={() => setMode({ ...mode, [card.id]: 'ai' })}>
            Speak with Little Explorer
          </button>
        </div>
      )}
      {body}
      <div className={'feedback' + (out === 'first-try' || out === 'corrected' ? ' good' : '')} aria-live="polite">
        {feedback.map((line, k) => (
          <p key={k} className={k ? '' : 'feedback-head'}>
            {line}
          </p>
        ))}
      </div>
      {listen}
      {/* One slot for Check, then Next: the same button stays focused after Check (keyboard play). */}
      {card.kind === 'closed' && next && <div className="card-check">{next}</div>}
      <div className="card-foot">
        <div className="row wrap">
          {i > 0 && (
            <button type="button" className="flat" onClick={() => act({ type: 'card', index: i - 1 })}>
              <Icon name="back" /> Back
            </button>
          )}
          {staged && !all && (
            <button type="button" className="flat" onClick={() => setConfirm(true)}>
              {exam ? 'Finish speaking' : 'Finish stage'}
            </button>
          )}
        </div>
        {card.kind === 'oral' && <small>No recording</small>}
        <div className="row wrap">
          {!out && (
            <button type="button" className="flat" onClick={skip}>
              Skip <Icon name="arr" />
            </button>
          )}
          {card.kind === 'closed' ? null : next}
        </div>
      </div>
      {finishDialog}
    </section>
  )
}

/** A spoken card. The example stays out of the page until "Show an example" (or until the card is done). `fixed`: the rater can't change (review list). */
export function Spoken(props: {
  card: OralCard
  log: OralLog | undefined
  n: number
  rater: 'self' | 'parent'
  act: (a: Action) => void
  onRated: () => void
  fixed?: boolean
  /** Garden Quest (PHASE-4 p4-d-08/09): the task on the left, "With a grown-up" on the right. */
  split?: boolean
  /** A mock test Speaking part (mt37-pack3 D4): no "Show an example"; the example shows only once the card is rated. */
  exam?: boolean
}) {
  const { card, log, n, act } = props
  const level = log?.level
  const imgs = [card.image ?? []].flat()
  const [help, setHelp] = useState(false)
  const task = (
    <>
      {card.big && <p className="big">{card.big}</p>}
      {card.swatch && <div className="patch" role="img" aria-label="A colour patch" style={{ background: card.swatch }} />}
      <p className="prompt">{card.prompt}</p>
    </>
  )
  const pictures = imgs.length > 0 && (
    <div className="pictures">
      {imgs.map((src, k) => (
        <figure key={src} className="picture item-picture">
          <ZoomPicture src={src} alt={imgs.length > 1 ? `Picture ${card.captions?.[k] ?? k + 1} for card ${n}` : `Picture for card ${n}`} />
          {card.captions && <figcaption>{card.captions[k]}</figcaption>}
        </figure>
      ))}
    </div>
  )
  const listen = <SpeakButton text={card.prompt} label="Listen to the question" />
  const say = (
    <div className="say stack">
      {props.split ? (
        <p className="kicker">With a grown-up</p>
      ) : (
        <>
          <p className="say-head">
            <Avatar id="fox" /> Say it out loud
          </p>
          {task}
          {listen}
        </>
      )}
      {(props.exam ? level && level !== 'skipped' : log?.example || level) ? (
        <div className="example stack">
          <p className="model">
            <span className="kicker">Example</span>
            <span className="sr-only"> · </span>
            <b>{card.example}</b>
            {card.ipa && <span className="ipa"> {card.ipa}</span>}
          </p>
          <SpeakButton text={card.example} label="Listen" />
          {card.starters && (
            <ul className="starters" aria-label="Sentence starters">
              {card.starters.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="show-example">
          {!props.exam && (
            <button type="button" className="action" onClick={() => act({ type: 'example', cardId: card.id })}>
              Show an example <Icon name="arr" />
            </button>
          )}
          <small>{props.split ? 'No recording. Take your time.' : 'Try first. Your answer can be different.'}</small>
        </div>
      )}
      <button type="button" className="ghost start" aria-expanded={help} onClick={() => setHelp(!help)}>
        <Icon name="people" /> For grown-ups
      </button>
      {help && (
        <div className="grown-ups">
          {card.tip && <p>{card.tip}</p>}
          <p>Listen for: {card.criterion}</p>
        </div>
      )}
      <div className="rate-head">
      <b aria-hidden="true">How did it go?</b>
      {!props.fixed && <div className="row wrap" role="group" aria-label="Who is rating?">
        <span>Rated by</span>
        {(['self', 'parent'] as const).map((r) => (
          <button key={r} type="button" className="chip" aria-pressed={props.rater === r} onClick={() => act({ type: 'rater', rater: r })}>
            {r === 'self' ? 'Self' : 'Parent'}
          </button>
        ))}
      </div>}
      {props.fixed && <p>Rated by Parent</p>}
      </div>
      <div className="choices levels" role="group" aria-label="How did it go?">
        {(['own', 'help', 'practice', 'not-assessed'] as Exclude<Level, 'skipped'>[]).map((l) => (
          <button key={l} type="button" className={`chip choice level-${l}`} aria-pressed={level === l} disabled={!!level}
            onClick={() => (act({ type: 'rate', cardId: card.id, level: l }), props.onRated())}>
            {level === l && <Icon name="check" />}
            {LABEL[l]}
          </button>
        ))}
      </div>
      {level === 'skipped' && <p>Skipped.</p>}
    </div>
  )
  if (props.split)
    return (
      <div className="card-work oral">
        <div className="oral-card stack">
          {task}
          {pictures}
          {listen}
        </div>
        {say}
      </div>
    )
  if (!imgs.length) return say
  return (
    <div className="card-work">
      {pictures}
      {say}
    </div>
  )
}

/** Reads a card's text with the device's voice. The text is never put in the page (no label, no attribute). */
function SpeakButton({ text, label }: { text: string; label: string }) {
  useSyncExternalStore(subscribeAudio, () => `${audioState()}:${audioSrc()}`) // redraw when another text starts too
  const state = audioState()
  const mine = audioSrc() === `speech:${text}`
  const busy = mine && (state === 'playing' || state === 'loading')
  return (
    <div className="stack">
      <button type="button" className="listen start" onClick={() => (busy ? stopAudio() : speak(text))}>
        <Icon name={busy ? 'stop' : 'sound'} />
        {busy ? 'Stop' : label}
      </button>
      {mine && state === 'error' && (
        <p className="error" role="alert">
          Ask a grown-up to read this with you.
        </p>
      )}
    </div>
  )
}

/** Counts by outcome and every card as it was saved. Never a score. */
export function PracticeResults(props: {
  record: AttemptRecord
  round: number
  unsaved: boolean
  hasDraft: boolean
  onSaveAgain: () => void
  onHistory: () => void
  onHome: () => void
  onMain: () => void
  onScienceTalk?: () => void
  seeded: boolean
  /** Replaces "Back to map" when the result was opened from somewhere else. */
  mainLabel?: string
  /** A mock test Speaking part (U18): "Practise this" on each card not On my own opens its Learn lesson. */
  onPractise?: (lessonId: string) => void
  /** Only when the Speaking Coach may listen: practice, never a rating of this part. */
  onPractiseSpeaking?: () => void
}) {
  const r = props.record
  const quest = r.quest
  /** A mock test Speaking part (mt37-pack3 D4): rated cards with no lesson. */
  const exam = !quest && !r.lessonId
  const cards = r.cards!
  const closed = cards.filter((c) => c.kind === 'closed')
  const oral = cards.filter((c) => c.kind === 'oral')
  const rated = oral.filter((c) => RATED.includes(c.outcome)).length
  const tally = (list: CardRow[], order: Outcome[]) => (
    <ul className="tally">
      {order.map((o) => (
        <li key={o} className={`tally-${o}`}>
          <b>{list.filter((c) => c.outcome === o).length}</b> {LABEL[o]}
        </li>
      ))}
    </ul>
  )
  return (
    <section className="card stack results-card">
      <div className="between">
        <div>
          <p className="kicker">
            {quest ? `Garden Quest ${quest.questNo} · ${r.title}` : exam ? `${r.title} · Round ${props.round}` : `${r.title} · ${rangeText(r.cardRange!)} · Round ${props.round}`} · {when(r.submittedAt)}
          </p>
          <h2>{quest ? 'You finished the stage!' : exam ? 'You finished Speaking!' : 'You finished the round!'}</h2>
        </div>
        <button type="button" className="flat" onClick={props.onHistory}>
          <Icon name="clock" /> My results
        </button>
      </div>
      {props.seeded && (
        <p className="seeds start">
          <Art svg={seedIcon} /> +1 seed
        </p>
      )}
      {props.unsaved && (
        <div className="notice inline" role="alert">
          Your round is not saved on this device yet.{' '}
          <button type="button" className="flat" onClick={props.onSaveAgain}>
            Save again
          </button>
        </div>
      )}
      <div className="summary practice-summary">
        {closed.length > 0 && tally(closed, CLOSED)}
        {oral.length > 0 && (
          <div className="stack">
            {tally(oral, ORAL)}
            <b>{rated ? `On my own ${oral.filter((c) => c.outcome === 'own').length}/${rated} rated` : 'Speaking · Not assessed'}</b>
          </div>
        )}
      </div>
      <details open={exam}>
        <summary>Review the cards</summary>
        {cards.map((c, k) => (
          <div key={c.id} className="answer">
            {c.image && <img src={c.image} alt={`Picture for card ${k + 1}`} onError={(e) => (e.currentTarget.hidden = true)} />}
            <div>
              {k + 1}. {c.prompt}
            </div>
            {c.kind === 'closed' ? (
              <>
                <small>
                  {c.first === undefined ? 'No answer' : `Your answer · ${c.first === c.final ? c.first : `${c.first} → ${c.final}`}`}
                </small>
                <small>Answer · {c.answer}</small>
                {c.explain && c.explain !== c.answer && <small>{c.explain}</small>}
              </>
            ) : (
              <small>Example · {c.answer}</small>
            )}
            <small>
              <span>{LABEL[c.outcome]}</span>
              {c.rater && (
                <>
                  {' · '}
                  <span>Rated by {c.rater === 'parent' ? 'Parent' : 'Self'}</span>
                </>
              )}
            </small>
            {exam && props.onPractise && c.outcome !== 'own' && testLinks[c.id] && (
              <button type="button" className="ghost start" aria-label={`Practise this: card ${k + 1}`} onClick={() => props.onPractise!(testLinks[c.id][0])}>
                Practise this <Icon name="arr" />
              </button>
            )}
          </div>
        ))}
      </details>
      {exam && props.onPractiseSpeaking && (
        <button type="button" className="flat start" onClick={props.onPractiseSpeaking}>
          Practise speaking <Icon name="arr" />
        </button>
      )}
      {props.onScienceTalk && (
        <div className="banner">
          <b>Talk about it with a grown-up.</b>
          <button type="button" className="action" onClick={props.onScienceTalk}>
            Science talk <Icon name="arr" />
          </button>
        </div>
      )}
      <div className="between results-foot">
        <button type="button" className="flat" onClick={props.onHome}>
          <Icon name="home" /> Home
        </button>
        <button type="button" className="action" onClick={props.onMain}>
          {props.mainLabel ?? (quest ? 'Back to map' : props.hasDraft ? 'Continue' : 'Play again')} <Icon name="arr" />
        </button>
      </div>
    </section>
  )
}

const ratioText = (name: string, x: Ratio) => `${name} · ${x.total ? `${x.done}/${x.total}` : 'Not assessed'}`

/** For grown-ups: what each area has seen, and the cards to practise with their reason, lesson and source. Never a score. */
export function ProgressScreen(props: { progress: Progress; onLesson: (l: Lesson) => void; onBack?: () => void; backLabel?: string }) {
  const { areas, toPractise, notChecked } = props.progress
  const list = (rows: ProgressRow[], empty: string) =>
    rows.length === 0 ? (
      <p>{empty}</p>
    ) : (
      rows.map((x) => {
        const l = lessonOf(x.lessonId)
        return (
          <div key={x.cardId} className="progress-row">
            <span>
              {[x.cardId, LABEL[x.reason], l.title, x.source && sourceText(x.source)].filter(Boolean).join(' · ')}
            </span>
            <button type="button" className="flat" aria-label={`Practise ${l.title} (${x.cardId})`} onClick={() => props.onLesson(l)}>
              Practise
            </button>
          </div>
        )
      })
    )
  return (
    <section className={(props.onBack ? 'card results-card ' : '') + 'stack progress-card'}>
      <div className="between">
        <div>
          {props.onBack && <p className="kicker">For grown-ups</p>}
          <h2>{props.onBack ? 'Progress' : 'Practice progress'}</h2>
        </div>
        {props.onBack && (
          <button type="button" className="flat" onClick={props.onBack}>
            <Icon name="back" /> {props.backLabel ?? 'Back'}
          </button>
        )}
      </div>
      <div className="grid">
        {AREAS.map(([a, name]) => {
          const x = areas[a]
          return (
            <div key={a} className="progress-area stack">
              <h3>{name}</h3>
              <ul className="progress-list">
                <li>{ratioText('Seen', x.seen)}</li>
                <li>{ratioText('First try', x.firstTry)}</li>
                <li>Corrected · {x.corrected}</li>
                <li>{ratioText('On my own · Parent', x.ownParent)}</li>
                <li>{ratioText('On my own · Self', x.ownSelf)}</li>
                {x.aiChecked !== undefined && <li>Answer checked by AI · {x.aiChecked}</li>}
              </ul>
            </div>
          )
        })}
      </div>
      <h3>Cards to practise</h3>
      {list(toPractise, 'Nothing to practise yet.')}
      <h3>Not checked yet</h3>
      {list(notChecked, 'Every card played so far has been checked.')}
      <p>Counts come from finished rounds only.</p>
    </section>
  )
}
