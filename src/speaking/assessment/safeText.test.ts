// p6-history-parent-hub 7.1 (D7): "Save speaking text" keeps words only for approved closed prompts, every word the rubric's.
import { describe, expect, it } from 'vitest'
import { lessons } from '../../content/practice.ts'
import overlay from '../../content/speaking-rubrics.json'
import { buildRubrics, type Overlay } from './rubrics.ts'
import { safeText } from './safeText.ts'

const rubrics = buildRubrics(lessons, overlay as unknown as Overlay)
const R = new Map(rubrics.map((r) => [r.itemId, r]))
const pick = (f: (r: (typeof rubrics)[number]) => boolean) => rubrics.find(f)!

describe('safeText (D7)', () => {
  it('an approved colour card: the rubric’s words and a few function words are kept, normalised', () => {
    const r = pick((x) => x.status === 'approved' && x.kind === 'exact-concept' && x.deck === 'P2C')
    const key = r.criteria.kind === 'exact-concept' ? r.criteria.concept.aliases[0] : ''
    expect(safeText(`It’s ${key}.`, r, false)).toBe(`it is ${key}`)
  })

  it('any word outside the rubric (a name, a place) → nothing kept', () => {
    const r = pick((x) => x.status === 'approved' && x.kind === 'exact-concept' && x.deck === 'P2C')
    const key = r.criteria.kind === 'exact-concept' ? r.criteria.concept.aliases[0] : ''
    expect(safeText(`${key}, my name is Minh`, r, false)).toBeNull()
    expect(safeText('', r, false)).toBeNull()
  })

  it('never P1, the real-name question, personal patterns, manual or open picture cards, drafts, or ordered slots without a picture', () => {
    expect(safeText('my name is Minh', R.get('P1-01'), false)).toBeNull()
    for (const id of ['P1-02', 'P1-03', 'P1-04', 'P1-05', 'P1-06']) expect(safeText('yes', R.get(id), false)).toBeNull()
    for (const kind of ['personal-pattern', 'manual-context', 'picture-facts', 'role-turn'] as const) {
      const r = rubrics.find((x) => x.kind === kind)
      if (r) expect(safeText('a cat', r, true)).toBeNull()
    }
    const draft = rubrics.find((x) => x.status !== 'approved')
    if (draft) expect(safeText('red', draft, true)).toBeNull()
    const slots = rubrics.find((x) => x.kind === 'ordered-slots' && x.status === 'approved')
    if (slots) expect(safeText('a', slots, false)).toBeNull()
    expect(safeText('red', undefined, false)).toBeNull()
  })
})
