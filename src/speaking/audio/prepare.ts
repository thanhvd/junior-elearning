// A finished recording → 16 kHz mono Float32 for Whisper (p6-audio-recorder D3), or a coded technical error. Same decode
// as the tested bench (bench/speaking.ts load()): decodeAudioData of a 16 kHz OfflineAudioContext resamples, then the
// channels are averaged. Nothing is kept: the PCM lives in memory for one recognition only.
import type { PrepareError, PreparedAudio } from '../contracts.ts'
import { quality, RATE } from './quality.ts'

export const MAX_BLOB = 8 * 1024 * 1024
export const MAX_SAMPLES = 20 * RATE // 320 000
/** The recorder may run a little past the time limit (it stops on a timer); that tail is cut, not refused. */
const GRACE_MS = 1000
/** A recording shorter than this is never an answer (A05). */
export const MIN_MS = 300

export async function prepareAudio(blob: Blob, maxMs: number): Promise<PreparedAudio> {
  const fail = (error: PrepareError, durationMs = 0, qualityFlags: string[] = []): PreparedAudio =>
    ({ ok: false, error, durationMs, qualityFlags })
  if (!blob.size) return fail('empty')
  if (blob.size > MAX_BLOB) return fail('too-large')
  let decoded: AudioBuffer
  try {
    decoded = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer())
  } catch {
    return fail('decode-failed')
  }
  const limit = Math.min(MAX_SAMPLES, Math.round(maxMs * (RATE / 1000)))
  const n = decoded.length
  const durationMs = Math.round((n / RATE) * 1000)
  if (n > limit + GRACE_MS * (RATE / 1000)) return fail('too-long', durationMs)
  const pcm = new Float32Array(Math.min(n, limit))
  const ch = decoded.numberOfChannels
  for (let c = 0; c < ch; c++) {
    const data = decoded.getChannelData(c)
    for (let i = 0; i < pcm.length; i++) pcm[i] += data[i] / ch
  }
  for (let i = 0; i < pcm.length; i++) if (!Number.isFinite(pcm[i])) return fail('not-finite', durationMs)
  const ms = Math.round((pcm.length / RATE) * 1000)
  if (ms < MIN_MS) return fail('too-short', ms)
  const q = quality(pcm)
  if (q.flags.includes('silent')) return fail('silent', ms, q.flags)
  if (q.flags.includes('short')) return fail('too-short', ms, q.flags)
  return { ok: true, pcm, durationMs: ms, qualityFlags: q.flags }
}
