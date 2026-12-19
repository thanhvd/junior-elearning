import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import * as art from './art.ts'

const svgs = Object.entries(art).flatMap(([k, v]) =>
  typeof v === 'string' && v.startsWith('<svg') ? [[k, v]] : Array.isArray(v) && typeof v[0] === 'string' && v[0].startsWith('<svg') ? v.map((s, i) => [`${k}[${i}]`, s]) : [],
) as [string, string][]

describe('art.ts', () => {
  it('keeps the hand-kept exports exactly as before the art was generated', () => {
    const { logoSvg, avatarNames, avatarBg, avatarSvg, iconPaths } = art
    const hash = createHash('sha256').update(JSON.stringify({ logoSvg, avatarNames, avatarBg, avatarSvg, iconPaths })).digest('hex')
    expect(hash).toBe('6bda0ac2843bfcaf569385eb9c6be404acb539d37fa5140b3998b779746fc773') // src/ui/art.ts at 0692383
  })

  it('has every picture, hidden from screen readers and free of scripts, links and embedded files', () => {
    expect(art.gameArt).toHaveLength(4)
    expect(art.stageIcons).toHaveLength(7)
    expect(svgs.length).toBeGreaterThanOrEqual(19)
    for (const [name, s] of svgs) {
      expect(s, name).toMatch(/^<svg[^>]*aria-hidden="true"/)
      expect(s, name).not.toMatch(/<script|\son[a-z]+=|data:|href="http/i)
    }
  })

  it('never repeats an id across pictures', () => {
    const ids = svgs.flatMap(([, s]) => [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('places the seven quest stages inside the map', () => {
    expect(art.stagePositions).toHaveLength(7)
    for (const [x, y] of art.stagePositions) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(100)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(100)
    }
  })
})
