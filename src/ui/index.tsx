import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AVATARS, type AvatarId } from '../profiles.ts'
import { stopAudio } from '../audio.ts'
import { avatarBg, avatarNames, avatarSvg, iconPaths, logoSvg } from './art.ts'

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

/** Native <dialog>: Escape and the Close button both call onClose. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    // No close() on cleanup: it fires onClose, which StrictMode's re-run would turn into an instant close.
    stopAudio()
    if (!ref.current!.open) ref.current!.showModal()
    ref.current!.querySelector<HTMLElement>('[data-autofocus]')?.focus() // React's autoFocus runs before showModal, which moves focus to Close
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onCancel={(e) => (e.preventDefault(), onClose())}>
      <div className="stack">
        <div className="between">
          <h2>{title}</h2>
          <button type="button" className="square" aria-label="Close" onClick={onClose}>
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
