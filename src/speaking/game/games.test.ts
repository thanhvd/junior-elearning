import { describe, expect, it } from 'vitest'
import { lessons } from '../../content/practice.ts'
import { questBlueprint } from '../../quest.ts'
import { speakingReview } from '../../review.ts'
import { challengeCards, GAMES, gameOfItem, nextRound, pool, questionOf, reviewCards, ROUND_SIZE, toCard } from './games.ts'

const ids = (cards: { id: string }[]) => cards.map((c) => c.id)
const deck = (id: string) => lessons.find((l) => l.id === id)!.cards.map((c) => c.id)

describe('Speaking Coach games (UI-D3)', () => {
  it('has the prototype five tiles, in order, then Talk to Me (L5)', () => {
    expect(GAMES.map((g) => [g.emoji, g.title, g.text, g.tile])).toEqual([
      ['🖼️', 'Picture Detective', 'Look at a picture and say a sentence.', '#edf8ff'],
      ['🎨', 'Colours & Numbers', 'Say the colour you see.', '#fff6de'],
      ['🦜', 'Repeat After Me', 'Listen and practise words and plurals.', '#f6efff'],
      ['🔬', 'Little Scientist', 'Explain light, water and more.', '#e5f6ef'],
      ['🏅', 'Speaking Challenge', 'A mix of review cards.', '#fff6de'],
      ['💬', 'Talk to Me', 'Ask and answer, one turn at a time.', '#e7f3fd'],
    ])
  })

  it('asks the prototype question: a Describe the Picture card asks its deck instruction, not its caption (found in verify)', () => {
    const item = (id: string) => toCard(id, '')!.items[0]
    expect(item('P6-01').prompt).toBe('Girl • horse')
    expect(questionOf(item('P6-01'))).toBe('Say one or two sentences.')
    expect(questionOf(item('P6-05'))).toBe(item('P6-05').prompt) // no picture: its own prompt
    expect(questionOf(item('P2C-01'))).toBe('What colour is it?')
  })

  it('builds each pool from its decks only (§3.5)', () => {
    expect(ids(pool('colours'))).toEqual([...deck('P2C'), ...deck('P2N'), ...deck('P2T')])
    expect(ids(pool('scientist'))).toEqual([...deck('PC1'), ...deck('PC2'), ...deck('PC3')])
    expect(ids(pool('talk'))).toEqual([...deck('P1'), ...deck('P4'), ...deck('P4R')])
    const pics = ids(pool('picture'))
    expect(pics.slice(0, 5)).toEqual(deck('P6')) // card 1 = P6-01, as the prototype's Picture Detective
    expect(pics.filter((id) => /^PW/.test(id)).every((id) => pool('picture').find((c) => c.id === id)!.items[0].image)).toBe(true)
    expect(ids(pool('repeat')).slice(0, 12)).toEqual([...deck('P5B'), ...deck('P5M')])
    for (const g of GAMES.filter((x) => x.id !== 'challenge')) for (const c of pool(g.id)) expect(c.title).toBe(g.title)
  })

  it('Speaking Challenge = the nine Speaking cards of Garden Quest stage 7, joined cards kept as one card', () => {
    const cards = challengeCards()
    expect(cards).toHaveLength(9)
    expect(cards.map((c) => c.title)).toEqual(questBlueprint.stages[6].cards!.map((c) => c.title))
    const joined = cards.find((c) => c.title === 'Count and name the colour')!
    expect(joined.items.map((i) => i.id)).toEqual([expect.stringMatching(/^P2C-/), expect.stringMatching(/^P2N-/)])
    expect(toCard(joined.id, joined.title)!.items).toHaveLength(2)
    expect(toCard('P2C-01+NOPE', 'x')).toBeNull()
    expect(nextRound(cards, new Map(), cards.length)).toHaveLength(9)
  })

  it('a round of 5 is the same for the same history: never spoken first, then to practise, then round again', () => {
    const p = pool('colours')
    expect(ROUND_SIZE).toBe(5)
    expect(ids(nextRound(p, new Map()))).toEqual(ids(p).slice(0, 5))
    const all = new Map(ids(p).map((id) => [id, 'verified' as const]))
    expect(ids(nextRound(p, all))).toEqual(ids(p).slice(0, 5)) // everything verified: start again
    const h = new Map<string, 'verified' | 'partial' | 'retry' | 'uncertain' | 'skipped'>(ids(p).slice(0, 33).map((id) => [id, 'verified']))
    h.set('P2C-02', 'partial')
    h.set('P2N-04', 'uncertain')
    expect(ids(nextRound(p, h))).toEqual([...ids(p).slice(33), 'P2C-02', 'P2N-04', 'P2C-01'].slice(0, 5))
    expect(ids(nextRound(p, h))).toEqual(ids(nextRound(p, new Map(h))))
  })

  it('knows the game of an item (its emoji in the card list)', () => {
    expect(gameOfItem('P2C-01').emoji).toBe('🎨')
    expect(gameOfItem('PC3-04').emoji).toBe('🔬')
    expect(gameOfItem('P1-01').emoji).toBe('💬')
  })
})

