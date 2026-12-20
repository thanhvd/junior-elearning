// R4 path 1 prototype page (p6-pronunciation-research D5). Loads a phoneme CTC model from /research-models/ (local files
// only), runs it on the `say` clips, aligns each clip's KNOWN target phones and shows the evidence. Research only.
import { AutoFeatureExtractor, AutoModelForCTC, env } from '@huggingface/transformers'
import { decodeWav, greedy, logSoftmax, phoneEvidence, type PhoneEvidence } from './ctc.ts'

interface Clip { file: string; word: string; voice: string; target: string[] }
interface Row { word: string; voice: string; seconds: number; ms: number; heard: string; evidence: PhoneEvidence[] | null }
export interface R4Result { model: string; build: string; loadMs: number; rows: Row[]; error?: string }

env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = '/research-models/'
env.useBrowserCache = false
env.useWasmCache = false
const safari = /Version\/(\d+)[\d.]* .*Safari/.exec(navigator.userAgent)
const build = safari && Number(safari[1]) < 26 && !('gpu' in navigator) ? 'ort-wasm-simd-threaded' : 'ort-wasm-simd-threaded.asyncify'
env.backends.onnx.wasm!.wasmPaths = { mjs: `/ort/${build}.mjs`, wasm: `/ort/${build}.wasm` }
env.backends.onnx.wasm!.proxy = false

const $ = (id: string) => document.getElementById(id)!
const log = (s: string) => ($('out').textContent += s + '\n')

async function run(model: string): Promise<R4Result> {
  const result: R4Result = { model, build, loadMs: 0, rows: [] }
  try {
    const t0 = performance.now()
    const extractor = await AutoFeatureExtractor.from_pretrained(model)
    const net = await AutoModelForCTC.from_pretrained(model, { dtype: 'q4', device: 'wasm' })
    const vocab: Record<string, number> = await (await fetch(`/research-models/${model}/vocab.json`)).json()
    result.loadMs = Math.round(performance.now() - t0)
    log(`${model}: loaded in ${result.loadMs} ms (${build})`)
    const clips: Clip[] = await (await fetch('/clips/index.json')).json()
    for (const c of clips) {
      const { pcm, rate } = decodeWav(await (await fetch(`/clips/${c.file}`)).arrayBuffer())
      if (rate !== 16000) throw new Error(`${c.file}: ${rate} Hz, need 16000`)
      const t = performance.now()
      const { logits } = await net(await extractor(pcm))
      const [, T, V] = logits.dims as number[]
      const logp = logSoftmax(logits.data as Float32Array, T, V)
      const ms = Math.round(performance.now() - t)
      const row = { word: c.word, voice: c.voice, seconds: +(pcm.length / rate).toFixed(2), ms, heard: greedy(logp, T, V, vocab).join(' '), evidence: phoneEvidence(logp, T, V, c.target, vocab) }
      result.rows.push(row)
      const tr = document.createElement('tr')
      tr.innerHTML = `<td>${row.word}</td><td>${row.voice}</td><td>${row.seconds} s</td><td>${row.ms} ms</td><td>${row.heard}</td><td>${(row.evidence ?? []).map((e) => `${e.phone} ${e.gop.toFixed(2)}`).join(' · ')}</td>`
      $('rows').append(tr)
    }
    await net.dispose()
  } catch (e) {
    result.error = String((e as Error)?.message ?? e)
    log(`error: ${result.error}`)
  }
  log(`done: ${result.rows.length} clips`)
  return result
}

declare global { interface Window { __r4?: Promise<R4Result> } }
const params = new URLSearchParams(location.search)
$('run').addEventListener('click', () => { $('rows').innerHTML = '<tr><th>Word</th><th>Voice</th><th>Audio</th><th>Model time</th><th>Heard (unconstrained)</th><th>GOP per target phone</th></tr>'; window.__r4 = run(($('model') as HTMLSelectElement).value) })
if (params.get('model')) { ($('model') as HTMLSelectElement).value = params.get('model')!; $('run').click() }
