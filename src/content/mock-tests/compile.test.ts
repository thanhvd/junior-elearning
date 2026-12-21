import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkContent, keyAnswers } from '../check.ts'
import { score } from '../../scoring.ts'
import type { ChoiceGroup, ChoiceItem, Content, SpellGroup } from '../types.ts'
import { headingOf,
  agreement, checkBlueprint, checkMockPacks, checkPacks, checkRegistry, checkScripts, checkTracks, compilePack, coverageReport, crossPack, matchings, noveltyReport, OUT_DIR, realBanks, runAll, sha256, shortFits,
  reviewSheet, type AssetEntry, type Blueprint, type Compiled, type Fact, type Io, type Listening, type Registry,
} from './compile.ts'

const dir = 'content-authoring/mock-tests'
const read = (f: string) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))
const io: Io = { exists: (src) => existsSync(`public${src}`), read: (src) => (existsSync(`public${src}`) ? readFileSync(`public${src}`) : null) }
const b = realBanks()
const blueprints = (): Blueprint[] => read('blueprints.json')
const realRegistry = (): Registry => ({ facts: read('facts.json').facts, assets: read('asset-registry.json').assets })
const listening = (): Listening => ({ tracks: read('listening/tracks.json'), scripts: readdirSync(`${dir}/listening`).filter((f) => /^m\d+-l[12]\.json$/.test(f)).map((f) => read(`listening/${f}`)) })
const grp = <G = ChoiceGroup>(c: Content | null, task: string) => c!.groups.find((g) => g.id.endsWith(`.${task}`)) as G

// ---------- A fixture: Mock 3's blueprint with every missing fact written (test data, never shipped) ----------

const fact = (id: string, rest: Partial<Fact>): Fact => ({ id, kind: 'scene', entity: `x:${id}`, attribute: 'thing', value: 'x', source: { doc: 'E', where: 'Page 4 · Structures' }, reviewer: 'test', status: 'approved', ...rest })
const assetOf = (id: string, path: string, facts: string[], extra: Partial<AssetEntry> = {}): AssetEntry =>
  ({ id, path, sha256: sha256(io.read(path)!), origin: 'self-made', licence: 'test', alt: 'A picture.', facts, status: 'approved', ...extra })
const spot = (label: string, x: number) => ({ label, at: [x, 0.5] as [number, number], tag: [x, 0.1] as [number, number] })

