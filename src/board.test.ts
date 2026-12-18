import { describe, expect, it } from 'vitest'
import { discoveryGarden as c } from './content/index.ts'
import type { ColourGroup, MatchGroup, Point } from './content/types.ts'
import { lettersByX, minBoardWidth, TARGET_GAP } from './board.ts'

const match = c.groups.find((g) => g.type === 'match') as MatchGroup
const colour = c.groups.find((g) => g.type === 'colour') as ColourGroup
const people = match.people.map((p) => p.at)
const lorries = colour.targets.map((t) => t.at)
const CLASSROOM = 1184 / 740
const TRUCKS = 1366 / 692

const closest = (pts: Point[], width: number, aspect: number) => {
  let min = Infinity
  for (const a of pts) for (const b of pts) if (a !== b) min = Math.min(min, Math.hypot((b[0] - a[0]) * width, ((b[1] - a[1]) * width) / aspect))
  return min
}

describe('board', () => {
  it('widens both pictures a little on a 360 px phone, but not on a tablet', () => {
    for (const w of [minBoardWidth(people, CLASSROOM), minBoardWidth(lorries, TRUCKS)]) {
      expect(w).toBeGreaterThan(283) // picture width at 360 x 800
      expect(w).toBeLessThan(600) // a 768 px tablet shows the picture about 660 px wide
    }
  })

  it('keeps every pair of targets at least 56 px apart at the returned width', () => {
    for (const [pts, aspect] of [[people, CLASSROOM], [lorries, TRUCKS]] as const)
      expect(closest(pts, minBoardWidth(pts, aspect), aspect)).toBeGreaterThanOrEqual(TARGET_GAP - 0.01)
  })

  it('needs no width for fewer than two targets', () => {
    expect(minBoardWidth([[0.5, 0.5]], 1)).toBe(0)
  })

  it('letters people left to right, so the girl at the board is F', () => {
    const letters = lettersByX(people)
    expect(letters[match.people.findIndex((p) => p.id === 'board-girl')]).toBe('F')
    expect(letters[match.people.findIndex((p) => p.id === 'window-boy')]).toBe('A')
  })
})
