// Quality check of a 16 kHz recording before speech recognition (p6-audio-recorder D4, PHASE-6 §5.2). Pure. The numbers
// are seeds for the benchmark, measured on the synthetic fixtures (design.md "Quyết định khi áp"): never a pronunciation
// score, never a reason to mark an answer wrong, never a reward by loudness.

export const RATE = 16_000
const FRAME = 320 // 20 ms
export const SILENT_DB = -60 // whole recording: nothing there
export const QUIET_DB = -45 // speech level under this: flag only
export const VOICE_DB = -60 // a frame this loud, and…
export const VOICE_OVER_FLOOR_DB = 10 // …this far over the quietest frames, is voice (steady noise never is)
export const CLIP = 0.99
export const CLIPPED_RATIO = 0.03 // of the 20 ms frames
export const MIN_VOICED_MS = 200 // under this much voice: 'short' (design "Quyết định khi áp": 300 refused a −30 dB "red" Whisper got right)

export interface Quality {
  /** 'silent' and 'short' keep the recording from speech recognition; 'quiet' and 'clipped' only travel with it. */
  flags: ('silent' | 'short' | 'quiet' | 'clipped')[]
  /** RMS of the voiced frames (all frames when none), dBFS. */
  rmsDb: number
  clippedRatio: number
  voicedMs: number
}

const db = (sumSq: number, n: number) => (n ? 10 * Math.log10(sumSq / n) : -Infinity)

export function quality(pcm: Float32Array): Quality {
  const frames: { db: number; sumSq: number; n: number; clipped: boolean }[] = []
  let total = 0
  for (let at = 0; at < pcm.length; at += FRAME) {
    let sumSq = 0, clipped = false
    const end = Math.min(pcm.length, at + FRAME)
    for (let i = at; i < end; i++) {
      sumSq += pcm[i] * pcm[i]
      if (Math.abs(pcm[i]) >= CLIP) clipped = true
    }
    total += sumSq
    frames.push({ db: db(sumSq, end - at), sumSq, n: end - at, clipped })
  }
  // The quietest frames (10th percentile) are the room; voice stands out from them. White noise or a hum has no such gap.
  const floor = frames.map((f) => f.db).sort((a, b) => a - b)[Math.floor(frames.length * 0.1)] ?? -Infinity
  const voiced = frames.filter((f) => f.db >= Math.max(VOICE_DB, floor + VOICE_OVER_FLOOR_DB))
  const pick = voiced.length ? voiced : frames
  const rmsDb = db(pick.reduce((s, f) => s + f.sumSq, 0), pick.reduce((s, f) => s + f.n, 0))
  const clippedRatio = frames.length ? frames.filter((f) => f.clipped).length / frames.length : 0
  const voicedMs = voiced.reduce((s, f) => s + f.n, 0) / (RATE / 1000)
  const flags: Quality['flags'] = []
  if (!(db(total, pcm.length) >= SILENT_DB)) flags.push('silent')
  else if (voicedMs < MIN_VOICED_MS) flags.push('short')
  if (!flags.includes('silent') && rmsDb < QUIET_DB) flags.push('quiet')
  if (clippedRatio >= CLIPPED_RATIO) flags.push('clipped')
  return { flags, rmsDb, clippedRatio, voicedMs }
}
