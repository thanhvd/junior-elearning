import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ChoiceGroup, Clip, ColourGroup, Group, LabelGroup, MapAnswer, MatchGroup, Point, SpellAnswer, SpellGroup, WriteGroup } from '../content/types.ts'
import { blanks, fillMask, joinTiles } from '../scoring.ts'
import { audioDuration, audioEnded, audioSrc, audioState, audioTime, playClip, playTrack, stopAudio, subscribeAudio, trackLength } from '../audio.ts'
import { lettersByX } from '../board.ts'
import type { Action, Draft } from '../session.ts'
import { Icon, SpeakButton, Toast, ZoomPicture } from '../ui/index.tsx'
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
  /** Practice cards once done: every control is off. */
  locked?: boolean
  /** Alt text of the item picture; default "Picture for question n". Never names the thing. Practice cards pass it, and their pictures open bigger. */
  alt?: string
}

export function Game({ g, draft, act, locked, alt }: GameProps<Group>) {
  switch (g.type) {
    case 'match':
      return <Match g={g} draft={draft} act={act} />
    case 'colour':
      return <Colour g={g} draft={draft} act={act} />
    case 'spell':
      return <Spell g={g} draft={draft} act={act} locked={locked} alt={alt} />
    case 'label':
      return <Label g={g} draft={draft} act={act} />
    case 'choice':
      return <Choice key={draft.question} g={g} draft={draft} act={act} locked={locked} alt={alt} />
    case 'write':
      return <Write key={draft.question} g={g} draft={draft} act={act} locked={locked} alt={alt} />
  }
}

