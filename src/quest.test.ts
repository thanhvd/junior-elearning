import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { keyAnswers, questSources, spoil } from './content/check.ts'
import type { ChoiceGroup, Content, OralCard, QuestBanks, QuestRound, QuestSnapshot } from './content/types.ts'
import type { Seen } from './evidence.ts'
import { buildQuest, newQuest, questBanks, questBlueprint, questBroken, QuestError, questStage, questStatus, stageContent, validateQuest, type QuestDraft } from './quest.ts'
import { buildRecord, type AttemptRecord } from './attempts.ts'
import { score } from './scoring.ts'
import { applyAction, createDraft } from './session.ts'

const onDisk = (src: string) => existsSync(`public${src}`)
const fresh: Seen = new Map()
const build = (questNo: number, seed: number, seen: Seen = fresh, banks: QuestBanks = questBanks, fileExists = onDisk) =>
  buildQuest({ blueprint: questBlueprint, banks, questNo, seed, seen, fileExists })
const groupOf = (s: QuestSnapshot, slot: string) => s.stages.flatMap((x) => x.groups ?? []).find((g) => g.slot === slot)!
const contentOf = (s: QuestSnapshot, stage: number) => stageContent(s, stage, questBanks) as Content
const cardsOf = (s: QuestSnapshot, stage: number) => (stageContent(s, stage, questBanks) as { cards: OralCard[] }).cards

/** Every id a quest can ask, from every slot and card pool of the blueprint. */
const pool = questBlueprint.stages.flatMap((st) => [
  ...(st.slots ?? []).flatMap((sl) => {
    const names = sl.fixed ? questBanks.tests.find((t) => t.testId === sl.fixed)!.groups.map((g) => g.id)
      : [...(sl.bundle?.odd ?? []), ...(sl.bundle?.even ?? []), ...(sl.pick ? [sl.pick.odd, sl.pick.even] : []), ...(sl.from ?? [])]
    return questSources(names, questBanks).items.map((x) => x.item.id)
  }),
  ...(st.cards ?? []).flatMap((c) => c.parts.flatMap((p) => questSources(p, questBanks).cards.map((x) => x.id))),
])
const tried = (weak: (id: string) => boolean = () => false, at: (i: number) => number = (i) => i + 1): Seen =>
  new Map(pool.map((id, i) => [id, { at: at(i), weak: weak(id) }]))
const profiles: Record<string, Seen> = {
  fresh,
  'all tried on their own': tried(),
  'all tried, E8 weak': tried((id) => id.startsWith('E8-')),
  'all tried at the same time': tried(undefined, () => 1),
}

/** Scores stages 1–5 with the given answers per stage. */
function scoreQuest(s: QuestSnapshot, answers: (c: Content) => Record<string, unknown>) {
  const out = { correct: 0, wrong: 0, blank: 0, sections: {} as Record<string, { correct: number; total: number }> }
  for (const k of [1, 2, 3, 4, 5]) {
    const c = contentOf(s, k)
    const r = score(c, answers(c) as never)
    out.correct += r.correct; out.wrong += r.wrong; out.blank += r.blank
    Object.assign(out.sections, r.sections)
  }
  return out
}
/**
 * Exactly one valid key per scored item of stages 2–4: the key is one option, the options differ, and where each item has an
 * answer of its own (not a shared ✓/✗, is/are… list) no two answers in a group are the same once "a"/"an" and case go.
 * Also: no key text in the snapshot.
 */
function oneKeyEach(s: QuestSnapshot): string[] {
  const out: string[] = []
  const json = JSON.stringify(s)
  for (const k of [2, 3, 4])
    for (const g of contentOf(s, k).groups) {
      const keys = g.items.map((it) => (it as { key: string }).key)
      for (const key of keys) if (json.includes(JSON.stringify(key))) out.push(`${g.id}: key "${key}" in the snapshot`)
      if (g.type === 'choice')
        for (const it of g.items) {
          const o = it.options ?? g.options ?? []
          if (o.filter((x) => x === it.key).length !== 1 || new Set(o).size !== o.length) out.push(`${it.id}: key is not exactly one option`)
        }
      const own = g.type !== 'choice' || g.unique || new Set(g.items.map((it) => JSON.stringify(it.options ?? g.options))).size > 1
      const same = keys.map((x) => x.toLowerCase().replace(/^(a|an) /, ''))
      if (own && new Set(same).size !== same.length) out.push(`${g.id}: same answer twice (${keys.join(', ')})`)
    }
  return out
}
const english = (sec: Record<string, { correct: number; total: number }>) =>
  ['Listening', 'Word Hunt', 'Sentence Lab', 'Story Time'].reduce((n, k) => n + sec[k].correct, 0)

