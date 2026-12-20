#!/usr/bin/env node
// R2 (p6-pronunciation-research D3): the fixed word set for the pronunciation research, taken from the Speaking bank only
// (src/content/practice/speaking.json), never free-written, and its phoneme lexicon (lexicon.json).
//
//   node research/pronunciation/select-words.mjs                         # print the word set and check lexicon.json
//   node research/pronunciation/select-words.mjs --build-lexicon <cmudict.dict>   # (re)write lexicon.json from CMUdict
//
// Research only: the app never imports this file.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
export const BANK = here('../../src/content/practice/speaking.json')
export const LEXICON = here('./lexicon.json')

/** The four first sounds of P5B ("5 · Say the words clearly"), as ARPAbet. */
const SOUND = { B: 'B', F: 'F', P: 'P', S: 'S' }
/** CMUdict's 39 phones (cmudict.symbols without stress); vowels take a stress digit 0–2. */
export const PHONES = new Set('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' '))
const VOWELS = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(' '))
export const PW_SUBSET = 30

/**
 * The word set, in a fixed order: every P5B word (target: its letter's first sound), every P5M plural (target: plural
 * ending, or irregular plural), then up to 30 more single-word PW entries whose first letter is b, f, p or s (not "sh",
 * "ph"), taken in bank order one sound at a time (B, F, P, S, B, …) so the four sounds stay balanced.
 * Returns [{ word, items: [bank ids], targets: ['first:B' | 'plural' | 'plural-irregular'] }], one row per word.
 */
export function selectWords(bank) {
  const entries = bank.groups.flatMap((g) => g.entries)
  const byId = new Map(entries.map((e) => [e.id, e]))
  const rows = new Map()
  const add = (word, item, target) => {
    const r = rows.get(word) ?? rows.set(word, { word, items: [], targets: [] }).get(word)
    if (!r.items.includes(item)) r.items.push(item)
    if (!r.targets.includes(target)) r.targets.push(target)
  }
  bank.sounds.forEach((s, i) => {
    for (const id of s.words) add(byId.get(id).text.toLowerCase(), `P5B-${String(i + 1).padStart(2, '0')}:${id}`, `first:${SOUND[s.letter]}`)
  })
  bank.plurals.forEach((p, i) => add(p.many.toLowerCase(), `P5M-${String(i + 1).padStart(2, '0')}`, /s$/.test(p.many) ? 'plural' : 'plural-irregular'))
  const queues = Object.fromEntries(Object.keys(SOUND).map((k) => [k, []]))
  for (const e of entries) {
    const w = e.text.toLowerCase()
    if (/\s/.test(w) || rows.has(w) || !/^[bfps](?!h)/.test(w) || queues[w[0].toUpperCase()].some((x) => x.text.toLowerCase() === w)) continue
    queues[w[0].toUpperCase()].push(e)
  }
  for (let n = 0; n < PW_SUBSET && Object.values(queues).some((q) => q.length); )
    for (const k of Object.keys(SOUND)) {
      const e = queues[k].shift()
      if (e && n < PW_SUBSET) { add(e.text.toLowerCase(), e.id, `first:${SOUND[k]}`); n++ }
    }
  return [...rows.values()]
}

/** Every word of the set, as the bank spells it, with every bank id it comes from. Throws when a word is not in the bank. */
export function checkInBank(rows, bank) {
  const texts = new Set([...bank.groups.flatMap((g) => g.entries.map((e) => e.text.toLowerCase())), ...bank.plurals.map((p) => p.many.toLowerCase())])
  for (const r of rows) if (!texts.has(r.word)) throw new Error(`not in the bank: ${r.word}`)
  return true
}

