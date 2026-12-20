// 3.3: the feedback catalogue (PHASE-6 §3.4, inventory P33): English, one title + one message, no score or sound symbol.
import { describe, expect, it } from 'vitest'
import { FEEDBACK, feedbackText, type FeedbackKey } from './feedback.ts'

describe('feedback catalogue', () => {
  it('has the §3.4 lines and the P33 card lines, word for word', () => {
    const lines = Object.values(FEEDBACK).map((f) => `${f.title} / ${f.message}`)
    for (const l of [
      'Great job! / You got it!', 'Good try! / Try a full sentence.', 'Almost there! / Can you name one more?',
      'Let’s try again. / Look at the picture one more time.', 'Let’s speak again. / Move a little closer to the microphone.',
      'I couldn’t check that. / Say it once more, or ask a grown-up.', 'Thanks for sharing! / Ask a grown-up to check your answer.',
      'Speaking coach is getting ready. / You can speak together while we get it ready.', 'Microphone is off. / Ask a grown-up to allow the microphone.',
      'Hear your voice. / Listen to your answer and the example.',
      'Great job! / You described the picture!', 'Great job! / You named the colour!', 'Great job! / You remembered the plural!',
      'Great job! / You named both things!', 'Thanks for sharing! / Ask a grown-up to check your action.',
    ]) expect(lines).toContain(l)
  })

  it('every key: English text, short, never a percentage, a score or a sound symbol', () => {
    for (const [key, f] of Object.entries(FEEDBACK)) {
      expect(key).toMatch(/^speaking\.[a-z.-]+$/)
      for (const t of [f.title, f.message]) {
        expect(t, key).toMatch(/^[A-Z][A-Za-z ,’!.?-]+$/)
        expect(t.split(' ').length, key).toBeLessThanOrEqual(10)
        expect(t).not.toMatch(/%|score|\/[a-zʃʒθðŋ]+\/|[ʃʒθðŋəɪʊæ]/i)
      }
      expect(f.message).not.toMatch(/\bcolor\b|\bfavorite\b/) // en-GB
    }
  })

  it('an unknown key falls back to "I couldn’t check that."; a partial card hint comes from the card', () => {
    expect(feedbackText({ feedbackKey: 'nope', verdict: 'uncertain', matchedConceptIds: [] }).title).toBe('I couldn’t check that.')
    const hints = { chair: 'What is it?', blue: 'What colour is it?' }
    expect(feedbackText({ feedbackKey: 'speaking.one-more' as FeedbackKey, verdict: 'partial', matchedConceptIds: ['chair'] }, { hints })).toEqual({ title: 'Almost there!', message: 'What colour is it?' })
    expect(feedbackText({ feedbackKey: 'speaking.correct', verdict: 'verified', matchedConceptIds: ['chair', 'blue'] }, { hints })).toEqual({ title: 'Great job!', message: 'You got it!' })
  })
})