function fixture(): { bp: Blueprint; reg: Registry } {
  const bp = structuredClone(blueprints().find((x) => x.pack === 'm3')!)
  // Mock 3's slots as they were before its real facts (mt37-pack3): R5 1 and 3 and R6 4 from the banks, no false values.
  bp.english.R5!.slots = [{ slot: 'wearing', bank: 'E7-02', fact: null }, { slot: 'Where …?', fact: null }, { slot: 'Can …?', bank: 'E7-05', fact: null }, { slot: 'He is …', fact: null }, { slot: 'They are …', fact: null }]
  bp.english.R6!.slots![3] = { slot: 'Can you', bank: 'E6-05', fact: null }
  for (const s of [...bp.english.R3!.slots!, ...bp.english.R7!.slots!]) delete s.false
  const facts: Fact[] = []
  const assets: AssetEntry[] = []
  const add = (f: Fact) => (facts.push(f), f.id)
  // L1: an example person, five scored people, a distractor name.
  const people = ['Anna', 'Ben', 'Kim', 'Pat', 'Tom'].map((name, i) => add(fact(`l1-${i}`, { entity: `m3-l1:p${i + 2}`, attribute: 'name', value: name, spot: spot(`Child ${i + 2}`, 0.1 + i * 0.15) })))
  const l1ex = add(fact('l1-ex', { entity: 'm3-l1:p1', attribute: 'name', value: 'Sam', spot: spot('Child 1', 0.05) }))
  assets.push(assetOf('a-l1', '/content/mock-tests/v1/m3/scene-1.svg', [l1ex, ...people]), assetOf('a-l1-audio', '/content/mock-tests/v1/m3/listen-1.mp3', []))
  Object.assign(bp.english.L1!, { image: 'a-l1', audio: 'a-l1-audio', example: l1ex, distractor: 'May' })
  bp.english.L1!.slots!.forEach((s, i) => (s.fact = people[i]))
  // L2: five things to colour and a coloured example.
  const things = ['blue', 'pink', 'green', 'orange', 'purple'].map((c, i) => add(fact(`l2-${i}`, { entity: `m3-l2:t${i + 2}`, attribute: 'colour', value: c, spot: spot(`Thing ${i + 2}`, 0.1 + i * 0.15) })))
  const l2ex = add(fact('l2-ex', { entity: 'm3-l2:t1', attribute: 'colour', value: 'red', spot: spot('Thing 1', 0.05) }))
  assets.push(assetOf('a-l2', '/content/mock-tests/v1/m3/scene-2.svg', [l2ex, ...things]), assetOf('a-l2-audio', '/content/mock-tests/v1/m3/listen-2.mp3', []))
  Object.assign(bp.english.L2!, { image: 'a-l2', audio: 'a-l2-audio', example: l2ex })
  bp.english.L2!.slots!.forEach((s, i) => (s.fact = things[i]))
  // R3: five pictures, one fact each.
  const r3 = [
    fact('r3-1', { attribute: 'shape', value: 'square', domain: 'shape', frame: 'It is a {value}.' }),
    fact('r3-2', { attribute: 'clothing', value: 'dress', frame: 'She is wearing a {value}.' }),
    fact('r3-3', { attribute: 'action', value: 'kicking', frame: 'He is {value} a ball.' }),
    fact('r3-4', { attribute: 'position', value: 'on', domain: 'position', frame: 'The ball is {value} the chair.' }),
    fact('r3-5', { attribute: 'count', value: 'two', domain: 'count', frame: 'There are {value} cats.' }),
  ]
  const pics = ['/content/practice/ev4-02.png', '/content/practice/ev1-17.png', '/content/practice/ev1-05.png', '/content/practice/e5-01.png', '/content/practice/pw01-03.jpg']
  r3.forEach((f, i) => { add(f); assets.push(assetOf(`a-r3-${i}`, pics[i], [f.id])); bp.english.R3!.slots![i].fact = f.id })
  Object.assign(bp.english.R3!.slots![1], { false: 'skirt' })
  Object.assign(bp.english.R3!.slots![2], { false: 'throwing' })
  Object.assign(bp.english.R3!.slots![3], { false: 'under' })
  // R5: three new sentences (the other two come from E7).
  const r5 = { 1: ['Where', 'is', 'the cat', '?'], 3: ['He', 'is', 'writing', '.'], 4: ['They', 'are', 'reading', 'books', '.'] }
  for (const [i, tiles] of Object.entries(r5)) bp.english.R5!.slots![Number(i)].fact = add(fact(`r5-${i}`, { kind: 'sentence', attribute: 'tiles', value: tiles }))
  // R6: the compatibility matrix of the five E6 pairs.
  const pairs = [['What shape is it?', 'It’s a triangle.'], ['What is she wearing?', 'She is wearing a pink dress.'], ['Where is the duck?', 'It’s under the chair.'], ['Can you kick a ball?', 'Yes, I can.'], ['What are these?', 'They are cows.']]
  bp.english.R6!.matrix = add(fact('r6-matrix', { kind: 'qa', attribute: 'compatible', value: pairs }))
  // R7: one shared scene, five facts.
  const r7 = [
    fact('r7-1', { attribute: 'count', value: 'three', domain: 'count', frame: 'There are {value} children.' }),
    fact('r7-2', { attribute: 'position', value: 'next to', domain: 'position', frame: 'The tent is {value} the tree.' }),
    fact('r7-3', { attribute: 'colour', value: 'red', domain: 'colour', frame: 'The bucket is {value}.' }),
    fact('r7-4', { attribute: 'action', value: 'swimming', frame: 'A boy is {value}.' }),
    fact('r7-5', { attribute: 'count', value: 'two', domain: 'count', frame: 'There are {value} boats.' }),
  ]
  r7.forEach((f, i) => { add(f); bp.english.R7!.slots![i].fact = f.id })
  Object.assign(bp.english.R7!.slots![3], { false: 'running' })
  assets.push(assetOf('a-r7', '/content/mock-test-1/beach.jpg', r7.map((f) => f.id)))
  bp.english.R7!.scene = 'a-r7'
  // A3: a plant with four boxes; C3: bend and twist pictures.
  const parts = ['flower', 'leaf', 'stem', 'roots'].map((p, i) => add(fact(`a3-${i}`, { source: { doc: 'S', where: 'U1C/p4' }, entity: `m3-plant:box-${i + 1}`, attribute: 'part', value: p, spot: { label: `Box ${i + 1}`, at: [0.2, 0.2 + i * 0.2] } })))
  assets.push(assetOf('a-plant', '/content/discovery-garden/plant.png', parts))
  bp.science.A3 = { template: 'plant-label-v1', image: 'a-plant', slots: parts.map((f, i) => ({ slot: `box ${i + 1}`, fact: f })) }
  const bt = ['bent', 'twisted'].map((v) => add(fact(`c3-${v}`, { source: { doc: 'S', where: 'U3F/p15' }, attribute: 'shape change', value: v })))
  assets.push(assetOf('a-bent', '/content/science-mini-test/bent.jpg', [bt[0]]), assetOf('a-twisted', '/content/science-mini-test/twisted.jpg', [bt[1]]))
  bp.science.C3 = { template: 'bend-twist-v1', slots: bt.map((f) => ({ slot: f, fact: f })) }
  // The fixture keeps the original test pictures and the bank pair E6-05, so these tasks repeat M1 / the Mini Test (C08).
  bp.english.R6!.reuseReason = bp.science.A3.reuseReason = bp.science.C3.reuseReason = 'fixture: the original picture or pair'
  return { bp, reg: { facts, assets } }
}

const compiled = (edit?: (x: ReturnType<typeof fixture>) => void) => {
  const x = fixture()
  edit?.(x)
  return compilePack(x.bp, x.reg, io, b)
}

