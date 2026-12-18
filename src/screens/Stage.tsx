import { useEffect } from 'react'
import type { Content, Group } from '../content/types.ts'
import { stopAudio } from '../audio.ts'
import { questionCount, type Action, type Draft } from '../session.ts'
import { answered } from '../scoring.ts'
import { Icon } from '../ui/index.tsx'
import { subjectName } from './Garden.tsx'
import { Game } from './games.tsx'
import { spellOrder } from '../content/check.ts'

/** One stage: header, question switcher, the game, and the way on. */
export function Stage(props: { content: Content; draft: Draft; act: (a: Action) => void; onGarden: () => void }) {
  const { content, draft, act } = props
  const index = content.groups.findIndex((g) => g.id === draft.stageId)
  const g = content.groups[index]
  const q = draft.question
  const count = questionCount(g)
  const done = answered(g, draft.answers[g.id])
  useEffect(() => stopAudio, [g.id, q]) // stop on question change, stage change and leaving the screen

  function next() {
    if (q < count - 1) return act({ type: 'go', stageId: g.id, question: q + 1 })
    const following = content.groups[index + 1]
    if (following) return act({ type: 'go', stageId: following.id, question: 0 })
    props.onGarden()
  }

  return (
    <section className="card stack">
      <div className="between">
        <div>
          <p className="kicker">
            Game {index + 1} of {content.groups.length} · {subjectName(g.subject)}
          </p>
          <h2>{g.title}</h2>
        </div>
        {count > 1 && (
          <nav className="nums" aria-label="Questions">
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
        )}
      </div>
      <p>{g.instruction}</p>
      <Game key={g.id} g={g} draft={draft} act={act} />
      {import.meta.env.DEV && location.search.includes('dev') && <DevTools g={g} q={q} act={act} />}
      <div className="between">
        <button type="button" className="ghost" onClick={props.onGarden}>
          <Icon name="home" /> Back to garden
        </button>
        <button type="button" className="action" onClick={next}>
          Next <Icon name="arr" />
        </button>
      </div>
    </section>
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
    if (g.type === 'choice' || g.type === 'write') return
    const items = g.type === 'label' ? g.items : [g.items[q]]
    for (const it of items) act({ type: 'set', groupId: g.id, key: it.ref!, value: g.key[it.ref!] })
  }
  function clear() {
    if (g.type === 'spell') return act({ type: 'reset-tiles', groupId: g.id, itemId: g.items[q].id })
    if (g.type === 'choice' || g.type === 'write') return
    const items = g.type === 'label' ? g.items : [g.items[q]]
    for (const it of items) act({ type: 'clear', groupId: g.id, key: it.ref! })
  }
  return (
    <div className="row">
      <button type="button" onClick={fill}>
        Dev: fill
      </button>
      <button type="button" onClick={clear}>
        Dev: clear
      </button>
    </div>
  )
}
