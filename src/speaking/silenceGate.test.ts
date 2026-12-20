// A12 (p6-local-inference D3): no voice → the worker never hears it; empty, looping or far too long output → not usable.
import { describe, expect, it } from 'vitest'
import { tone } from './audio/wav.ts'
import { cleanText, gateInput, guardOutput } from './silenceGate.ts'

const voice = (s = 1.5) => tone(16000, s, { freq: 220, amp: 0.2, lead: 0.3, syllables: 3 })

describe('input gate', () => {
  it('3 s of silence → silent', () => expect(gateInput(new Float32Array(3 * 16000))).toBe('silent'))
  it('under 300 ms → too short', () => expect(gateInput(voice(0.1).subarray(0, 3000))).toBe('too-short'))
  it('a voice-like signal passes', () => expect(gateInput(voice())).toBeNull())
})

describe('output guard', () => {
  it('a plain answer is usable', () => expect(guardOutput("It's red.", 1.5)).toEqual({ usable: true, signals: [] }))
  it('empty output', () => expect(guardOutput('', 1.5)).toEqual({ usable: false, signals: ['empty-output'] }))
  it('one word over and over', () => expect(guardOutput('red red red red', 2).signals).toContain('repeated-tokens'))
  it('a phrase going round', () => expect(guardOutput('the cat the cat the cat the cat', 4).signals).toContain('repeated-tokens'))
  it('far more words than a child says in that time', () => {
    const r = guardOutput('one two three four five six seven eight nine ten eleven twelve', 1)
    expect(r).toEqual({ usable: false, signals: ['too-long-output'] })
  })
  it('a long sentence over a long recording is fine', () => expect(guardOutput('She is riding a horse and the horse is brown', 4).usable).toBe(true))
  it('special and control tokens go, the words stay as heard', () => expect(cleanText('<|startoftranscript|> Two foots.\u0007 [BLANK_AUDIO]')).toBe('Two foots.'))
})