describe('fixture pack: every template (tasks 3.1–3.3)', () => {
  const p = compiled()

  it('compiles with no problem and passes every content check', () => {
    expect(p.errors).toEqual([])
    for (const c of [p.english!, p.science!]) expect(checkContent(c, io.exists)).toEqual([])
    expect(checkMockPacks([p], b.originals, io, b)).toEqual([])
  })

  it('English is 48 items in the Mock 1 matrix, and its key answers score 48/48', () => {
    expect(p.english!.groups.map((g) => g.items.length)).toEqual([5, 5, 8, 5, 5, 5, 5, 5, 5])
    expect(p.english!.groups.map((g) => g.type)).toEqual(['match', 'colour', 'choice', 'spell', 'choice', 'write', 'spell', 'choice', 'choice'])
    expect(p.english!.timeLimitMin).toBe(40)
    expect(p.english!.soundCheck).toBeTruthy()
    const s = score(p.english!, keyAnswers(p.english!))
    expect([s.correct, s.total, s.blank]).toEqual([48, 48, 0])
    const empty = score(p.english!, {})
    expect([empty.correct, empty.blank]).toEqual([0, 48])
  })

  it('Science is [3,2,4,7,4,4,4,2] = 9/11/10 with no timer or audio, and scores 30/30', () => {
    expect(p.science!.groups.map((g) => g.items.length)).toEqual([3, 2, 4, 7, 4, 4, 4, 2])
    const per: Record<string, number> = {}
    for (const g of p.science!.groups) per[g.section] = (per[g.section] ?? 0) + g.items.length
    expect(per).toEqual({ 'Living things': 9, Sound: 11, Materials: 10 })
    expect(p.science!.timeLimitMin).toBeUndefined()
    expect(p.science!.groups.some((g) => g.audio)).toBe(false)
    expect(score(p.science!, keyAnswers(p.science!)).correct).toBe(30)
  })

  it('R1 has the key first 4 times and second 4 times, with two different options', () => {
    const items = grp(p.english, 'R1').items
    expect(items.filter((it) => it.options![0] === it.key)).toHaveLength(4)
    expect(items.filter((it) => it.options![1] === it.key)).toHaveLength(4)
    for (const it of items) expect(new Set(it.options).size).toBe(2)
  })

  it('R2 letters are shuffled, never in the key order, and the example is not a scored word', () => {
    const g = grp<SpellGroup>(p.english, 'R2')
    for (const it of g.items) expect(it.tiles.map((t) => t.text).join('')).not.toBe(it.key)
    expect(g.example).toMatch(/→ cat$/)
    expect(g.items.map((it) => it.key)).not.toContain('cat')
  })

  it('R3 and R7 keys come from the facts: 3 true in R3 and 2 true in R7 for an odd pack', () => {
    const r3 = grp(p.english, 'R3').items
    expect(r3.filter((it) => it.key === '✓')).toHaveLength(3)
    expect(grp(p.english, 'R7').items.filter((it) => it.key === 'YES')).toHaveLength(2)
    const facts = fixture().reg.facts
    for (const [i, it] of r3.entries()) {
      const f = facts.find((x) => x.id === `r3-${i + 1}`)!
      expect(it.key === '✓').toBe(it.prompt === f.frame!.replace('{value}', String(f.value)))
    }
  })

  it('a false statement swaps one value of the same domain: "under" for a ball that is on the chair → ✗', () => {
    for (let seed = 1; seed < 40; seed++) {
      const run = compiled((x) => (x.bp.seed = seed))
      expect(run.errors).toEqual([])
      const it = grp(run.english, 'R3').items[3]
      if (it.key === '✓') { expect(it.prompt).toBe('The ball is on the chair.'); continue }
      expect(it.prompt).toBe('The ball is under the chair.')
      return
    }
    throw new Error('no seed made R3.04 false')
  })

  it('R5 has one tile order per item; R6 has one perfect matching and an unscored example', () => {
    expect(grp<SpellGroup>(p.english, 'R5').items.map((it) => it.key)).toContain('Where is the cat?')
    const r6 = grp(p.english, 'R6')
    expect(r6.unique).toBe(true)
    expect(r6.options).toHaveLength(5)
    expect(r6.example).toMatch(/^What are you wearing\? → [A-F]\. I’m wearing shorts\.$/)
    expect(r6.options!.some((o) => o.includes('I’m wearing shorts.'))).toBe(false)
  })

  it('heads each two-skill slot by what its card asks (O4 P5W is a position question, not One or many)', () => {
    expect(headingOf('O4', ['P5W-03'])).toBe('Where is it?')
    expect(headingOf('O4', ['P5M-02'])).toBe('One or many')
    expect(headingOf('O3', ['P5B-01'])).toBe('First sound')
    expect(headingOf('O3', ['PW09-04'])).toBe('Name it')
    expect(headingOf('O5', ['P4R-02'])).toBe('Role play')
    expect(headingOf('O5', ['P4-10'])).toBe('Ask and answer')
    expect(headingOf('O9', ['PC3-01'])).toBe('Materials')
  })

  it('Speaking has 9 cards with the slot headings, O2 joins two cards, O6 is neutral, O1 never requires Ben, 7 or bananas', () => {
    const o = p.oral!
    expect(o.cards.map((c) => c.id)).toEqual(['O1', 'O2', 'O3', 'O4', 'O5', 'O6', 'O7', 'O8', 'O9'].map((s) => `M3.${s}`))
    expect(o.headings).toEqual(['About me', 'Colours and numbers', 'Name it', 'Where is it?', 'Ask and answer', 'Describe a picture', 'Living things', 'Sound', 'Materials'])
    expect(o.cards.filter((c) => c.source.doc === 'S')).toHaveLength(3)
    expect(o.cards[1].bank).toEqual(['P2C-02', 'P2N-05'])
    expect(o.cards[1].swatch && o.cards[1].big).toBeTruthy()
    expect(o.cards[5].prompt).toBe('Look and describe.')
    expect(o.cards[0].criterion).not.toMatch(/Ben|\b7\b|bananas/)
    expect(o.cards[0].criterion).toMatch(/own answer/)
    expect(o.testId).toBe('mock-test-3-oral')
    expect(o.groups).toEqual([])
  })

  it('every item has provenance with a template and its sources; ids follow D4', () => {
    for (const c of [p.english!, p.science!]) for (const g of c.groups) for (const it of g.items) {
      const pv = p.provenance.find((x) => x.itemId === it.id)!
      expect(pv.templateId).toMatch(/-v1$/)
      expect(pv.generatedFrom.length + pv.factIds.length).toBeGreaterThan(0)
      expect(it.id).toMatch(/^M3\.(S\.)?[A-Z]\d\.\d\d$/)
    }
    expect([p.english!.contentVersion, p.science!.contentVersion, p.oral!.contentVersion]).toEqual(['m3-en-v1', 'm3-sc-v1', 'm3-or-v1'])
  })

  it('compiles the same bytes twice (C07)', () => {
    expect(JSON.stringify(compiled())).toBe(JSON.stringify(p))
  })
})

