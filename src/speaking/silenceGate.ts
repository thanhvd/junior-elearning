// Guards on both sides of speech recognition (p6-local-inference D3, PHASE-6 §5.3, A12). Pure.
// Before: audio with no voice never reaches the worker (Whisper invents words on silence: "you"). After: an empty,
// looping or far too long output is not usable. Neither ever turns into a wrong answer, and nothing here reads an
// expected answer. Lone hallucinated words ("you" on a borderline gate) are the rubric's business (p6-coverage-evaluation).
import { MIN_MS } from './audio/prepare.ts'
import { quality, RATE } from './audio/quality.ts'

/** Why this PCM must not go to the worker, or null when it may. Same rules as prepareAudio, checked again at the door. */
export function gateInput(pcm: Float32Array): 'too-short' | 'silent' | null {
  if ((pcm.length / RATE) * 1000 < MIN_MS) return 'too-short'
  const { flags } = quality(pcm)
  if (flags.includes('silent')) return 'silent'
  if (flags.includes('short')) return 'too-short'
  return null
}

/** A child says at most about this many words a second; Whisper looping on noise says far more. */
const WORDS_PER_SECOND = 5
const MIN_WORD_LIMIT = 8
const MAX_CHARS = 240

export function guardOutput(rawText: string, seconds: number): { usable: boolean; signals: string[] } {
  const words = rawText.toLowerCase().match(/[a-z0-9']+/g) ?? []
  const signals: string[] = []
  if (!words.length) signals.push('empty-output')
  else {
    let run = 1
    let looped = false
    for (let i = 1; i < words.length; i++) {
      run = words[i] === words[i - 1] ? run + 1 : 1
      if (run >= 3) looped = true
    }
    // Phrases going round ("the cat the cat the cat"): few different words for many words.
    if (words.length >= 6 && new Set(words).size / words.length < 0.4) looped = true
    if (looped) signals.push('repeated-tokens')
    if (words.length > Math.max(MIN_WORD_LIMIT, seconds * WORDS_PER_SECOND) || rawText.length > MAX_CHARS) signals.push('too-long-output')
  }
  return { usable: signals.length === 0, signals }
}

/** Special and control tokens out (`<|endoftext|>`, `[BLANK_AUDIO]`, control characters); the words stay as heard. */
export const cleanText = (text: string) =>
  text.replace(/<\|[^|>]*\|>/g, ' ').replace(/\[[A-Z_ ]+\]/g, ' ').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
