import { useEffect, useRef } from 'react'
import type { Content, Group } from '../content/types.ts'
import { stopAudio } from '../audio.ts'
import { questionCount, totalItems, totalProgress, type Action, type Draft } from '../session.ts'
import { answered } from '../scoring.ts'
import { Icon } from '../ui/index.tsx'
import { subjectName } from './Garden.tsx'
import { Game } from './games.tsx'
import { keyAnswers, spellOrder } from '../content/check.ts'

/** One stage: header, question switcher, the game, and the way on. */
export function Stage(props: { content: Content; draft: Draft; act: (a: Action) => void; onGarden: () => void; onCheck: () => void }) {
  const { content, draft, act } = props
  const index = content.groups.findIndex((g) => g.id === draft.stageId)
  const g = content.groups[index]
  const q = draft.question
  const count = questionCount(g)
  const done = answered(g, draft.answers[g.id])
  // Clips stop on question change; a full recording plays on across its task. Both stop on stage change and leaving.
  useEffect(() => stopAudio, [g.id, g.items.some((it) => it.clip) ? q : 0])

  // Phones: the question row scrolls on its own, so bring the current question into view (no glide with reduced motion).
  const numsRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce'
    numsRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }, [g.id, q])

  const following = content.groups[index + 1]
  const go = (stageId: string, question: number) => act({ type: 'go', stageId, question })
  // Discovery Garden keeps its game header; the practice tests show the task number as printed in its section.
  const kicker = content.quest
    ? `Garden Quest ${content.quest.questNo} · ${content.title} · Task ${index + 1}`
    : content.testId === 'discovery-garden'
      ? `Game ${index + 1} of ${content.groups.length} · ${subjectName(g.subject)}`
      : `${content.title} · ${g.section} · Task ${content.groups.filter((x, i) => x.section === g.section && i <= index).length}`

  function next() {
    if (q < count - 1) return go(g.id, q + 1)
    if (following) return go(following.id, 0)
    props.onCheck()
  }
  function back() {
    if (q > 0) return go(g.id, q - 1)
    const before = content.groups[index - 1]
    if (before) return go(before.id, questionCount(before) - 1)
    props.onGarden()
  }
  function clear() {
    const it = g.items[q]
    if (g.type === 'choice') act({ type: 'clear', groupId: g.id, key: it.id })
    if (g.type === 'write') act({ type: 'type', groupId: g.id, itemId: it.id, text: '' })
  }

  const p1 = content.testId === 'discovery-garden' // PHASE-1 layout; the practice tests and the quest use PHASE-2/4's one-row top
  const answeredNow = totalProgress(content, draft)
  const total = totalItems(content)
  const home = content.quest ? 'Map' : 'Home'
  const nums = count > 1 && (
    <nav ref={numsRef} className="nums" aria-label="Questions">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          className={'num' + (done[i] ? ' done' : '')}
          aria-current={i === q ? 'step' : undefined}
          aria-label={`Question ${i + 1}${done[i] ? ', answered' : ''}`}
          onClick={() => act({ type: 'go', stageId: g.id, question: i })}
        >
          {i + 1}
          {done[i] && <Icon name="check" />}
        </button>
      ))}
    </nav>
  )

  return (
    <section className={'card stage' + (p1 ? '' : ' exam')}>
      {p1 ? (
        <>
          <div className="between top">
            <div>
              <p className="kicker">
                Game {index + 1} of {content.groups.length} <span className="meta">· {subjectName(g.subject)}</span>
              </p>
              <h2>{g.title}</h2>
            </div>
            {nums}
          </div>
          <div className="help">
            <p className="instruction">{g.instruction}</p>
            <button type="button" className="ghost" onClick={props.onGarden}>
              <Icon name="home" /> {home}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="testtop">
            <p className="kicker">{kicker}</p>
            <div className="bar" aria-hidden="true">
              <div style={{ width: `${(answeredNow * 100) / total}%` }} />
            </div>
            <b className="count">
              {answeredNow}/{total}
              <span className="sr-only"> answered</span>
            </b>
            {!content.quest && <Clock deadlineAt={draft.deadlineAt} />}
            <button type="button" className="flat" onClick={props.onGarden}>
              <Icon name="home" /> {home}
            </button>
          </div>
          <div className="taskhead">
            <h2>{g.title}</h2>
            {nums}
          </div>
          <p className="instruction">{g.instruction}</p>
        </>
      )}
      {'example' in g && typeof g.example === 'string' && <p className="example">Example · {g.example}</p>}
      <Game key={g.id} g={g} draft={draft} act={act} />
      {import.meta.env.DEV && location.search.includes('dev') && <DevTools g={g} q={q} act={act} />}
      <div className="bottom">
        <button type="button" className="flat" onClick={back}>
          <Icon name="back" /> Back
        </button>
        {p1 && (
          <small>
            {answeredNow}/{total} done
          </small>
        )}
        <button type="button" className="ghost" onClick={props.onCheck}>
          All tasks
        </button>
        {(g.type === 'choice' || g.type === 'write') && (
          <button type="button" className="ghost" onClick={clear}>
            Clear
          </button>
        )}
        <button type="button" className="action" onClick={next}>
          {q < count - 1 ? 'Next' : following ? 'Next task' : 'Check my work'} <Icon name="arr" />
        </button>
      </div>
    </section>
  )
}

