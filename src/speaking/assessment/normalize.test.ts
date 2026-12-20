// D3 (PHASE-6 §6.1 step 1): controlled normalisation.
import { describe, expect, it } from 'vitest'
import { norm, normalize } from './normalize.ts'

describe('normalize', () => {
  it('NFKC, lower case, straight apostrophes, punctuation as clause marks', () => {
    expect(normalize('It’s RED!')).toEqual(['it', 'is', 'red'])
    expect(normalize('ＲＥＤ')).toEqual(['red'])
    expect(normalize('Not red, blue.')).toEqual(['not', 'red', '.', 'blue'])
    expect(normalize('Light but not water.')).toEqual(['light', '.', 'not', 'water'])
    expect(normalize('...')).toEqual([])
  })

  it('contractions by context: she’s riding = she is riding, she’s got = she has got; possessives stay', () => {
    expect(normalize('She’s riding a horse.')).toEqual(['she', 'is', 'riding', 'a', 'horse'])
    expect(normalize("She's got a cat")).toEqual(['she', 'has', 'got', 'a', 'cat'])
    expect(normalize('It’s got two arms.')).toEqual(['it', 'has', 'got', '2', 'arms'])
    expect(normalize('My name’s Ben.')).toEqual(['my', 'name', 'is', 'ben'])
    expect(normalize("I'm 7. They're frogs. I've got it. We'll see.")).toEqual(['i', 'am', '7', '.', 'they', 'are', 'frogs', '.', 'i', 'have', 'got', 'it', '.', 'we', 'will', 'see'])
    expect(normalize("the horse's tail")).toEqual(['the', "horse's", 'tail'])
  })

  it('keeps every negation', () => {
    expect(normalize("I don't like apples")).toEqual(['i', 'do', 'not', 'like', 'apples'])
    expect(normalize("No, it isn't. They aren't. I haven't. I can't. I won't. cannot")).toEqual(['no', '.', 'it', 'is', 'not', '.', 'they', 'are', 'not', '.', 'i', 'have', 'not', '.', 'i', 'can', 'not', '.', 'i', 'will', 'not', '.', 'can', 'not'])
    expect(normalize('I like apples')).not.toContain('not')
  })

  it('numbers 1–20 both ways; thirteen is never three', () => {
    expect(normalize('three')).toEqual(['3'])
    expect(normalize('3')).toEqual(['3'])
    expect(normalize('thirteen')).toEqual(['13'])
    expect(normalize('thirteen')).not.toEqual(normalize('three'))
    expect(normalize('one two twenty')).toEqual(['1', '2', '20'])
    expect(normalize('twenty-one')).toEqual(['20', '1']) // beyond 1–20: never one number
  })

  it('drops lone fillers, never a near-sounding word', () => {
    expect(normalize('Um, uh, red, er, erm')).toEqual(['red'])
    expect(normalize('two foots')).toEqual(['2', 'foots']) // never "corrected" to feet
    expect(normalize('gray')).toEqual(['gray']) // grey/gray only through an approved alias
    expect(normalize('fishes')).toEqual(['fishes'])
  })

  it('hyphens and signs split words; norm joins without clause marks', () => {
    expect(normalize('T-shirt')).toEqual(['t', 'shirt'])
    expect(norm('Yes, it is. / No, it isn’t.')).toBe('yes it is no it is not')
  })
})
