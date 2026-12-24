import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AVATARS, type AvatarId } from '../profiles.ts'
import { audioSrc, audioState, speak, stopAudio, subscribeAudio } from '../audio.ts'
import { avatarBg, avatarNames, avatarSvg, homeSkySvg, iconPaths, logoSvg, sceneSvg } from './art.ts'

export type IconName = keyof typeof iconPaths

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="ic" aria-hidden="true" viewBox="0 0 24 24">
      <path d={iconPaths[name]} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// The SVG strings come from our own art.ts, never from user input.
export const Logo = () => <span dangerouslySetInnerHTML={{ __html: logoSvg }} />
/** A decorative picture from art.ts, hidden from screen readers; size it with `.art` + its own class. */
export const Art = ({ svg, className = '' }: { svg: string; className?: string }) => (
  <span className={`art ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
)

export function Avatar({ id }: { id: AvatarId }) {
  const i = AVATARS.indexOf(id)
  return <span className="avatar" style={{ background: avatarBg[i] }} dangerouslySetInnerHTML={{ __html: avatarSvg[i] }} />
}
export const avatarName = (id: AvatarId) => avatarNames[AVATARS.indexOf(id)]

export function AvatarPicker({ value, onChange }: { value: AvatarId; onChange: (id: AvatarId) => void }) {
  return (
    <div className="avatars" role="group" aria-label="Pick a buddy">
      {AVATARS.map((id) => (
        <button key={id} type="button" className="pick" aria-label={avatarName(id)} aria-pressed={value === id} onClick={() => onChange(id)}>
          <Avatar id={id} />
          {value === id && (
            <span className="tick">
              <Icon name="check" />
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  return (
    <div>
      <div className="between">
        <b>{label}</b>
        <span>
          {done}/{total}
        </span>
      </div>
      <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div style={{ width: `${(done * 100) / total}%` }} />
      </div>
    </div>
  )
}

export const Notice = ({ children }: { children: ReactNode }) => (
  <div className="notice" role="alert">
    {children}
  </div>
)

/** Native <dialog>: Escape and the Close button both call onClose. `heading` shows other words than its name (e.g. the test's title on Get ready). */
export function Dialog({ title, heading, kicker, onClose, children }: { title: string; heading?: string; kicker?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const opener = useRef<Element | null>(null)
  useEffect(() => {
    // No close() on cleanup: it fires onClose, which StrictMode's re-run would turn into an instant close.
    opener.current ??= document.activeElement // before showModal moves focus in
    stopAudio()
    if (!ref.current!.open) ref.current!.showModal()
    ref.current!.querySelector<HTMLElement>('[data-autofocus]')?.focus() // React's autoFocus runs before showModal, which moves focus to Close
  }, [])
  // Closed with Escape or Close: focus goes back to what opened it, unless the parent already put it somewhere.
  const close = () => {
    onClose()
    setTimeout(() => {
      if (document.activeElement === document.body && opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus()
    })
  }
  return (
    <dialog ref={ref} aria-label={title} onClose={close} onCancel={(e) => (e.preventDefault(), close())}>
      <div className="stack">
        <div className="between">
          <div>
            {kicker && <p className="kicker">{kicker}</p>}
            <h2>{heading ?? title}</h2>
          </div>
          <button type="button" className="square" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

/** A card picture that opens bigger in a dialog; closing it puts focus back on the picture. */
export function ZoomPicture({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const was = useRef(false)
  useEffect(() => {
    if (was.current && !open) btn.current?.focus()
    was.current = open
  }, [open])
  return (
    <>
      <button ref={btn} type="button" className="zoom" aria-label="Show a bigger picture" onClick={() => setOpen(true)}>
        <img src={src} alt={alt} />
        <Icon name="zoom" />
      </button>
      {open && (
        <Dialog title="Bigger picture" onClose={() => setOpen(false)}>
          <img className="big-picture" src={src} alt={alt} />
        </Dialog>
      )}
    </>
  )
}

/** The fixed picture behind every screen: "scene" for play screens, "home" for Home and Parent Hub. Decorative only. */
/** 'p6': the plain sky gradient of docs/PHASE-6.html behind the Speaking Coach (inventory G06), no art. */
export const Backdrop = ({ variant }: { variant: 'scene' | 'home' | 'p6' }) => (
  <div className={`backdrop ${variant}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: variant === 'p6' ? '' : variant === 'home' ? homeSkySvg : sceneSvg }} />
)

/** A short hint in a bubble at the bottom of the screen, read out politely, gone after 3.2 s. `at` tells a repeat of the same words apart. */
export function Toast({ text, at }: { text: string; at: number }) {
  const [gone, setGone] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setGone(at), 3200)
    return () => clearTimeout(t)
  }, [at])
  return (
    <p className="status toast" role="status" aria-live="polite">
      {gone === at ? '' : text}
    </p>
  )
}

/** Reads a text with the device voice; Stop while it plays. Used by practice cards and Word Garden. */
export function SpeakButton({ text, label }: { text: string; label: string }) {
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
