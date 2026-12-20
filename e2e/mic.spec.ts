// p6-audio-recorder D6: the audio layer in real browsers, through the dev-only bench/recorder.html (never in dist/).
// Chromium: a fake microphone that plays a WAV file (flags per browser launch, so each case launches its own browser).
// WebKit has no fake microphone: getUserMedia is replaced by a synthetic stream (an oscillator), and WebKit's own
// MediaRecorder and decoder do the rest. The WAVs are made in code (src/speaking/audio/wav.ts) into a temp folder, so the
// spec runs from a clean checkout. Synthetic signals: they never stand in for a real child on a real iPad (task 5.2).
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium, expect, test, type Browser, type Page } from '@playwright/test'
import { encodeWav, tone } from '../src/speaking/audio/wav.ts'

const BENCH = '/bench/recorder.html'
let dir = '' // made on first use: the runner also loads this file to list its tests, and runs no afterAll there
const wav = (name: string, channels: Float32Array[], rate: number) => {
  dir ||= mkdtempSync(join(tmpdir(), 'little-explorer-mic-'))
  const file = join(dir, name)
  writeFileSync(file, encodeWav(channels, rate))
  return file
}
// A voice-like signal: half a second of quiet (a tap comes before the voice), then 2.5 s of syllables.
const voice = (rate: number) => tone(rate, 2.5, { freq: 220, amp: 0.2, lead: 0.5, syllables: 3 }) // 0.5 clips: Chrome's gain control lifts it ~6 dB
const FILES = {
  voice: () => wav('voice-16k.wav', [voice(16000)], 16000),
  silence: () => wav('silence-3s.wav', [new Float32Array(3 * 16000)], 16000),
  stereo48: () => wav('voice-48k-stereo.wav', [voice(48000), voice(48000)], 48000),
}

test.afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = ''
})

type Result = { error?: string; ok?: boolean; samples?: number; sampleRate?: number; durationMs?: number; flags?: string[]; mimeType?: string; pcm?: unknown }
const result = (page: Page) => page.waitForFunction(() => (window as unknown as { __result?: object }).__result).then((h) => h.jsonValue() as Promise<Result>)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** Speaks for `ms`, taps Done, returns what the bench prepared. */
async function record(page: Page, ms: number) {
  await button(page, 'Tap to speak').click()
  await expect(page.getByRole('status')).toHaveText(/Listening/)
  await page.waitForTimeout(ms)
  await button(page, 'Done speaking').click()
  return result(page)
}

/** Counts every microphone request; never changes what it does. */
const countMic = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __mic: number }
    w.__mic = 0
    const md = navigator.mediaDevices
    const real = md?.getUserMedia?.bind(md)
    if (real) md.getUserMedia = (c) => (w.__mic++, real(c))
  })

test('A01: opening the bench (which loads the whole audio layer) asks for nothing until the tap', async ({ page }) => {
  await countMic(page)
  await page.goto(BENCH)
  await expect(button(page, 'Tap to speak')).toBeVisible()
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0)
})

