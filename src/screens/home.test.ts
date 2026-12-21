// mt37-packs-4-7 decision 3: the Practice Tests line on Home counts what Practice Tests shows.
import { describe, expect, it } from 'vitest'
import { testsLine } from './Home.tsx'

describe('Home · Practice Tests line', () => {
  it('keeps the PHASE-5 words while no pack is shown (the deploy build until mt37-release)', () => {
    expect(testsLine(0)).toBe('Two English tests and one Science test')
  })
  it('counts the originals and the shown packs: one English, Science and Speaking part each', () => {
    expect(testsLine(1)).toBe('Three English, two Science and one Speaking test')
    expect(testsLine(5)).toBe('Seven English, six Science and five Speaking tests')
  })
})