describe('compile-time checks (negative cases)', () => {
  const errs = (edit: (x: ReturnType<typeof fixture>) => void) => compiled(edit).errors.join('\n')

  it('a missing task fails with "m4 English: R5 missing"', () => {
    const bp = structuredClone(blueprints().find((x) => x.pack === 'm4')!)
    delete bp.english.R5
    expect(checkBlueprint(bp)).toContain('m4 English: R5 missing')
    expect(compilePack(bp, realRegistry(), io, b).errors).toContain('m4 English: R5 missing')
  })

  it('a blueprint without a seed fails', () => {
    expect(errs((x) => delete (x.bp as Partial<Blueprint>).seed)).toContain('m3: missing seed')
  })

  it('an item pointing at an unknown fact names the item and the fact', () => {
    expect(errs((x) => (x.bp.english.R7!.slots![0].fact = 'nope'))).toContain('M3.R7.01 (number of chairs): no fact nope')
  })

  it('two answers that fit one question fail ("Yes, I can." for two Can questions)', () => {
    expect(errs((x) => (x.bp.english.R6!.slots![0] = { slot: 'Can you', bank: 'P4-10', alt: 0, fact: null }))).toMatch(/M3\.R6: 2 ways to match/)
    expect(matchings([[true, true], [true, true]])).toBe(2)
    expect(matchings([[true, false], [true, true]])).toBe(1)
  })

  it('"No, I can’t." also fits a second Can question: 2 ways to match (verify fix: can’t was read as "ca")', () => {
    expect(errs((x) => {
      x.reg.facts.push(fact('qa-swim', { kind: 'qa', attribute: 'pair', value: ['Can you swim?', 'No, I can’t.'] }))
      x.bp.english.R6!.slots![0] = { slot: 'Can you', fact: 'qa-swim' }
      ;(x.reg.facts.find((f) => f.id === 'r6-matrix')!.value as string[][]).push(['Can you swim?', 'No, I can’t.'])
    })).toMatch(/M3\.R6: 2 ways to match/)
    expect([shortFits('Can you swim?', "No, I can't."), shortFits('Will you come?', 'No, I won’t.'), shortFits('Are you happy?', 'Yes, I am.'), shortFits('Do you like it?', 'No, I don’t.')]).toEqual([true, true, true, true])
    expect([shortFits('What can you do?', 'Yes, I can.'), shortFits('Is it red?', 'No, I can’t.')]).toEqual([false, false])
  })

  it('is/are: one dress, glass or bus is fine; "The children is", "I is" and "I are" fail (verify fix)', () => {
    for (const ok of ['The dress is red.', 'The glass is on the table.', 'The bus is next to the tree.', 'The cats are here.']) expect(agreement(ok), ok).toBeNull()
    for (const bad of ['The cats is red.', 'The buses is red.', 'The children is here.', 'I is happy.', 'I are happy.', 'There is two cats.']) expect(agreement(bad), bad).not.toBeNull()
  })

  it('one fact backs one item of a part: the same fact in two slots fails (verify fix)', () => {
    expect(errs((x) => (x.bp.english.R7!.slots![1].fact = 'r7-1'))).toMatch(/M3\.R7: fact r7-1 is used twice/)
    expect(errs((x) => { x.reg.assets.find((a) => a.id === 'a-r7')!.facts.push('r3-1'); x.bp.english.R7!.slots![0].fact = 'r3-1' })).toMatch(/M3\.R7: fact r3-1 is already used by M3\.R3/)
  })

  it('tiles that make the key in more than one order fail', () => {
    expect(errs((x) => { x.reg.facts.find((f) => f.id === 'r5-3')!.value = ['He', 'is', 'big', 'and', 'he', 'is', 'happy', '.'] })).toMatch(/M3\.R5\.04: tiles make .* in 2 orders/)
  })

  it('is/are must agree in a generated sentence', () => {
    expect(errs((x) => { x.reg.facts.find((f) => f.id === 'r5-4')!.value = ['They', 'is', 'reading', 'books', '.'] })).toMatch(/is\/are does not agree/)
  })

  it('a statement fact without a frame, or a false value with no domain, fails', () => {
    expect(errs((x) => delete x.reg.facts.find((f) => f.id === 'r3-1')!.frame)).toMatch(/fact r3-1 has no frame/)
    expect(errs((x) => { for (const s of x.bp.english.R3!.slots!) delete s.false; for (const f of x.reg.facts) if (f.id.startsWith('r3')) delete f.domain })).toMatch(/no false value \(fact r3-\d has no domain\)/)
  })

  it('a Mini Test item without a reuseReason fails; a missing variant picture is listed for every item', () => {
    expect(errs((x) => (x.bp.science.A1 = { template: 'science-bank-v1', from: ['S.A1.01', 'S.A1.02', 'S.A1.03'] }))).toMatch(/M3\.S\.A1\.01: S\.A1\.01 is a Mini Test item and needs a reuseReason/)
    const e = errs((x) => (x.bp.science.A1 = { template: 'science-bank-v1', from: ['S.A1.01', 'S.A1.02', 'S.A1.03'], reuseReason: 'r', images: [null, null, null] }))
    expect(e.match(/missing variant picture/g)).toHaveLength(3)
  })

  it('R4 needs two short u/e words; a mask with more than 3 blanks is only a workbook mask', () => {
    expect(errs((x) => (x.bp.english.R4!.words = ['EV1-08', 'EV3-18', 'EV1-05', 'EV1-01', 'EV2-04']))).toMatch(/needs 2 or more short u\/e words/)
    expect(errs((x) => (x.bp.english.R4!.masks![1] = 'b____e'))).toMatch(/has 4 blanks/)
  })

  it('a missing distractor name or picture fails the listening task', () => {
    expect(errs((x) => (x.bp.english.L1!.distractor = null))).toMatch(/M3\.L1: missing distractor name/)
    expect(errs((x) => (x.bp.english.L2!.image = null))).toMatch(/M3\.L2: missing picture/)
  })
})

