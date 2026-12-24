// One audio element for the whole app: at most one clip plays at a time.
// Clips are ranges inside the original MP3 (listening bundles stay whole).
import type { Clip } from './content/types.ts'
import { logEvent } from './log.ts'

export type AudioState = 'idle' | 'loading' | 'playing' | 'error'

let el: HTMLAudioElement | null = null
let clip: Clip | null = null
let state: AudioState = 'idle'
/** The file of the last play, and the file that last played to its end. */
let current: string | null = null
let endedSrc: string | null = null
/** Speech shares the one-sound rule: its state is audioState(), audioSrc() is 'speech:' + text, stopAudio() cuts it off. */
let turn = 0
let waited = false
const listeners = new Set<() => void>()

function set(next: AudioState) {
  state = next
  listeners.forEach((l) => l())
}

function element(): HTMLAudioElement {
  if (el) return el
  el = new Audio()
  // A CORS-mode request (same origin, so no headers needed) lets Chrome mix parts of a recording loaded from the network
  // with parts the service worker answers from the offline copy (p5-device-offline); without it the file fails to play.
  el.crossOrigin = 'anonymous'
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
    else listeners.forEach((l) => l()) // full-track players redraw their time
  })
  el.addEventListener('ended', () => {
    if (state !== 'playing') return
    endedSrc = current
    clip = null
    set('idle')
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
  if (current) logEvent('audio-error', current)
  set('error')
}

/** Call from a tap handler: iOS only allows play() inside the user's gesture. */
export function playClip(src: string, next: Clip) {
  if (micOn) return
  const a = element()
  stopAudio()
  clip = next
  current = src
  endedSrc = null
  const ready = a.src.endsWith(src) && a.readyState >= HTMLMediaElement.HAVE_METADATA && !a.error
  if (!ready) {
    // Start muted inside the gesture, then jump to the clip once the file's length is known.
    if (!a.src.endsWith(src) || a.error) a.src = src // after an error, load the file again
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
  turn++ // events of the sentence being cut off are dropped
  globalThis.speechSynthesis?.cancel()
  if (state !== 'idle') set('idle')
}

/** The microphone is open (set by src/speaking/audio/capture.ts): no sound may start (speech-prompts "Không đọc khi đang thu"). */
let micOn = false
export const setMicOn = (on: boolean) => void (micOn = on)
export const micIsOn = () => micOn

const otherPlayers = new Set<() => void>()
/** Another player (Hear myself, p6-audio-recorder) asks to be stopped by stopAllPlayback. */
export const onStopAll = (stop: () => void) => void otherPlayers.add(stop)
/** Before the microphone opens: the MP3, read-aloud and Hear myself all go quiet (speech-prompts "Không đọc khi đang thu"). */
export function stopAllPlayback() {
  stopAudio()
  otherPlayers.forEach((stop) => stop())
}

/** Text as spoken: "A. / B." is two sentences, a blank is a pause, bullets are commas. */
export const spoken = (text: string) =>
  text.replace(/\.?\s+\/\s+/g, '. Or, ').replace(/\s*_{2,}\s*/g, ' … ').replace(/\s*[•·]\s*/g, ', ')
/** An English voice that runs on this device (en-GB first). Network voices would send the text off the device. */
const pickVoice = (list: SpeechSynthesisVoice[]) => {
  const en = list.filter((v) => v.localService && /^en[-_]/i.test(v.lang))
  return en.find((v) => /^en[-_]GB/i.test(v.lang)) ?? en[0]
}

/**
 * Speakers and Bluetooth headphones sleep after a few seconds of quiet and clip the first sound that wakes them: a short
 * word was heard in part or not at all until the second tap. A silent Web Audio context, resumed inside the tap, wakes the
 * output; speech waits for it when it was asleep, and it stays on 10 s after the last sentence. It never makes a sound.
 */
let ctx: AudioContext | undefined
let sleep: ReturnType<typeof setTimeout> | undefined
const WAKE_MS = 400
function wakeOutput(): number {
  clearTimeout(sleep)
  const AC = globalThis.AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return 0
  if (!ctx) {
    try {
      ctx = new AC() // made inside a tap it may say 'running' at once, but the output only starts waking now
    } catch {
      return 0
    }
    ctx.resume().catch(() => {})
    return WAKE_MS
  }
  if (ctx.state === 'running') return 0
  ctx.resume().catch(() => {})
  return WAKE_MS
}
function sleepOutput() {
  clearTimeout(sleep)
  sleep = setTimeout(() => void ctx?.suspend().catch(() => {}), 10_000)
}

/** Reads a card's text aloud. Call from a tap handler (iOS). Never pass the player's name. `rate`: .86 on Coach cards (inventory B06). */
export function speak(text: string, rate = 0.85) {
  if (micOn) return
  stopAudio()
  const id = turn
  current = `speech:${text}`
  endedSrc = null
  const synth = globalThis.speechSynthesis
  if (!synth) return set('error')
  const wait = wakeOutput()
  const go = (voice: SpeechSynthesisVoice | undefined) => {
    if (id !== turn) return
    if (!voice) return set('error')
    const u = new SpeechSynthesisUtterance(spoken(text))
    u.voice = voice
    u.lang = voice.lang
    u.rate = rate
    u.onend = () => {
      if (id !== turn) return
      set('idle')
      sleepOutput()
    }
    u.onerror = () => {
      if (id !== turn) return
      turn++
      synth.cancel()
      set('error')
      sleepOutput()
    }
    synth.speak(u)
    set('playing')
  }
  if (synth.getVoices().length || waited) {
    const voice = pickVoice(synth.getVoices())
    if (!wait || !voice) return go(voice)
    set('loading') // the output wakes up: Stop already cuts it off
    setTimeout(() => go(voice), wait)
    return
  }
  // The list can be empty until the browser has loaded it: wait for it once, at most 1 s.
  set('loading')
  const done = () => {
    waited = true
    clearTimeout(timer)
    synth.removeEventListener('voiceschanged', done)
    go(pickVoice(synth.getVoices()))
  }
  const timer = setTimeout(done, 1000)
  synth.addEventListener('voiceschanged', done)
}

/** A whole recording, from a saved place to its end. Call from a tap handler, like playClip. */
export const playTrack = (src: string, from = 0) => playClip(src, { start: from, end: Infinity })

export const audioState = () => state
export const audioSrc = () => current
export const audioEnded = (src: string) => endedSrc === src
export const audioTime = () => el?.currentTime ?? 0
export const audioDuration = () => (el && Number.isFinite(el.duration) ? el.duration : null)

const lengths = new Map<string, Promise<number>>()
/**
 * Length of a recording in seconds, from its metadata only. Rejects with 'error' when the file fails, or 'timeout' when
 * no answer came in 15 s (iOS may never load metadata for a quiet element). A failure is tried again next time.
 */
export function trackLength(src: string): Promise<number> {
  let p = lengths.get(src)
  if (!p) {
    p = new Promise<number>((resolve, reject) => {
      const probe = new Audio()
      const done = (n: number, why = 'error') => {
        clearTimeout(timer)
        probe.onloadedmetadata = probe.onerror = null
        probe.removeAttribute('src') // drop the connection
        probe.load()
        if (Number.isFinite(n)) resolve(n)
        else reject(new Error(why))
      }
      const timer = setTimeout(() => done(NaN, 'timeout'), 15_000)
      probe.crossOrigin = 'anonymous' // the same media cache entry as the player
      probe.preload = 'metadata'
      probe.onloadedmetadata = () => done(probe.duration)
      probe.onerror = () => (logEvent('audio-error', src), done(NaN))
      probe.src = src
      probe.load() // iOS may ignore preload; inside a tap this asks for the file straight away
    })
    lengths.set(src, p)
    p.catch(() => lengths.delete(src))
  }
  return p
}
export function subscribeAudio(l: () => void) {
  listeners.add(l)
  return () => void listeners.delete(l)
}

if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAudio()
  })