const FIVE_MIN = 300_000

/** Time left, always worked out from the deadline. App redraws every second while a timed round is open. */
function Clock({ deadlineAt }: { deadlineAt?: number }) {
  if (deadlineAt === undefined)
    return (
      <span className="clock">
        <Icon name="clock" /> No timer
      </span>
    )
  const left = Math.max(0, deadlineAt - Date.now())
  const s = Math.ceil(left / 1000)
  const low = left <= FIVE_MIN
  return (
    <span className={'clock' + (low ? ' clock-low' : '')}>
      <Icon name="clock" />
      <span role="timer" aria-label="Time left">
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
      </span>
      {/* Changes once, so a screen reader says it once. No sound. */}
      <span aria-live="polite">{low ? '5 minutes left' : ''}</span>
    </span>
  )
}

/** Dev-only (?dev): fills or clears the current question so saving can be tested before the games exist. */
function DevTools({ g, q, act }: { g: Group; q: number; act: (a: Action) => void }) {
  function fill() {
    if (g.type === 'spell') {
      const it = g.items[q]
      act({ type: 'reset-tiles', groupId: g.id, itemId: it.id })
      for (const tileId of spellOrder(it, g.join)!) act({ type: 'place-tile', groupId: g.id, itemId: it.id, tileId })
      return
    }
    if (g.type === 'choice') return act({ type: 'set', groupId: g.id, key: g.items[q].id, value: g.items[q].key })
    if (g.type === 'write') {
      const text = (keyAnswers({ groups: [g] } as Content)[g.id] as Record<string, string>)[g.items[q].id]
      return act({ type: 'type', groupId: g.id, itemId: g.items[q].id, text })
    }
    const items = g.type === 'label' ? g.items : [g.items[q]]
    for (const it of items) act({ type: 'set', groupId: g.id, key: it.ref!, value: g.key[it.ref!] })
  }
  function clear() {
    if (g.type === 'spell') return act({ type: 'reset-tiles', groupId: g.id, itemId: g.items[q].id })
    if (g.type === 'choice') return act({ type: 'clear', groupId: g.id, key: g.items[q].id })
    if (g.type === 'write') return act({ type: 'type', groupId: g.id, itemId: g.items[q].id, text: '' })
    const items = g.type === 'label' ? g.items : [g.items[q]]
    for (const it of items) act({ type: 'clear', groupId: g.id, key: it.ref! })
  }
  return (
    <div className="row">
      <button type="button" className="flat" onClick={fill}>
        Dev: fill
      </button>
      <button type="button" className="flat" onClick={clear}>
        Dev: clear
      </button>
    </div>
  )
}
