// node tools/mock-audio/make.mjs <pack> [--check-only]   (openspec change mt37-pack3, design D2)
// Speaks the listening scripts content-authoring/mock-tests/listening/<pack>-l{1,2}.json with Kokoro-82M (kokoro-js 1.2.1,
// pinned model revision), puts the fixed pauses in, encodes mono 24 kHz 64 kbps MP3 into public/content/mock-tests/v1/,
// then checks it: duration, max volume (< −1 dB), and a Whisper tiny.en round trip (the repo's public/models copy, no
// network) whose WER goes into content-authoring/mock-tests/listening/tracks.json with sha256, voices, tool, licence,
// scene and script versions. Model files download once into ~/.cache/little-explorer-mock-audio (never the repo).
// --check-only: no synthesis, re-measure the committed MP3s. Needs ffmpeg/ffprobe on PATH.
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HELP = `usage: node tools/mock-audio/make.mjs <pack> [--check-only]
  <pack>        m3 … m7: speaks content-authoring/mock-tests/listening/<pack>-l1.json and -l2.json
  --check-only  keep the MP3s, re-measure them and rewrite their tracks.json rows`
const args = process.argv.slice(2)
if (!args.length || args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0) }
const pack = args[0]
if (!/^m\d$/.test(pack)) { console.error(HELP); process.exit(1) }

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const LIST = join(ROOT, 'content-authoring/mock-tests/listening')
const CACHE = join(homedir(), '.cache/little-explorer-mock-audio')
export const KOKORO = { model: 'onnx-community/Kokoro-82M-v1.0-ONNX', revision: '1939ad2a8e416c0acfeecc08a694d14ef25f2231', dtype: 'q8', base: 'hexgrad/Kokoro-82M@f3ff3571791e39611d31c381e3a41a3af07b4987' }
const WHISPER = 'public/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049' // the app's pinned copy (speaking-models.lock.json; npm run models)
const RATE = 24000
const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const run = (cmd, a) => execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 })

const facts = JSON.parse(readFileSync(join(ROOT, 'content-authoring/mock-tests/facts.json'), 'utf8')).facts
const assets = JSON.parse(readFileSync(join(ROOT, 'content-authoring/mock-tests/asset-registry.json'), 'utf8')).assets
const scripts = ['l1', 'l2'].map((t) => ({ src: join(LIST, `${pack}-${t}.json`), ...JSON.parse(readFileSync(join(LIST, `${pack}-${t}.json`), 'utf8')) }))

// A script line only says what its facts say: each fact value is in the line.
for (const s of scripts)
  for (const l of s.lines) {
    if (!['bf_emma', 'bm_george'].includes(l.voice)) throw new Error(`${s.track}: voice ${l.voice}`)
    if (typeof l.pauseAfterSec !== 'number') throw new Error(`${s.track}: "${l.text}" has no pause`)
    for (const id of l.factIds ?? []) {
      const f = facts.find((x) => x.id === id)
      if (!f) throw new Error(`${s.track}: no fact ${id}`)
      if (!l.text.toLowerCase().includes(String(f.value).toLowerCase())) throw new Error(`${s.track}: "${l.text}" does not say "${f.value}" (fact ${id})`)
    }
  }

