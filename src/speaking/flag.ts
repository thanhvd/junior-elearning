// Speaking Coach feature flag (p6-inventory-compat D4). App level, Off by default: `src/speaking/policy.json`.
// Turning it off is one commit (auto-deploy). For tests while production stays Off: a build or dev server with
// VITE_COACH=1, or `?coach=1` on the dev server only (import.meta.env.DEV is false in a build, so that branch is dropped).
// On since 1.1.0-rc.1 (p6-verification-pilot D6); `?coach=0` on the dev server shows the flag-Off app for its tests.
import raw from './policy.json'
import type { AssessmentPolicy, RubricFamily } from './contracts.ts'

/** p6-model-spike D7: device classes of the device policy (desktop/tablet/phone × best backend that starts). */
export const DEVICE_CLASSES = ['desktop-webgpu', 'desktop-wasm', 'tablet-wasm', 'phone-wasm'] as const
export type DeviceClass = (typeof DEVICE_CLASSES)[number]
export interface DeviceRule {
  /** A model id of speaking-models.lock.json. */
  model: string
  /** Tried in this order; WebGPU only after a real inference starts (PHASE-6 §5.1). */
  backends: ('webgpu' | 'wasm')[]
  /**
   * The class met the speed target (PHASE-6 §11.1), so it MAY later get automatic verdicts. Necessary, never sufficient:
   * an automatic verdict also needs an approved rubric and a calibrated `cohorts` entry (model + rubric family + device,
   * assessment/policy.ts). false: never an automatic verdict on this class (record,
   * replay and the grown-up's rating still work).
   */
  autoEligible: boolean
  warmTimeoutMs: number
  maxDownloadMiB: number
}
export interface CoachPolicy extends AssessmentPolicy {
  enabled: boolean
  devicePolicy: Record<DeviceClass, DeviceRule>
  /** "Answer remembered" (PHASE-6 §7.3): shown only once the owner approves the policy. Off when missing. */
  rememberedPolicy?: boolean
}

export class PolicyError extends Error {
  constructor(readonly field: string) {
    super(`bad-policy: ${field}`)
  }
}

export const FAMILIES: RubricFamily[] = ['colour', 'number', 'word', 'plural', 'phonics', 'picture', 'qa', 'compare', 'science', 'language', 'manual']
const ALLOW = ['verified', 'partial', 'retry']
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** Checks the shape of policy.json; throws a PolicyError naming the first bad field. */
export function parsePolicy(x: unknown): CoachPolicy {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new PolicyError('policy')
  const p = x as Record<string, unknown>
  if (typeof p.enabled !== 'boolean') throw new PolicyError('enabled')
  if (!isStr(p.policyVersion)) throw new PolicyError('policyVersion')
  if (!Array.isArray(p.cohorts)) throw new PolicyError('cohorts')
  const seen = new Set<string>()
  p.cohorts.forEach((c, i) => {
    const o = (c ?? {}) as Record<string, unknown>
    const a = o.allow
    const id = `${o.modelId} ${o.family} ${o.device}`
    const ok = isStr(o.modelId) && FAMILIES.includes(o.family as RubricFamily) && o.family !== 'manual' && (DEVICE_CLASSES as readonly unknown[]).includes(o.device)
      && o.level === 'pilot' && o.evidence === 'synthetic' && Array.isArray(a) && a.length > 0 && new Set(a).size === a.length && a.every((x) => ALLOW.includes(x))
      && Object.keys(o).every((k) => ['modelId', 'family', 'device', 'level', 'evidence', 'allow'].includes(k)) && !seen.has(id)
    if (!ok) throw new PolicyError(`cohorts[${i}]`)
    seen.add(id)
  })
  const dp = p.devicePolicy as Record<string, unknown> | undefined
  if (typeof dp !== 'object' || dp === null || Array.isArray(dp)) throw new PolicyError('devicePolicy')
  for (const k of new Set([...DEVICE_CLASSES, ...Object.keys(dp)])) {
    const r = dp[k] as Record<string, unknown> | undefined
    const b = r?.backends
    const ok = (DEVICE_CLASSES as readonly string[]).includes(k) && typeof r === 'object' && r !== null && isStr(r.model) && typeof r.autoEligible === 'boolean'
      && Array.isArray(b) && b.length > 0 && new Set(b).size === b.length && b.every((x) => x === 'webgpu' || x === 'wasm')
      && Number.isInteger(r.warmTimeoutMs) && (r.warmTimeoutMs as number) >= 1000 && (r.warmTimeoutMs as number) <= 60000
      && typeof r.maxDownloadMiB === 'number' && r.maxDownloadMiB > 0 && r.maxDownloadMiB <= 250
      && Object.keys(r).every((x) => ['model', 'backends', 'autoEligible', 'warmTimeoutMs', 'maxDownloadMiB'].includes(x))
    if (!ok) throw new PolicyError(`devicePolicy.${k}`)
  }
  if (p.rememberedPolicy !== undefined && typeof p.rememberedPolicy !== 'boolean') throw new PolicyError('rememberedPolicy')
  const extra = Object.keys(p).find((k) => !['enabled', 'policyVersion', 'cohorts', 'devicePolicy', 'rememberedPolicy'].includes(k))
  if (extra) throw new PolicyError(extra)
  return p as unknown as CoachPolicy
}

export const policy = parsePolicy(raw)

export function coachEnabled(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const q = import.meta.env.DEV ? new URLSearchParams(search).get('coach') : null
  if (q === '0') return false // dev server only: the flag-Off app (the one-commit rollback) while policy.json is On
  if (policy.enabled || import.meta.env.VITE_COACH === '1') return true
  return q === '1'
}
