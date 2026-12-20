// Feedback catalogue (p6-coverage-evaluation 3.3, PHASE-6 §3.4, inventory P33 of p6-coach-ui-games). English (en-GB), one
// title and one message: at most one main hint and one next action (the buttons). Never a percentage, a score or a sound
// symbol: the engine reads words, not pronunciation.
import type { SpeakingAssessment } from '../contracts.ts'
import type { BuiltRubric } from './rubrics.ts'

export const FEEDBACK = {
  'speaking.correct': { title: 'Great job!', message: 'You got it!' },
  'speaking.picture.correct': { title: 'Great job!', message: 'You described the picture!' },
  'speaking.colour.correct': { title: 'Great job!', message: 'You named the colour!' },
  'speaking.plural.correct': { title: 'Great job!', message: 'You remembered the plural!' },
  'speaking.both.correct': { title: 'Great job!', message: 'You named both things!' },
  'speaking.full-sentence': { title: 'Good try!', message: 'Try a full sentence.' },
  'speaking.one-more': { title: 'Almost there!', message: 'Can you name one more?' },
  'speaking.retry': { title: 'Let’s try again.', message: 'Look at the picture one more time.' },
  'speaking.quiet': { title: 'Let’s speak again.', message: 'Move a little closer to the microphone.' },
  'speaking.uncertain': { title: 'I couldn’t check that.', message: 'Say it once more, or ask a grown-up.' },
  'speaking.parent': { title: 'Thanks for sharing!', message: 'Ask a grown-up to check your answer.' },
  'speaking.action.parent': { title: 'Thanks for sharing!', message: 'Ask a grown-up to check your action.' },
  'speaking.model-missing': { title: 'Speaking coach is getting ready.', message: 'You can speak together while we get it ready.' },
  'speaking.mic-off': { title: 'Microphone is off.', message: 'Ask a grown-up to allow the microphone.' },
  'speaking.hear': { title: 'Hear your voice.', message: 'Listen to your answer and the example.' },
} as const satisfies Record<string, { title: string; message: string }>

export type FeedbackKey = keyof typeof FEEDBACK

/**
 * The words to show. A partial answer of a card whose prompt asks two questions (P3-02, P5D-01/02) gets the card's own
 * question for the first part not said yet, from the bank, instead of the general hint.
 */
export function feedbackText(a: Pick<SpeakingAssessment, 'feedbackKey' | 'verdict' | 'matchedConceptIds'>, rubric?: Pick<BuiltRubric, 'hints'>): { title: string; message: string } {
  const f = FEEDBACK[a.feedbackKey as FeedbackKey] ?? FEEDBACK['speaking.uncertain']
  const missing = a.verdict === 'partial' && rubric?.hints ? Object.keys(rubric.hints).find((id) => !a.matchedConceptIds.includes(id)) : undefined
  return missing ? { title: f.title, message: rubric!.hints![missing] } : { ...f }
}