async function synthesise(s) {
  const { env } = await import('@huggingface/transformers')
  env.cacheDir = CACHE
  env.remotePathTemplate = `{model}/resolve/${KOKORO.revision}/` // kokoro-js passes no revision: pin it here
  // kokoro-js reads its bundled voices in Node: they must be the pinned revision's files.
  for (const v of new Set(s.lines.map((l) => l.voice))) {
    const local = readFileSync(join(ROOT, 'tools/mock-audio/node_modules/kokoro-js/voices', `${v}.bin`))
    const pinned = join(CACHE, `voices-${KOKORO.revision.slice(0, 8)}-${v}.bin`)
    if (!existsSync(pinned)) { mkdirSync(CACHE, { recursive: true }); writeFileSync(pinned, Buffer.from(await (await fetch(`https://huggingface.co/${KOKORO.model}/resolve/${KOKORO.revision}/voices/${v}.bin`)).arrayBuffer())) }
    if (sha256(local) !== sha256(readFileSync(pinned))) throw new Error(`voice ${v}: kokoro-js copy differs from ${KOKORO.model}@${KOKORO.revision}`)
  }
  const { KokoroTTS } = await import('kokoro-js')
  const tts = await KokoroTTS.from_pretrained(KOKORO.model, { dtype: KOKORO.dtype, device: 'cpu' })
  const done = new Map() // same voice + text → same audio (the repeat)
  const parts = [new Float32Array(Math.round(RATE * 0.6))]
  for (const l of s.lines) {
    const key = `${l.voice}|${l.text}`
    if (!done.has(key)) done.set(key, (await tts.generate(l.text, { voice: l.voice, speed: 0.9 })).audio)
    parts.push(done.get(key), new Float32Array(Math.round(RATE * l.pauseAfterSec)))
  }
  await tts.model.dispose()
  const n = parts.reduce((x, p) => x + p.length, 0)
  const pcm = new Float32Array(n)
  let at = 0
  for (const p of parts) { pcm.set(p, at); at += p.length }
  const peak = pcm.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  const gain = 10 ** (-3 / 20) / peak // peak at −3 dBFS
  for (let i = 0; i < n; i++) pcm[i] *= gain
  const raw = join(tmpdir(), `${s.track}.f32`)
  writeFileSync(raw, Buffer.from(pcm.buffer))
  const out = join(ROOT, 'public/content/mock-tests/v1', s.file)
  mkdirSync(dirname(out), { recursive: true })
  run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '64k', '-ac', '1', '-ar', String(RATE), '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', out])
  rmSync(raw)
}

