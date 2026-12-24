// A01, A02, A03, A10 (p6-audio-recorder D1, D2) and speech-prompts "Không đọc khi đang thu". Fake getUserMedia,
// MediaRecorder and AudioContext; the real browsers are covered by e2e/mic.spec.ts.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import type { VoiceContext } from '../contracts.ts'

const win = new EventTarget()
const doc = Object.assign(new EventTarget(), { hidden: false })
let epoch = 0
const ctx = (e = ++epoch): VoiceContext => ({ requestId: 'r', profileId: 'p', roundId: 'o', itemId: 'P2C-01', stepId: 's', attemptId: 'a', epoch: e })

const track = () => ({ stop: vi.fn(), getSettings: () => ({ sampleRate: 48000, channelCount: 1 }) })
let tracks: ReturnType<typeof track>[] = []
let supported = ['audio/webm;codecs=opus', 'audio/mp4']
let payload = 100
let startFails = false
class FakeRecorder {
  static made: FakeRecorder[] = []
  static isTypeSupported = (t: string) => supported.includes(t)
  state = 'inactive'
  mimeType: string
  ondataavailable: ((e: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(_s: unknown, opts?: { mimeType: string }) {
    this.mimeType = opts?.mimeType ?? 'audio/x-default'
    FakeRecorder.made.push(this)
  }
  start() {
    if (startFails) throw new DOMException('no', 'NotSupportedError')
    this.state = 'recording'
  }
  stop = vi.fn(() => {
    this.state = 'inactive'
    queueMicrotask(() => {
      this.ondataavailable?.({ data: new Blob([new Uint8Array(payload)]) })
      this.onstop?.()
    })
  })
}
const contexts: { close: ReturnType<typeof vi.fn> }[] = []
class FakeAudioContext {
  state = 'running' // src/audio.ts wakeOutput: an open context needs no wait
  close = vi.fn(async () => {})
  resume = async () => {}
  constructor() {
    contexts.push(this)
  }
  createMediaStreamSource = () => ({ connect: vi.fn(), disconnect: vi.fn() })
  createAnalyser = () => ({ fftSize: 0, connect: vi.fn(), disconnect: vi.fn(), getFloatTimeDomainData: (b: Float32Array) => b.fill(0.1) })
}

let answer: { resolve: () => void; reject: (e: unknown) => void } | null = null
const calls: string[] = []
const getUserMedia = vi.fn((_c: MediaStreamConstraints) => {
  calls.push('getUserMedia')
  return new Promise<MediaStream>((res, rej) => {
    answer = {
      resolve: () => {
        tracks = [track()]
        res({ getTracks: () => tracks, getAudioTracks: () => tracks } as unknown as MediaStream)
      },
      reject: rej,
    }
  })
})
const synth = { getVoices: () => [{ lang: 'en-GB', localService: true }], speak: vi.fn(), cancel: vi.fn(() => calls.push('speech cancel')), addEventListener: vi.fn(), removeEventListener: vi.fn() }

function stubAll() {
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('MediaRecorder', FakeRecorder)
  vi.stubGlobal('AudioContext', FakeAudioContext)
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(public text: string) {} })
}
let cap: typeof import('./capture.ts')
beforeAll(async () => {
  stubAll()
  cap = await import('./capture.ts')
})
beforeEach(() => {
  stubAll()
  FakeRecorder.made = []
  contexts.length = calls.length = 0
  tracks = []
  supported = ['audio/webm;codecs=opus', 'audio/mp4']
  payload = 100
  startFails = false
  getUserMedia.mockClear()
})
afterEach(() => {
  cap.cancelAll()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Starts a capture and lets the permission come back. */
async function recording(maxMs?: number) {
  const p = cap.startCapture(ctx(), maxMs)
  answer!.resolve()
  return p
}

test('A01: importing and setting up never asks for the microphone; only src/speaking/audio/capture.ts calls getUserMedia', () => {
  expect(getUserMedia).not.toHaveBeenCalled()
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))
  const users = walk('src').filter((f) => !f.endsWith('.test.ts') && readFileSync(f, 'utf8').includes('getUserMedia'))
  expect(users).toEqual([join('src', 'speaking', 'audio', 'capture.ts')])
})

