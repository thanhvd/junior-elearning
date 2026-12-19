// Speaking Coach feature flag (p6-inventory-compat D4). App level, Off by default: `src/speaking/policy.json`.
// Turning it off is one commit (auto-deploy). For tests while production stays Off: a build or dev server with
// VITE_COACH=1, or `?coach=1` on the dev server only (import.meta.env.DEV is false in a build, so that branch is dropped).
import raw from './policy.json'
import type { AssessmentPolicy, SpeakingRubric } from './contracts.ts'

export interface CoachPolicy extends AssessmentPolicy { enabled: boolean }

export class PolicyError extends Error {
  constructor(readonly field: string) {
    super(`bad-policy: ${field}`)
  }
}

const KINDS: SpeakingRubric['kind'][] = ['exact-concept', 'number', 'closed-polarity', 'personal-pattern', 'ordered-slots', 'concept-set', 'picture-facts', 'role-turn', 'manual-context']
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** Checks the shape of policy.json; throws a PolicyError naming the first bad field. */
export function parsePolicy(x: unknown): CoachPolicy {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new PolicyError('policy')
  const p = x as Record<string, unknown>
  if (typeof p.enabled !== 'boolean') throw new PolicyError('enabled')
  if (!isStr(p.policyVersion)) throw new PolicyError('policyVersion')
  if (!Array.isArray(p.cohorts)) throw new PolicyError('cohorts')
  p.cohorts.forEach((c, i) => {
    const o = (c ?? {}) as Record<string, unknown>
    if (!isStr(o.modelId) || !KINDS.includes(o.rubricKind as SpeakingRubric['kind']) || !isStr(o.device)) throw new PolicyError(`cohorts[${i}]`)
  })
  const extra = Object.keys(p).find((k) => !['enabled', 'policyVersion', 'cohorts'].includes(k))
  if (extra) throw new PolicyError(extra)
  return p as unknown as CoachPolicy
}

export const policy = parsePolicy(raw)

export function coachEnabled(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  if (policy.enabled || import.meta.env.VITE_COACH === '1') return true
  return import.meta.env.DEV && new URLSearchParams(search).get('coach') === '1'
}
