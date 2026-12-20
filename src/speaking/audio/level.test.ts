// p6-audio-recorder 3.2 (inventory P22): level 0–1 from the analyser, a count-up clock, and everything let go at close().
import { expect, test, vi } from 'vitest'
import { meter } from './level.ts'

function fakeContext(sample: number) {
  const node = () => ({ connect: vi.fn(), disconnect: vi.fn() })
  const source = node()
  const analyser = { ...node(), fftSize: 0, getFloatTimeDomainData: (b: Float32Array) => b.fill(sample) }
  const ctx = { createMediaStreamSource: vi.fn(() => source), createAnalyser: () => analyser, resume: vi.fn(async () => {}), close: vi.fn(async () => {}) }
  return { ctx: ctx as unknown as AudioContext, source, analyser, close: ctx.close }
}
const stream = {} as MediaStream

test('level maps −60…0 dBFS to 0…1; silence is 0', () => {
  expect(meter(stream, fakeContext(1).ctx).level()).toBe(1)
  expect(meter(stream, fakeContext(10 ** (-30 / 20)).ctx).level()).toBeCloseTo(0.5, 5)
  expect(meter(stream, fakeContext(0).ctx).level()).toBe(0)
})

test('the clock counts up and stops at close(); close lets the nodes and the context go, once', () => {
  let t = 1000
  const f = fakeContext(0.1)
  const m = meter(stream, f.ctx, () => t)
  t = 3500
  expect(m.elapsedMs()).toBe(2500)
  m.close()
  m.close()
  t = 9000
  expect(m.elapsedMs()).toBe(2500)
  expect(m.level()).toBe(0)
  expect(f.source.disconnect).toHaveBeenCalled()
  expect(f.analyser.disconnect).toHaveBeenCalled()
  expect(f.close).toHaveBeenCalledTimes(1)
})

test('no Web Audio: level stays 0, the clock still runs', () => {
  let t = 0
  const m = meter(stream, undefined, () => t)
  t = 400
  expect(m.level()).toBe(0)
  expect(m.elapsedMs()).toBe(400)
})
