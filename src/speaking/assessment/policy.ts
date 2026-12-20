// Policy guard (p6-coverage-evaluation D4, D6, PHASE-6 §6.1 step 4). Pure. An automatic verdict (verified, partial, retry)
// stands only when ALL hold: the rubric is approved and not manual, the device class is autoEligible, and policy.json has a
// cohort for this model + rubric family + device class that allows that verdict. Anything else becomes "I couldn't check
// that." (uncertain). Before calibration there is no cohort, so every automatic verdict is uncertain.
import type { AssessmentPolicy, RubricFamily, SpeakingAssessment, SpeakingRubric } from '../contracts.ts'

const AUTO = new Set<SpeakingAssessment['verdict']>(['verified', 'partial', 'retry'])

export function guard(
  raw: SpeakingAssessment,
  rubric: Pick<SpeakingRubric, 'status' | 'mode'> & { family: RubricFamily },
  policy: AssessmentPolicy,
  modelId: string,
  device: string,
): SpeakingAssessment {
  if (!AUTO.has(raw.verdict)) return raw
  const why = rubric.status !== 'approved' || rubric.mode === 'manual' ? 'NOT_APPROVED'
    : !policy.devicePolicy[device]?.autoEligible ? 'DEVICE_NOT_ELIGIBLE'
    : !policy.cohorts.some((c) => c.modelId === modelId && c.family === rubric.family && c.device === device) ? 'NO_COHORT'
    : !policy.cohorts.some((c) => c.modelId === modelId && c.family === rubric.family && c.device === device && c.allow.includes(raw.verdict as 'verified')) ? 'NOT_ALLOWED'
    : null
  return why ? { ...raw, verdict: 'uncertain', reasonCodes: [...raw.reasonCodes, why], feedbackKey: 'speaking.uncertain' } : raw
}
