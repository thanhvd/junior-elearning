// The microphone (p6-audio-recorder D1, D2, PHASE-6 §5.2). The only file that calls getUserMedia, and only inside
// startCapture, which a tap on "Tap to speak" or "Check microphone" calls, never at import or start-up. Audio only.
// One recording at a time; every way out (Done, time limit, Cancel, a newer epoch, cancelAll on a player or card change,
// the page hidden or closed) stops the tracks, the recorder, the timer and the AudioContext. A permission that comes back
// after a cancel stops its tracks at once and never starts a recorder. Nothing is stored or sent.
import { setMicOn, stopAllPlayback } from '../../audio.ts'
import type { CaptureHandle, VoiceContext } from '../contracts.ts'
import { meter, type Meter } from './level.ts'
import { MAX_BLOB } from './prepare.ts'

export type CaptureErrorCode = 'denied' | 'no-microphone' | 'unsupported' | 'cancelled' | 'too-large' | 'failed'
export class CaptureError extends Error {
  code: CaptureErrorCode
  constructor(code: CaptureErrorCode) {
    super(code)
    this.code = code
  }
}

export interface Capture extends CaptureHandle {
  /** What the recorder really wrote (Safari: audio/mp4, Chrome: audio/webm). */
  mimeType: string
  /** The microphone track's settings (sampleRate, channelCount…), for the bench and Device check. */
  settings: MediaTrackSettings
  /** Settles when the recording ends: Done, or the time limit (treated as Done, §5.2). Rejects on cancel or too-large. */
  ended: Promise<Blob>
  elapsedMs(): number
}

/** Answer shape → time limit (D2): one word, a phrase, an open answer. 12 s until the item's rubric says. */
export const MAX_MS = { word: 6000, phrase: 12000, open: 20000 } as const

const live = new Set<() => void>()
let lastEpoch = -Infinity

/** Stops every recording and pending permission request. Player change, card change, Coach off, page hidden. */
export const cancelAll = () => [...live].forEach((cancel) => cancel())

export function pickMime(): string {
  for (const t of ['audio/webm;codecs=opus', 'audio/mp4']) if (MediaRecorder.isTypeSupported?.(t)) return t
  return '' // the browser's own choice; recorder.mimeType says what it is
}

const reason = (e: unknown): CaptureErrorCode => {
  const name = (e as { name?: string })?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-microphone'
  if (name === 'NotSupportedError') return 'unsupported'
  return 'failed'
}

export async function startCapture(ctx: VoiceContext, maxMs: number = MAX_MS.phrase): Promise<Capture> {
  if (ctx.epoch < lastEpoch) throw new CaptureError('cancelled')
  lastEpoch = ctx.epoch
  cancelAll()
  stopAllPlayback()
  const md = globalThis.navigator?.mediaDevices
  if (!md?.getUserMedia || typeof MediaRecorder === 'undefined') throw new CaptureError('unsupported')

  let done = false
  let stream: MediaStream | undefined, recorder: MediaRecorder | undefined, level: Meter | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let settle!: (blob: Blob) => void, reject!: (e: CaptureError) => void
  const ended = new Promise<Blob>((res, rej) => ((settle = res), (reject = rej)))
  ended.catch(() => {}) // a cancel nobody waits for is not an error
  // Made inside the tap: iOS starts an AudioContext made later suspended, and the level would stay 0.
  let audio: AudioContext | undefined
  try {
    audio = new AudioContext()
  } catch {
    audio = undefined
  }
  const release = () => {
    done = true
    live.delete(cancel)
    setMicOn(live.size > 0)
    clearTimeout(timer)
    stream?.getTracks().forEach((t) => t.stop())
    if (level) level.close()
    else void audio?.close().catch(() => {})
  }
  const end = (code: CaptureErrorCode) => {
    if (done) return
    if (recorder) {
      recorder.onstop = recorder.ondataavailable = null
      if (recorder.state !== 'inactive') recorder.stop()
    }
    release()
    reject(new CaptureError(code))
  }
  const cancel = () => end('cancelled')
  live.add(cancel)
  setMicOn(true) // from the tap on: read-aloud, MP3 and Hear myself refuse to start until the microphone is let go

  try {
    // autoGainControl on (the browsers' default, said out loud): it lifts a soft child's voice into the range Whisper got
    // right; an overshoot is caught by the 'clipped' flag, and the pilot benchmark may turn it off in the policy.
    stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
  } catch (e) {
    const code = done ? 'cancelled' : reason(e)
    end(code)
    throw new CaptureError(code)
  }
  if (done) {
    stream.getTracks().forEach((t) => t.stop()) // the permission came back after Cancel
    throw new CaptureError('cancelled')
  }

  const chunks: Blob[] = []
  const mime = pickMime()
  let rec: MediaRecorder
  try {
    rec = recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
  } catch {
    end('failed')
    throw new CaptureError('failed')
  }
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  rec.onstop = () => {
    // After the last dataavailable: the whole recording, in the type the recorder really wrote.
    const blob = new Blob(chunks, { type: rec.mimeType || mime })
    chunks.length = 0
    release()
    if (blob.size > MAX_BLOB) reject(new CaptureError('too-large'))
    else settle(blob)
  }
  rec.onerror = () => end('failed')
  const stop = () => {
    if (!done && rec.state !== 'inactive') {
      clearTimeout(timer)
      rec.stop()
    }
    return ended
  }
  try {
    rec.start()
  } catch {
    end('failed')
    throw new CaptureError('failed')
  }
  level = meter(stream, audio)
  timer = setTimeout(stop, Math.min(maxMs, MAX_MS.open))
  return {
    stop,
    cancel,
    ended,
    level: () => level!.level(),
    elapsedMs: () => level!.elapsedMs(),
    mimeType: rec.mimeType || mime,
    settings: stream.getAudioTracks()[0]?.getSettings?.() ?? {},
  }
}

// G18 / A10: a hidden or closing page never keeps the microphone open.
const hide = () => {
  cancelAll()
  stopAllPlayback()
}
globalThis.window?.addEventListener('pagehide', hide)
globalThis.document?.addEventListener('visibilitychange', () => document.hidden && hide())
