// Which backend runs Whisper (p6-local-inference D4, PHASE-6 §5.1, A08, A09). WebGPU only after a real start: the
// pipeline loads and one test inference runs. Any failure there frees that worker, then WASM is tried exactly once.
// No second model is ever fetched on its own: a memory failure asks the grown-up to choose a lighter one.
import { policy, type DeviceClass, type DeviceRule } from '../flag.ts'

export type Backend = 'webgpu' | 'wasm'
export type AsrErrorCode = 'timeout' | 'stale' | 'cancelled' | 'out-of-memory' | 'failed' | 'not-ready'
export class AsrError extends Error {
  code: AsrErrorCode
  constructor(code: AsrErrorCode) {
    super(code)
    this.code = code
  }
}

/** A WASM out-of-memory: RangeError, or a message about memory / OOM (ORT and the browsers word it differently). */
export const isMemoryError = (e: unknown) =>
  (e as { name?: string })?.name === 'RangeError' || /memory|\boom\b|allocation/i.test(String((e as { message?: string })?.message ?? e))

/** Phone, tablet or desktop, from the user agent (an iPad says Macintosh but has touch). WebGPU is decided by a real start. */
export function formFactor(ua = globalThis.navigator?.userAgent ?? '', touch = globalThis.navigator?.maxTouchPoints ?? 0): 'desktop' | 'tablet' | 'phone' {
  if (/iPhone|iPod|Android.+Mobile/.test(ua)) return 'phone'
  if (/iPad|Android|Tablet/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return 'tablet'
  return 'desktop'
}

export const deviceClass = (gpu: boolean, ff = formFactor()): DeviceClass => (ff === 'desktop' ? (gpu ? 'desktop-webgpu' : 'desktop-wasm') : `${ff}-wasm`)

/** The device policy row before WebGPU is known (every row names a model; v1 = tiny everywhere). */
export const deviceRule = (gpu = false): DeviceRule => policy.devicePolicy[deviceClass(gpu)]

/** Is there a WebGPU adapter? Only a hint: the real start still decides. */
export async function hasAdapter(): Promise<boolean> {
  try {
    return !!(await (globalThis.navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } })?.gpu?.requestAdapter())
  } catch {
    return false
  }
}

/**
 * Starts recognition on the best backend the policy allows. `open(backend)` loads the pipeline in a new worker and runs a
 * test inference; it rejects (after freeing its worker) on any failure. At most two tries: WebGPU, then WASM once.
 */
export async function startBackend<T>(rule: DeviceRule, open: (b: Backend) => Promise<T>, adapter: () => Promise<boolean> = hasAdapter): Promise<{ session: T; backend: Backend }> {
  const order = rule.backends.includes('webgpu') && (await adapter()) ? rule.backends : rule.backends.filter((b) => b !== 'webgpu')
  let last: unknown = new AsrError('failed')
  for (const backend of order.slice(0, 2)) {
    try {
      return { session: await open(backend), backend }
    } catch (e) {
      if ((e as AsrError)?.code === 'cancelled') throw e // the Coach was turned off or the model removed: no second try
      last = e
    }
  }
  throw new AsrError(isMemoryError(last) || (last as AsrError)?.code === 'out-of-memory' ? 'out-of-memory' : 'failed')
}
