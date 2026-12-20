// Speaking model bench (p6-model-spike D5). Dev server only: `vite build` takes index.html alone, so this page never ships.
// Loads a pinned Whisper pack from /models/ (never huggingface.co or a CDN), runs every fixture WAV of
// fixtures/voice/utterances.json once, and reports load times, latency, WER (an ASR measure, not a pronunciation score),
// target-word hits and output on silence/noise. No prompt, no forced words: the model hears the audio only.
// URL: /bench/speaking.html?model=tiny|base&backend=wasm|webgpu&set=all|dev|heldout|quality&auto=1 (heldout also runs the quality
// set: silence and noise belong to the held-out decision, p6-verification-pilot D4)
import { env, pipeline } from '@huggingface/transformers'
import { pack, runtimePath, type ModelPack } from '../src/speaking/asr/modelManifest.ts'

interface Utterance {
  id: string; text: string; set: 'dev' | 'heldout' | 'quality'; family?: string; label: string
  keywords?: string[]; condition: string; itemId?: string
}
interface Row { id: string; set: string; family: string; condition: string; label: string; text: string; rawText: string; seconds: number; ms: number; wer: number | null; keywordHits: number; keywords: number }

const MODELS: Record<string, string> = { tiny: 'Xenova/whisper-tiny.en', base: 'Xenova/whisper-base.en' }
const $ = (id: string) => document.getElementById(id)!
const status = (s: string) => ($('status').textContent = s)

// Same file choice as Transformers.js 4.3.2 makes for its CDN default (the plain build only for Safari < 26 without WebGPU).
const safari = /Version\/(\d+)[\d.]* .*Safari/.exec(navigator.userAgent)
const plain = !!safari && Number(safari[1]) < 26 && !('gpu' in navigator)
const build = plain ? 'ort-wasm-simd-threaded' : 'ort-wasm-simd-threaded.asyncify'
env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = '/models/'
env.useBrowserCache = false
env.useWasmCache = false
env.backends.onnx.wasm!.wasmPaths = { mjs: `${runtimePath}${build}.mjs`, wasm: `${runtimePath}${build}.wasm` }

// --- metrics -------------------------------------------------------------------------------------------------------
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
// en-US spellings Whisper may write for the same word (PHASE-6 §11.2 B04); nothing else is rewritten.
const SPELLING: Record<string, string> = { gray: 'grey', color: 'colour', favorite: 'favourite', mom: 'mum' }
export function words(s: string): string[] {
  return s.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean)
    .map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean)
    .map((w) => (/^\d+$/.test(w) && Number(w) <= 20 ? NUMBERS[Number(w)] : SPELLING[w] ?? w))
}
function wer(ref: string[], hyp: string[]): number {
  const d = Array.from({ length: ref.length + 1 }, (_, i) => [i, ...Array(hyp.length).fill(0)])
  for (let j = 1; j <= hyp.length; j++) d[0][j] = j
  for (let i = 1; i <= ref.length; i++)
    for (let j = 1; j <= hyp.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1))
  return d[ref.length][hyp.length] / Math.max(1, ref.length)
}
const pct = (list: number[], p: number) => {
  if (!list.length) return null
  const s = [...list].sort((a, b) => a - b)
  return Math.round(s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)])
}

// --- audio: decode, mono, 16 kHz (what the pipeline expects) -------------------------------------------------------
async function load(id: string): Promise<Float32Array> {
  const bytes = await (await fetch(`/test-results/voice/${id}.wav`)).arrayBuffer()
  const probe = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(bytes.slice(0))
  const ctx = new OfflineAudioContext(1, Math.ceil(probe.duration * 16000), 16000)
  const src = ctx.createBufferSource()
  src.buffer = probe
  src.connect(ctx.destination) // a 1-channel destination downmixes
  src.start()
  return (await ctx.startRendering()).getChannelData(0)
}

