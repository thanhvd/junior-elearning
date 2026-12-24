import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { keyAnswers, keyWords, spoil } from '../src/content/check.ts'
import type { Content } from '../src/content/types.ts'
import { goHome, newPlayer, openLearn, openTests } from './helpers.ts'
import { openCoach, stubCoach } from './coach-helpers.ts'

// Mock Test 3 "School Day" (openspec change mt37-pack3): the pack card, its part panel, the three parts through the
// existing flows, the pack results, the parent-rated Speaking part and My results. Keys come from the content files.
const load = (f: string) => JSON.parse(readFileSync(`src/content/mock-tests/${f}.json`, 'utf8'))
const en: Content = load('mock-test-3-english')
const sc: Content = load('mock-test-3-science')
const oral = load('mock-test-3-oral')
const links = load('links')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const MIN = 60_000

const M3 = 'Mock Test 3 · School Day'
const packCard = (page: Page, name = M3) => page.getByRole('button', { name: new RegExp(name) })
const panel = (page: Page, name = M3) => page.getByRole('dialog', { name })
const row = (page: Page, part: string, name = M3) => panel(page, name).locator('.pack-part').filter({ hasText: new RegExp(`^${part} · `) })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const draftOf = (page: Page, testId: string) =>
  page.evaluate((id) => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))
    return k ? JSON.parse(localStorage.getItem(k)!).data : null
  }, testId)
const records = (page: Page) =>
  page.evaluate(() =>
    Object.keys(localStorage)
      .filter((x) => x.includes(':attempt:'))
      .map((k) => JSON.parse(localStorage.getItem(k)!).data)
      .sort((a, b) => a.submittedAt - b.submittedAt),
  )
const draftKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':draft:')))

