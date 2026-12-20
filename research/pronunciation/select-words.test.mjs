// node --test 'research/pronunciation/*.test.mjs'   (research only, not part of `npm test`)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BANK, LEXICON, PW_SUBSET, checkInBank, parseCmudict, buildLexicon, selectWords, validateLexicon } from './select-words.mjs'

const bank = JSON.parse(readFileSync(BANK, 'utf8'))
const rows = selectWords(bank)

test('the word set is deterministic and every word is in the bank', () => {
  assert.deepEqual(selectWords(structuredClone(bank)), rows)
  assert.equal(checkInBank(rows, bank), true)
  assert.throws(() => checkInBank([...rows, { word: 'zebra', items: [], targets: [] }], bank), /not in the bank: zebra/)
})

test('P5B and P5M are whole, the PW subset is 30 words balanced over b, f, p, s', () => {
  const ids = rows.flatMap((r) => r.items)
  assert.equal(new Set(ids.filter((x) => x.startsWith('P5B')).map((x) => x.slice(0, 6))).size, bank.sounds.length)
  assert.equal(ids.filter((x) => x.startsWith('P5M')).length, bank.plurals.length)
  const pw = rows.filter((r) => r.items.every((x) => x.startsWith('PW')))
  assert.equal(pw.length, PW_SUBSET)
  const per = Object.groupBy(pw, (r) => r.targets[0])
  for (const k of ['first:B', 'first:F', 'first:P', 'first:S']) assert.ok(per[k].length >= 7, k)
  assert.equal(new Set(rows.map((r) => r.word)).size, rows.length)
})

test('the committed lexicon covers the set with known phones; en-GB waits for a reviewer, never invented', () => {
  const lex = JSON.parse(readFileSync(LEXICON, 'utf8'))
  const v = validateLexicon(lex, rows)
  assert.deepEqual(v.errors, [])
  assert.equal(v.pending.length, rows.length)
  for (const e of Object.values(lex.words)) for (const g of e.variants.filter((x) => x.accent === 'en-GB')) assert.deepEqual([g.phones, g.reviewedBy], [null, null])
  // The bank files "sheep" under the S sound; its first phone is SH. Reported, not fixed.
  assert.deepEqual(v.mismatches, ['sheep: target first:S, first phone SH'])
})

test('the validator reports a missing word, an unknown phone and a wrong target', () => {
  const two = [{ word: 'bird', items: ['x'], targets: ['first:B'] }, { word: 'pen', items: ['y'], targets: ['first:S', 'plural'] }]
  const lex = buildLexicon(two, parseCmudict('bird  B ER1 D\npen  P EH1 N # note\npen(2)  P IH1 N\n'), 'test')
  assert.equal(lex.words.pen.variants.length, 3)
  lex.words.bird.variants[0].phones = 'B ER D'
  const v = validateLexicon(lex, [...two, { word: 'cat', items: [], targets: [] }])
  assert.deepEqual(v.errors, ['bird en-US: unknown phone ER', 'cat: no variant with phones'])
  assert.deepEqual(v.mismatches, ['pen: target first:S, first phone P/P', 'pen: target plural, last phone N/N'])
})