describe('reviewCards ("Review speaking", A3)', () => {
  it('only the cards My review list asks for (partial, retry; uncertain is "Needs a check"), at most a round, each with its game as title', () => {
    const at = (s: number) => new Date(Date.UTC(2026, 11, 20, 2, 0, s)).toISOString()
    const t = (itemId: string, verdict: string, s: number) => ({ itemId, completedAt: at(s), hintBeforeAttempt: false, assessment: { verdict, scope: verdict === 'uncertain' || verdict === 'parent-required' ? 'none' : 'answer' } })
    const q = speakingReview([t('P2C-01', 'verified', 1), t('P2C-02', 'partial', 2), t('P6-01', 'uncertain', 3), t('PC1-04', 'retry', 4), t('P5M-02', 'parent-required', 5)], [], Date.UTC(2026, 11, 20, 3))
    const r = reviewCards(q.practise.map((x) => x.itemId))
    expect(r.map((c) => c.id)).toEqual(['P2C-02', 'PC1-04'])
    expect(r.map((c) => c.title)).toEqual(['Colours & Numbers', 'Little Scientist'])
    expect(q.check.map((x) => x.itemId)).toEqual(['P6-01', 'P5M-02'])
    expect(reviewCards(Array.from({ length: 9 }, (_, i) => `P2C-0${i + 1}`))).toHaveLength(5)
    expect(reviewCards([])).toEqual([])
  })
})

describe('toCard for every spoken card (p6-coach-every-card D4)', () => {
  const oralOf = (lessonId: string) => lessons.find((l) => l.id === lessonId)!.cards.find((c) => c.kind === 'oral')!
  it('finds English and Science spoken cards in the lessons, and a Mock Test card only through its fallback', () => {
    for (const id of ['EV1', 'EA', 'S1A', 'S3G']) {
      const card = oralOf(id)
      expect(toCard(card.id, 'Lesson')).toMatchObject({ id: card.id, title: 'Lesson', items: [card] })
    }
    const m = { ...(oralOf('P2C') as object), id: 'M3.O2' } as Parameters<typeof toCard>[2]
    expect(toCard('M3.O2', 'Colours and numbers')).toBeNull()
    expect(toCard('M3.O2', 'Colours and numbers', m)).toEqual({ id: 'M3.O2', title: 'Colours and numbers', items: [m] })
  })
  it('keeps the banks first: a Garden Quest card of two items stays two items, whatever the fallback', () => {
    const fb = { ...(oralOf('P2C') as object), id: 'P2C-03+P2N-07' } as Parameters<typeof toCard>[2]
    expect(toCard('P2C-03+P2N-07', 'x', fb)!.items.map((i) => i.id)).toEqual(['P2C-03', 'P2N-07'])
  })
})
