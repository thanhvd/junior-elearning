import { useState, useSyncExternalStore } from 'react'
import type { Clip, ColourGroup, Group, LabelGroup, MapAnswer, MatchGroup, Point, SpellAnswer, SpellGroup } from '../content/types.ts'
import { audioState, playClip, stopAudio, subscribeAudio } from '../audio.ts'
import { lettersByX } from '../board.ts'
import type { Action, Draft } from '../session.ts'
import { Icon } from '../ui/index.tsx'
import { PictureBoard } from '../ui/PictureBoard.tsx'

const RUBBER = 'rubber'
const PAINT: Record<string, string> = {
  purple: '#9a59da', yellow: '#f9d238', blue: '#368ee8', orange: '#fa902a', green: '#5dba5b', pink: '#f474ad', red: '#ed4c3d',
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

interface GameProps<G extends Group> {
  g: G
  draft: Draft
  act: (a: Action) => void
}

export function Game({ g, draft, act }: GameProps<Group>) {
  switch (g.type) {
    case 'match':
      return <Match g={g} draft={draft} act={act} />
    case 'colour':
      return <Colour g={g} draft={draft} act={act} />
    case 'spell':
      return <Spell g={g} draft={draft} act={act} />
    case 'label':
      return <Label g={g} draft={draft} act={act} />
    default:
      return null // choice and write screens come with the practice tests
  }
}

export function ListenButton({ src, clip, n }: { src: string; clip: Clip; n: number }) {
  const state = useSyncExternalStore(subscribeAudio, audioState)
  const busy = state === 'playing' || state === 'loading'
  return (
    <div className="stack">
      <button type="button" className="listen" onClick={() => (busy ? stopAudio() : playClip(src, clip))}>
        <Icon name={busy ? 'stop' : 'sound'} />
        {state === 'playing' ? 'Stop' : state === 'loading' ? 'Loading…' : `Listen · ${n}`}
      </button>
      {state === 'error' && (
        <p className="error" role="alert">
          The sound didn’t play. Tap Listen to try again.
        </p>
      )}
    </div>
  )
}

/** Things to pick (names, colours, words) plus the rubber. Picking is temporary and never saved. */
function Options(props: {
  label: string
  items: { id: string; text: string; swatch?: string; used?: boolean }[]
  picked: string | null
  onPick: (id: string) => void
  status: string
}) {
  const chip = (id: string, text: string, swatch?: string, used?: boolean) => (
    <button key={id} type="button" className="chip" aria-pressed={props.picked === id} onClick={() => props.onPick(id)}>
      {swatch && <span className="swatch" style={{ background: swatch }} />}
      {text}
      {used && <Icon name="check" />}
    </button>
  )
  return (
    <div className="stack">
      <div className="chips" role="group" aria-label={props.label}>
        {props.items.map((i) => chip(i.id, i.text, i.swatch, i.used))}
        {chip(RUBBER, 'Rubber')}
      </div>
      <p className="status" aria-live="polite">
        {props.status}
      </p>
    </div>
  )
}

/** Shared "pick, then tap" rules. Returns the status line and the tap handler. */
function usePick(noun: string) {
  const [picked, setPicked] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const pick = (id: string, text: string) => {
    setPicked(id)
    setStatus(id === RUBBER ? 'You picked the rubber.' : `You picked ${text}.`)
  }
  const needPick = () => setStatus(`Pick a ${noun} first.`)
  return { picked, status, setStatus, pick, needPick }
}

function Match({ g, draft, act }: GameProps<MatchGroup>) {
  const map = (draft.answers[g.id] as MapAnswer | undefined) ?? {}
  const p = usePick('name')
  const letters = lettersByX(g.people.map((x) => x.at))
  const owner = (personId: string) => Object.keys(map).find((n) => map[n] === personId)
  const ex = g.example.person
  const q = draft.question

  function tap(personId: string) {
    const L = letters[g.people.findIndex((x) => x.id === personId)]
    const who = owner(personId)
    if (!p.picked) return p.needPick()
    if (p.picked === RUBBER) {
      if (who) act({ type: 'clear', groupId: g.id, key: who })
      return p.setStatus(who ? `Line removed from person ${L}.` : `Person ${L} has no line.`)
    }
    if (who && who !== p.picked) return p.setStatus(`${who} is on this person. Use the rubber first.`)
    act({ type: 'set', groupId: g.id, key: p.picked, value: personId })
    p.setStatus(`${p.picked} is on person ${L}.`)
  }

  return (
    <div className="work">
      <PictureBoard
        image={g.image}
        onTap={tap}
        targets={g.people.map((x, i) => {
          const who = owner(x.id)
          return { id: x.id, at: x.at, text: letters[i], label: `Person ${letters[i]}${who ? `, ${who}` : ''}` }
        })}
        lines={Object.entries(map).map(([, id]) => {
          const x = g.people.find((y) => y.id === id)!
          return { from: x.tag ?? x.at, to: x.at }
        })}
        marks={[
          ...Object.entries(map).map(([name, id]) => {
            const x = g.people.find((y) => y.id === id)!
            return { at: x.tag ?? x.at, text: name }
          }),
          // Sits just above the example person so it does not cover a neighbour. No person: the example is printed.
          ...(ex ? [{ at: [ex.at[0], ex.at[1] - 0.1] as Point, text: `${g.example.name} · Example`, fill: '#5a6b7a' }] : []),
        ]}
      />
      <div className="stack">
        <ListenButton src={g.audio!.src} clip={g.items[q].clip!} n={q + 1} />
        <Options label="Names" picked={p.picked} status={p.status} onPick={(id) => p.pick(id, id)}
          items={g.names.map((n) => ({ id: n, text: n, used: n in map }))} />
      </div>
    </div>
  )
}

function Colour({ g, draft, act }: GameProps<ColourGroup>) {
  const map = (draft.answers[g.id] as MapAnswer | undefined) ?? {}
  const p = usePick('colour')
  const numbers = lettersByX(g.targets.map((t) => t.at)).map((l) => l.charCodeAt(0) - 64)
  const ex = g.example.target
  const q = draft.question

  function tap(id: string) {
    const n = numbers[g.targets.findIndex((t) => t.id === id)]
    if (!p.picked) return p.needPick()
    if (p.picked === RUBBER) {
      if (map[id]) act({ type: 'clear', groupId: g.id, key: id })
      return p.setStatus(map[id] ? `Colour removed from lorry ${n}.` : `Lorry ${n} has no colour.`)
    }
    act({ type: 'set', groupId: g.id, key: id, value: p.picked })
    p.setStatus(`Lorry ${n} is ${p.picked}.`)
  }

  return (
    <div className="work">
      <PictureBoard
        image={g.image}
        onTap={tap}
        targets={g.targets.map((t, i) => ({
          id: t.id,
          at: t.at,
          fill: map[t.id] && PAINT[map[t.id]],
          caption: map[t.id] && cap(map[t.id]),
          label: `Lorry ${numbers[i]}${map[t.id] ? `, ${cap(map[t.id])}` : ''}`,
        }))}
        marks={ex ? [{ at: ex.at, text: `${cap(g.example.colour)} · Example`, fill: `${PAINT[g.example.colour]}dd` }] : []}
      />
      <div className="stack">
        <ListenButton src={g.audio!.src} clip={g.items[q].clip!} n={q + 1} />
        <Options label="Colours" picked={p.picked} status={p.status} onPick={(id) => p.pick(id, cap(id))}
          items={g.colours.map((c) => ({ id: c, text: cap(c), swatch: PAINT[c] }))} />
      </div>
    </div>
  )
}

function Spell({ g, draft, act }: GameProps<SpellGroup>) {
  const it = g.items[0] // Discovery Garden: one word
  const placed = (draft.answers[g.id] as SpellAnswer | undefined)?.[it.id] ?? []
  const text = (id: string) => it.tiles.find((t) => t.id === id)!.text
  const tiles = { groupId: g.id, itemId: it.id }
  return (
    <div className="work">
      <div className="picture spell-picture">
        <img src={g.image!.src} alt={g.image!.alt} />
      </div>
      <div className="stack">
        <div className="tiles" role="group" aria-label="Your word">
          {Array.from({ length: it.tiles.length }, (_, i) =>
            placed[i] ? (
              <button key={i} type="button" className="tile placed" aria-label={`Remove letter ${text(placed[i])}`}
                onClick={() => act({ type: 'remove-tile', ...tiles, index: i })}>
                {text(placed[i])}
              </button>
            ) : (
              <button key={i} type="button" className="tile empty" aria-label={`Empty box ${i + 1}`} disabled />
            ),
          )}
        </div>
        <div className="tiles" role="group" aria-label="Letters">
          {it.tiles.map((t) => (
            <button key={t.id} type="button" className="tile" disabled={placed.includes(t.id)}
              onClick={() => act({ type: 'place-tile', ...tiles, tileId: t.id })}>
              {t.text}
            </button>
          ))}
        </div>
        <button type="button" className="ghost" onClick={() => act({ type: 'reset-tiles', ...tiles })}>
          <Icon name="undo" /> Start over
        </button>
      </div>
    </div>
  )
}

function Label({ g, draft, act }: GameProps<LabelGroup>) {
  const map = (draft.answers[g.id] as MapAnswer | undefined) ?? {}
  const p = usePick('word')
  const word = (labelId: string) => g.labels.find((l) => l.id === labelId)!.word

  function tap(slotId: string) {
    const n = g.slots.findIndex((s) => s.id === slotId) + 1
    if (!p.picked) return p.needPick()
    if (p.picked === RUBBER) {
      if (map[slotId]) act({ type: 'clear', groupId: g.id, key: slotId })
      return p.setStatus(map[slotId] ? `Box ${n} is empty now.` : `Box ${n} is already empty.`)
    }
    act({ type: 'set', groupId: g.id, key: slotId, value: p.picked })
    p.setStatus(`Box ${n} says ${word(p.picked)}.`)
  }

  return (
    <div className="work">
      <PictureBoard
        image={g.image}
        onTap={tap}
        targets={g.slots.map((s, i) => ({
          id: s.id,
          at: s.at,
          pill: true,
          text: map[s.id] ? `${i + 1} · ${word(map[s.id])}` : `${i + 1}`,
          label: `Box ${i + 1}${map[s.id] ? `, ${word(map[s.id])}` : ''}`,
        }))}
      />
      <Options label="Words" picked={p.picked} status={p.status} onPick={(id) => p.pick(id, id === RUBBER ? id : word(id))}
        items={g.labels.map((l) => ({ id: l.id, text: l.word }))} />
    </div>
  )
}