describe('buildQuest (design D2–D6)', () => {
  it('uses Mock 1 listening on odd quests and Mock 2 on even quests, each group whole', () => {
    const one = build(1, 7), two = build(2, 7)
    expect(one.stages[0].groups!.map((g) => [g.id, g.items.length])).toEqual([['M1.L1', 5], ['M1.L2', 5]])
    expect(two.stages[0].groups!.map((g) => [g.id, g.items.length])).toEqual([['M2.L1', 5], ['M2.L2', 5]])
    const audio = contentOf(two, 1).groups.map((g) => g.audio!.src)
    expect(audio).toEqual(['/content/discovery-garden/track-07.mp3', '/content/discovery-garden/track-10.mp3'])
  })

  it('keeps the big picture and question–answer set to one test', () => {
    for (const seed of [0, 1, 2]) {
      expect(groupOf(build(2, seed), 'big-picture').items.every((id) => id.startsWith('M2.R6.'))).toBe(true)
      expect(contentOf(build(2, seed), 4).groups[0].image!.src).toBe('/content/mock-test-2/farm.jpg')
      expect(groupOf(build(1, seed), 'match-answers').items.every((id) => id.startsWith('M1.R6.'))).toBe(true)
    }
  })

  it('can pick the settled ✓/✗ items M2.R3.03 and M2.R3.05', () => {
    const seen = tried()
    seen.delete('M2.R3.03')
    seen.delete('M2.R3.05')
    expect(groupOf(build(1, 3, seen), 'tick-cross').items).toEqual(expect.arrayContaining(['M2.R3.03', 'M2.R3.05']))
  })

  it('picks what was not tried first, then what is weak', () => {
    const notYet = tried()
    notYet.delete('E8-09')
    notYet.delete('E8-10')
    expect(groupOf(build(1, 5, notYet), 'is-are').items).toEqual(['E8-09', 'E8-10'])
    const weak = tried((id) => id === 'E8-03')
    for (const seed of [0, 1, 2, 3]) expect(groupOf(build(1, seed, weak), 'is-are').items).toContain('E8-03')
  })

  it('never asks the same answer twice in a slot: cook from M1.R1 and M2.R1', () => {
    const seen = tried()
    for (const id of ['M1.R1.07', 'M2.R1.08', 'M1.R1.02', 'M2.R1.07']) seen.delete(id) // cook, cook, a king, king: all not tried
    for (let seed = 0; seed < 50; seed++) {
      const items = groupOf(build(seed + 1, seed, seen), 'choose-word').items
      expect(items.filter((id) => ['M1.R1.07', 'M2.R1.08'].includes(id))).toHaveLength(1)
      expect(items.filter((id) => ['M1.R1.02', 'M2.R1.07'].includes(id))).toHaveLength(1)
    }
  })

  it('turns Take turns to a card not rated yet', () => {
    const seen: Seen = new Map([['P4R-01', { at: 5, weak: false }]])
    for (let seed = 0; seed < 10; seed++) expect(['P4R-02', 'P4R-03']).toContain(build(2, seed, seen).stages[6].cards![4])
  })

  it('gives the same snapshot for the same inputs, items in source order', () => {
    const seen = profiles['all tried, E8 weak']
    expect(build(3, 42, seen)).toEqual(build(3, 42, seen))
    const items = groupOf(build(3, 42), 'choose-word').items
    expect(items).toEqual([...items].sort())
  })

  it('stores ids only: under 4 KB, no text, picture, audio or key', () => {
    const s = build(2, 9)
    const json = JSON.stringify(s)
    expect(json.length).toBeLessThan(4096)
    expect(json).not.toMatch(/\/content\/|\.mp3|base64/)
    const texts = [1, 2, 3, 4].flatMap((k) => contentOf(s, k).groups.flatMap((g) => g.items.map((it) => (it as { prompt?: string }).prompt ?? '')))
    for (const t of texts.filter(Boolean)) expect(json).not.toContain(t)
    expect(json).not.toContain('There are four.')
    expect(s.contentVersion).toBe(`mixed-v1|${questBanks.tests.map((t) => t.contentVersion).join('|')}|${questBanks.practiceVersion}`)
  })
})