const norm = (t) => t.toLowerCase().replace(/colou?r/g, 'color').replace(/[’']/g, "'").replace(/\bwhat's\b/g, 'what is').replace(/\bok\b|\bokay\b/g, 'ok').replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean)
function wer(ref, hyp) {
  const d = Array.from({ length: ref.length + 1 }, (_, i) => [i, ...Array(hyp.length).fill(0)])
  for (let j = 1; j <= hyp.length; j++) d[0][j] = j
  for (let i = 1; i <= ref.length; i++) for (let j = 1; j <= hyp.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1))
  return d[ref.length][hyp.length] / ref.length
}

async function measure(s) {
  const out = join(ROOT, 'public/content/mock-tests/v1', s.file)
  const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_entries', 'stream=channels,sample_rate,bit_rate,codec_name:format=duration', '-of', 'json', out]))
  const st = probe.streams[0]
  const vd = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  const max = Number(/max_volume: (-?[\d.]+) dB/.exec(vd)?.[1])
  const mean = Number(/mean_volume: (-?[\d.]+) dB/.exec(vd)?.[1])
  // Whisper tiny.en round trip on 16 kHz PCM, from the local model copy only.
  const { env, pipeline } = await import('@huggingface/transformers')
  env.allowRemoteModels = false
  const asr = await pipeline('automatic-speech-recognition', join(ROOT, WHISPER), { dtype: 'q8', device: 'cpu' })
  const pcm16 = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', out, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 28 })
  const audio = new Float32Array(pcm16.buffer, pcm16.byteOffset, pcm16.length / 4)
  // Whisper drops whole 30 s windows around the long answer pauses, so each stretch of speech between pauses of 0.6 s or more
  // (one line; the script never pauses less than 0.7 s) is transcribed on its own.
  const sd = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-af', 'silencedetect=noise=-45dB:d=0.6', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  const starts = [...sd.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]))
  const ends = [0, ...[...sd.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]))]
  const texts = []
  for (let i = 0; i < ends.length; i++) {
    const a = Math.floor(ends[i] * 16000), z = Math.ceil((starts[i] ?? audio.length / 16000) * 16000)
    if (z - a > 1600) texts.push((await asr(audio.slice(a, z))).text)
  }
  await asr.dispose()
  const res = { text: texts.join(' ') }
  const ref = norm(s.lines.map((l) => l.text).join(' '))
  const hyp = norm(res.text)
  const scene = assets.find((a) => a.id === s.scene)
  const row = {
    path: `/content/mock-tests/v1/${s.file}`, sha256: sha256(readFileSync(out)), durationSec: Math.round(Number(probe.format.duration) * 10) / 10,
    channels: st.channels, sampleRate: Number(st.sample_rate), bitRate: Number(st.bit_rate), maxVolumeDb: max, meanVolumeDb: mean,
    voices: [...new Set(s.lines.map((l) => l.voice))], tool: `kokoro-js@1.2.1 + ${KOKORO.model}@${KOKORO.revision.slice(0, 8)} (${KOKORO.dtype}), speed 0.9`, licence: 'Apache-2.0',
    sceneVersion: `${s.scene}@${scene?.sha256.slice(0, 12)}`, scriptVersion: `${s.track}-v${s.scriptVersion}@${sha256(readFileSync(s.src)).slice(0, 12)}`,
    wer: { model: 'whisper-tiny.en (q8, public/models)', value: Math.round(wer(ref, hyp) * 1000) / 1000, words: ref.length }, reviewer: null,
  }
  const problems = []
  if (row.channels !== 1 || row.bitRate !== 64000) problems.push('not mono 64 kbps')
  if (row.durationSec < 180 || row.durationSec > 300) problems.push(`duration ${row.durationSec} s is not 3–5 min`)
  if (!(row.maxVolumeDb < -1)) problems.push(`max volume ${row.maxVolumeDb} dB`)
  console.log(`${row.path}: ${row.durationSec} s, max ${max} dB, mean ${mean} dB, WER ${row.wer.value}${problems.length ? ` — ${problems.join('; ')}` : ''}`)
  if (process.env.SHOW_ASR) console.log(res.text)
  return { row, problems }
}

const tracksFile = join(LIST, 'tracks.json')
const tracks = existsSync(tracksFile) ? JSON.parse(readFileSync(tracksFile, 'utf8')) : []
let bad = false
for (const s of scripts) {
  if (!args.includes('--check-only')) await synthesise(s)
  const { row, problems } = await measure(s)
  bad ||= problems.length > 0
  const i = tracks.findIndex((t) => t.path === row.path)
  if (i >= 0) tracks[i] = { ...row, reviewer: tracks[i].reviewer ?? null }
  else tracks.push(row)
}
tracks.sort((a, b) => a.path.localeCompare(b.path))
writeFileSync(tracksFile, `${JSON.stringify(tracks, null, 2)}\n`)
// The registry entry of each MP3 (sha256, the facts it says; back to draft when the file changes).
const regFile = join(ROOT, 'content-authoring/mock-tests/asset-registry.json')
const reg = JSON.parse(readFileSync(regFile, 'utf8'))
for (const s of scripts) {
  const row = tracks.find((t) => t.path === `/content/mock-tests/v1/${s.file}`)
  const old = reg.assets.find((a) => a.id === s.track)
  const entry = {
    id: s.track, path: row.path, sha256: row.sha256, origin: 'self-made', licence: 'Apache-2.0 (Kokoro-82M voices); script own work, see listening/LICENCES.md',
    tool: row.tool, facts: [...new Set(s.lines.flatMap((l) => l.factIds ?? []))].sort(), status: old && old.sha256 === row.sha256 ? old.status : 'draft',
  }
  if (old) Object.assign(old, entry)
  else reg.assets.push(entry)
}
writeFileSync(regFile, `${JSON.stringify(reg, null, 2)}\n`)
process.exitCode = bad ? 1 : 0
