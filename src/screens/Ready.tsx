import { useState } from 'react'
import type { Content } from '../content/types.ts'
import { audioEnded, audioState, playTrack, subscribeAudio, trackLength } from '../audio.ts'
import type { Draft } from '../session.ts'
import { Dialog, Icon } from '../ui/index.tsx'
import { subjectName } from './Garden.tsx'

type Check = 'not-yet' | 'checking' | 'ok' | 'failed'

/**
 * Plays the speaker test to its end while every recording of the test loads its length. Call from a tap.
 * A recording that fails blocks the start; one that gives no answer does not (iOS), as its player has its own Try again.
 */
function soundCheck(c: Content): Promise<boolean> {
  const played = new Promise<boolean>((resolve) => {
    let started = false
    const off = subscribeAudio(() => {
      const s = audioState()
      if (s === 'playing') started = true
      else if (s === 'error' || (s === 'idle' && started)) {
        off()
        resolve(s === 'idle' && audioEnded(c.soundCheck!))
      }
    })
  })
  playTrack(c.soundCheck!, 0)
  const tracks = [...new Set(c.groups.flatMap((g) => (g.audio ? [g.audio.src] : [])))]
  return Promise.all([played, ...tracks.map((src) => trackLength(src).then(() => true, (e: Error) => e.message === 'timeout'))]).then((r) => r.every(Boolean))
}

/** Before a new round of a practice test: what is in it, timer or not, and a sound check. */
export function Ready({ content: c, onStart, onBack }: { content: Content; onStart: (mode: Draft['mode']) => void; onBack: () => void }) {
  const [mode, setMode] = useState<'untimed' | 'timed'>('untimed')
  const [check, setCheck] = useState<Check>(c.soundCheck ? 'not-yet' : 'ok')
  const parts = new Map<string, number>()
  for (const g of c.groups) parts.set(g.section, (parts.get(g.section) ?? 0) + g.items.length)

  function test() {
    setCheck('checking')
    soundCheck(c).then((ok) => setCheck(ok ? 'ok' : 'failed'))
  }

  return (
    <Dialog title="Get ready" heading={c.title} onClose={onBack}>
      <div className="ready">
        <small>
          {subjectName(c.groups[0].subject)} · {[...parts.values()].reduce((a, b) => a + b, 0)} questions
        </small>
        <ul className="ready-parts">
          {[...parts].map(([section, n]) => (
            <li key={section}>
              <span>{section}</span>
              <span className="sr-only"> · </span>
              <b>{n}</b>
              <span className="sr-only"> questions</span>
            </li>
          ))}
        </ul>
      </div>
      {c.timeLimitMin ? (
        <>
          <div className="modes" role="group" aria-label="Timer">
            <button type="button" className="chip" aria-pressed={mode === 'untimed'} onClick={() => setMode('untimed')}>
              No timer
            </button>
            <button type="button" className="chip" aria-pressed={mode === 'timed'} onClick={() => setMode('timed')}>
              <Icon name="clock" /> {c.timeLimitMin} min
            </button>
          </div>
          <p>{mode === 'timed' ? 'The clock keeps running if you leave.' : 'You can stop and come back later.'}</p>
        </>
      ) : (
        <p>Take your time. You can come back later.</p>
      )}
      {c.soundCheck && check !== 'failed' && (
        <button type="button" className="listen" disabled={check === 'checking'} onClick={test}>
          <Icon name="sound" /> {check === 'checking' ? 'Listen…' : 'Test my sound'}
        </button>
      )}
      {c.soundCheck && check === 'ok' && <p role="status">If you heard the voice, you’re ready.</p>}
      {check === 'failed' && (
        <>
          <p className="error" role="alert">
            The sound didn’t play. Check your speakers, then try again.
          </p>
          <div className="row wrap">
            <button type="button" className="listen" onClick={test}>
              Try again
            </button>
            <button type="button" className="ghost" onClick={onBack}>
              Back
            </button>
          </div>
        </>
      )}
      <button type="button" className="action" disabled={check !== 'ok'} onClick={() => onStart(c.timeLimitMin ? mode : 'untimed')}>
        Start test <Icon name="arr" />
      </button>
    </Dialog>
  )
}
