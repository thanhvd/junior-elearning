// A06 (p6-audio-recorder): noise, clipping and a very quiet voice give quality flags, never a learning result.
import { expect, test } from 'vitest'
import { quality } from './quality.ts'
import { tone } from './wav.ts'

const R = 16000
const amp = (dbfs: number) => Math.SQRT2 * 10 ** (dbfs / 20) // sine amplitude for this RMS

test('a clear voice-like tone after a pause: no flags', () => {
  const q = quality(tone(R, 2, { lead: 0.5, syllables: 3 }))
  expect(q.flags).toEqual([])
  expect(q.voicedMs).toBeGreaterThan(1000)
})

test('white noise only: no voice found ("short"), so it never reaches speech recognition', () => {
  let seed = 7
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * 2 - 1
  const q = quality(Float32Array.from({ length: 3 * R }, () => 0.3 * rnd()))
  expect(q.flags).toContain('short')
  expect(q.flags).not.toContain('silent')
  expect(q.voicedMs).toBe(0)
})

test('a steady hum (one unbroken tone, no pause): no voice found ("short")', () => {
  const q = quality(tone(R, 3, { freq: 100, amp: 0.3 }))
  expect(q.flags).toEqual(['short'])
  expect(q.voicedMs).toBe(0)
})

test('5% of the 20 ms frames clipped: "clipped"; 2% is not', () => {
  const clip = (ratio: number) => {
    const pcm = tone(R, 2, { amp: 0.3, lead: 0.5 })
    const frames = pcm.length / 320
    for (let f = 0; f < Math.round(frames * ratio); f++) pcm[f * 320 + 8000 + 5] = 1
    return quality(pcm)
  }
  expect(clip(0.05).flags).toContain('clipped')
  expect(clip(0.05).clippedRatio).toBeCloseTo(0.05, 2)
  expect(clip(0.02).flags).not.toContain('clipped')
})

test('a voice at −50 dBFS: "quiet" only (a flag, not a block); −40 dBFS is fine', () => {
  expect(quality(tone(R, 2, { amp: amp(-50), lead: 0.5 })).flags).toEqual(['quiet'])
  expect(quality(tone(R, 2, { amp: amp(-40), lead: 0.5 })).flags).toEqual([])
})

test('digital silence and −70 dBFS: "silent"; 150 ms of voice: "short"', () => {
  expect(quality(new Float32Array(3 * R)).flags).toEqual(['silent'])
  expect(quality(tone(R, 3, { amp: amp(-70) })).flags).toEqual(['silent'])
  expect(quality(tone(R, 0.15, { lead: 1 })).flags).toContain('short')
})
