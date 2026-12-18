import type { Point } from './content/types.ts'

/** Touch target (48 px) plus an 8 px gap between neighbouring targets. */
export const TARGET_GAP = 56

/** Distance between two points, in picture widths. aspect = width / height. */
const distance = ([x1, y1]: Point, [x2, y2]: Point, aspect: number) => Math.hypot(x2 - x1, (y2 - y1) / aspect)

/** Narrowest picture width (px) at which no two touch targets overlap. */
export function minBoardWidth(points: Point[], aspect: number): number {
  let min = Infinity
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) min = Math.min(min, distance(points[i], points[j], aspect))
  return min === Infinity ? 0 : Math.ceil(TARGET_GAP / min)
}

/** Letters A, B, C… given left to right, as on the printed test. */
export function lettersByX(points: Point[]): string[] {
  const order = points.map((p, i) => [p[0], i] as const).sort((a, b) => a[0] - b[0])
  const out: string[] = []
  order.forEach(([, i], rank) => (out[i] = String.fromCharCode(65 + rank)))
  return out
}