describe('stageContent (design D7)', () => {
  const s = build(1, 11)

  it('scores 43/43 English and 30/30 Science from the key', () => {
    const r = scoreQuest(s, keyAnswers)
    expect(r.sections).toEqual({
      Listening: { correct: 10, total: 10 }, 'Word Hunt': { correct: 15, total: 15 }, 'Sentence Lab': { correct: 12, total: 12 },
      'Story Time': { correct: 6, total: 6 }, Science: { correct: 30, total: 30 },
    })
    expect(english(r.sections)).toBe(43)
  })

  it('all wrong: 0 right, 73 wrong; all blank: 0 right, 73 blank', () => {
    expect(scoreQuest(s, (c) => spoil(c, keyAnswers(c), c.groups.flatMap((g) => g.items.map((it) => it.id))))).toMatchObject({ correct: 0, wrong: 73, blank: 0 })
    expect(scoreQuest(s, () => ({}))).toMatchObject({ correct: 0, wrong: 0, blank: 73 })
  })

  it('makes three answers without letters, and never one answer for two questions', () => {
    const c = contentOf(s, 3)
    const g = c.groups.find((x) => x.id === 'q3.match-answers') as ChoiceGroup
    expect(g.items).toHaveLength(3)
    expect(g.options).toHaveLength(3)
    expect(g.options!.every((o) => !/^[A-Z]\. /.test(o))).toBe(true)
    expect([...g.options!].sort()).toEqual(g.items.map((it) => it.key).sort())
    expect(g.unique).toBe(true)
    const d0 = createDraft('p1', c, 0)
    const d1 = applyAction(d0, { type: 'set', groupId: g.id, key: g.items[0].id, value: g.options![0] }, c, 1)
    expect(applyAction(d1, { type: 'set', groupId: g.id, key: g.items[1].id, value: g.options![0] }, c, 2)).toBe(d1)
  })

  it('keeps Science as the 8 groups of the Mini Test, in order', () => {
    const c = contentOf(build(2, 3), 5)
    expect(c.groups.map((g) => [g.id, g.items.length])).toEqual([['S.A1', 3], ['S.A2', 2], ['S.A3', 4], ['S.B1', 7], ['S.B2', 4], ['S.C1', 4], ['S.C2', 4], ['S.C3', 2]])
    expect(c.groups.every((g) => g.section === 'Science')).toBe(true)
    expect(c.groups[2].image!.src).toBe('/content/discovery-garden/plant.png')
  })

  it('makes the rated cards: 8 tasks and 9 Speaking cards, One or many? joined', () => {
    expect(cardsOf(s, 6).map((c) => c.id)).toEqual(['LAB-1', 'LAB-2', 'LAB-3', 'LAB-4', 'LAB-5', 'LAB-6', 'LAB-7', 'LAB-8'])
    const speak = cardsOf(s, 7)
    expect(speak).toHaveLength(9)
    const many = speak[3]
    expect(many.id).toMatch(/^P5M-\d\d\+P5W-\d\d$/)
    expect(many.example.split(' · ')).toHaveLength(2)
    expect(many).toMatchObject({ big: expect.any(String), tip: expect.any(String) })
    expect(speak[1].id).toMatch(/^P2C-\d\d\+P2N-\d\d$/)
  })

  it('returns an error naming an id that is gone, and swaps nothing in', () => {
    const gone = structuredClone(s)
    groupOf(gone, 'vowel').items[0] = 'E4-99'
    expect(stageContent(gone, 2, questBanks)).toEqual({ error: ['E4-99'] })
    gone.stages[6].cards![0] = 'P1-99'
    expect(stageContent(gone, 7, questBanks)).toEqual({ error: ['P1-99'] })
  })
})

