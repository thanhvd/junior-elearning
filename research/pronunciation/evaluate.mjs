#!/usr/bin/env node
// R3 (p6-pronunciation-research D4, D6): metrics of a pronunciation model against blind listener labels.
//
//   node research/pronunciation/evaluate.mjs <labels.csv> [--split held-out] [--latency-ms <iPad mean>]
//
// labels.csv, one row per target sound in one recording (no audio, no names: a speaker code only):
//   speaker,group,split,word,sound,label,flagged,quality
//   c1,child,held-out,bird,B,correct,0,ok
// group: child | adult. split: dev | held-out (by speaker). label (listener, set before the model ran): correct | wrong |
// unsure. flagged (model): 1 = "mispronounced", 0 = not. quality: the recorder's flag (ok, quiet, clipped, noisy, …).
// Unsure rows are counted, never scored. Fractions are compared exactly: nothing is rounded to pass a threshold.
// Research only: the app never imports this file.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** D6 thresholds (proposals: the owner approves them in report.md). */
export const D6 = { maxFalseMisp: [5, 100], minPrecision: [90, 100], minCorrect: 30, minWrong: 15, maxGapPoints: 5, maxLatencyMs: 3000 }
const COLS = ['speaker', 'group', 'split', 'word', 'sound', 'label', 'flagged', 'quality']

export function parseLabels(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'))
  const cols = head.split(',').map((c) => c.trim())
  for (const c of COLS) if (!cols.includes(c)) throw new Error(`labels: missing column ${c}`)
  return lines.map((l, i) => {
    const cells = l.split(',').map((c) => c.trim())
    const r = Object.fromEntries(cols.map((c, j) => [c, cells[j]]))
    if (!['child', 'adult'].includes(r.group) || !['dev', 'held-out'].includes(r.split) || !['correct', 'wrong', 'unsure'].includes(r.label) || !['0', '1'].includes(r.flagged))
      throw new Error(`labels: bad row ${i + 2}: ${l}`)
    return { ...r, flagged: r.flagged === '1' }
  })
}

/** Counts of one slice. falseMisp = flagged ∧ correct / correct; precision = flagged ∧ wrong / flagged; recall = flagged ∧ wrong / wrong. */
export function counts(rows) {
  const scored = rows.filter((r) => r.label !== 'unsure')
  const correct = scored.filter((r) => r.label === 'correct'), wrong = scored.filter((r) => r.label === 'wrong')
  const fp = correct.filter((r) => r.flagged).length, tp = wrong.filter((r) => r.flagged).length
  return { n: rows.length, unsure: rows.length - scored.length, correct: correct.length, wrong: wrong.length,
    falseMisp: [fp, correct.length], precision: [tp, fp + tp], recall: [tp, wrong.length] }
}

const pct = ([a, b]) => (b ? `${((100 * a) / b).toFixed(1)}% (${a}/${b})` : `— (0/0)`)
const le = ([a, b], [x, y]) => b > 0 && a * y <= x * b
const ge = ([a, b], [x, y]) => b > 0 && a * y >= x * b

/** One verdict per sound on the child voices of the split, by D6. latencyMs: the iPad mean, or null when not measured. */
export function d6(rows, sound, latencyMs = null) {
  const child = counts(rows.filter((r) => r.sound === sound && r.group === 'child'))
  const adult = counts(rows.filter((r) => r.sound === sound && r.group === 'adult'))
  const why = []
  if (child.correct < D6.minCorrect || child.wrong < D6.minWrong) return { sound, verdict: 'Pilot insufficient', why: [`child correct ${child.correct}/${D6.minCorrect}, wrong ${child.wrong}/${D6.minWrong}`], child, adult }
  if (!le(child.falseMisp, D6.maxFalseMisp)) why.push(`false mispronunciation ${pct(child.falseMisp)} > 5%`)
  if (!ge(child.precision, D6.minPrecision)) why.push(`precision ${pct(child.precision)} < 90%`)
  // |child − adult| ≤ 5 points, exactly: |a/b − x/y| ≤ 5/100 ⇔ 100·|a·y − x·b| ≤ 5·b·y.
  const [a, b] = child.falseMisp, [x, y] = adult.falseMisp
  if (!y) why.push('no adult control for this sound')
  else if (100 * Math.abs(a * y - x * b) > D6.maxGapPoints * b * y) why.push(`child − adult gap over ${D6.maxGapPoints} points`)
  if (latencyMs == null) why.push('iPad latency not measured')
  else if (latencyMs > D6.maxLatencyMs) why.push(`iPad latency ${latencyMs} ms > ${D6.maxLatencyMs} ms`)
  return { sound, verdict: why.length ? 'Not met' : 'Meets D6 (owner decides)', why, child, adult }
}

export function report(rows, { split = 'held-out', latencyMs = null } = {}) {
  const s = rows.filter((r) => r.split === split)
  const out = [`Split: ${split}, ${s.length} rows (${counts(s).unsure} unsure, not scored), speakers ${new Set(s.map((r) => r.speaker)).size}`, '']
  const line = (name, c) => `| ${name} | ${c.correct} | ${c.wrong} | ${c.unsure} | ${pct(c.falseMisp)} | ${pct(c.precision)} | ${pct(c.recall)} |`
  out.push('| Slice | Correct | Wrong | Unsure | False mispronunciation | Precision | Recall |', '|---|---|---|---|---|---|---|')
  const sounds = [...new Set(s.map((r) => r.sound))].sort()
  for (const k of sounds) for (const g of ['child', 'adult']) out.push(line(`${k} · ${g}`, counts(s.filter((r) => r.sound === k && r.group === g))))
  for (const q of [...new Set(s.map((r) => r.quality))].sort()) out.push(line(`quality ${q}`, counts(s.filter((r) => r.quality === q))))
  out.push('', 'D6 per sound (child voices):')
  const verdicts = sounds.map((k) => d6(s, k, latencyMs))
  for (const v of verdicts) out.push(`- ${v.sound}: ${v.verdict}${v.why.length ? ` — ${v.why.join('; ')}` : ''}`)
  return { text: out.join('\n'), verdicts }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file] = process.argv.slice(2)
  if (!file) { console.error('usage: evaluate.mjs <labels.csv> [--split held-out|dev] [--latency-ms N]'); process.exit(2) }
  const opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined }
  const latency = opt('--latency-ms')
  console.log(report(parseLabels(readFileSync(file, 'utf8')), { split: opt('--split') ?? 'held-out', latencyMs: latency ? Number(latency) : null }).text)
}
