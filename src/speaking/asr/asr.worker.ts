// The one speech recognition worker (p6-local-inference D3, PHASE-6 §5.3). Whisper (Transformers.js, pinned) runs here,
// off the page's thread. Every file comes from this site's /models/ (the service worker answers from Cache Storage once a
// grown-up downloaded the pack): no remote model, no CDN, no browser cache of Transformers.js' own. The model hears the
// audio only: no prompt, no forced words, no expected answer. Nothing is logged: no transcript in any console.
// Vite builds this file into assets/speaking/ (vite.config.ts), loaded only when asrClient starts a worker.
import { env, pipeline } from '@huggingface/transformers'
import { pack, runtimeBuild, runtimePath } from './modelManifest.ts'

const build = runtimeBuild() // the same file modelCache downloaded for this browser
env.allowRemoteModels = false
env.allowLocalModels = true
env.localModelPath = '/models/'
env.useBrowserCache = false
env.useWasmCache = false
env.backends.onnx.wasm!.wasmPaths = { mjs: `${runtimePath}${build}.mjs`, wasm: `${runtimePath}${build}.wasm` }
env.backends.onnx.wasm!.proxy = false

type Asr = ((audio: Float32Array) => Promise<{ text: string } | { text: string }[]>) & { dispose(): Promise<void> }
export type WorkerIn =
  | { type: 'load'; requestId: string; modelId: string; backend: 'webgpu' | 'wasm' }
  | { type: 'transcribe'; requestId: string; pcm: Float32Array }
  | { type: 'dispose'; requestId: string }
export type WorkerOut =
  | { type: 'loaded'; requestId: string; engineVersion: string }
  | { type: 'result'; requestId: string; rawText: string; processingMs: number }
  | { type: 'disposed'; requestId: string }
  | { type: 'error'; requestId: string; memory: boolean }

let asr: Asr | null = null
const post = (m: WorkerOut) => postMessage(m)
const memory = (e: unknown) => (e as Error)?.name === 'RangeError' || /memory|\boom\b|allocation/i.test(String((e as Error)?.message ?? e))
const text = (out: { text: string } | { text: string }[]) => (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text)

onmessage = async ({ data }: MessageEvent<WorkerIn>) => {
  try {
    if (data.type === 'load') {
      const p = pack(data.modelId)
      if (!p) throw new Error('unknown model')
      await asr?.dispose()
      asr = null
      // The absolute path holds the revision: Transformers.js reads local files from it and never asks huggingface.co.
      const next = (await pipeline('automatic-speech-recognition', p.path, { dtype: p.dtype as 'q8', device: data.backend })) as unknown as Asr
      await next(new Float32Array(16000)) // one second of test audio: a backend that cannot really run fails here, not on the child
      asr = next
      post({ type: 'loaded', requestId: data.requestId, engineVersion: env.version })
    } else if (data.type === 'transcribe') {
      if (!asr) throw new Error('not loaded')
      const t = performance.now()
      const out = await asr(data.pcm)
      post({ type: 'result', requestId: data.requestId, rawText: text(out), processingMs: Math.round(performance.now() - t) })
    } else if (data.type === 'dispose') {
      await asr?.dispose()
      asr = null
      post({ type: 'disposed', requestId: data.requestId })
    }
  } catch (e) {
    post({ type: 'error', requestId: data.requestId, memory: memory(e) })
  }
}