async function start(page: Page, name = 'Mây') {
  await page.goto('/')
  await newPlayer(page, name)
  await openTests(page)
}
async function openPanel(page: Page, name = M3) {
  await packCard(page, name).click()
  await expect(panel(page, name)).toBeVisible()
}
/** From the panel: Get ready, the timer choice, the sound check when the part has listening, Start test. */
async function startPart(page: Page, part: 'English' | 'Science', mode: 'No timer' | '40 min' = 'No timer', name = M3) {
  await row(page, part, name).getByRole('button', { name: /^Get ready/ }).click()
  await expect(ready(page)).toBeVisible()
  if (mode === '40 min') await ready(page).getByRole('button', { name: '40 min' }).click()
  const sound = ready(page).getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
}
async function finishTest(page: Page) {
  await page.getByRole('button', { name: 'All tasks' }).click()
  await check(page).getByRole('button', { name: 'Finish test' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}

/** Tile texts in the order that makes the key. */
function tileOrder(it: any, join: string): string[] {
  const left = [...it.tiles]
  const take = (text: string) => left.splice(left.findIndex((t) => t.text === text), 1)[0].text
  if (join === 'letters') return [...it.key].filter((ch: string) => /\p{L}/u.test(ch)).map(take)
  const out: string[] = []
  let rest: string = it.key
  while (rest) {
    const t = left.filter((x) => rest.startsWith(x.text)).sort((a, b) => b.text.length - a.text.length)[0]
    out.push(take(t.text))
    rest = rest.slice(t.text.length).trimStart()
  }
  return out
}
/**
 * 4.5 (E14): no key of the group in an alt, a title, a data-* value, or an aria-label that says more than its button shows,
 * anywhere in the screen. Hotspot ids (p1, t1, s1) are every spot's, never only the answer's.
 */
async function noKeyIn(page: Page, g: Content['groups'][number]) {
  const words = keyWords(g)
  const values = await page.evaluate(() =>
    [...document.querySelectorAll('main *')].flatMap((el) =>
      [...el.attributes]
        .filter((a) => a.name === 'alt' || a.name === 'title' || a.name.startsWith('data-') || (a.name === 'aria-label' && a.value.trim() !== el.textContent!.replace(/\s+/g, ' ').trim()))
        .map((a) => `${a.name}=${a.value}`),
    ),
  )
  const hit = (v: string) => words.find((w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`, 'i').test(v.slice(v.indexOf('=') + 1)))
  expect(values.filter(hit).map((v) => `${g.id}: ${v} (${hit(v)})`)).toEqual([])
}
const optionName = (o: string) => (o === '✓' ? 'Tick' : o === '✗' ? 'Cross' : o)
/** Answers item i of group g with its key, by taps and typing only. */
async function answer(page: Page, g: any, i: number) {
  const it = g.items[i]
  const spot = (id: string) => page.locator(`[data-spot="${id}"]`)
  if (g.type === 'match') {
    await page.getByRole('button', { name: it.ref, exact: true }).click()
    await spot(g.key[it.ref]).click()
  } else if (g.type === 'colour') {
    await page.getByRole('button', { name: cap(g.key[it.ref]), exact: true }).click()
    await spot(it.ref).click()
  } else if (g.type === 'label') {
    await page.getByRole('button', { name: g.labels.find((l: any) => l.id === g.key[it.ref]).word, exact: true }).click()
    await spot(it.ref).click()
  } else if (g.type === 'choice') await page.getByRole('group', { name: 'Answers' }).getByRole('button', { name: optionName(it.key), exact: true }).click()
  else if (g.type === 'write') await page.getByRole('textbox').fill(it.mask ? [...it.key].filter((_: string, j: number) => it.mask[j] === '_').join('') : it.key)
  else {
    const tiles = page.getByRole('group', { name: g.join === 'words' ? 'Words' : 'Letters' })
    for (const t of tileOrder(it, g.join)) await tiles.getByRole('button', { name: t, exact: true, disabled: false }).first().click()
  }
}
/** Every item with its key, one question per screen, never a hint; the last Next opens Check your work. */
async function walk(page: Page, c: any) {
  for (const g of c.groups) {
    await expect(page.getByRole('heading', { name: g.title })).toBeVisible()
    if (g.type === 'label') for (let i = 0; i < g.items.length; i++) await answer(page, g, i)
    for (let i = 0; i < (g.type === 'label' ? 1 : g.items.length); i++) {
      if (g.type !== 'label') await answer(page, g, i)
      await expect(page.getByText(/^(well done|not yet|correct|wrong|right|try again|the answer is)\b/i)).toHaveCount(0) // no feedback before submit
      await page.getByRole('button', { name: /^(Next|Next task|Check my work)$/ }).click()
    }
  }
  await expect(check(page)).toContainText('All done! Ready to finish?')
}
/** Puts these answers in the saved draft of a part and opens it again from the panel. */
async function seedAnswers(page: Page, testId: string, answers: unknown, name = M3, part: 'English' | 'Science' = 'English') {
  await page.evaluate(
    ([id, a]) => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))!
      const env = JSON.parse(localStorage.getItem(k)!)
      localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, answers: a } }))
    },
    [testId, answers] as const,
  )
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await openTests(page)
  await openPanel(page, name)
  await row(page, part, name).getByRole('button', { name: /^Continue/ }).click()
}

// mt37-packs-4-7 2.4: every pack in packs.json, from its own content files. A real tap on the first question of every task
// (match, colour, choice, spell letters, spell words, write, label), then the key through the saved draft, then a blank round.
const packList: { n: number; title: string }[] = load('packs')
test.describe('every pack, data-driven (E02/E03 for M3–M7)', () => {
  test.setTimeout(180_000)
  for (const p of packList)
    for (const part of ['English', 'Science'] as const) {
      const name = `Mock Test ${p.n} · ${p.title}`
      const c: Content = load(`mock-test-${p.n}-${part.toLowerCase()}`)
      const total = c.groups.reduce((n, g) => n + g.items.length, 0)
      const sections = [...new Set(c.groups.map((g) => g.section))].map((s) => `${s} ${c.groups.filter((g) => g.section === s).reduce((n, g) => n + g.items.length, 0)}`)
      test(`${name} · ${part}: a tap per task, the key ${total}/${total}, then ${total} blank`, async ({ page }) => {
        expect(total).toBe(part === 'English' ? 48 : 30)
        await start(page)
        await openPanel(page, name)
        await startPart(page, part, 'No timer', name)
        for (const g of c.groups) {
          await expect(page.getByRole('heading', { name: g.title })).toBeVisible()
          const n = g.type === 'label' ? 1 : g.items.length
          await noKeyIn(page, g) // every screen before it is answered (4.5)
          await answer(page, g, 0)
          for (let i = 0; i < n; i++) {
            await page.getByRole('button', { name: /^(Next|Next task|Check my work)$/ }).click()
            // A picture task shows the child's own taps on later screens: it was checked before the first one.
            if (i + 1 < n && !['match', 'colour', 'label'].includes(g.type)) await noKeyIn(page, g)
          }
        }
        await check(page).getByRole('button', { name: 'Finish test' }).click()
        await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
        await expect(page.locator('.score')).toHaveText(`${c.groups.length}/${total}`) // every tap gave its key

        await page.getByRole('button', { name: new RegExp(`^Back to Mock Test ${p.n}`) }).click()
        await startPart(page, part, 'No timer', name)
        await seedAnswers(page, c.testId, keyAnswers(c), name, part)
        await finishTest(page)
        await expect(page.locator('.score')).toHaveText(`${total}/${total}`)
        await expect(page.locator('.section-rows li')).toHaveCount(sections.length)
        for (const x of sections) await expect(page.locator('.section-rows')).toContainText(`${x}/${x.split(' ').pop()}`)

        await page.getByRole('button', { name: new RegExp(`^Back to Mock Test ${p.n}`) }).click()
        await startPart(page, part, 'No timer', name)
        await finishTest(page)
        await expect(page.getByText(`0 to practise · ${total} skipped`)).toBeVisible()
        const list = await records(page)
        expect(list.map((r: { testId: string; contentVersion: string }) => [r.testId, r.contentVersion])).toEqual(Array(3).fill([c.testId, c.contentVersion]))
        expect(list.map((r: { score: { correct: number; blank: number } }) => [r.score.correct, r.score.blank])).toEqual([[c.groups.length, total - c.groups.length], [total, 0], [0, total]])
      })
    }
})

test.describe('the part panel (5.2, U4–U11)', () => {
  test('Not started ×3 → 5 timed English answers → In progress, Continue → Finished, Results, 1 of 3; Esc puts focus back', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await expect(panel(page).getByRole('heading', { name: 'Mock Test 3 · School Day' })).toBeVisible()
    await expect(panel(page).getByRole('button', { name: 'Close' })).toBeVisible()
    await expect(panel(page).locator('.pack-part > div > b')).toHaveText([
      'English · 48 questions · 40 min or no timer',
      'Science · 30 questions · No timer',
      'Speaking · 9 cards · With a grown-up',
    ])
    await expect(panel(page).locator('.state')).toHaveText(['Not started', 'Not started', 'Not started'])
    await expect(row(page, 'English').getByRole('button')).toHaveText(['Get ready'])
    await expect(row(page, 'Science').getByRole('button')).toHaveText(['Get ready'])
    await expect(row(page, 'Speaking').getByRole('button')).toHaveText(['Start'])
    await expect(panel(page)).toContainText('0 of 3 parts finished')
    await expect(panel(page).getByRole('button', { name: 'See pack results' })).toHaveCount(0)
    expect(await draftKeys(page)).toEqual([]) // opening the panel starts nothing

    await startPart(page, 'English', '40 min')
    await expect(page.locator('main .kicker').first()).toHaveText('Mock Test 3 · English · Listening · Task 1')
    const l1 = en.groups[0]
    for (let i = 0; i < 5; i++) await answer(page, l1, i)
    await expect(page.getByText(/correct|wrong|well done/i)).toHaveCount(0)
    const d = await draftOf(page, 'mock-test-3-english')
    expect(d.deadlineAt - d.startedAt).toBe(40 * MIN)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(panel(page)).toBeVisible() // Home in a part goes back to its pack (U14)
    await expect(row(page, 'English').locator('.state')).toHaveText('In progress')
    await expect(row(page, 'English')).toContainText(/5\/48 answered · (39|40) min left/)
    await row(page, 'English').getByRole('button', { name: /^Continue/ }).click()
    await expect(ready(page)).toHaveCount(0)
    await expect(page.locator('main .kicker').first()).toHaveText('Mock Test 3 · English · Listening · Task 1')
    await finishTest(page)
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await expect(row(page, 'English').locator('.state')).toHaveText('Finished')
    await expect(row(page, 'English').getByRole('button')).toHaveText(['Get ready', 'Results'])
    await expect(row(page, 'Science').locator('.state')).toHaveText('Not started')
    await expect(row(page, 'Speaking').locator('.state')).toHaveText('Not started')
    await expect(panel(page)).toContainText('1 of 3 parts finished')
    await expect(panel(page).getByRole('button', { name: 'See pack results' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(packCard(page)).toBeFocused()
    await expect(packCard(page)).toContainText('1 of 3 parts finished')
    await page.keyboard.press('Enter')
    await expect(panel(page)).toBeVisible()
    await row(page, 'English').getByRole('button', { name: /^Results/ }).click()
    await expect(page.getByRole('heading', { name: 'Let’s check your answers!' })).toBeVisible()
  })
})

test.describe('the part panel on a phone (U22)', () => {
  test.use({ viewport: { width: 360, height: 740 } })
  test('Close stays beside the long title, the rows stack and every button is at least 48 px', async ({ page }) => {
    await start(page)
    await openPanel(page)
    const title = await panel(page).getByRole('heading', { name: 'Mock Test 3 · School Day' }).boundingBox()
    const close = await panel(page).getByRole('button', { name: 'Close' }).boundingBox()
    expect(close!.x).toBeGreaterThan(title!.x + title!.width - 1) // to the right of the title, as in the prototypes
    expect(close!.y).toBeLessThan(title!.y + title!.height)
    const first = await row(page, 'English').boundingBox()
    expect(close!.y + close!.height).toBeLessThanOrEqual(first!.y)
    for (const b of await panel(page).getByRole('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48)
    const go = await row(page, 'English').getByRole('button', { name: /^Get ready/ }).boundingBox()
    const state = await row(page, 'English').locator('.state').boundingBox()
    expect(go!.y).toBeGreaterThan(state!.y) // stacked: text, state, button
  })
})

test.describe('parts through the existing flows (5.3)', () => {
  test.setTimeout(240_000)

  test('E02: English needs the sound check, scores 48/48 from the key with no hint, then a new round links back and 48 blank', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await row(page, 'English').getByRole('button', { name: /^Get ready/ }).click()
    await expect(ready(page)).toContainText('Mock Test 3 · English')
    await expect(ready(page)).toContainText('Listening · 10 questions')
    await expect(ready(page)).toContainText('Reading & Writing · 38 questions')
    await expect(ready(page).getByRole('button', { name: 'No timer' })).toHaveAttribute('aria-pressed', 'true')
    await expect(ready(page).getByRole('button', { name: '40 min' })).toBeVisible()
    await expect(ready(page).getByRole('button', { name: 'Start test' })).toBeDisabled() // the sound check comes first (U12)
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
    const first = await draftOf(page, 'mock-test-3-english')
    expect(first).toMatchObject({ mode: 'untimed', contentVersion: 'm3-en-v1' })
    expect(first.deadlineAt).toBeUndefined()
    await expect(page.locator('.clock')).toHaveText('No timer')
    await walk(page, en)
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toHaveText('48/48')
    await expect(page.locator('.section-rows')).toContainText('Listening 10/10')
    await expect(page.locator('.section-rows')).toContainText('Reading & Writing 38/38')
    await expect(page.getByRole('button', { name: /^Practise this skill/ })).toHaveCount(0)

    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await startPart(page, 'English')
    const again = await draftOf(page, 'mock-test-3-english')
    expect(again.attemptId).not.toBe(first.attemptId)
    expect(again.parentAttemptId).toBe(first.attemptId)
    await finishTest(page)
    await expect(page.locator('.score')).toHaveText('0/48')
    await expect(page.getByText('0 to practise · 48 skipped')).toBeVisible()
    const list = await records(page)
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ attemptId: first.attemptId, score: { correct: 48, total: 48 } })
    expect(list[1]).toMatchObject({ parentAttemptId: first.attemptId, score: { correct: 0, blank: 48 } })
  })

  test('E03: Science opens Get ready with no timer and no sound check, 30/30 with 9/11/10, then 30 blank', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await row(page, 'Science').getByRole('button', { name: /^Get ready/ }).click()
    await expect(ready(page)).toContainText('Mock Test 3 · Science')
    await expect(ready(page)).toContainText('Take your time. You can come back later.')
    await expect(ready(page).getByRole('button', { name: 'Test my sound' })).toHaveCount(0)
    await expect(ready(page).getByRole('button', { name: '40 min' })).toHaveCount(0)
    await ready(page).getByRole('button', { name: 'Start test' }).click()
    await walk(page, sc)
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toHaveText('30/30')
    await expect(page.locator('.section-rows li')).toHaveText(['Living things 9/9', 'Sound 11/11', 'Materials 10/10'])
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await startPart(page, 'Science')
    await finishTest(page)
    await expect(page.getByText('0 to practise · 30 skipped')).toBeVisible()
  })

  test('E04: one wrong item in each of 8 tasks and R7 left blank → 35/48, 8 to practise · 5 skipped, Listening 8/10', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await startPart(page, 'English')
    const firsts = en.groups.slice(0, 8).map((g) => g.items[0].id)
    const answers = spoil(en, keyAnswers(en), firsts)
    delete answers['M3.R7']
    await seedAnswers(page, 'mock-test-3-english', answers)
    await finishTest(page)
    await expect(page.locator('.score')).toHaveText('35/48')
    await expect(page.getByText('8 to practise · 5 skipped')).toBeVisible()
    await expect(page.locator('.section-rows')).toContainText('Listening 8/10')
    await expect(page.locator('.section-rows')).toContainText('Reading & Writing 27/38')
    expect((await records(page))[0].score).toMatchObject({ correct: 35, wrong: 8, blank: 5, total: 48 })
  })

  test('E10: a wrong M3.R4 answer leads to Missing letters (E3); the result stays the same', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await startPart(page, 'English')
    const r4 = en.groups.find((g) => g.id === 'M3.R4')!
    await seedAnswers(page, 'mock-test-3-english', spoil(en, keyAnswers(en), [r4.items[0].id]))
    await finishTest(page)
    await expect(page.locator('.score')).toHaveText('47/48')
    const practise = page.getByRole('button', { name: `Practise this skill: ${r4.title}` })
    await expect(page.getByRole('button', { name: /^Practise this skill/ })).toHaveCount(1)
    expect(links['M3.R4'][0]).toBe('E3')
    await practise.click()
    await expect(page.getByRole('dialog', { name: 'Missing letters' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'My results' }).first().click()
    await page.getByRole('button', { name: /^Mock Test 3 · English · Round 1/ }).click()
    await expect(page.locator('.score')).toHaveText('47/48')
  })

  test('E06: a listening track that will not load keeps the clock off; an error mid-track marks the round', async ({ page }) => {
    await start(page)
    await page.route('**/mock-tests/v1/m3/listen-1.mp3', (r) => r.abort())
    await openPanel(page)
    await row(page, 'English').getByRole('button', { name: /^Get ready/ }).click()
    await ready(page).getByRole('button', { name: '40 min' }).click()
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await expect(ready(page)).toContainText('The sound didn’t play. Check your speakers, then try again.', { timeout: 20_000 })
    await expect(ready(page).getByRole('button', { name: 'Start test' })).toBeDisabled()
    expect(await draftKeys(page)).toEqual([])
    await page.unroute('**/mock-tests/v1/m3/listen-1.mp3')
    await ready(page).getByRole('button', { name: 'Back' }).click()
    await expect(panel(page)).toBeVisible() // Get ready closed: back on the panel

    await startPart(page, 'English')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await page.route('**/*.mp3', (r) => r.abort())
    await page.evaluate(() => (window as unknown as { __audio: HTMLAudioElement }).__audio.dispatchEvent(new Event('error')))
    await expect(page.getByText('The recording didn’t play. Tap Try again.')).toBeVisible()
    expect((await draftOf(page, 'mock-test-3-english')).audio['M3.L1'].errors).toBe(1)
    await page.unroute('**/*.mp3')
    await finishTest(page)
    await expect(page.getByText('There was a sound problem. This is not a standard test result.')).toBeVisible()
    expect((await records(page))[0]).toMatchObject({ audioIssue: true, reason: 'finished' })
  })
})

test.describe('the 40-minute clock of a pack part (E05)', () => {
  test('a reload keeps the deadline; time up submits once and opens the result', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-21T09:00:00') })
    await start(page)
    await openPanel(page)
    await startPart(page, 'English', '40 min')
    await answer(page, en.groups[0], 0)
    const d = await draftOf(page, 'mock-test-3-english')
    await page.clock.fastForward('05:00')
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await openPanel(page)
    await expect(row(page, 'English')).toContainText('1/48 answered · 35 min left')
    await row(page, 'English').getByRole('button', { name: /^Continue/ }).click()
    expect((await draftOf(page, 'mock-test-3-english')).deadlineAt).toBe(d.deadlineAt)
    await page.clock.fastForward('36:00')
    await expect(page.getByRole('heading', { name: 'Time’s up!' })).toBeVisible()
    const list = await records(page)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ attemptId: d.attemptId, mode: 'timed', reason: 'time-up', submittedAt: d.deadlineAt })
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await expect(row(page, 'English').locator('.state')).toHaveText('Finished')
    expect(await records(page)).toHaveLength(1)
  })
})

test.describe('pack results (5.4, U19, E07)', () => {
  test('the latest English round and the Science round on their own days, never a total; Other tries filters My results', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-21T09:00:00') }) // Monday
    await start(page)
    await openPanel(page)
    await startPart(page, 'English')
    await finishTest(page)
    await page.clock.setSystemTime(new Date('2026-12-22T10:30:00')) // Tuesday: English again, one answer
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await startPart(page, 'English')
    await answer(page, en.groups[0], 0)
    await finishTest(page)
    await page.clock.setSystemTime(new Date('2026-12-23T16:05:00')) // Wednesday: Science
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await startPart(page, 'Science')
    await finishTest(page)
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await expect(panel(page)).toContainText('2 of 3 parts finished')
    await panel(page).getByRole('button', { name: 'See pack results' }).click()

    const card = page.locator('main .card')
    await expect(card.getByRole('heading', { name: 'Mock Test 3 · School Day · Results' })).toBeVisible()
    const parts = card.locator('.pack-part')
    await expect(parts).toHaveCount(3)
    await expect(parts.nth(0)).toContainText('English22 Dec 2026, 10:')
    await expect(parts.nth(0)).toContainText('Listening 1/10 · Reading & Writing 0/38')
    await expect(parts.nth(1)).toContainText('Science23 Dec 2026, 16:')
    await expect(parts.nth(1)).toContainText('Living things 0/9 · Sound 0/11 · Materials 0/10')
    await expect(parts.nth(2)).toHaveText('SpeakingNot started')
    await expect(card).toContainText('Each part is a separate try. Scores are not added up.')
    await expect(card).not.toContainText(/\/87|\/78|Total/)
    await expect(card.getByRole('button', { name: /^Open/ })).toHaveCount(2)

    await card.getByRole('button', { name: 'Open: English' }).click()
    await expect(page.locator('.score')).toHaveText('1/48')
    await expect(page.locator('main .kicker').first()).toContainText('Mock Test 3 · English · Round 2 · 22 Dec 2026')
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await expect(panel(page)).toBeVisible()
    await panel(page).getByRole('button', { name: 'See pack results' }).click()
    await page.getByRole('button', { name: 'Other tries: English' }).click()
    await expect(page.getByRole('heading', { name: 'My results' })).toBeVisible()
    // Design D5: only that part's tries, under its own chip; the pack chip shows all three parts.
    await expect(page.getByRole('button', { name: 'Mock Test 3 · English', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Mock Test 3', exact: true })).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.person.round')).toHaveText([/^Mock Test 3 · English · Round 2/, /^Mock Test 3 · English · Round 1/])
    await page.getByRole('button', { name: 'Mock Test 3', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Mock Test 3', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.person.round')).toHaveText([/^Mock Test 3 · Science · Round 1/, /^Mock Test 3 · English · Round 2/, /^Mock Test 3 · English · Round 1/])
    // My results opened another way has no part chip.
    await page.getByRole('button', { name: 'Little Explorer home' }).click()
    await openTests(page)
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Mock Test 3 · English', exact: true })).toHaveCount(0)
  })
})

test.describe('the Speaking part (6.1–6.2, U16, U18, E08)', () => {
  test.setTimeout(120_000)

  test('parent-rated cards with no example before a rating and no microphone; Continue opens card 5; results lead to PC3', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __gum: number }
      w.__gum = 0
      const md = navigator.mediaDevices
      if (md) md.getUserMedia = () => ((w.__gum += 1), Promise.reject(new Error('blocked in this test')))
    })
    await start(page)
    await openPanel(page)
    await row(page, 'Speaking').getByRole('button', { name: /^Start/ }).click()
    const kicker = page.locator('main .kicker').first()
    await expect(kicker).toHaveText('Mock Test 3 · Speaking · Card 1/9')
    await expect(page.getByRole('heading', { name: 'About me' })).toBeVisible()
    await expect(page.locator('.say .kicker')).toHaveText('With a grown-up')
    await expect(page.getByText('Rated by Parent')).toBeVisible()
    await expect(page.getByRole('group', { name: 'Who is rating?' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Show an example/ })).toHaveCount(0)
    await expect(page.locator('.model')).toHaveCount(0)
    await expect(page.getByText(oral.cards[0].example)).toHaveCount(0)
    await page.getByRole('button', { name: 'For grown-ups' }).click()
    await expect(page.getByText(`Listen for: ${oral.cards[0].criterion}`)).toBeVisible()
    await expect(page.getByText('No recording', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Skip/ })).toBeVisible()
    await expect(page.getByRole('group', { name: 'How did it go?' }).getByRole('button')).toHaveText(['On my own', 'With help', 'Needs practice', 'Not assessed'])

    const levels = ['On my own', 'With help', 'Needs practice', 'Not assessed']
    for (const [k, level] of levels.entries()) {
      await expect(kicker).toHaveText(`Mock Test 3 · Speaking · Card ${k + 1}/9`)
      await expect(page.getByRole('heading', { name: oral.headings[k] })).toBeVisible()
      await expect(page.locator('.model')).toHaveCount(0)
      await page.getByRole('button', { name: level, exact: true }).click()
    }
    await expect(kicker).toHaveText('Mock Test 3 · Speaking · Card 5/9')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(row(page, 'Speaking').locator('.state')).toHaveText('In progress')
    await expect(row(page, 'Speaking')).toContainText('4/9 done')
    await page.keyboard.press('Escape')
    // Learn's Continue banner is for practice rounds: the exam part never shows there (Today keeps its Continue, U21).
    await openLearn(page)
    await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
    await expect(page.locator('main')).not.toContainText('Mock Test 3 · Speaking')
    await goHome(page)
    await expect(page.locator('main')).toContainText('Mock Test 3 · Speaking')
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await openPanel(page)
    await row(page, 'Speaking').getByRole('button', { name: /^Continue/ }).click()
    await expect(kicker).toHaveText('Mock Test 3 · Speaking · Card 5/9')
    await expect(page.getByRole('heading', { name: oral.headings[4] })).toBeVisible()
    await page.getByRole('button', { name: 'Back', exact: true }).click()
    await expect(kicker).toHaveText('Mock Test 3 · Speaking · Card 4/9')
    await expect(page.getByRole('button', { name: 'Not assessed', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.model')).toContainText(oral.cards[3].example) // the example once rated
    const d = await draftOf(page, 'mock-test-3-oral')
    expect(d.practice.rater).toBe('parent')
    expect(Object.values(d.practice.log).map((l: any) => [l.level, l.rater])).toEqual([['own', 'parent'], ['help', 'parent'], ['practice', 'parent'], ['not-assessed', 'parent']])

    await page.getByRole('button', { name: 'Next' }).click()
    for (let k = 4; k < 8; k++) await page.getByRole('button', { name: /^Skip/ }).click()
    await expect(kicker).toHaveText('Mock Test 3 · Speaking · Card 9/9')
    await expect(page.getByRole('heading', { name: 'Materials' })).toBeVisible()
    await page.getByRole('button', { name: 'With help', exact: true }).click()
    await page.getByRole('button', { name: /^Finish speaking/ }).click()
    await expect(page.getByRole('heading', { name: 'You finished Speaking!' })).toBeVisible()
    await expect(kicker).toContainText('Mock Test 3 · Speaking · Round 1 ·')
    await expect(page.locator('.tally li')).toHaveText(['1 On my own', '2 With help', '1 Needs practice', '1 Not assessed', '4 Skipped'])
    await expect(page.locator('details .answer').filter({ hasText: 'Rated by Parent' })).toHaveCount(5)
    await expect(page.getByRole('button', { name: /^Practise this: card/ })).toHaveCount(8)
    await expect(page.getByRole('button', { name: 'Practise speaking' })).toHaveCount(0) // the Coach is off
    const [rec] = await records(page)
    expect(rec).toMatchObject({ testId: 'mock-test-3-oral', mode: 'untimed', contentVersion: 'm3-or-v1' })
    expect(rec.lessonId).toBeUndefined()
    expect(rec.score).toMatchObject({ correct: 0, total: 0 })
    expect(links['M3.O9']).toEqual(['PC3'])
    await page.getByRole('button', { name: 'Practise this: card 9' }).click()
    await expect(page.locator('main .kicker').first()).toHaveText('Materials · Card 1/5')
    expect(await page.evaluate(() => (window as unknown as { __gum: number }).__gum)).toBe(0)
  })
})

test.describe('the Speaking part with the Coach on (U18)', () => {
  test.setTimeout(120_000)
  // p6-coach-every-card D7 (owner 2026-12-21): the exam card may listen with the Coach, in memory only; a grown-up still rates.
  test('the exam card listens in memory only; "Practise speaking" on its result opens the Coach for practice only', async ({ page }) => {
    await stubCoach(page)
    await openCoach(page)
    await openTests(page)
    await openPanel(page)
    await row(page, 'Speaking').getByRole('button', { name: /^Start/ }).click()
    await expect(page.locator('.stage-coach').getByText('Card 1 of 9')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Tap to speak' })).toHaveCount(0) // O1 asks the real name: Speak together only
    for (let k = 0; k < 9; k++) {
      await expect(page.locator('.stage-coach').getByText(`Card ${k + 1} of 9`)).toBeVisible()
      if (k) await page.getByRole('button', { name: 'Speak together', exact: true }).click()
      await page.getByRole('button', { name: 'I have spoken', exact: true }).click()
      await page.getByRole('button', { name: 'Next →', exact: true }).click()
      await expect(page.locator('main .kicker').first()).toHaveText(`Mock Test 3 · Speaking · Card ${k + 1}/9`)
      await expect(page.getByText('Rated by Parent')).toBeVisible()
      await page.getByRole('button', { name: k % 2 ? 'With help' : 'On my own', exact: true }).click()
    }
    await page.getByRole('button', { name: /^Finish speaking/ }).click()
    await expect(page.getByRole('heading', { name: 'You finished Speaking!' })).toBeVisible()
    await expect(page.locator('.tally li')).toHaveText(['5 On my own', '4 With help', '0 Needs practice', '0 Not assessed', '0 Skipped'])
    expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0)
    const before = await page.evaluate(() => Object.keys(localStorage).filter((k) => /:speak(-text)?:/.test(k)))
    await page.getByRole('button', { name: 'Practise speaking' }).click()
    await expect(page.getByRole('heading', { name: 'Let’s talk, Mây!' })).toBeVisible()
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /:speak(-text)?:/.test(k)))).toEqual(before) // no rating of the part
    const [rec] = await records(page)
    expect(rec).toMatchObject({ testId: 'mock-test-3-oral', mode: 'untimed' })
  })
})

test.describe('players and tabs (6.4, E09)', () => {
  test('two players keep their own parts; a second tab makes the older page out of date', async ({ page, context }) => {
    await start(page, 'Mây')
    await openPanel(page)
    await startPart(page, 'English')
    await answer(page, en.groups[0], 0)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await row(page, 'Speaking').getByRole('button', { name: /^Start/ }).click()
    await page.getByRole('button', { name: 'On my own', exact: true }).click()
    await page.getByRole('button', { name: 'Mây' }).click()
    await page.getByRole('button', { name: 'Add a player' }).click()
    await newPlayer(page, 'Nắng')
    await openTests(page)
    await expect(packCard(page)).toContainText('0 of 3 parts finished')
    await openPanel(page)
    await expect(panel(page).locator('.state')).toHaveText(['Not started', 'Not started', 'Not started'])
    await row(page, 'Speaking').getByRole('button', { name: /^Start/ }).click()
    await expect(page.locator('main .kicker').first()).toHaveText('Mock Test 3 · Speaking · Card 1/9')
    await page.getByRole('button', { name: 'With help', exact: true }).click()
    await page.getByRole('button', { name: 'Nắng' }).click()
    await page.getByRole('button', { name: 'Switch player' }).click()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await openPanel(page)
    await expect(row(page, 'English')).toContainText('1/48 answered')
    await expect(row(page, 'Speaking')).toContainText('1/9 done')
    const keys = await draftKeys(page)
    expect(keys.filter((k) => k.endsWith(':draft:mock-test-3-oral'))).toHaveLength(2)
    expect(new Set(keys.map((k) => k.split(':')[2])).size).toBe(2)

    await row(page, 'Speaking').getByRole('button', { name: /^Continue/ }).click()
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('button', { name: 'Mây' }).click()
    await openTests(other)
    await other.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
    await other.getByRole('dialog', { name: 'Mock Test 3 · School Day' }).locator('.pack-part').filter({ hasText: /^Speaking · / }).getByRole('button', { name: /^Continue/ }).click()
    await other.getByRole('button', { name: 'Needs practice', exact: true }).click()
    await expect(page.getByText('This page is out of date. Reload to keep going.')).toBeVisible()
    await page.getByRole('button', { name: 'With help', exact: true }).click() // refused
    const may = await other.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId)
    const saved = await other.evaluate((p) => JSON.parse(localStorage.getItem(`hk1:v1:${p}:draft:mock-test-3-oral`)!).data, may)
    expect(Object.values(saved.practice.log).map((l: any) => l.level)).toEqual(['own', 'practice'])
  })
})

// mt37-packs-4-7 4.4 (design D3): a draft whose version this build no longer has is never opened, replaced or deleted.
test.describe('content versions (4.4, D3)', () => {
  test('a draft of a missing version: "This test was updated", the draft kept as it was, a backup file can carry it', async ({ page }) => {
    test.setTimeout(120_000)
    const M4 = 'Mock Test 4 · A Day on the Farm'
    const en4: Content = load('mock-test-4-english')
    await start(page)
    await openPanel(page, M4)
    await startPart(page, 'English', 'No timer', M4)
    await answer(page, en4.groups[0], 0)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    expect(await draftOf(page, 'mock-test-4-english')).toMatchObject({ contentVersion: 'm4-en-v1' })
    // As if a later build had dropped v1: the saved draft says a version this build does not serve.
    const before = await page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(':draft:mock-test-4-english'))!
      const env = JSON.parse(localStorage.getItem(k)!)
      localStorage.setItem(k, JSON.stringify({ ...env, data: { ...env.data, contentVersion: 'm4-en-v9' } }))
      return localStorage.getItem(k)
    })
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await expect(page.getByText('This test was updated. Your answers are kept.')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Today' })).not.toContainText('Mock Test 4') // never offered as a round to continue
    await openTests(page)
    await openPanel(page, M4)
    await expect(row(page, 'English', M4)).not.toContainText('answered')
    await row(page, 'English', M4).getByRole('button', { name: /^Get ready/ }).click()
    const updated = page.getByRole('dialog', { name: 'This test was updated.' })
    await expect(updated).toContainText('Your answers are kept.')
    await expect(ready(page)).toHaveCount(0) // no new round over the kept draft
    const download = page.waitForEvent('download')
    await updated.getByRole('button', { name: 'Save a backup file' }).click()
    const file = JSON.parse(readFileSync(await (await download).path(), 'utf8'))
    expect(Object.keys(file.profiles[0].records)).toContain('draft:mock-test-4-english')
    expect(file.profiles[0].records['draft:mock-test-4-english'].contentVersion).toBe('m4-en-v9')
    await updated.getByRole('button', { name: 'Close' }).click()
    const after = await page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((x) => x.endsWith(':draft:mock-test-4-english'))!))
    expect(after).toBe(before) // not opened, not upgraded, not replaced, not deleted
    // The panel is still there; another part of the same pack starts on its newest version.
    await expect(panel(page, M4)).toBeVisible()
    await startPart(page, 'Science', 'No timer', M4)
    expect(await draftOf(page, 'mock-test-4-science')).toMatchObject({ contentVersion: 'm4-sc-v1' })
  })
})

// mt37-packs-4-7 verify: the pack parts' chunk failed to load when the player came in (offline before "Save for offline use").
// Opening the pack later, once it loads, shows the part in progress and continues it: never a new round over the kept draft.
test.describe('the pack chunk loads late (verify)', () => {
  test('without the chunk: My results, a pack result and the Parent Hub open from the records alone', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await startPart(page, 'Science')
    await finishTest(page)
    await page.route(/packContent/, (r) => r.abort())
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await page.getByRole('button', { name: 'My results' }).click()
    await page.locator('.person.round').filter({ hasText: 'Mock Test 3 · Science' }).click()
    await expect(page.locator('.score')).toHaveText('0/30')
    await expect(page.getByRole('button', { name: /^Back to Mock Test 3/ })).toBeVisible()
    await page.getByRole('button', { name: 'For parents' }).click()
    const gate = page.getByRole('dialog', { name: 'A quick grown-up check' })
    const [, a, b] = (await gate.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
    await gate.getByRole('textbox').fill(String(Number(a) * Number(b)))
    await gate.getByRole('button', { name: 'Open Parent Hub' }).click()
    await expect(page.locator('main')).toContainText('Mock Test 3 · Science')
    for (const s of ['Results', 'Review plan', 'Practice progress']) {
      await page.getByRole('navigation').getByRole('button', { name: s }).click()
      await expect(page.locator('main h2').first()).toBeVisible()
    }
    await page.getByRole('navigation').getByRole('button', { name: 'Results' }).click()
    await page.locator('.person.round').filter({ hasText: 'Mock Test 3 · Science' }).click()
    await page.getByRole('button', { name: 'Back to Results' }).click()
    await expect(page.locator('.person.round').first()).toBeVisible()
    await expect(page.getByText('Something went wrong.')).toHaveCount(0)
  })
  test('a draft missed by a failed load is picked up when the panel opens; Continue keeps its round', async ({ page }) => {
    await start(page)
    await openPanel(page)
    await startPart(page, 'English')
    await answer(page, en.groups[0], 0)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    const d = await draftOf(page, 'mock-test-3-english')
    await page.route(/packContent/, (r) => r.abort())
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
    await page.unroute(/packContent/)
    await openTests(page)
    await openPanel(page)
    await expect(row(page, 'English')).toContainText('1/48 answered')
    await row(page, 'English').getByRole('button', { name: /^Continue/ }).click()
    await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
    expect((await draftOf(page, 'mock-test-3-english')).attemptId).toBe(d.attemptId)
    expect(Object.keys((await draftOf(page, 'mock-test-3-english')).answers)).toEqual(Object.keys(d.answers))
  })
})
