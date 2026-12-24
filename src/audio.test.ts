import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { audioState, speak, stopAudio } from './audio.ts'

/** A fake speechSynthesis: records what was spoken; utterances end or fail when the test says so. */
function fakeSpeech(voices: Partial<SpeechSynthesisVoice>[]) {
  const said: (SpeechSynthesisUtterance & { text: string })[] = []
  const synth = {
    getVoices: () => voices,
    speak: (u: SpeechSynthesisUtterance & { text: string }) => said.push(u),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  class Utterance {
    voice: unknown = null
    lang = ''
    rate = 1
    onend: (() => void) | null = null
    onerror: (() => void) | null = null
    constructor(public text: string) {}
  }
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  return { synth, said }
}
const local = (lang: string) => ({ lang, localService: true, name: lang })

beforeEach(() => stopAudio())
afterEach(() => vi.unstubAllGlobals())

test('picks the local en-GB voice over en-US', () => {
  const { said } = fakeSpeech([local('en-US'), local('en-GB'), { lang: 'en-GB', localService: false }])
  speak('Where’s the rubber?')
  expect(said[0].voice).toMatchObject({ lang: 'en-GB', localService: true })
  expect(said[0].lang).toBe('en-GB')
  expect(audioState()).toBe('playing')
})

test('network voices only: no voice, nothing spoken', () => {
  const { said } = fakeSpeech([{ lang: 'en-GB', localService: false }])
  speak('Hello')
  expect(said).toHaveLength(0)
  expect(audioState()).toBe('error')
})

test('no voices after 1 s of waiting: error', () => {
  vi.useFakeTimers()
  const { said } = fakeSpeech([])
  speak('Hello')
  expect(audioState()).toBe('loading')
  vi.advanceTimersByTime(1000)
  expect(said).toHaveLength(0)
  expect(audioState()).toBe('error')
  speak('Again') // waited once already: no second wait
  expect(audioState()).toBe('error')
  vi.useRealTimers()
})

test('stopAudio cancels speech; events of the old sentence never change the new one', () => {
  const { synth, said } = fakeSpeech([local('en-GB')])
  speak('One')
  stopAudio()
  expect(synth.cancel).toHaveBeenCalled()
  expect(audioState()).toBe('idle')
  speak('Two')
  said[0].onend!.call(said[0], new Event('end') as SpeechSynthesisEvent)
  said[0].onerror!.call(said[0], new Event('error') as SpeechSynthesisErrorEvent)
  expect(audioState()).toBe('playing')
  said[1].onend!.call(said[1], new Event('end') as SpeechSynthesisEvent)
  expect(audioState()).toBe('idle')
})

test('an error mid-sentence stops and says so', () => {
  const { synth, said } = fakeSpeech([local('en-GB')])
  speak('One')
  synth.cancel.mockClear()
  said[0].onerror!.call(said[0], new Event('error') as SpeechSynthesisErrorEvent)
  expect(synth.cancel).toHaveBeenCalled()
  expect(audioState()).toBe('error')
})

test('"A. / B." is read as two sentences; a blank is a pause', () => {
  const { said } = fakeSpeech([local('en-GB')])
  speak('Yes, I can. / No, I can’t.')
  expect(said[0].text).toBe('Yes, I can. Or, No, I can’t.')
  speak('The children ___ playing.')
  expect(said[1].text).toBe('The children … playing.')
  speak('Girl • horse')
  expect(said[2].text).toBe('Girl, horse')
})

// Last in the file: the output context lives on in the module once made.
test('a sleeping output is woken first: speech waits 0.4 s, then speaks at once while it is awake', () => {
  vi.useFakeTimers()
  const states: string[] = []
  class FakeContext {
    state = 'suspended'
    resume() {
      states.push('resume')
      this.state = 'running'
      return Promise.resolve()
    }
    suspend() {
      states.push('suspend')
      this.state = 'suspended'
      return Promise.resolve()
    }
  }
  vi.stubGlobal('AudioContext', FakeContext)
  const { said } = fakeSpeech([local('en-GB')])
  speak('wood')
  expect(states).toEqual(['resume'])
  expect(said).toHaveLength(0)
  expect(audioState()).toBe('loading')
  vi.advanceTimersByTime(400)
  expect(said.map((u) => u.text)).toEqual(['wood'])
  said[0].onend?.(new Event("end") as SpeechSynthesisEvent)
  vi.advanceTimersByTime(5_000)
  speak('glass') // still awake: no wait
  expect(said.map((u) => u.text)).toEqual(['wood', 'glass'])
  said[1].onend?.(new Event("end") as SpeechSynthesisEvent)
  vi.advanceTimersByTime(10_000)
  expect(states).toEqual(['resume', 'suspend'])
  stopAudio()
  speak('stone') // asleep again: Stop during the wait says nothing
  stopAudio()
  vi.advanceTimersByTime(400)
  expect(said.map((u) => u.text)).toEqual(['wood', 'glass'])
  vi.useRealTimers()
})
