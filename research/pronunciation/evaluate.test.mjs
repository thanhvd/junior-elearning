// node --test 'research/pronunciation/*.test.mjs'   (self-test on synthetic fixture labels; the real held-out run is manual)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { counts, d6, parseLabels, report } from './evaluate.mjs'

const rows = parseLabels(readFileSync(new URL('./fixtures/labels.sample.csv', import.meta.url), 'utf8'))
const held = rows.filter((r) => r.split === 'held-out')

test('counts keep numerators and denominators; unsure rows are counted, never scored', () => {
  const s = counts(held.filter((r) => r.sound === 'S'))
  assert.deepEqual(s, { n: 36, unsure: 1, correct: 30, wrong: 5, falseMisp: [6, 30], precision: [5, 11], recall: [5, 5] })
  assert.deepEqual(counts([]).precision, [0, 0])
})

test('D6: too few samples is "Pilot insufficient"; enough samples still needs the iPad latency', () => {
  assert.equal(d6(held, 'S').verdict, 'Pilot insufficient')
  const b = d6(held, 'B')
  assert.deepEqual(b.child.falseMisp, [1, 40])
  assert.deepEqual(b.child.precision, [19, 20])
  assert.deepEqual([b.verdict, b.why], ['Not met', ['iPad latency not measured']])
  assert.equal(d6(held, 'B', 2900).verdict, 'Meets D6 (owner decides)')
  assert.deepEqual(d6(held, 'B', 3001).why, ['iPad latency 3001 ms > 3000 ms'])
})

test('D6 compares exactly: 5% is allowed, 5.01% is not; no adult control blocks', () => {
  const mk = (fpChild, nChild, fpAdult, nAdult) => [
    ...Array.from({ length: nChild }, (_, i) => ({ sound: 'X', group: 'child', label: 'correct', flagged: i < fpChild })),
    ...Array.from({ length: 50 }, () => ({ sound: 'X', group: 'child', label: 'wrong', flagged: true })),
    ...Array.from({ length: nAdult }, (_, i) => ({ sound: 'X', group: 'adult', label: 'correct', flagged: i < fpAdult })),
  ]
  assert.equal(d6(mk(5, 100, 0, 100), 'X', 1000).verdict, 'Meets D6 (owner decides)') // 5.0 %, a 5-point gap, precision 50/55
  assert.match(d6(mk(501, 10000, 0, 100), 'X', 1000).why.join(), /false mispronunciation 5\.0% \(501\/10000\) > 5%/)
  assert.deepEqual(d6(mk(0, 100, 6, 100), 'X', 1000).why, ['child − adult gap over 5 points'])
  assert.deepEqual(d6(mk(0, 100, 0, 0), 'X', 1000).why, ['no adult control for this sound'])
})

test('the report covers only the chosen split and rejects a bad row', () => {
  const { text, verdicts } = report(rows)
  assert.match(text, /Split: held-out, 116 rows \(1 unsure, not scored\), speakers 2/)
  assert.deepEqual(verdicts.map((v) => v.sound), ['B', 'S'])
  assert.match(report(rows, { split: 'dev' }).text, /P · child \| 10 \| 0 \| 0 \| 100\.0% \(10\/10\)/)
  assert.throws(() => parseLabels('speaker,group,split,word,sound,label,flagged,quality\nc1,kid,dev,bird,B,correct,0,ok'), /bad row 2/)
  assert.throws(() => parseLabels('speaker,group\nc1,child'), /missing column split/)
})