export function ListenButton({ src, clip, n }: { src: string; clip: Clip; n: number }) {
  useSyncExternalStore(subscribeAudio, () => `${audioState()}:${audioSrc()}`) // redraw when another sound (or the voice) takes over
  const state = audioSrc() === src ? audioState() : 'idle'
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

const mmss = (s: number | null) => (s === null ? '–:––' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`)

/**
 * The whole recording of a listening task. Its place is saved in the draft every 5 seconds and whenever it stops
 * (Pause, a dialog, hiding the page, switching player, leaving the task). Timed rounds play each recording once.
 */
export function TrackPlayer({ g, draft, act }: GameProps<Group>) {
  const src = g.audio!.src
  const mine = () => audioSrc() === src
  useSyncExternalStore(subscribeAudio, () => `${audioState()}:${mine() ? Math.floor(audioTime()) : -1}`)
  const state = mine() ? audioState() : 'idle'
  const saved = draft.audio?.[g.id]
  const timed = draft.mode === 'timed'
  const [length, setLength] = useState<number | null>(null)
  useEffect(() => void trackLength(src).then(setLength, () => {}), [src])
  const latest = useRef({ act, at: saved?.at ?? 0 })
  latest.current = { act, at: saved?.at ?? 0 }

  useEffect(() => {
    let prev = audioState()
    let last = -1
    const save = (at: number, extra: { done?: true; error?: true } = {}) => {
      last = at
      latest.current.act({ type: 'audio', groupId: g.id, at, ...extra })
    }
    const off = subscribeAudio(() => {
      const s = audioState()
      if (mine()) {
        if (prev === 'playing' && s !== 'playing') save(audioTime(), { ...(audioEnded(src) && { done: true }), ...(s === 'error' && { error: true }) })
        else if (prev === 'loading' && s === 'error') save(latest.current.at, { error: true }) // never started: keep the old place
        else if (s === 'playing' && Math.abs(audioTime() - last) >= 5) save(audioTime())
      }
      prev = s
    })
    return () => {
      // Leaving the task (or the screen): stop while still listening, so the place is saved.
      if (mine() && (audioState() === 'playing' || audioState() === 'loading')) stopAudio()
      off()
    }
  }, [g.id, src])

  const busy = state === 'playing' || state === 'loading'
  const at = state === 'playing' ? audioTime() : (saved?.at ?? 0)
  const played = timed && saved?.done && !saved.errors
  const from = !timed && saved?.done ? 0 : (saved?.at ?? 0)
  const total = (mine() && audioDuration()) || length
  return (
    <div className="audiobox">
      <div className="player">
        {state === 'error' ? (
          <button type="button" className="play" onClick={() => playTrack(src, saved?.at ?? 0)}>
            <Icon name="sound" /> Try again
          </button>
        ) : played ? (
          <button type="button" className="play" disabled>
            <Icon name="check" /> Played
          </button>
        ) : (
          <button type="button" className="play" onClick={() => (busy ? stopAudio() : playTrack(src, from))}>
            <Icon name={busy ? 'stop' : 'play'} />
            {state === 'playing' ? 'Pause' : state === 'loading' ? 'Loading…' : 'Play'}
          </button>
        )}
        <span className="track-time">
          {mmss(at)} / {mmss(total && Math.round(total))}
        </span>
        <span className="track" aria-hidden="true">
          <span style={{ width: `${total ? Math.min(100, (at * 100) / total) : 0}%` }} />
        </span>
        {!timed && at > 0 && (
          <button type="button" className="flat" onClick={() => playTrack(src, 0)}>
            Start again
          </button>
        )}
      </div>
      <small>Full recording</small>
      {state === 'error' && (
        <p className="error" role="alert">
          The recording didn’t play. Tap Try again.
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
  status: { text: string; at: number }
  /** The printed example, shown but never picked. */
  locked?: string
  /** PHASE-2 side heading, e.g. "Pick a name. Tap a person." */
  hint?: string
}) {
  const chip = (id: string, text: string, swatch?: string, used?: boolean) => (
    <button key={id} type="button" className={'chip' + (used ? ' taken' : '')} aria-pressed={props.picked === id} onClick={() => props.onPick(id)}>
      {swatch ? (
        <>
          <span className="swatch" style={{ background: swatch }} />
          <span className="sr-only">{text}</span>
        </>
      ) : (
        text
      )}
      {used && <Icon name="check" />}
    </button>
  )
  return (
    <>
      {props.hint && <p className="side-hint">{props.hint}</p>}
      <div className="options" role="group" aria-label={props.label}>
        {props.locked && (
          <button type="button" className="chip example-chip" disabled>
            {props.locked}
          </button>
        )}
        {props.items.map((i) => chip(i.id, i.text, i.swatch, i.used))}
        {chip(RUBBER, 'Rubber')}
      </div>
      <Toast text={props.status.text} at={props.status.at} />
    </>
  )
}

/** Shared "pick, then tap" rules. Returns the hint (shown as a toast) and the tap handler. */
function usePick(noun: string) {
  const [picked, setPicked] = useState<string | null>(null)
  const [status, setHint] = useState({ text: '', at: 0 })
  const setStatus = (text: string) => setHint((s) => ({ text, at: s.at + 1 }))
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

  const track = !g.items[q].clip && g.audio
  return (
    <>
      {track && <TrackPlayer g={g} draft={draft} act={act} />}
      <PictureBoard
        image={g.image}
        onTap={tap}
        still={draft.testId !== 'discovery-garden'}
        targets={g.people.map((x, i) => {
          const who = owner(x.id)
          return { id: x.id, at: x.at, text: letters[i], done: !!who, current: draft.testId === 'discovery-garden' && !!who && who === g.items[q].ref, label: `Person ${letters[i]}${who ? `, ${who}` : ''}` }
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
          ...(ex ? [{ at: [ex.at[0], ex.at[1] - 0.1] as Point, text: `${g.example.name} · Example`, fill: '#687b88' }] : []),
        ]}
        side={
          <>
            {g.items[q].clip && <ListenButton src={g.audio!.src} clip={g.items[q].clip} n={q + 1} />}
            <Options label="Names" picked={p.picked} status={p.status} onPick={(id) => p.pick(id, id)} hint={track ? 'Pick a name. Tap a person.' : undefined}
              locked={ex ? undefined : `${g.example.name} · Example`} items={g.names.map((n) => ({ id: n, text: n, used: n in map }))} />
          </>
        }
      />
    </>
  )
}

function Colour({ g, draft, act }: GameProps<ColourGroup>) {
  const map = (draft.answers[g.id] as MapAnswer | undefined) ?? {}
  const p = usePick('colour')
  const numbers = lettersByX(g.targets.map((t) => t.at)).map((l) => l.charCodeAt(0) - 64)
  const ex = g.example.target
  const q = draft.question
  const noun = /lorry/i.test(g.instruction) ? 'Lorry' : 'Thing' // the target labels describe the answer, so number them

  function tap(id: string) {
    const n = numbers[g.targets.findIndex((t) => t.id === id)]
    if (!p.picked) return p.needPick()
    if (p.picked === RUBBER) {
      if (map[id]) act({ type: 'clear', groupId: g.id, key: id })
      return p.setStatus(map[id] ? `Colour removed from ${noun.toLowerCase()} ${n}.` : `${noun} ${n} has no colour.`)
    }
    act({ type: 'set', groupId: g.id, key: id, value: p.picked })
    p.setStatus(`${noun} ${n} is ${p.picked}.`)
  }

  const track = !g.items[q].clip && g.audio
  return (
    <>
      {track && <TrackPlayer g={g} draft={draft} act={act} />}
      <PictureBoard
        image={g.image}
        onTap={tap}
        still={draft.testId !== 'discovery-garden'}
        targets={g.targets.map((t, i) => ({
          id: t.id,
          at: t.at,
          box: noun === 'Lorry',
          // No `current` ring here: a colour answer is stored per thing, so the ring could only come from the key (items[q].ref).
          fill: map[t.id] && PAINT[map[t.id]],
          caption: map[t.id] && cap(map[t.id]),
          label: `${noun} ${numbers[i]}${map[t.id] ? `, ${cap(map[t.id])}` : ''}`,
        }))}
        marks={ex ? [{ at: ex.at, text: `${cap(g.example.colour)} · Example`, fill: `${PAINT[g.example.colour]}dd` }] : []}
        side={
          <>
            {g.items[q].clip && <ListenButton src={g.audio!.src} clip={g.items[q].clip} n={q + 1} />}
            {!ex && <p className="example">Example · {cap(g.example.colour)}</p>}
            <Options label="Colours" picked={p.picked} status={p.status} onPick={(id) => p.pick(id, cap(id))} hint={track ? 'Pick a colour. Tap a thing.' : undefined}
              items={g.colours.map((c) => ({ id: c, text: cap(c), swatch: PAINT[c] }))} />
          </>
        }
      />
    </>
  )
}

const isLetter = (ch: string) => /\p{L}/u.test(ch)

/** One item per screen. letters: non-letters of the key are fixed boxes. words: the sentence so far shows above the boxes. */
function Spell({ g, draft, act, locked, alt }: GameProps<SpellGroup>) {
  const q = draft.question
  const it = g.items[q]
  const placed = (draft.answers[g.id] as SpellAnswer | undefined)?.[it.id] ?? []
  const text = (id: string) => it.tiles.find((t) => t.id === id)!.text
  const tiles = { groupId: g.id, itemId: it.id }
  const words = g.join === 'words'
  const box = (i: number) =>
    placed[i] ? (
      <button key={i} type="button" className={'tile placed' + (words ? ' wide' : '')} aria-label={`Remove ${words ? '' : 'letter '}${text(placed[i])}`}
        disabled={locked} onClick={() => act({ type: 'remove-tile', ...tiles, index: i })}>
        {text(placed[i])}
      </button>
    ) : (
      <button key={i} type="button" className={'tile empty' + (words ? ' wide' : '')} aria-label={`Empty box ${i + 1}`} disabled />
    )
  let n = 0 // letter boxes so far
  const row = words ? it.tiles.map((_, i) => box(i)) : [...it.key].map((ch, i) => (isLetter(ch) ? box(n++) : <span key={'f' + i} className="tile fixed">{ch}</span>))
  const picture = it.image ? { src: it.image, alt: alt ?? `Picture for question ${q + 1}` } : g.image
  return (
    <div className="spell">
      {picture && (
        <div className="spell-picture">{alt ? <ZoomPicture src={picture.src} alt={picture.alt} /> : <img className="goat" src={picture.src} alt={picture.alt} />}</div>
      )}
      <>
        {words && <p className="sentence">{joinTiles(it, placed, 'words') || '\u00a0'}</p>}
        <div className="tiles" role="group" aria-label={words ? 'Your sentence' : 'Your word'}>
          {row}
        </div>
        <div className="tiles" role="group" aria-label={words ? 'Words' : 'Letters'}>
          {it.tiles.map((t) => (
            <button key={t.id} type="button" className={'tile letter' + (words ? ' wide' : '')} disabled={locked || placed.includes(t.id)}
              onClick={() => act({ type: 'place-tile', ...tiles, tileId: t.id })}>
              {t.text}
            </button>
          ))}
        </div>
        {!locked && (
          <button type="button" className="ghost" onClick={() => act({ type: 'reset-tiles', ...tiles })}>
            <Icon name="undo" /> Start over
          </button>
        )}
      </>
    </div>
  )
}

const itemPicture = (src: string | undefined, q: number, alt?: string) =>
  src && (
    <div className="item-picture">{alt ? <ZoomPicture src={src} alt={alt} /> : <img className="figure" src={src} alt={`Picture for question ${q + 1}`} />}</div>
  )

const COUNT = ['', 'one', 'two', 'three', 'four', 'five']

/** One option per item, or several (multi). In a question–answer match, an option used elsewhere says where and is not taken. */
function Choice({ g, draft, act, locked, alt }: GameProps<ChoiceGroup>) {
  const map = (draft.answers[g.id] as MapAnswer | undefined) ?? {}
  const q = draft.question
  const it = g.items[q]
  const [taken, setTaken] = useState(-1) // question index holding the option just tapped
  const [tip, setTip] = useState(0) // counts taps on a taken option, so the hint shows again
  const holder = (o: string) => (g.unique ? g.items.findIndex((x) => x.id !== it.id && map[x.id] === o) : -1)
  const name = (o: string) => (o === '✓' ? 'Tick' : o === '✗' ? 'Cross' : undefined)
  const inner = (
    <>
        {g.passage && (
          <div className="passage">
            {g.passage.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        )}
        {it.prompt && <p className="prompt">{it.prompt}</p>}
        {/* Word Garden "Listen and find": the word is only spoken, never shown before the card is done. */}
        {it.say && <SpeakButton text={it.say} label="Listen" />}
        {g.multi && <p>Choose {COUNT[it.key.split(' + ').length]}.</p>}
        <div className={`choices group${g.pictures ? ' pictures' : ''}`} role="group" aria-label="Answers">
          {(it.options ?? g.options ?? []).map((o, n) => {
            const h = holder(o)
            const on = g.multi ? (map[it.id]?.split(' + ') ?? []).includes(o) : map[it.id] === o
            return (
              <button key={o} type="button" className={`chip choice answerOpt${g.pictures ? ' picture-opt' : ''}`} aria-pressed={on} disabled={locked}
                aria-label={g.pictures ? `Picture ${n + 1}` : name(o) && `${name(o)}${h >= 0 ? `, used in question ${h + 1}` : ''}`}
                onClick={() =>
                  g.multi
                    ? act({ type: 'toggle', groupId: g.id, key: it.id, value: o })
                    : h >= 0 ? (setTaken(h), setTip((n) => n + 1)) : (setTaken(-1), act({ type: 'set', groupId: g.id, key: it.id, value: o }))
                }>
                {on && <Icon name="check" />}
                {g.pictures ? <img src={g.pictures[o]} alt="" /> : <span>
                  {o}
                  {h >= 0 && <small>Used in question {h + 1}</small>}
                </span>}
              </button>
            )
          })}
        </div>
        <Toast text={taken >= 0 ? `That answer is in question ${taken + 1}.` : ''} at={tip} />
        {taken >= 0 && (
          <button type="button" className="flat" onClick={() => act({ type: 'go', stageId: g.id, question: taken })}>
            Go to question {taken + 1} <Icon name="arr" />
          </button>
        )}
    </>
  )
  // A picture for the whole task (e.g. a scene with numbered things): picture left, answers in the side column (PHASE-2).
  if (!it.image && g.image) return <PictureBoard image={g.image} targets={[]} onTap={() => {}} still side={inner} />
  return (
    <div className="problem">
      {itemPicture(it.image, q, alt)}
      {inner}
    </div>
  )
}

/** Typed answers: only the missing letters of a pattern, or a word with a word bank to read (never to tap). */
function Write({ g, draft, act, locked, alt }: GameProps<WriteGroup>) {
  const map = (draft.answers[g.id] as MapAnswer | undefined) ?? {}
  const q = draft.question
  const it = g.items[q]
  const value = map[it.id] ?? ''
  return (
    <div className="problem">
      {itemPicture(it.image, q, alt)}
      <>
        {it.prompt && <p className="prompt">{it.prompt}</p>}
        {it.mask && <p className="mask word">{[...fillMask(it.mask, value)].join(' ')}</p>}
        {!it.mask && g.bank && (
          <div className="bank">
            {g.bank.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
        )}
        <input
          className="answer-input field"
          aria-label={it.mask ? 'Missing letters' : 'Your word'}
          maxLength={it.mask ? blanks(it.mask) : 24}
          value={value}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          readOnly={locked}
          onChange={(e) => act({ type: 'type', groupId: g.id, itemId: it.id, text: e.currentTarget.value })}
          onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'center' })}
        />
      </>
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
    <PictureBoard
        image={g.image}
        onTap={tap}
        still={draft.testId !== 'discovery-garden'}
        targets={g.slots.map((s, i) => ({
          id: s.id,
          at: s.at,
          pill: true,
          done: !!map[s.id],
          text: map[s.id] ? `${i + 1} · ${word(map[s.id])}` : `${i + 1}`,
          label: `Box ${i + 1}${map[s.id] ? `, ${word(map[s.id])}` : ''}`,
        }))}
        side={
          <Options label="Words" picked={p.picked} status={p.status} onPick={(id) => p.pick(id, id === RUBBER ? id : word(id))} hint="Parts of a plant"
            items={g.labels.map((l) => ({ id: l.id, text: l.word }))} />
        }
      />
  )
}
