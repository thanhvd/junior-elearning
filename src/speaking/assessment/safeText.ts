// "Save speaking text" filter (p6-history-parent-hub D7, PHASE-6 §7.3). Pure. Text is kept only for an approved closed
// prompt (exact-concept, number, closed-polarity, concept-set, ordered-slots with a picture) and only when every word heard
// is a word of that rubric (keys, aliases, short answers) or a small function word. Never P1, a private prompt, an item
// about the child or the real world, a personal pattern, a manual card or an open picture description.
import type { Concept } from '../contracts.ts'
import { BOUNDARY, normalize } from './normalize.ts'
import { LEARNER_SPECIFIC, type BuiltRubric } from './rubrics.ts'

const FUNCTION = new Set(['a', 'an', 'the', 'it', 'is', 'are', 'am', 'i', 'they', 'this', 'that', 'there', 'these', 'those', 'yes', 'no', 'not', 'and', 'has', 'have', 'got', 'can', 'do', 'does'])
const MAX = 80

/** The rubric's own words, normalised. */
function vocabulary(r: BuiltRubric): Set<string> | null {
  const c = r.criteria
  const concepts = (list: Concept[]) => list.flatMap((x) => x.aliases)
  let phrases: string[]
  if (c.kind === 'exact-concept') phrases = concepts([c.concept, ...c.others])
  else if (c.kind === 'number') phrases = [String(c.expectedNumber)]
  else if (c.kind === 'closed-polarity') phrases = c.shortAnswers
  else if (c.kind === 'concept-set') phrases = concepts([...c.concepts, ...c.others])
  else if (c.kind === 'ordered-slots') phrases = concepts([...c.slots, ...c.values])
  else return null
  return new Set(phrases.flatMap((p) => normalize(p)))
}

/** The words to keep, normalised ("it is red"), or null when nothing may be kept for this try. */
export function safeText(heard: string, r: BuiltRubric | undefined, hasPicture: boolean): string | null {
  if (!r || r.status !== 'approved' || r.mode === 'manual' || r.privatePrompt || r.deck === 'P1' || LEARNER_SPECIFIC.has(r.itemId)) return null
  if (r.kind === 'ordered-slots' && !hasPicture) return null
  const words = vocabulary(r)
  const tokens = normalize(heard).filter((t) => t !== BOUNDARY)
  if (!words || !tokens.length || !tokens.every((t) => words.has(t) || FUNCTION.has(t))) return null
  const text = tokens.join(' ')
  return text.length <= MAX ? text : null
}
