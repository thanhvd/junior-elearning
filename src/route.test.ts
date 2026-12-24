import { describe, expect, it } from 'vitest'
import { parseHash, SECTION, toHash, type Place, type Route } from './route.ts'
import type { Section } from './screens/ParentHub.tsx'

const at = (p: Partial<Place>): Place => ({ screen: 'garden', area: 'speaking', pack: null, testId: 'mock-test-1', inHub: false, ...p })

describe('page addresses', () => {
  const rows: [Partial<Place>, string, Route][] = [
    [{ screen: 'garden' }, '#/home', { to: 'home' }],
    [{ screen: 'players' }, '#/players', { to: 'screen', screen: 'players' }],
    [{ screen: 'welcome' }, '#/welcome', { to: 'screen', screen: 'welcome' }],
    [{ screen: 'practice', area: 'science' }, '#/learn/science', { to: 'learn', area: 'science' }],
    [{ screen: 'progress' }, '#/learn/progress', { to: 'screen', screen: 'progress' }],
    [{ screen: 'discovery' }, '#/discovery', { to: 'screen', screen: 'discovery' }],
    [{ screen: 'words' }, '#/words', { to: 'screen', screen: 'words' }],
    [{ screen: 'tests' }, '#/tests', { to: 'screen', screen: 'tests' }],
    [{ screen: 'tests', pack: 'm3' }, '#/tests/m3', { to: 'pack', pack: 'm3', results: false }],
    [{ screen: 'pack-results', pack: 'm3' }, '#/tests/m3/results', { to: 'pack', pack: 'm3', results: true }],
    [{ screen: 'stage', testId: 'mock-test-2' }, '#/play/mock-test-2', { to: 'play', testId: 'mock-test-2' }],
    [{ screen: 'play', testId: 'practice-science-1' }, '#/play/practice-science-1', { to: 'play', testId: 'practice-science-1' }],
    [{ screen: 'results', attemptId: 'a1b2-c3' }, '#/results/a1b2-c3', { to: 'result', attemptId: 'a1b2-c3', hub: false }],
    [{ screen: 'results', attemptId: 'a1b2-c3', inHub: true }, '#/parent/results/a1b2-c3', { to: 'result', attemptId: 'a1b2-c3', hub: true }],
    [{ screen: 'quest' }, '#/quest', { to: 'screen', screen: 'quest' }],
    [{ screen: 'review' }, '#/review', { to: 'screen', screen: 'review' }],
    [{ screen: 'my-garden' }, '#/my-garden', { to: 'screen', screen: 'my-garden' }],
    [{ screen: 'history' }, '#/history', { to: 'screen', screen: 'history' }],
    [{ screen: 'coach' }, '#/coach', { to: 'screen', screen: 'coach' }],
  ]
  it.each(rows)('%o ↔ %s', (place, hash, route) => {
    expect(toHash(at(place))).toBe(hash)
    expect(parseHash(hash)).toEqual(route)
  })

  it('every Parent Hub section round-trips', () => {
    for (const section of Object.keys(SECTION) as Section[]) {
      const hash = toHash(at({ screen: SECTION[section], inHub: true, section }))
      expect(hash).toMatch(/^#\/parent\/[a-z-]+$/)
      expect(parseHash(hash)).toEqual({ to: 'parent', section })
    }
    expect(toHash(at({ screen: 'backup', inHub: true, section: 'Backup' }))).toBe('#/parent/backup')
    expect(toHash(at({ screen: 'coach-preview', inHub: true }))).toBe('#/parent/local-speaking-coach')
  })

  it('an empty address is Home', () => {
    for (const h of ['', '#', '#/', '#/home/']) expect(parseHash(h)).toEqual({ to: 'home' })
  })

  it('an unknown or malformed address parses to unknown', () => {
    for (const h of ['#/abc', '#/learn/maths', '#/learn', '#/play', '#/play/a/b', '#/parent/nope', '#/tests/m3/other', '#/results', '#/play/<script>', '#/play/a%20b', '#/report', '#/backup'])
      expect(parseHash(h)).toEqual({ to: 'unknown' })
  })

  it('never puts a name or profileId in the address', () => {
    // The Place has no field for either: an address is made from screen, area, pack, testId and a random attempt id only.
    const keys = Object.keys(at({ attemptId: 'x', section: 'Overview' })).sort()
    expect(keys).toEqual(['area', 'attemptId', 'inHub', 'pack', 'screen', 'section', 'testId'])
  })
})
