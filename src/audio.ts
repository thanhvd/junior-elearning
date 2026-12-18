// One audio element for the whole app: at most one clip plays at a time.
// Clips are ranges inside the original MP3 (listening bundles stay whole).
import type { Clip } from './content/types.ts'

export type AudioState = 'idle' | 'loading' | 'playing' | 'error'

let el: HTMLAudioElement | null = null
let clip: Clip | null = null
let state: AudioState = 'idle'
const listeners = new Set<() => void>()

function set(next: AudioState) {
  state = next
  listeners.forEach((l) => l())
}

function element(): HTMLAudioElement {
  if (el) return el
  el = new Audio()
  el.preload = 'auto'
  el.addEventListener('loadedmetadata', () => {
    if (clip && state === 'loading') el!.currentTime = clip.start
  })
  el.addEventListener('seeked', () => {
    if (state !== 'loading') return
    el!.muted = false
    set('playing')
  })
  el.addEventListener('timeupdate', () => {
    if (clip && state === 'playing' && el!.currentTime >= clip.end) stopAudio()
  })
  el.addEventListener('error', () => {
    if (state === 'loading' || state === 'playing') fail()
  })
  if (import.meta.env.DEV) (window as unknown as { __audio: HTMLAudioElement }).__audio = el
  return el
}

function fail() {
  el?.pause()
  clip = null
  set('error')
}

/** Call from a tap handler: iOS only allows play() inside the user's gesture. */
export function playClip(src: string, next: Clip) {
  const a = element()
  stopAudio()
  clip = next
  const ready = a.src.endsWith(src) && a.readyState >= HTMLMediaElement.HAVE_METADATA
  if (!ready) {
    // Start muted inside the gesture, then jump to the clip once the file's length is known.
    if (!a.src.endsWith(src)) a.src = src
    a.muted = true
    set('loading')
  } else {
    a.muted = false
    a.currentTime = next.start
    set('playing')
  }
  a.play().catch(() => {
    if (clip === next) fail()
  })
}

export function stopAudio() {
  if (el && !el.paused) el.pause()
  clip = null
  if (state !== 'idle') set('idle')
}

export const audioState = () => state
export function subscribeAudio(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAudio()
  })
