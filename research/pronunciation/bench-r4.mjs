#!/usr/bin/env node
// R4 path 1 measurement on the dev Mac (p6-pronunciation-research D5) and R2 task 2.3 (alignment pipeline check).
//   node research/pronunciation/bench-r4.mjs [student|lv60 …]      (default: both)
// 1. Makes `say` clips of every word of the set (macOS voices Daniel en-GB, Samantha en-US; 16 kHz WAV, work/say/).
//    Synthetic voices only test that the pipeline runs: never a measurement, never a reference (D4).
// 2. Serves the prototype on :4174, opens it in Playwright's Chromium, runs each model on every clip, samples the RSS of
//    the browser's processes, and writes work/r4-results.json. Stops the server and the browser at the end.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
import { arpaToIpa } from './browser/ctc.ts'

const dir = fileURLToPath(new URL('.', import.meta.url))
const models = process.argv.slice(2).length ? process.argv.slice(2) : ['student', 'lv60']
const VOICES = { Daniel: 'en-GB', Samantha: 'en-US' }

const lex = JSON.parse(readFileSync(`${dir}lexicon.json`, 'utf8'))
mkdirSync(`${dir}work/say`, { recursive: true })
const clips = []
for (const [word, e] of Object.entries(lex.words)) {
  const target = arpaToIpa(e.variants.find((v) => v.accent === 'en-US' && v.phones).phones)
  for (const voice of Object.keys(VOICES)) {
    const file = `${voice.toLowerCase()}-${word}.wav`
    if (!existsSync(`${dir}work/say/${file}`)) execFileSync('say', ['-v', voice, '-o', `${dir}work/say/${file}`, '--file-format=WAVE', '--data-format=LEI16@16000', word])
    clips.push({ file, word, voice: `${voice} (${VOICES[voice]}, synthetic)`, target })
  }
}
writeFileSync(`${dir}work/say/index.json`, JSON.stringify(clips))

const rssKiB = (root) => {
  const rows = execFileSync('ps', ['-A', '-o', 'pid=,ppid=,rss=']).toString().trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number))
  const tree = new Set([root])
  for (let grew = true; grew; ) { grew = false; for (const [p, pp] of rows) if (tree.has(pp) && !tree.has(p)) { tree.add(p); grew = true } }
  return rows.filter(([p]) => tree.has(p)).reduce((n, [, , r]) => n + r, 0)
}

const server = await createServer({ configFile: `${dir}vite.config.ts`, logLevel: 'warn' })
await server.listen()
const browserServer = await chromium.launchServer()
const results = []
try {
  const browser = await chromium.connect(browserServer.wsEndpoint())
  for (const model of models) {
    const page = await browser.newPage()
    await page.goto('http://localhost:4174/')
    await page.waitForTimeout(1000)
    const pid = browserServer.process().pid
    const baseline = rssKiB(pid)
    let peak = baseline
    const timer = setInterval(() => { peak = Math.max(peak, rssKiB(pid)) }, 200)
    await page.selectOption('#model', model)
    await page.click('#run')
    const r = await page.evaluate(() => window.__r4)
    clearInterval(timer)
    const lock = JSON.parse(readFileSync(`${dir}sources.lock.json`, 'utf8')).models.find((m) => m.dir.endsWith(`/${model}`))
    const bytes = Object.keys(lock.files).reduce((n, f) => n + statSync(`${dir}${lock.dir}/${f}`).size, 0)
    const ortBytes = statSync(`${dir}../../public/models/ort/${JSON.parse(readFileSync(`${dir}../../speaking-models.lock.json`, 'utf8')).runtime.version}/${r.build}.wasm`).size
    const ms = r.rows.map((x) => x.ms).sort((a, b) => a - b)
    const audio = r.rows.reduce((n, x) => n + x.seconds, 0)
    results.push({
      model: lock.repo, revision: lock.revision, build: r.build, error: r.error, modelMiB: +(bytes / 2 ** 20).toFixed(1), ortWasmMiB: +(ortBytes / 2 ** 20).toFixed(1),
      loadMs: r.loadMs, clips: r.rows.length, aligned: r.rows.filter((x) => x.evidence).length,
      latencyMs: { mean: Math.round(ms.reduce((n, x) => n + x, 0) / ms.length), median: ms[Math.floor(ms.length / 2)], p90: ms[Math.floor(ms.length * 0.9)], max: ms.at(-1) },
      realTimeFactor: +(ms.reduce((n, x) => n + x, 0) / 1000 / audio).toFixed(3), meanClipSeconds: +(audio / r.rows.length).toFixed(2),
      rssMiB: { baseline: Math.round(baseline / 1024), peak: Math.round(peak / 1024), delta: Math.round((peak - baseline) / 1024) },
      firstPhoneHeardAsTarget: r.rows.filter((x) => x.evidence && x.evidence[0].heard === x.evidence[0].phone).length,
      rows: r.rows,
    })
    await page.close()
  }
  await browser.close()
} finally {
  await browserServer.close()
  await server.close()
}
const machine = `${execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string']).toString().trim()}, ${Math.round(Number(execFileSync('sysctl', ['-n', 'hw.memsize'])) / 2 ** 30)} GiB, Chromium ${chromium.name()} (Playwright), WASM single thread (no cross-origin isolation)`
writeFileSync(`${dir}work/r4-results.json`, JSON.stringify({ when: new Date().toISOString(), machine, results }, null, 1))
console.log(machine)
for (const r of results) console.log(JSON.stringify({ ...r, rows: undefined }))