describe('validateQuest (design D11)', () => {
  it('passes a real quest', () => expect(validateQuest(build(2, 1), questBanks, onDisk)).toEqual([]))

  it('stops an even quest when Track 10 is missing', () => {
    const noTrack = (f: string) => !f.endsWith('track-10.mp3') && onDisk(f)
    expect(validateQuest(build(2, 1), questBanks, noTrack).join()).toMatch('M2.L2: missing file /content/discovery-garden/track-10.mp3')
    expect(() => build(2, 1, fresh, questBanks, noTrack)).toThrow(/listening: M2.L2: missing file .*track-10.mp3/)
    expect(validateQuest(build(1, 1, fresh, questBanks, noTrack), questBanks, noTrack)).toEqual([]) // odd quests do not use it
  })

  it('stops a quest whose question–answer item lost its key', () => {
    const s = build(1, 1)
    const banks = structuredClone(questBanks)
    const g = banks.tests[0].groups.find((x) => x.id === 'M1.R6') as ChoiceGroup
    delete (g.items.find((it) => it.id === groupOf(s, 'match-answers').items[0]) as { key?: string }).key
    expect(validateQuest(s, banks, onDisk).join()).toMatch(/q3\.match-answers/)
  })

  it('stops a snapshot with a group missing', () => {
    const s = build(1, 1)
    s.stages[1].groups!.pop()
    expect(validateQuest(s, questBanks, onDisk).join()).toMatch('items per group 5, 5, 4, 2, 3, 3, 3, 2,')
  })

  it('throws naming the vowel slot when E4 has no cards', () => {
    const banks = { ...questBanks, lessons: questBanks.lessons.map((l) => (l.id === 'E4' ? { ...l, cards: [] } : l)) }
    expect(() => build(1, 1, fresh, banks)).toThrow(QuestError)
    expect(() => build(1, 1, fresh, banks)).toThrow(/^vowel: needs 3 items, found 0$/)
  })
})

describe('100 quests × 4 profiles (spec "Kiểm đề đã sinh", PHASE-4 §10.1)', () => {
  for (const [name, seen] of Object.entries(profiles))
    it(`seed 0–99, quest 1–100: ${name}`, () => {
      for (let seed = 0; seed < 100; seed++) {
        const where = `seed ${seed}, quest ${seed + 1}, profile "${name}", ${questBanks.tests.map((t) => t.contentVersion).join('|')}|${questBanks.practiceVersion}`
        let s: QuestSnapshot
        try { s = build(seed + 1, seed, seen) } catch (e) { throw new Error(`${where}: ${(e as Error).message}`) }
        expect(validateQuest(s, questBanks, onDisk), where).toEqual([])
        expect(oneKeyEach(s), where).toEqual([])
        expect(JSON.stringify(build(seed + 1, seed, seen)), where).toBe(JSON.stringify(s))
        const r = scoreQuest(s, keyAnswers)
        expect([english(r.sections), r.sections.Science.correct], where).toEqual([43, 30])
      }
    })
})