describe('registry checks (task 2.2)', () => {
  const regErrs = (edit: (r: Registry) => void) => { const r = fixture().reg; edit(r); return checkRegistry(r, b, io).join('\n') }
  it('the fixture registry is clean', () => expect(regErrs(() => {})).toBe(''))
  it('duplicate fact id', () => expect(regErrs((r) => r.facts.push({ ...r.facts[0] }))).toMatch(/fact l1-0: duplicate id/))
  it('fact without a source', () => expect(regErrs((r) => delete (r.facts[0] as Partial<Fact>).source)).toMatch(/fact l1-0: missing source/))
  it('fact without a reviewer field', () => expect(regErrs((r) => delete (r.facts[0] as Partial<Fact>).reviewer)).toMatch(/fact l1-0: missing reviewer/))
  it('approved without a reviewer', () => expect(regErrs((r) => (r.facts[0].reviewer = null))).toMatch(/fact l1-0: approved without a reviewer/))
  it('a blank reviewer is no reviewer (verify fix)', () => expect(regErrs((r) => (r.facts[0].reviewer = ' '))).toMatch(/fact l1-0: approved without a reviewer/))
  it('two facts with the same entity and attribute (verify fix)', () => expect(regErrs((r) => r.facts.push({ ...r.facts[0], id: 'l1-0b' }))).toMatch(/fact l1-0b: same entity and attribute as fact l1-0/))
  it('unknown source doc', () => expect(regErrs((r) => (r.facts[0].source = { doc: 'X' as never, where: 'p1' }))).toMatch(/fact l1-0: source doc must be/))
  it('unknown bank entry', () => expect(regErrs((r) => (r.facts[0].source = { bank: 'EV9-99' }))).toMatch(/fact l1-0: no bank entry EV9-99/))
  it('unknown asset', () => expect(regErrs((r) => (r.facts[0].source = { asset: 'zz' }))).toMatch(/fact l1-0: no asset zz/))
  it('bad status', () => expect(regErrs((r) => (r.facts[0].status = 'ok' as never))).toMatch(/fact l1-0: status must be draft or approved/))
  it('sha256 that does not match the file', () => expect(regErrs((r) => (r.assets[0].sha256 = 'x'))).toMatch(/asset a-l1: sha256 does not match/))
  it('empty licence', () => expect(regErrs((r) => (r.assets[0].licence = ' '))).toMatch(/asset a-l1: missing licence/))
  it('bad origin and reused without reusedFrom', () => {
    expect(regErrs((r) => (r.assets[0].origin = 'web' as never))).toMatch(/asset a-l1: origin must be self-made or reused/)
    expect(regErrs((r) => (r.assets[0].origin = 'reused'))).toMatch(/asset a-l1: reused without reusedFrom/)
  })
})

describe('across the five packs (mt37-packs-4-7 2.3, C08)', () => {
  const bps = blueprints()
  const run = runAll(bps, realRegistry(), io, { listening: listening() }, b)
  it('390 scored items and 45 Speaking cards, no fingerprint twice within a part, every repeat with a reason', () => {
    expect(run.errors).toEqual([])
    expect(run.packs.map((p) => p.pack)).toEqual(['m3', 'm4', 'm5', 'm6', 'm7'])
    const count = (c: Content | null) => c!.groups.reduce((n, g) => n + g.items.length, 0)
    expect(run.packs.reduce((n, p) => n + count(p.english) + count(p.science), 0)).toBe(390)
    expect(run.packs.reduce((n, p) => n + p.oral!.cards.length, 0)).toBe(45)
    for (const p of run.packs)
      for (const c of [p.english!, p.science!]) {
        const ids = new Set(c.groups.flatMap((g) => g.items.map((it) => it.id)))
        const fps = p.provenance.filter((x) => ids.has(x.itemId)).map((x) => x.fingerprint)
        expect(fps.length).toBe(ids.size)
        expect(new Set(fps).size, `${c.testId}: a fingerprint twice`).toBe(fps.length)
      }
    const cross = crossPack(run.packs, bps, b.originals, io)
    expect(cross.errors).toEqual([])
    expect(cross.repeats.length).toBeGreaterThan(0)
    for (const row of cross.repeats) expect(row.split('|')[3].trim().length, row).toBeGreaterThan(20)
    expect(run.files['content-authoring/mock-tests/out/novelty.md']).toContain('## Across packs')
  })
  it('10 different listening pictures and 10 different MP3s, none the same as an original track', () => {
    const groups = run.packs.flatMap((p) => p.english!.groups.filter((g) => g.audio))
    const hash = (src: string) => sha256(io.read(src)!)
    const originals = b.originals.flatMap((t) => t.groups.filter((g) => g.audio))
    expect(groups.length).toBe(10)
    for (const pick of [(g: (typeof groups)[0]) => g.audio!.src, (g: (typeof groups)[0]) => g.image!.src]) {
      const ours = groups.map((g) => hash(pick(g)))
      expect(new Set(ours).size).toBe(10)
      for (const g of originals) expect(ours).not.toContain(hash(pick(g)))
    }
  })
})

