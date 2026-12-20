// A04, A05 (p6-audio-recorder D3): any rate and channel count → mono 16 kHz Float32; empty, all-zero, NaN, too short,
// too long and too large recordings → a coded error and no PCM. decodeAudioData is faked by the WAV reader with the
// resampling a 16 kHz OfflineAudioContext does; the real browsers are covered by e2e/mic.spec.ts.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MAX_BLOB, prepareAudio } from './prepare.ts'
import { decodeWav, encodeWav, tone } from './wav.ts'

class FakeOffline {
  sampleRate: number
  constructor(_ch: number, _len: number, rate: number) {
    this.sampleRate = rate
  }
  async decodeAudioData(buf: ArrayBuffer) {
    const { rate, channels } = decodeWav(buf)
    const n = Math.round((channels[0].length * this.sampleRate) / rate)
    const out = channels.map((c) => Float32Array.from({ length: n }, (_, i) => c[Math.min(c.length - 1, Math.floor((i * rate) / this.sampleRate))]))
    return { length: n, numberOfChannels: out.length, sampleRate: this.sampleRate, getChannelData: (k: number) => out[k] }
  }
}
beforeEach(() => vi.stubGlobal('OfflineAudioContext', FakeOffline))
afterEach(() => vi.unstubAllGlobals())

const blob = (channels: Float32Array[], rate: number, float = false) => new Blob([encodeWav(channels, rate, float)], { type: 'audio/wav' })
const voice = (rate: number, s = 3) => tone(rate, s - 0.5, { lead: 0.5, syllables: 3 })

test.each([44100, 48000])('%i Hz stereo, 3 s → mono 16 kHz, 48 000 samples ±1', async (rate) => {
  const left = voice(rate), right = new Float32Array(left.length)
  const r = await prepareAudio(blob([left, right], rate), 12000)
  if (!r.ok) throw new Error(r.error)
  expect(Math.abs(r.pcm.length - 48000)).toBeLessThanOrEqual(1)
  expect(r.durationMs).toBe(3000)
  expect(r.qualityFlags).toEqual([])
  // Mono = the mean of the channels: the left tone at half level.
  const i = 16000 + 123
  expect(r.pcm[i]).toBeCloseTo(left[Math.floor((i * rate) / 16000)] / 2, 5)
})

test('A05: 0 bytes, all zero, NaN, 200 ms → a coded error and no pcm', async () => {
  const cases: [Blob, string][] = [
    [new Blob([]), 'empty'],
    [blob([new Float32Array(3 * 16000)], 16000), 'silent'],
    [blob([Float32Array.from(voice(16000), (x, i) => (i === 20000 ? NaN : x))], 16000, true), 'not-finite'],
    [blob([tone(16000, 0.2)], 16000), 'too-short'],
    [new Blob([new Uint8Array([1, 2, 3, 4])]), 'decode-failed'],
  ]
  for (const [b, error] of cases) {
    const r = await prepareAudio(b, 12000)
    expect(r).toMatchObject({ ok: false, error })
    expect('pcm' in r).toBe(false)
  }
})

test('the limit: a little over is cut to maxMs, far over is too-long; never more than 320 000 samples', async () => {
  const over = await prepareAudio(blob([voice(16000, 6.5)], 16000), 6000)
  expect(over.ok && over.pcm.length).toBe(96000)
  expect(await prepareAudio(blob([voice(16000, 8)], 16000), 6000)).toMatchObject({ ok: false, error: 'too-long' })
  const open = await prepareAudio(blob([voice(16000, 20.5)], 16000), 60000)
  expect(open.ok && open.pcm.length).toBe(320000)
})

test('a blob over 8 MiB is refused before decoding', async () => {
  const decode = vi.spyOn(FakeOffline.prototype, 'decodeAudioData')
  expect(await prepareAudio(new Blob([new Uint8Array(MAX_BLOB + 1)]), 12000)).toMatchObject({ ok: false, error: 'too-large' })
  expect(decode).not.toHaveBeenCalled()
})