/** CMUdict text → Map(word → [phones…]) (all pronunciations, "word(2)" folded in, comments dropped). */
export function parseCmudict(text) {
  const m = new Map()
  for (const line of text.split('\n')) {
    const [head, ...phones] = line.replace(/#.*/, '').trim().split(/\s+/)
    if (!head || !phones.length) continue
    const w = head.replace(/\(\d+\)$/, '')
    m.set(w, [...(m.get(w) ?? []), phones.join(' ')])
  }
  return m
}

/** The lexicon: en-US variants straight from CMUdict; en-GB left empty (phones null, reviewedBy null) for a reviewer. */
export function buildLexicon(rows, cmudict, source) {
  const words = {}
  for (const r of rows) {
    const us = (cmudict.get(r.word) ?? []).map((phones) => ({ accent: 'en-US', phones, source, reviewedBy: 'cmudict' }))
    words[r.word] = { items: r.items, targets: r.targets, variants: [...us, { accent: 'en-GB', phones: null, source: null, reviewedBy: null }] }
  }
  return {
    about: 'p6-pronunciation-research R2: phoneme lexicon of the word set (select-words.mjs). ARPAbet as CMUdict writes it. en-US = CMUdict as published (reviewedBy "cmudict": not checked by a project reviewer). en-GB = waiting for a reviewer: phones null until a named person writes and signs them (reviewedBy). Never invented by a script.',
    symbols: 'ARPAbet, CMUdict cmudict.symbols: 39 phones, vowels with stress 0/1/2',
    words,
  }
}

const strip = (p) => p.replace(/[012]$/, '')
/**
 * Checks the lexicon against the word set. errors: a word without any variant with phones, a phone outside the symbol
 * table, a word not in the set. pending: en-GB variants still waiting for a reviewer. mismatches: a target the
 * pronunciation does not carry (first sound, or a plural that does not end in S/Z), reported, never fixed.
 */
export function validateLexicon(lex, rows) {
  const errors = [], pending = [], mismatches = []
  const set = new Set(rows.map((r) => r.word))
  for (const w of Object.keys(lex.words)) if (!set.has(w)) errors.push(`${w}: not in the word set`)
  for (const r of rows) {
    const e = lex.words[r.word]
    const withPhones = (e?.variants ?? []).filter((v) => v.phones)
    if (!withPhones.length) { errors.push(`${r.word}: no variant with phones`); continue }
    for (const v of e.variants) {
      if (!v.phones) { if (v.reviewedBy == null) pending.push(`${r.word} ${v.accent}`); continue }
      for (const p of v.phones.split(' ')) {
        const base = strip(p)
        if (!PHONES.has(base) || (p !== base && !VOWELS.has(base)) || (VOWELS.has(base) && p === base)) errors.push(`${r.word} ${v.accent}: unknown phone ${p}`)
      }
      if (!v.source || !('reviewedBy' in v)) errors.push(`${r.word} ${v.accent}: needs source and reviewedBy`)
    }
    for (const t of r.targets) {
      const phones = withPhones.map((v) => v.phones.split(' ').map(strip))
      if (t.startsWith('first:') && !phones.some((p) => p[0] === t.slice(6))) mismatches.push(`${r.word}: target ${t}, first phone ${phones.map((p) => p[0]).join('/')}`)
      if (t === 'plural' && !phones.some((p) => ['S', 'Z'].includes(p.at(-1)))) mismatches.push(`${r.word}: target plural, last phone ${phones.map((p) => p.at(-1)).join('/')}`)
    }
  }
  return { errors, pending, mismatches }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const bank = JSON.parse(readFileSync(BANK, 'utf8'))
  const rows = selectWords(bank)
  checkInBank(rows, bank)
  const i = process.argv.indexOf('--build-lexicon')
  if (i > 0) {
    const lex = buildLexicon(rows, parseCmudict(readFileSync(process.argv[i + 1], 'utf8')), 'CMUdict 74790861f652b15e4ac49015a90074ad62a27690')
    writeFileSync(LEXICON, JSON.stringify(lex, null, 1) + '\n')
  }
  const count = (p) => rows.filter((r) => r.items.some((x) => x.startsWith(p))).length
  console.log(`${rows.length} words: P5B ${count('P5B')}, P5M ${count('P5M')}, PW only ${rows.filter((r) => r.items.every((x) => x.startsWith('PW'))).length}`)
  for (const r of rows) console.log(`  ${r.word.padEnd(12)} ${r.targets.join(',').padEnd(18)} ${r.items.join(' ')}`)
  const v = validateLexicon(JSON.parse(readFileSync(LEXICON, 'utf8')), rows)
  console.log(`lexicon: ${v.errors.length} errors, ${v.pending.length} en-GB variants waiting for a reviewer, ${v.mismatches.length} target mismatches`)
  for (const m of [...v.errors, ...v.mismatches]) console.log(`  ${m}`)
  process.exit(v.errors.length ? 1 : 0)
}