// --- run -----------------------------------------------------------------------------------------------------------
type Asr = (audio: Float32Array) => Promise<{ text: string } | { text: string }[]>
const open = async (p: ModelPack, device: string) =>
  (await pipeline('automatic-speech-recognition', p.path, { dtype: p.dtype as 'q8', device: device as 'wasm' })) as unknown as Asr & { dispose(): Promise<void> }
const text = (out: { text: string } | { text: string }[]) => (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text)

async function run(model: string, backend: string, set: string) {
  const p = pack(MODELS[model])
  if (!p) throw new Error(`unknown model ${model}`)
  const all: Utterance[] = (await (await fetch('/fixtures/voice/utterances.json')).json()).utterances
  const list = all.filter((u) => set === 'all' || u.set === set || (set === 'heldout' && u.set === 'quality'))
  status(`Loading ${p.id} (${backend})…`)
  let t = performance.now()
  let asr = await open(p, backend)
  const coldLoadMs = Math.round(performance.now() - t)
  const rows: Row[] = []
  for (const [i, u] of list.entries()) {
    status(`${i + 1} / ${list.length}: ${u.id}`)
    const audio = await load(u.id)
    t = performance.now()
    const raw = text(await asr(audio)).trim()
    const ms = Math.round(performance.now() - t)
    const hyp = words(raw)
    const kws = (u.keywords ?? []).map((k) => words(k).join(' '))
    rows.push({
      id: u.id, set: u.set, family: u.family ?? u.label, condition: u.condition, label: u.label, text: u.text, rawText: raw,
      seconds: Math.round((audio.length / 16000) * 100) / 100, ms, wer: u.text ? wer(words(u.text), hyp) : null,
      keywordHits: kws.filter((k) => ` ${hyp.join(' ')} `.includes(` ${k} `)).length, keywords: kws.length,
    })
  }
  status('Loading again (warm)…')
  await asr.dispose()
  t = performance.now()
  asr = await open(p, backend)
  const warmLoadMs = Math.round(performance.now() - t)
  await asr.dispose()

  const speech = rows.filter((r) => r.condition === 'clean')
  const warm = rows.slice(1) // the first run warms the session up
  const families = [...new Set(speech.map((r) => r.family))].map((family) => {
    const rs = speech.filter((r) => r.family === family)
    const refWords = rs.reduce((n, r) => n + words(r.text).length, 0)
    const errors = rs.reduce((n, r) => n + (r.wer ?? 0) * words(r.text).length, 0)
    return { family, n: rs.length, wer: Math.round((1000 * errors) / refWords) / 1000, keywordRate: Math.round((1000 * rs.reduce((n, r) => n + r.keywordHits, 0)) / Math.max(1, rs.reduce((n, r) => n + r.keywords, 0))) / 1000 }
  })
  const werOf = (rs: Row[]) => {
    const ref = rs.reduce((n, r) => n + words(r.text).length, 0)
    return Math.round((1000 * rs.reduce((n, r) => n + (r.wer ?? 0) * words(r.text).length, 0)) / Math.max(1, ref)) / 1000
  }
  const sameOrigin = (u: string) => new URL(u, location.href).origin === location.origin || /^(data|blob):/.test(u)
  const entries = performance.getEntriesByType('resource') as (PerformanceResourceTiming & { responseStatus?: number })[]
  const requests = entries.map((e) => e.name)
  // What the pipeline really asked for under /models/, with the status where the browser reports it (404 = optional file).
  const modelFiles = [...new Set(entries.filter((e) => e.name.includes('/models/')).map((e) => `${new URL(e.name).pathname} ${e.responseStatus ?? ''}`.trim()))].sort()
  const adapter = await navigator.gpu?.requestAdapter().catch(() => null)
  const gpu = adapter ? { vendor: adapter.info.vendor, architecture: adapter.info.architecture } : null
  const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
  return {
    synthetic: true,
    model: p.id, revision: p.revision, dtype: p.dtype, backend, runtime: build, threads: env.backends.onnx.wasm!.numThreads ?? null,
    crossOriginIsolated: self.crossOriginIsolated, gpu, userAgent: navigator.userAgent, set, packBytes: p.bytes,
    coldLoadMs, warmLoadMs, firstRunMs: rows[0]?.ms ?? null,
    latency: {
      warmMedianMs: pct(warm.map((r) => r.ms), 50), warmP95Ms: pct(warm.map((r) => r.ms), 95), n: warm.length,
      warm3to8sMedianMs: pct(warm.filter((r) => r.seconds >= 3 && r.seconds <= 8).map((r) => r.ms), 50),
      warm3to8sP95Ms: pct(warm.filter((r) => r.seconds >= 3 && r.seconds <= 8).map((r) => r.ms), 95),
      n3to8s: warm.filter((r) => r.seconds >= 3 && r.seconds <= 8).length,
    },
    wer: { all: werOf(speech), dev: werOf(speech.filter((r) => r.set === 'dev')), heldout: werOf(speech.filter((r) => r.set === 'heldout')) },
    families,
    noSpeech: rows.filter((r) => r.condition === 'silence' || r.condition === 'noise').map((r) => ({ id: r.id, rawText: r.rawText, words: words(r.rawText).length })),
    quality: rows.filter((r) => r.set === 'quality' && r.text).map((r) => ({ id: r.id, condition: r.condition, rawText: r.rawText, wer: r.wer })),
    jsHeapMiB: memory ? Math.round(memory.usedJSHeapSize / 1048576) : null,
    requests: { total: requests.length, modelFiles, offOrigin: requests.filter((u) => !sameOrigin(u)) },
    rows,
  }
}

