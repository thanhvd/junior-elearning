// A13 (p6-audio-recorder D5): only the latest recording, as one object URL; a new one or clear() revokes it and stops it.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { stopAllPlayback } from '../../audio.ts'
import { clear, hasReplay, playLatest, setLatest } from './replay.ts'

class FakeAudio {
  static made: FakeAudio[] = []
  src = ''
  currentTime = 0
  paused = true
  constructor() {
    FakeAudio.made.push(this)
  }
  play() {
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
  removeAttribute() {
    this.src = ''
  }
  load() {}
}
let n = 0
const create = vi.fn(() => `blob:test/${++n}`)
const revoke = vi.fn()
beforeEach(() => {
  vi.stubGlobal('Audio', FakeAudio)
  vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke })
})
afterEach(() => {
  clear()
  vi.unstubAllGlobals()
  revoke.mockClear()
})

test('setLatest twice: the first URL is revoked; clear() stops playback and revokes the second', () => {
  setLatest(new Blob(['a']))
  const first = create.mock.results.at(-1)!.value
  setLatest(new Blob(['b']))
  const second = create.mock.results.at(-1)!.value
  expect(revoke).toHaveBeenCalledWith(first)
  expect(revoke).not.toHaveBeenCalledWith(second)
  playLatest()
  const el = FakeAudio.made.at(-1)!
  expect(el.src).toBe(second)
  expect(el.paused).toBe(false)
  clear()
  expect(el.paused).toBe(true)
  expect(el.src).toBe('')
  expect(revoke).toHaveBeenCalledWith(second)
  expect(hasReplay()).toBe(false)
})

test('stopAllPlayback (before the microphone opens) stops Hear myself but keeps it for later', () => {
  setLatest(new Blob(['a']))
  playLatest()
  stopAllPlayback()
  expect(FakeAudio.made.at(-1)!.paused).toBe(true)
  expect(hasReplay()).toBe(true)
})

test('nothing recorded: Hear myself does nothing', () => {
  const made = FakeAudio.made.length
  playLatest()
  expect(FakeAudio.made.length).toBe(made)
})