describe('checkMockPacks (task 3.4): one negative case per rule', () => {
  const p = compiled()
  const check = (edit: (x: Compiled) => void, theIo: Io = io) => { const x = structuredClone(p); edit(x); return checkMockPacks([x], b.originals, theIo, b).join('\n') }
  it('a group that is missing breaks the matrix', () => expect(check((x) => x.english!.groups.splice(4, 1))).toMatch(/mock-test-3-english: groups must be L1, L2, R1/))
  it('an item without provenance', () => expect(check((x) => (x.provenance = x.provenance.filter((v) => v.itemId !== 'M3.R1.01')))).toMatch(/M3\.R1\.01: missing provenance/))
  it('two items with the same fingerprint', () => expect(check((x) => (x.provenance.find((v) => v.itemId === 'M3.R1.02')!.fingerprint = x.provenance.find((v) => v.itemId === 'M3.R1.01')!.fingerprint))).toMatch(/M3\.R1\.02: same fingerprint as M3\.R1\.01/))
  it('across packs: a repeat without a reuseReason, and a listening track with the same bytes as another pack (C08)', () => {
    const again = structuredClone(p)
    again.pack = 'm4'
    const bp = { pack: 'm4', english: {}, science: {} } as unknown as Blueprint
    expect(crossPack([p, again], [fixture().bp, bp], b.originals, io).errors.join('\n')).toMatch(/M3\.R1\.01: same prompt, picture and key as M3\.R1\.01 and no reuseReason/)
    const why = { ...bp, english: Object.fromEntries(['L1', 'L2', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'].map((t) => [t, { reuseReason: 'test' }])), science: Object.fromEntries(['A1', 'A2', 'A3', 'B1', 'B2', 'C1', 'C2', 'C3'].map((t) => [t, { reuseReason: 'test' }])) } as unknown as Blueprint
    // The clone keeps Mock 3's own listening files.
    const same = crossPack([p, again], [fixture().bp, why], b.originals, io).errors
    expect(same.join('\n')).toMatch(/M3\.L1: \/content\/mock-tests\/v1\/m3\/listen-1\.mp3 is the same file \(sha256\) as \/content\/mock-tests\/v1\/m3\/listen-1\.mp3 of m3/)
    expect(same.filter((x) => !x.includes('is the same file'))).toEqual([])
    const bytes = new TextEncoder().encode('one track')
    expect(crossPack([p], [fixture().bp], b.originals, { exists: () => true, read: () => bytes }).errors.join('\n')).toMatch(/M3\.L1: \S+ is the same file \(sha256\) as \S+ of the original tests/)
  })
  it('a file name that holds a key: pencil-blue.svg', () => {
    const fake: Io = { exists: () => true, read: () => new TextEncoder().encode('<svg/>') }
    expect(check((x) => (grp<{ image: { src: string } }>(x.english, 'L2').image.src = '/content/mock-tests/v1/m3/pencil-blue.svg'), fake)).toMatch(/file name "pencil-blue\.svg" contains the key "blue"/)
  })
  it('alt text or a hotspot label that holds a key', () => {
    expect(check((x) => (grp<{ image: { alt: string } }>(x.english, 'L2').image.alt = 'A green ruler.'))).toMatch(/alt text "A green ruler\." contains the key "green"/)
    expect(check((x) => (grp<{ people: { label: string }[] }>(x.english, 'L1').people[0].label = 'Anna reading'))).toMatch(/label "Anna reading" contains the key "anna"/)
  })
  it('a hotspot id or a word that starts the key leaks too: box "flower", twist.svg for "twisted" (verify fix)', () => {
    expect(check((x) => {
      const g = x.science!.groups.find((y) => y.id.endsWith('.A3')) as unknown as { slots: { id: string }[]; key: Record<string, string>; items: { ref: string }[] }
      const old = g.slots[0].id
      g.slots[0].id = g.key[old]
      g.key[g.key[old]] = g.key[old]
      delete g.key[old]
      g.items.find((i) => i.ref === old)!.ref = g.slots[0].id
    })).toMatch(/M3\.S\.A3: hotspot id "flower" contains the key "flower"/)
    const fake: Io = { exists: () => true, read: () => new TextEncoder().encode('<svg/>') }
    expect(check((x) => (grp<{ items: { image: string }[] }>(x.science, 'C3').items[1].image = '/content/mock-tests/v1/m3/twist.svg'), fake)).toMatch(/file name "twist\.svg" contains the key "twisted"/)
  })
  it('an SVG with text or an outside link', () => {
    const svg = (s: string): Io => ({ exists: () => true, read: () => new TextEncoder().encode(s) })
    const pic = (x: Compiled) => (grp<{ image: { src: string } }>(x.english, 'R7').image.src = '/content/mock-tests/v1/m3/scene-3.svg')
    expect(check(pic, svg('<svg><text>hi</text></svg>'))).toMatch(/has a text, title, desc or script element/)
    expect(check(pic, svg('<svg><image href="https://x.test/a.png"/></svg>'))).toMatch(/links outside the file/)
    expect(check(pic, svg('<svg><use href="#e1"/></svg>'))).toBe('')
  })
  it('an id that clashes with an original test', () => expect(check((x) => (x.english!.groups[2].id = 'M1.R1'))).toMatch(/M1\.R1: id already used by mock-test-1/))
  it('R1 key not balanced 4/4', () => expect(check((x) => { const it = grp(x.english, 'R1').items.find((i) => i.options![0] !== i.key)!; it.options!.reverse() })).toMatch(/M3\.R1: the key is the first option 5 times/))
  it('R3 with 4 true statements', () => expect(check((x) => { const it = grp(x.english, 'R3').items.find((i) => i.key === '✗')!; it.key = '✓' })).toMatch(/M3\.R3: 4 true statements/))
  it('a typed answer shown in its prompt', () => expect(check((x) => { const g = grp<{ items: ChoiceItem[] }>(x.science, 'C1'); g.items[0].prompt = `A ${g.items[0].key} thing` })).toMatch(/M3\.S\.C1\.01: the prompt .* shows the key/))
  it('Speaking without 3 Science cards', () => expect(check((x) => (x.oral!.cards[8].source = { doc: 'P', where: 'x' }))).toMatch(/needs 6 English and 3 Science cards/))
  it('a link to a lesson that does not exist', () => expect(check((x) => (x.links['M3.R2'] = ['NOPE']))).toMatch(/M3\.R2: no lesson NOPE/))
})

describe('the five real blueprints', () => {
  const bps = blueprints()
  it('are five packs m3–m7 with the plan titles and different seeds', () => {
    expect(bps.map((x) => `${x.pack} ${x.title}`)).toEqual(['m3 School Day', 'm4 A Day on the Farm', 'm5 At Home', 'm6 Play and Sports', 'm7 Little Explorers'])
    for (const bp of bps) expect(checkBlueprint(bp)).toEqual([])
  })

  it('use each of the 15 Parent Check questions once (C04)', () => {
    expect(checkPacks(bps, b)).toEqual([])
    const twice = structuredClone(bps)
    twice[1].oral[6].cards = ['PC1-01']
    expect(checkPacks(twice, b).join('\n')).toMatch(/PC1-01: used 2 times/)
  })

  it('every cell is listed in the skeleton: 5 × (9 + 8 + 9), none skipped silently (task 4.3)', () => {
    const run = runAll(bps, realRegistry(), io, {}, b)
    expect(run.packs.map((p) => p.cells.length)).toEqual([26, 26, 26, 26, 26])
    for (const p of run.packs) for (const c of p.cells) expect(c.items > 0 || c.problems.length > 0).toBe(true)
    // Bank-only cells compile today: R1, R2, R4 in every pack.
    for (const p of run.packs) for (const t of ['R1', 'R2', 'R4']) expect(p.cells.find((c) => c.task === t)!.problems).toEqual([])
  })

  it('strict mode refuses a draft fact and writes nothing', () => {
    const x = fixture()
    x.reg.facts[0].status = 'draft'
    x.reg.facts[0].reviewer = null
    const run = runAll([x.bp], x.reg, io, { strict: true, pack: 'm3' }, b)
    expect(run.errors).toContain('m3: fact l1-0 is draft (strict)')
    expect(run.written).toEqual([])
    expect(Object.keys(run.files).filter((f) => f.includes('mock-test-3'))).toEqual([])
    expect(runAll([x.bp], x.reg, io, { pack: 'm3' }, b).written).toEqual(['m3'])
  })

  it('a draft picture is refused in strict mode and never auto-written (verify fix)', () => {
    const x = fixture()
    x.reg.assets.find((a) => a.id === 'a-r7')!.status = 'draft'
    expect(runAll([x.bp], x.reg, io, { strict: true, pack: 'm3' }, b).errors).toContain('m3: asset a-r7 is draft (strict)')
    expect(runAll([x.bp], x.reg, io, {}, b).written).toEqual([])
    expect(runAll([x.bp], fixture().reg, io, {}, b).written).toEqual(['m3'])
  })

  it('the committed JSON in src/content/mock-tests is exactly what the compiler writes (C07)', () => {
    const run = runAll(bps, realRegistry(), io, { committed: readdirSync(OUT_DIR).filter((f) => /^mock-test-\d+-/.test(f)).map((f) => `m${f.split('-')[2]}`), listening: listening() }, b)
    expect(run.errors).toEqual([])
    const ours = Object.keys(run.files).filter((f) => f.startsWith(OUT_DIR)).sort()
    // packs.json is the hand-written pack registry (mt37-pack3 D3), not compiler output.
    expect(readdirSync(OUT_DIR).filter((f) => f.endsWith('.json') && f !== 'packs.json').map((f) => `${OUT_DIR}/${f}`).sort()).toEqual(ours)
    for (const f of ours) expect(readFileSync(f, 'utf8'), `${f} differs from the compiler: run npm run mock-tests`).toBe(run.files[f])
    expect(JSON.stringify(runAll(bps, realRegistry(), io, {}, b).files)).toBe(JSON.stringify(runAll(bps, realRegistry(), io, {}, b).files))
  })

  it('--strict --pack mN judges that pack only: one pack can be frozen while the others are still draft (mt37-release verify)', () => {
    const reg = realRegistry()
    const only = (pack: string) => <T extends { id: string }>(x: T): T => ({ ...x, ...(x.id.startsWith(`${pack}-`) ? { status: 'approved', reviewer: 'owner' } : { status: 'draft', reviewer: null }) })
    const m3: Registry = { facts: reg.facts.map(only('m3')), assets: reg.assets.map(only('m3')) }
    const strict = (pack?: string) => runAll(bps, m3, io, { strict: true, pack, committed: bps.map((x) => x.pack) }, b).errors.filter((e) => e.endsWith('(strict)'))
    expect(strict('m3')).toEqual([])
    expect(strict('m4').length).toBeGreaterThan(0)
    expect(strict('m4').filter((e) => !e.startsWith('m4: '))).toEqual([])
    expect(strict().some((e) => e.startsWith('m7: '))).toBe(true) // no --pack: every committed pack, as before
  })

  it('a released pack has every fact, picture and listening track approved: draft packs never reach the deploy build (mt37-pack3 verify)', () => {
    const real = { reg: realRegistry(), tracks: listening().tracks }
    const drafts = (pack: string, { reg, tracks } = real) => {
      const c = compilePack(bps.find((x) => x.pack === pack)!, reg, io, b)
      return [
        ...c.facts.filter((id) => reg.facts.find((f) => f.id === id)?.status !== 'approved').map((id) => `fact ${id}`),
        ...c.assets.filter((id) => reg.assets.find((a) => a.id === id)?.status !== 'approved').map((id) => `asset ${id}`),
        ...tracks.filter((t) => t.path.includes(`/${pack}/`) && !t.reviewer?.trim()).map((t) => `track ${t.path}`),
      ]
    }
    const packs: { pack: string; released: boolean }[] = JSON.parse(readFileSync(`${OUT_DIR}/packs.json`, 'utf8'))
    for (const p of packs.filter((x) => x.released)) expect(drafts(p.pack), `${p.pack} is released with draft content`).toEqual([])
    // The guard sees every kind of unapproved content, whatever the owner has approved so far (mt37-release verify: pinning
    // Mock Test 3's own draft state here made the test fail once the owner approved it).
    const unapproved = {
      reg: { facts: real.reg.facts.map((f) => ({ ...f, status: 'draft' })), assets: real.reg.assets.map((a) => ({ ...a, status: 'draft' })) } as Registry,
      tracks: real.tracks.map((t) => ({ ...t, reviewer: null })),
    }
    const m3 = drafts('m3', unapproved)
    expect(m3).toContain('track /content/mock-tests/v1/m3/listen-1.mp3')
    expect(m3.some((d) => d.startsWith('fact m3-l1-'))).toBe(true)
    expect(m3.some((d) => d.startsWith('asset m3-'))).toBe(true)
    for (const p of packs) expect(drafts(p.pack, unapproved).length, p.pack).toBeGreaterThan(0)
  })
})

describe('reports (task 4.2)', () => {
  const p = compiled()
  it('coverage has one row per scored item and card, never examples or distractors', () => {
    const rows = coverageReport([p], b).split('\n').filter((l) => /^\| m3 \| M3\./.test(l))
    expect(rows).toHaveLength(48 + 30 + 9)
    expect(coverageReport([p], b)).toMatch(/\| m3 \| 48\/48 \| 30\/30 \| 9\/9 \|/)
    expect(rows.some((r) => r.includes('E6-01'))).toBe(false) // the R6 example pair
  })
  it('novelty counts R1–R7 items only and lists reused items with their reason', () => {
    const text = noveltyReport([p], b.originals)
    expect(text).toMatch(/\| m3 \| 38\/38 \| \d+ \| \d+ % \|/)
    const reused = structuredClone(p)
    reused.provenance[0].reuseReason = 'narrow pool'
    expect(noveltyReport([reused], b.originals)).toMatch(/narrow pool/)
  })
})

describe('listening tracks and scripts (mt37-pack3 tasks 3.2–3.3)', () => {
  const reg = realRegistry()
  const p = compilePack(blueprints().find((x) => x.pack === 'm3')!, reg, io, b)
  const L1 = '/content/mock-tests/v1/m3/listen-1.mp3'
  const tracks = (edit: (rows: Listening['tracks']) => void) => { const l = listening(); edit(l.tracks); return checkTracks(l.tracks, [p], io).join('\n') }
  const scripts = (edit: (s: Listening['scripts']) => void) => { const l = listening(); edit(l.scripts); return checkScripts(l.scripts, [p], reg).join('\n') }

  it('both M3 tracks have a full row whose sha256 is the file, and both scripts say only their picture', () => {
    expect(p.errors).toEqual([])
    expect(tracks(() => {})).toBe('')
    expect(scripts(() => {})).toBe('')
  })
  it('each track is mono 64 kbps, 3–5 min, max under −1 dB, Kokoro voices, a Whisper WER, reviewer empty until the owner signs (mt37-release verify)', () => {
    for (const t of listening().tracks.filter((x) => x.path.includes('/m3/'))) {
      expect(t).toMatchObject({ channels: 1, bitRate: 64000, licence: 'Apache-2.0', voices: ['bf_emma', 'bm_george'] })
      expect(t.reviewer === null || /\S/.test(t.reviewer)).toBe(true)
      expect(t.durationSec).toBeGreaterThanOrEqual(180)
      expect(t.durationSec).toBeLessThanOrEqual(300)
      expect(t.maxVolumeDb).toBeLessThan(-1)
      expect(t.wer!.value).toBeLessThan(0.1)
    }
  })
  it('a row without a licence, a missing row and a changed file each fail with the MP3 path', () => {
    expect(tracks((r) => { delete (r[0] as Partial<Listening['tracks'][0]>).licence })).toBe(`${L1}: tracks.json row has no licence`)
    expect(tracks((r) => r.splice(0, 1))).toBe(`${L1}: no row in tracks.json`)
    expect(tracks((r) => { r[0].sha256 = '0'.repeat(64) })).toBe(`${L1}: sha256 does not match tracks.json`)
  })
  it('a script that names a fact of another picture, skips a key fact or does not say a value fails', () => {
    expect(scripts((s) => { s.find((x) => x.group === 'M3.L1')!.lines[1].factIds!.push('m3-l2-t1') })).toMatch(/M3\.L1 script: fact m3-l2-t1 is not in the picture/)
    expect(scripts((s) => { for (const l of s.find((x) => x.group === 'M3.L1')!.lines) l.factIds = l.factIds?.filter((f) => f !== 'm3-l1-p2-name') })).toMatch(/M3\.L1 script: never says fact m3-l1-p2-name/)
    expect(scripts((s) => { s.find((x) => x.group === 'M3.L2')!.lines[8].text = 'Colour the pencil.' })).toMatch(/does not say "blue" \(fact m3-l2-t1\)/)
  })
  it('the review sheet lists every line of both scripts with the track measures', () => {
    const text = reviewSheet(p, listening())
    expect(text).toMatch(/## Mock Test 3 · Listening scripts/)
    expect(text).toMatch(/WER 0\.\d+/)
    expect(text).toContain('| 25 | bm_george | Colour the book purple. |')
  })
})
