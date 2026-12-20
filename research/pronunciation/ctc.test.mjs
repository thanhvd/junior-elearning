// node --test 'research/pronunciation/*.test.mjs'   (Node strips the TypeScript types of browser/ctc.ts)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arpaToIpa, ctcAlign, decodeWav, greedy, logSoftmax, phoneEvidence } from './browser/ctc.ts'

// Frames × vocab [blank, b, ɜː, d]: each row puts most weight on one token.
const vocab = { '<pad>': 0, b: 1, 'ɜː': 2, d: 3 }
const frames = (tops) => {
  const V = 4, logits = new Float32Array(tops.length * V)
  tops.forEach((k, t) => { for (let v = 0; v < V; v++) logits[t * V + v] = v === k ? 5 : 0 })
  return { logp: logSoftmax(logits, tops.length, V), T: tops.length, V }
}

test('ARPAbet → espeak IPA keeps reduced vowels', () => {
  assert.deepEqual(arpaToIpa('B ER1 D'), ['b', 'ɜː', 'd'])
  assert.deepEqual(arpaToIpa('B AH0 N AE1 N AH0'), ['b', 'ə', 'n', 'æ', 'n', 'ə'])
  assert.throws(() => arpaToIpa('QQ'), /no IPA for QQ/)
})

test('CTC alignment finds each phone; too short is null', () => {
  const { logp, T, V } = frames([0, 1, 1, 0, 2, 2, 2, 0, 3, 0])
  assert.deepEqual(ctcAlign(logp, T, V, [1, 2, 3]), [[1, 2], [4, 6], [8, 8]])
  const short = frames([1, 1])
  assert.equal(ctcAlign(short.logp, short.T, short.V, [1, 1, 1]), null)
})

test('evidence: 0 GOP when the target is what the model hears, negative when it hears another phone', () => {
  const good = frames([0, 1, 0, 2, 2, 0, 3, 0])
  const ev = phoneEvidence(good.logp, good.T, good.V, ['b', 'ɜː', 'd'], vocab)
  assert.deepEqual(ev.map((e) => [e.phone, e.heard]), [['b', 'b'], ['ɜː', 'ɜː'], ['d', 'd']])
  for (const e of ev) assert.ok(Math.abs(e.gop) < 1e-6)
  // The audio says "d ɜː d": alignment still succeeds (that is why it is never a verdict), but b's GOP drops.
  const bad = frames([0, 3, 0, 2, 2, 0, 3, 0])
  const ev2 = phoneEvidence(bad.logp, bad.T, bad.V, ['b', 'ɜː', 'd'], vocab)
  assert.equal(ev2[0].heard, 'd')
  assert.ok(ev2[0].gop < -4)
  assert.deepEqual(greedy(bad.logp, bad.T, bad.V, vocab), ['d', 'ɜː', 'd'])
  assert.throws(() => phoneEvidence(bad.logp, bad.T, bad.V, ['x'], vocab), /not in the model vocabulary/)
})

test('decodeWav reads 16-bit mono PCM', () => {
  const n = 4, buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf)
  const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)))
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); dv.setUint32(16, 16, true)
  dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 16000, true); dv.setUint32(28, 32000, true)
  dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true)
  ;[0, 16384, -32768, 32767].forEach((v, i) => dv.setInt16(44 + i * 2, v, true))
  const { pcm, rate } = decodeWav(buf)
  assert.equal(rate, 16000)
  assert.deepEqual([...pcm].map((x) => +x.toFixed(3)), [0, 0.5, -1, 1])
})