describe('playing a quest (p4-quest-play D1, D3)', () => {
  const start = (records: AttemptRecord[] = [], prev?: QuestDraft) => newQuest('p1', records, 5, 0, prev) as QuestDraft
  /** Finishes stage k with these answers: a record through the same path as Finish stage. */
  const finish = (q: QuestDraft, k: number, answers: Record<string, unknown> = {}, now = 10, profileId = 'p1') => {
    const c = questStage(q, k) as Content
    return buildRecord({ ...createDraft(profileId, c, 0), answers: answers as never }, c, now)
  }
  const all = (q: QuestDraft) => [1, 2, 3, 4, 5, 6, 7].map((k) => finish(q, k))

  it('first quest is number 1 with Mock 1 listening; after 7 finished stages the next is number 2 with Mock 2', () => {
    const one = start()
    expect(one.snapshot.questNo).toBe(1)
    expect(one.snapshot.stages[0].groups!.map((g) => g.id)).toEqual(['M1.L1', 'M1.L2'])
    const records = all(one)
    expect(records.every((r) => r.mode === 'quest' && r.quest!.questId === one.questId)).toBe(true)
    expect(questStatus(one, records, {})).toMatchObject({ complete: true, finished: 7, next: undefined })
    const two = start(records, one)
    expect(two.snapshot.questNo).toBe(2)
    expect(two.snapshot.stages[0].groups!.map((g) => g.id)).toEqual(['M2.L1', 'M2.L2'])
  })

  it('never reuses the number of a quest left without records', () => {
    const one = start()
    expect(start([], one).snapshot.questNo).toBe(2)
  })

  it('shows English only once stages 1–4 are finished, and Science once stage 5 is', () => {
    const q = start()
    const three = [1, 2, 3].map((k) => finish(q, k, keyAnswers(questStage(q, k) as Content)))
    const s = questStatus(q, three, {})
    expect(s.english).toBeUndefined()
    expect(s.science).toBeUndefined()
    expect(s.englishDone).toBe(3)
    const four = [...three, finish(q, 4, keyAnswers(questStage(q, 4) as Content))]
    expect(questStatus(q, four, {}).english).toEqual({ correct: 43, total: 43 })
  })

  it('Science first, 25 right → Science 25/30', () => {
    const q = start()
    const c = questStage(q, 5) as Content
    const wrong = c.groups.flatMap((g) => g.items.map((it) => it.id)).slice(0, 5)
    const s = questStatus(q, [finish(q, 5, spoil(c, keyAnswers(c), wrong))], {})
    expect(s.science).toEqual({ correct: 25, total: 30 })
    expect(s.finished).toBe(1)
  })

  it('suggests the open stage touched last, else the first open stage', () => {
    const q = start()
    const draft = (k: number, updatedAt: number) => ({ ...createDraft('p1', questStage(q, k) as Content, 0), updatedAt })
    expect(questStatus(q, [], {}).next).toBe(1)
    expect(questStatus(q, [], { 'quest-s5': draft(5, 9), 'quest-s2': draft(2, 3) }).next).toBe(5)
    expect(questStatus(q, [finish(q, 1), finish(q, 5)], { 'quest-s5': draft(5, 9) }).next).toBe(2)
  })

  it('does not count records of another profile or another quest', () => {
    const q = start()
    const other = start()
    const s = questStatus(q, [finish(q, 5, {}, 10, 'p2'), finish(other, 1)], {})
    expect(s.finished).toBe(0)
  })

  it('a snapshot with an E4 id that is gone: that stage cannot open, the others can, and the quest is broken', () => {
    const q = start()
    const gone = structuredClone(q)
    gone.questId = 'edited'
    gone.snapshot.stages[1].groups!.find((g) => g.slot === 'vowel')!.items[0] = 'E4-99'
    expect(questStage(gone, 2)).toEqual({ error: ['E4-99'] })
    expect('groups' in questStage(gone, 1)).toBe(true)
    expect(questBroken(gone)).toBe(true)
    expect(questBroken(q)).toBe(false)
  })

  it('a snapshot missing a stage still shows 7 stops; the missing one cannot open and the quest is broken (no lockout)', () => {
    const cut = structuredClone(start())
    cut.questId = 'cut'
    cut.snapshot.stages.pop()
    const s = questStatus(cut, [], {})
    expect(s.stages.map((x) => x.stage)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(questStage(cut, 7)).toEqual({ error: ['no stage 7'] })
    expect(questBroken(cut)).toBe(true)
  })

  it('stages 6–7 are rated cards with the blueprint titles as headings and the Parent as default rater', () => {
    const q = start()
    const talk = questStage(q, 7) as QuestRound
    expect(talk.headings[3]).toBe('One or many?')
    expect(createDraft('p1', talk, 0).practice!.rater).toBe('parent')
    expect(createDraft('p1', talk, 0).quest).toEqual({ questId: q.questId, stage: 7 })
  })
})