test('audio only, voice clean-up asked for, the first supported MIME type', async () => {
  const h = await recording()
  expect(getUserMedia).toHaveBeenCalledWith({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
  expect(h.mimeType).toBe('audio/webm;codecs=opus')
  expect(h.settings).toMatchObject({ sampleRate: 48000 })
  h.cancel()
  supported = ['audio/mp4']
  expect((await recording()).mimeType).toBe('audio/mp4')
  supported = []
  expect((await recording()).mimeType).toBe('audio/x-default') // the browser's own choice
})

test.each([
  ['NotAllowedError', 'denied'],
  ['SecurityError', 'denied'],
  ['NotFoundError', 'no-microphone'],
  ['NotSupportedError', 'unsupported'],
  ['NotReadableError', 'failed'],
])('A02: %s → %s, no recorder, the AudioContext closed', async (name, code) => {
  const p = cap.startCapture(ctx())
  answer!.reject(new DOMException('no', name))
  await expect(p).rejects.toMatchObject({ code })
  expect(FakeRecorder.made).toHaveLength(0)
  expect(contexts[0].close).toHaveBeenCalled()
})

test('no microphone API (insecure page, old browser): unsupported', async () => {
  vi.stubGlobal('navigator', {})
  await expect(cap.startCapture(ctx())).rejects.toMatchObject({ code: 'unsupported' })
})

test('A03: Cancel while the permission is pending → when it comes back every track stops, no recorder starts', async () => {
  const p = cap.startCapture(ctx())
  cap.cancelAll()
  answer!.resolve()
  await expect(p).rejects.toMatchObject({ code: 'cancelled' })
  expect(tracks[0].stop).toHaveBeenCalled()
  expect(FakeRecorder.made).toHaveLength(0)
  expect(contexts[0].close).toHaveBeenCalled()
})

test('Done: the whole recording, in the type the recorder wrote; the tracks stop', async () => {
  const h = await recording()
  expect(h.level()).toBeGreaterThan(0)
  const blob = await h.stop()
  expect(blob.size).toBe(100)
  expect(blob.type).toBe('audio/webm;codecs=opus')
  expect(tracks[0].stop).toHaveBeenCalled()
  expect(contexts[0].close).toHaveBeenCalled()
  expect(await h.stop()).toBe(blob) // a second Done changes nothing
})

test('the time limit is Done (never a wrong answer): the recorder stops at maxMs and the recording comes back', async () => {
  vi.useFakeTimers()
  const h = await recording(6000)
  vi.advanceTimersByTime(5999)
  expect(FakeRecorder.made[0].stop).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect((await h.ended).size).toBe(100)
  expect(tracks[0].stop).toHaveBeenCalled()
})

test('a recorder that cannot start: failed, the tracks and the AudioContext let go', async () => {
  startFails = true
  await expect(recording()).rejects.toMatchObject({ code: 'failed' })
  expect(tracks[0].stop).toHaveBeenCalled()
  expect(contexts[0].close).toHaveBeenCalled()
})

test('a recording over 8 MiB is let go: too-large', async () => {
  payload = 8 * 1024 * 1024 + 1
  const h = await recording()
  await expect(h.stop()).rejects.toMatchObject({ code: 'too-large' })
})

test('A10: a newer epoch (player or card change) stops the recording and its timer; an older epoch never starts', async () => {
  vi.useFakeTimers()
  const first = await recording()
  const stale = epoch - 1
  const second = cap.startCapture(ctx())
  await expect(first.ended).rejects.toMatchObject({ code: 'cancelled' })
  expect(tracks[0].stop).toHaveBeenCalled()
  expect(FakeRecorder.made[0].stop).toHaveBeenCalledTimes(1) // stopped once by the cancel, never again by its timer
  answer!.resolve()
  const h = await second
  expect(vi.getTimerCount()).toBe(1) // only the new recording's limit
  getUserMedia.mockClear()
  await expect(cap.startCapture(ctx(stale))).rejects.toMatchObject({ code: 'cancelled' })
  expect(getUserMedia).not.toHaveBeenCalled()
  h.cancel()
  expect(vi.getTimerCount()).toBe(0)
})

test.each(['pagehide', 'visibilitychange'])('A10 / G18: %s stops the microphone, the timer and read-aloud', async (type) => {
  vi.useFakeTimers()
  const h = await recording()
  synth.cancel.mockClear()
  doc.hidden = true
  ;(type === 'pagehide' ? win : doc).dispatchEvent(new Event(type))
  doc.hidden = false
  await expect(h.ended).rejects.toMatchObject({ code: 'cancelled' })
  expect(tracks[0].stop).toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
  expect(synth.cancel).toHaveBeenCalled()
})

test('speech-prompts: read-aloud playing, then Tap to speak → it stops before the microphone is asked for', async () => {
  const { speak } = await import('../../audio.ts')
  speak('What colour is it?')
  await new Promise((r) => setTimeout(r, 450)) // the first read-aloud waits 0.4 s for the sound output to wake (audio.ts)
  expect(synth.speak).toHaveBeenCalled()
  calls.length = 0
  void cap.startCapture(ctx())
  expect(calls).toEqual(['speech cancel', 'getUserMedia'])
})

test('speech-prompts: while the microphone is open (permission pending too) read-aloud, MP3 and Hear myself never start', async () => {
  const audio = await import('../../audio.ts')
  const replay = await import('./replay.ts')
  const play = vi.fn(async () => {})
  vi.stubGlobal('Audio', class { src = ''; currentTime = 0; paused = true; crossOrigin = ''; preload = ''; play = play; pause() {}; addEventListener() {}; removeAttribute() {}; load() {} })
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} })
  replay.setLatest(new Blob(['a']))
  const p = cap.startCapture(ctx())
  synth.speak.mockClear()
  audio.speak('What colour is it?')
  expect(synth.speak).not.toHaveBeenCalled()
  answer!.resolve()
  const h = await p
  audio.speak('What colour is it?')
  audio.playTrack('/content/a.mp3')
  replay.playLatest()
  expect(synth.speak).not.toHaveBeenCalled()
  expect(play).not.toHaveBeenCalled()
  expect(audio.micIsOn()).toBe(true)
  await h.stop()
  expect(audio.micIsOn()).toBe(false)
  audio.speak('What colour is it?')
  expect(synth.speak).toHaveBeenCalledTimes(1)
  replay.playLatest()
  expect(play).toHaveBeenCalledTimes(1)
  replay.clear()
  const c = cap.startCapture(ctx())
  cap.cancelAll() // Cancel while the permission is pending lets go at once
  expect(audio.micIsOn()).toBe(false)
  answer!.resolve() // the startCapture promise itself settles when the browser answers
  await expect(c).rejects.toMatchObject({ code: 'cancelled' })
  expect(audio.micIsOn()).toBe(false)
})

test('every way out settles ended and lets the analyser go: stop after cancel, cancel between Done and the last data', async () => {
  const a = await recording()
  a.cancel()
  await expect(a.stop()).rejects.toMatchObject({ code: 'cancelled' })
  const b = await recording()
  const done = b.stop() // the recorder's last data is still on its way
  b.cancel()
  await expect(done).rejects.toMatchObject({ code: 'cancelled' })
  expect(tracks[0].stop).toHaveBeenCalled()
  expect(contexts.every((c) => c.close.mock.calls.length > 0)).toBe(true)
  const c = await recording()
  c.cancel()
  c.cancel() // twice changes nothing
  await expect(c.ended).rejects.toMatchObject({ code: 'cancelled' })
  expect(contexts.at(-1)!.close).toHaveBeenCalledTimes(1)
})
