import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { discoveryGarden } from './index.ts'
import { checkContent } from './check.ts'
import type { Content } from './types.ts'

const onDisk = (src: string) => existsSync(`public${src}`)
const broken = (edit: (c: Content) => void) => {
  const c: Content = structuredClone(discoveryGarden)
  edit(c)
  return checkContent(c, onDisk).join('\n')
}
const group = <T extends Content['groups'][number]['type']>(c: Content, type: T) =>
  c.groups.find((g) => g.type === type) as Extract<Content['groups'][number], { type: T }>

describe('discovery-garden content', () => {
  it('passes every check', () => {
    expect(checkContent(discoveryGarden, onDisk)).toEqual([])
  })

  it('has 4 groups in order with 15 items: 11 English, 4 Science', () => {
    const g = discoveryGarden.groups
    expect(g.map((x) => x.type)).toEqual(['match', 'colour', 'spell', 'label'])
    expect(g.map((x) => x.items.length)).toEqual([5, 5, 1, 4])
    const count = (s: string) => g.filter((x) => x.subject === s).reduce((n, x) => n + x.items.length, 0)
    expect([count('english'), count('science')]).toEqual([11, 4])
  })

  it('matches the answer table in PHASE-1 §4', () => {
    const c = discoveryGarden
    expect(group(c, 'match').key).toEqual({ Anna: 'board-girl', Lucy: 'teacher', Tom: 'hand-up-boy', Sue: 'bag-girl', Bill: 'book-boy' })
    expect(group(c, 'colour').key).toEqual({ between: 'blue', 'behind-ball-boy': 'orange', 'front-jumping-girl': 'purple', 'in-bag': 'yellow', 'on-wall': 'pink' })
    expect(group(c, 'spell').key).toBe('goat')
    expect(group(c, 'label').key).toEqual({ 'box-1': 'flower', 'box-2': 'leaf', 'box-3': 'stem', 'box-4': 'roots' })
    expect(group(c, 'match').names).toContain('Dan')
    expect(Object.keys(group(c, 'match').key)).not.toContain('Dan')
  })
})

describe('checkContent rejects broken data', () => {
  it('missing contentVersion', () => expect(broken((c) => { c.contentVersion = '' })).toMatch('missing contentVersion'))
  it('missing game type', () => expect(broken((c) => { c.groups = c.groups.filter((g) => g.type !== 'label') })).toMatch('missing game type "label"'))
  it('duplicate id', () => expect(broken((c) => { c.groups[1].items[0].id = 'M2-L1-01' })).toMatch('duplicate id "M2-L1-01"'))
  it('missing picture', () => expect(broken((c) => { c.groups[3].image.src = '/content/discovery-garden/nope.png' })).toMatch('label: missing file /content/discovery-garden/nope.png'))
  it('missing audio', () => expect(broken((c) => { c.groups[0].audio = { src: '/nope.mp3' } })).toMatch('missing file /nope.mp3'))
  it('spot outside the picture', () => expect(broken((c) => { group(c, 'match').people[0].at = [1.2, 0.5] })).toMatch('outside the picture'))
  it('name tag outside the picture', () => expect(broken((c) => { group(c, 'match').people[1].tag = [0.5, -0.1] })).toMatch('"teacher" is outside the picture'))
  it('clip start after end', () => expect(broken((c) => { c.groups[0].items[2].clip = { start: 120, end: 100 } })).toMatch('M2-L1-03: clip start must be before end'))
  it('key points at a person who does not exist', () => expect(broken((c) => { group(c, 'match').key.Anna = 'ghost' })).toMatch('key person "ghost" does not exist'))
  it('key uses a colour that is not offered', () => expect(broken((c) => { group(c, 'colour').key['in-bag'] = 'red' })).toMatch('key colour "red"'))
  it('key uses a label that does not exist', () => expect(broken((c) => { group(c, 'label').key['box-1'] = 'petal' })).toMatch('key label "petal"'))
  it('example is scored', () => expect(broken((c) => { const g = group(c, 'colour'); g.targets.push(g.example.target) })).toMatch('example must not be scored'))
  it('key entry with no item', () => expect(broken((c) => { group(c, 'label').items.pop() })).toMatch('key "box-4" must be scored by exactly one item (found 0)'))
  it('item with no key', () => expect(broken((c) => { group(c, 'match').items[0].ref = 'Dan' })).toMatch('item ref "Dan" has no key'))
  it('tiles cannot spell the word', () => expect(broken((c) => { group(c, 'spell').tiles.pop() })).toMatch('tiles cannot spell "goat"'))
})