test.describe('Chromium, fake microphone from a WAV file', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium has the fake microphone')
  let browser: Browser | undefined
  test.afterEach(async () => browser?.close())
  const open = async (baseURL: string | undefined, args: string[]) => {
    browser = await chromium.launch({ args })
    const page = await (await browser.newContext({ baseURL })).newPage()
    await countMic(page)
    await page.goto(BENCH)
    return page
  }
  const fake = (file: string) => ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${file}%noloop`]

  test('a voice (16 kHz mono WAV): WebM, PCM 16 kHz, its length, no flags', async ({ baseURL }) => {
    const page = await open(baseURL, fake(FILES.voice()))
    const r = await record(page, 3000)
    expect(r).toMatchObject({ ok: true, sampleRate: 16000, flags: [] })
    expect(r.mimeType).toMatch(/^audio\/webm/)
    expect(Math.abs(r.durationMs! - 3000)).toBeLessThan(700)
    expect(Math.abs(r.samples! - r.durationMs! * 16)).toBeLessThanOrEqual(16)
    expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(1)
  })

  test('A05: 3 s of silence → "silent", no PCM for speech recognition', async ({ baseURL }) => {
    const page = await open(baseURL, fake(FILES.silence()))
    const r = await record(page, 3000)
    expect(r).toMatchObject({ ok: false, error: 'silent' })
    expect(r.samples).toBeUndefined()
    expect(r.pcm).toBeUndefined()
    await expect(page.getByRole('status')).toHaveText(/Let's speak again/)
  })

  test('A04: a 48 kHz stereo source → mono 16 kHz', async ({ baseURL }) => {
    const page = await open(baseURL, fake(FILES.stereo48()))
    const r = await record(page, 3000)
    expect(r).toMatchObject({ ok: true, sampleRate: 16000, flags: [] })
    expect(Math.abs(r.samples! - 48000)).toBeLessThan(700 * 16)
    expect(Math.abs(r.samples! - r.durationMs! * 16)).toBeLessThanOrEqual(16) // one channel of 16 kHz samples
  })

  test('A02: permission denied → "denied", nothing recorded', async ({ baseURL }) => {
    // Headless Chromium has no permission prompt to deny (it answers NotSupportedError): the fake prompt says no.
    const page = await open(baseURL, ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream=deny'])
    await button(page, 'Tap to speak').click()
    expect(await result(page)).toEqual({ error: 'denied' })
    await expect(page.getByRole('status')).toHaveText('Error: denied')
  })
})

test.describe('WebKit, synthetic microphone stream', () => {
  test.skip(({ browserName }) => browserName !== 'webkit', 'WebKit records with its own MediaRecorder')
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __streams: MediaStream[]; __micDelay: number; __revoked: string[]; __audios: HTMLAudioElement[] }
      w.__streams = []
      w.__micDelay = 0
      w.__revoked = []
      w.__audios = []
      // An oscillator in syllables stands in for the microphone; the delay stands in for a slow permission prompt.
      navigator.mediaDevices.getUserMedia = () => {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.frequency.value = 220
        for (let t = 0; t < 20; t += 1 / 3) {
          gain.gain.setValueAtTime(0, ctx.currentTime + t)
          gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + t + 0.15)
          gain.gain.linearRampToValueAtTime(0, ctx.currentTime + t + 0.3)
        }
        const dest = ctx.createMediaStreamDestination()
        osc.connect(gain).connect(dest)
        osc.start()
        w.__streams.push(dest.stream)
        return new Promise((res) => setTimeout(() => res(dest.stream), w.__micDelay))
      }
      const revoke = URL.revokeObjectURL.bind(URL)
      URL.revokeObjectURL = (u) => (w.__revoked.push(u), revoke(u))
      const RealAudio = window.Audio
      window.Audio = function (src?: string) {
        const a = new RealAudio(src)
        w.__audios.push(a)
        return a
      } as unknown as typeof Audio
    })
    await page.goto(BENCH)
  })

  // WebKit 27 records WebM/Opus as well; older iPadOS (before 18.4) only MP4/AAC. Both paths are decoded here.
  for (const type of ['audio/webm', 'audio/mp4'])
    test(`A04: WebKit records ${type}, decodes and resamples to PCM 16 kHz`, async ({ page }) => {
      if (type === 'audio/mp4') await page.evaluate(() => (MediaRecorder.isTypeSupported = (t: string) => t.startsWith('audio/mp4')))
      const r = await record(page, 2000)
      expect(r).toMatchObject({ ok: true, sampleRate: 16000 })
      expect(r.mimeType!.startsWith(type)).toBe(true)
      expect(Math.abs(r.samples! - r.durationMs! * 16)).toBeLessThanOrEqual(16)
      expect(r.durationMs!).toBeGreaterThan(1500)
    })

  test('A03: Cancel while the permission takes 2 s → when it comes back the track is ended, nothing recorded', async ({ page }) => {
    await page.evaluate(() => ((window as unknown as { __micDelay: number }).__micDelay = 2000))
    await button(page, 'Tap to speak').click()
    await button(page, 'Cancel').click()
    expect(await result(page)).toEqual({ error: 'cancelled' })
    expect(await page.evaluate(() => (window as unknown as { __streams: MediaStream[] }).__streams[0].getTracks().map((t) => t.readyState))).toEqual(['ended'])
    await expect(button(page, 'Hear myself')).toBeDisabled()
  })

  test('A13: Hear myself, then Cancel → playback stops and the URL is revoked', async ({ page }) => {
    await record(page, 1500)
    await button(page, 'Hear myself').click()
    const src = await page.evaluate(() => (window as unknown as { __audios: HTMLAudioElement[] }).__audios[0].src)
    expect(src).toMatch(/^blob:/)
    await expect.poll(() => page.evaluate(() => (window as unknown as { __audios: HTMLAudioElement[] }).__audios[0].paused)).toBe(false)
    await button(page, 'Cancel').click()
    const after = await page.evaluate(() => {
      const w = window as unknown as { __audios: HTMLAudioElement[]; __revoked: string[] }
      return { paused: w.__audios[0].paused, src: w.__audios[0].getAttribute('src'), revoked: w.__revoked }
    })
    expect(after).toEqual({ paused: true, src: null, revoked: [src] })
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
  })
})