function show(r: Awaited<ReturnType<typeof run>>) {
  const esc = (s: unknown) => String(s ?? '').replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
  const table = (head: string[], body: unknown[][]) =>
    `<table><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${body.map((b) => `<tr>${b.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`
  $('out').innerHTML =
    table(['Model', 'Backend', 'Cold load ms', 'Warm load ms', 'First run ms', 'Warm median ms', 'Warm P95 ms', '3–8 s median / P95 ms', 'WER', 'Off-origin requests'],
      [[r.model, `${r.backend} (${r.runtime}, ${r.threads ?? '?'} thread)`, r.coldLoadMs, r.warmLoadMs, r.firstRunMs, r.latency.warmMedianMs, r.latency.warmP95Ms,
        `${r.latency.warm3to8sMedianMs} / ${r.latency.warm3to8sP95Ms} (n ${r.latency.n3to8s})`, r.wer.all, r.requests.offOrigin.length]]) +
    table(['Family', 'n', 'WER', 'Target words'], r.families.map((f) => [f.family, f.n, f.wer, f.keywordRate])) +
    table(['No speech', 'Output'], r.noSpeech.map((x) => [x.id, x.rawText || '(empty)'])) +
    table(['Id', 'Set', 'Condition', 'Said', 'Heard', 's', 'ms', 'WER'], r.rows.map((x) => [x.id, x.set, x.condition, x.text, x.rawText, x.seconds, x.ms, x.wer])) +
    `<pre>${esc(JSON.stringify({ ...r, rows: undefined }, null, 1))}</pre>`
}

async function start(model: string, backend: string, set: string) {
  try {
    const r = await run(model, backend, set)
    show(r)
    status('Done.')
    Object.assign(window, { __bench: r })
  } catch (e) {
    status(`Error: ${(e as Error).message}`)
    Object.assign(window, { __bench: { error: String((e as Error).message ?? e) } })
  }
}

const q = new URLSearchParams(location.search)
const form = $('form') as HTMLFormElement
for (const k of ['model', 'backend', 'set']) if (q.get(k)) (form.elements.namedItem(k) as HTMLSelectElement).value = q.get(k)!
form.addEventListener('submit', (e) => {
  e.preventDefault()
  const f = new FormData(form)
  void start(String(f.get('model')), String(f.get('backend')), String(f.get('set')))
})
if (q.get('auto') === '1') void start(q.get('model') ?? 'tiny', q.get('backend') ?? 'wasm', q.get('set') ?? 'all')
