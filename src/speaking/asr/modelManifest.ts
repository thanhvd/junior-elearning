// Speaking Coach model packs (p6-model-spike D7): what speaking-models.lock.json pins, as same-origin URLs under /models/.
// scripts/fetch-models.mjs puts exactly these files in public/models/ (checked by SHA-256); build-offline.mjs lists them in
// the `speaking` group of asset-manifest.json. A pack = one model (all its files) + the ONNX Runtime Web files.
import lock from '../../../speaking-models.lock.json'

export const MIB = 1048576
/** PHASE-6 §2.3: one download, model + runtime. */
export const BUDGET = { light: 120 * MIB, full: 250 * MIB } as const

export interface PackFile { url: string; size: number; sha256: string }
export interface ModelPack {
  id: string
  revision: string
  tier: keyof typeof BUDGET
  dtype: string
  licence: string
  /** Pass this as the model to Transformers.js: an absolute path, so it is fetched from here and never from huggingface.co. */
  path: string
  files: PackFile[]
  /** Every runtime file (both WASM builds): a device fetches one build only, so this overstates its download. */
  runtime: PackFile[]
  bytes: number
}

export const ortVersion = lock.runtime.version
export const runtimePath = `/models/ort/${ortVersion}/`
const runtime: PackFile[] = lock.runtime.files.map((f) => ({ url: runtimePath + f.path, size: f.size, sha256: f.sha256 }))
const sum = (list: PackFile[]) => list.reduce((n, f) => n + f.size, 0)

export const packs: ModelPack[] = lock.models.map((m) => {
  const path = `/models/${m.id}/${m.revision}`
  const files = m.files.map((f) => ({ url: `${path}/${f.path}`, size: f.size, sha256: f.sha256 }))
  return { id: m.id, revision: m.revision, tier: m.tier as ModelPack['tier'], dtype: m.dtype, licence: m.licence, path, files, runtime, bytes: sum(files) + sum(runtime) }
})

export const pack = (id: string): ModelPack | undefined => packs.find((p) => p.id === id)

/** The ONNX Runtime build this browser loads: Transformers.js 4.3.2's own rule (the plain build only for Safari < 26 without WebGPU). */
export function runtimeBuild(ua = globalThis.navigator?.userAgent ?? '', gpu = !!globalThis.navigator && 'gpu' in navigator): string {
  const safari = /Version\/(\d+)[\d.]* .*Safari/.exec(ua)
  return safari && Number(safari[1]) < 26 && !gpu ? 'ort-wasm-simd-threaded' : 'ort-wasm-simd-threaded.asyncify'
}

/** What this device downloads for a model: its files, then the one runtime build it uses and the runtime's licence. */
export function deviceFiles(p: ModelPack, build = runtimeBuild()): PackFile[] {
  return [...p.files, ...p.runtime.filter((f) => f.url === `${runtimePath}${build}.mjs` || f.url === `${runtimePath}${build}.wasm` || f.url.endsWith('/LICENSE'))]
}
