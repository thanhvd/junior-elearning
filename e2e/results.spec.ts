import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openDiscovery, openTests } from './helpers.ts'

const content = JSON.parse(readFileSync('src/content/discovery-garden.json', 'utf8'))
const group = (id: string) => content.groups.find((g: { id: string }) => g.id === id)
type Answers = Record<string, unknown>

const allRight: Answers = {
  match: group('match').key,
  colour: group('colour').key,
  spell: ['tile-g', 'tile-o', 'tile-a', 'tile-t'],
  label: group('label').key,
}
const swapped: Answers = { label: { 'box-1': 'flower', 'box-2': 'stem', 'box-3': 'leaf', 'box-4': 'roots' } }

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
async function start(page: Page) {
  await page.goto('/')
  await newPlayer(page)
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
}
/** Starts a round, puts these answers in its saved draft, reloads and opens the garden. */
async function seeded(page: Page, answers: Answers, name = 'Mây') {
  await page.goto('/')
  await newPlayer(page, name)
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.evaluate((answers) => {
    const k = Object.keys(localStorage).find((x) => x.includes(':draft:'))!
    const env = JSON.parse(localStorage.getItem(k)!)
    localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, answers } }))
  }, answers)
  await page.reload()
  await page.getByRole('button', { name }).click()
  await openDiscovery(page)
}
const stored = (page: Page, part: string) =>
  page.evaluate((part) => {
    const keys = Object.keys(localStorage).filter((x) => x.includes(part))
    return keys.map((k) => JSON.parse(localStorage.getItem(k)!).data)
  }, part)
const spot = (page: Page, id: string) => page.locator(`[data-spot="${id}"]`)
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
async function review(page: Page) {
  await page.getByRole('button', { name: 'Review my answers' }).click()
  await expect(dialog(page)).toBeVisible()
}
async function finish(page: Page) {
  await review(page)
  await dialog(page).getByRole('button', { name: 'Finish test' }).click()
  await dialog(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText(/^Round \d+ ·/)).toBeVisible()
}
async function openGame(page: Page, title: string) {
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await page.getByRole('button', { name: new RegExp(title) }).click()
}

/** The review script from PHASE-1 §1, by taps: one question per listening game, goat, four labels. */
async function reviewScript(page: Page) {
  await start(page)
  await page.getByRole('button', { name: 'Anna', exact: true }).click()
  await spot(page, 'board-girl').click()
  await openGame(page, 'Listen and Colour')
  await page.getByRole('button', { name: 'Blue', exact: true }).click()
  await spot(page, 'between').click()
  await openGame(page, 'Spell the Word')
  for (const l of 'goat') await page.getByRole('group', { name: 'Letters' }).getByRole('button', { name: l, exact: true }).click()
  await openGame(page, 'Label the Plant')
  for (const [box, word] of Object.entries(group('label').key) as [string, string][]) {
    await page.getByRole('button', { name: word, exact: true }).click()
    await spot(page, box).click()
  }
  await page.getByRole('button', { name: 'Home', exact: true }).click()
}

test.describe('Check your answers', () => {
  test('lists each game, counts what is skipped, and goes back to a game', async ({ page }) => {
    await reviewScript(page)
    await expect(page.getByText('7/15', { exact: true })).toBeVisible()
    await expect(page.locator('.banner', { hasText: 'My progress' }).getByRole('button', { name: 'Continue' })).toBeVisible()
    await review(page)
    for (const [title, n] of [['Listen and Match', '1/5'], ['Listen and Colour', '1/5'], ['Spell the Word', '1/1'], ['Label the Plant', '4/4']])
      await expect(dialog(page).getByRole('button', { name: new RegExp(title) })).toContainText(n)
    await expect(dialog(page).locator('.person')).toHaveText([/^1\. Listen and Match/, /^2\. Listen and Colour/, /^3\. Spell the Word/, /^4\. Label the Plant/])
    await expect(dialog(page)).toContainText('8 left. Tap a task to go back.')
    await expect(dialog(page).getByText(/correct|wrong|well done|answer ·/i)).toHaveCount(0)
    expect(await stored(page, ':attempt:')).toEqual([])

    await dialog(page).getByRole('button', { name: /Listen and Match/ }).click()
    await expect(page.getByRole('button', { name: 'Question 2' })).toHaveAttribute('aria-current', 'step')
    expect(await stored(page, ':attempt:')).toEqual([])
  })

  test('with all 15 done, the main button reviews, and nothing is sent until Finish', async ({ page }) => {
    await seeded(page, allRight)
    await expect(page.getByText('15/15', { exact: true })).toBeVisible()
    await review(page)
    await expect(dialog(page)).toContainText('All done! Ready to finish?')
    await dialog(page).getByRole('button', { name: 'Back' }).click()
    await expect(dialog(page)).toHaveCount(0)
    expect(await stored(page, ':attempt:')).toEqual([])
    expect((await stored(page, ':draft:'))[0].status).toBe('in-progress')
  })

  test('changing an answer after a review counts the final answer only (P12)', async ({ page }) => {
    await seeded(page, swapped)
    await review(page)
    await dialog(page).getByRole('button', { name: /Label the Plant/ }).click()
    await page.getByRole('button', { name: 'leaf', exact: true }).click()
    await spot(page, 'box-2').click()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await finish(page)
    const [record] = await stored(page, ':attempt:')
    expect(record.answers.label['box-2']).toBe('leaf')
  })
})

test.describe('Results', () => {
  test('the review script scores 7/15, and Try again starts a linked round (P13, P14)', async ({ page }) => {
    await reviewScript(page)
    await finish(page)
    await expect(page.getByRole('heading', { name: 'Let’s check your answers!' })).toBeVisible()
    await expect(page.locator('.score')).toHaveText('7/15')
    await expect(page.getByText('English 3/11 · Science 4/4')).toBeVisible()
    await expect(page.getByText('0 to practise · 8 skipped')).toBeVisible()
    await expect(page.getByText(/^Round 1 · \d{2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}$/)).toBeVisible()

    await page.locator('summary', { hasText: 'Listen and Match' }).click()
    await expect(page.locator('details[open] .answer', { hasText: 'Question 1 · Anna · Girl writing on the board' })).toContainText('Well done!')
    await expect(page.locator('details[open] .answer', { hasText: 'Question 2 · Skipped' })).toContainText('Answer · Lucy · Teacher')

    const [before] = await stored(page, ':attempt:')
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('heading', { name: 'Listen and Match' })).toBeVisible()
    const [draft] = await stored(page, ':draft:')
    expect(draft).toMatchObject({ status: 'in-progress', parentAttemptId: before.attemptId, answers: {} })
    expect(draft.attemptId).not.toBe(before.attemptId)
    expect(await stored(page, ':attempt:')).toEqual([before])
  })

  test('15/15 gets the all-right heading', async ({ page }) => {
    await seeded(page, allRight)
    await finish(page)
    await expect(page.getByRole('heading', { name: 'Great job! You got them all right!' })).toBeVisible()
    await expect(page.getByText('English 11/11 · Science 4/4')).toBeVisible()
  })

  test('shows which plant boxes to fix (P11)', async ({ page }) => {
    await seeded(page, swapped)
    await finish(page)
    await expect(page.getByText('English 0/11 · Science 2/4')).toBeVisible()
    await expect(page.getByText('2 to practise · 11 skipped')).toBeVisible()
    await page.locator('summary', { hasText: 'Label the Plant' }).click()
    await expect(page.locator('details[open] .answer', { hasText: 'Box 2 · stem' })).toContainText('Answer · leaf')
    await expect(page.locator('details[open] .answer', { hasText: 'Box 3 · leaf' })).toContainText('Answer · stem')
    await expect(page.locator('details[open] .answer', { hasText: 'Box 1 · flower' })).toContainText('Well done!')
    await expect(page.locator('details[open] .answer', { hasText: 'Box 4 · roots' })).toContainText('Well done!')
  })
})

test.describe('My results', () => {
  test('lists rounds newest first, per player, and offers Continue while a round is open', async ({ page }) => {
    await seeded(page, swapped)
    await finish(page)
    await page.getByRole('button', { name: 'Try again' }).click()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await finish(page) // round 2: nothing answered
    await expect(page.locator('.score')).toHaveText('0/15')

    await page.getByRole('button', { name: 'My results' }).click()
    const rows = page.locator('.round')
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText('Round 2')
    await expect(rows.nth(0)).toContainText('0/15')
    await expect(rows.nth(1)).toContainText('Round 1')
    await expect(rows.nth(1)).toContainText('2/15')

    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await openDiscovery(page)
    await page.getByRole('button', { name: 'Start', exact: true }).click() // a round in progress
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await page.getByRole('button', { name: 'My results' }).click()
    await rows.nth(1).click()
    await expect(page.locator('.score')).toHaveText('2/15')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('heading', { name: 'Listen and Match' })).toBeVisible()

    // another player sees none of this (P03)
    await page.locator('header .profile').click()
    await page.getByRole('button', { name: 'Add a player' }).click()
    await newPlayer(page, 'Nắng')
    await openDiscovery(page)
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.getByText('No scores yet. Finish a round to see your score here.')).toBeVisible()
    await expect(rows).toHaveCount(0)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Hello, Nắng!' })).toBeVisible()
  })
})

test.describe('saving a round', () => {
  test('a double tap on Finish makes one round, and a reload keeps it (P14)', async ({ page }) => {
    await seeded(page, swapped)
    await review(page)
    await dialog(page).getByRole('button', { name: 'Finish test' }).click()
    await dialog(page).getByRole('button', { name: 'Finish', exact: true }).dblclick()
    await expect(page.locator('.score')).toHaveText('2/15')
    expect(await stored(page, ':attempt:')).toHaveLength(1)
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openDiscovery(page)
    await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
    await expect(page.getByText('0/15', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toHaveCount(1)
  })

  test('a second tab cannot submit the same round again (P16)', async ({ page, context }) => {
    await seeded(page, swapped)
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('button', { name: 'Mây' }).click()
    await openDiscovery(other)
    await review(other)

    await finish(page)
    const before = await stored(page, ':attempt:')
    await expect(other.getByText('This page is out of date. Reload to keep going.')).toBeAttached()
    await dialog(other).getByRole('button', { name: 'Finish test' }).click()
    await dialog(other).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(other.getByText('This page is out of date. Reload to keep going.')).toBeVisible()
    await expect(other.locator('.score')).toHaveCount(0)
    expect(await stored(page, ':attempt:')).toEqual(before)
  })

  test('when the device refuses to save, the score shows with a warning and can be saved again (P15)', async ({ page }) => {
    await seeded(page, swapped)
    await page.evaluate(() => {
      const w = window as unknown as { __block: boolean }
      w.__block = true
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function (k: string, v: string) {
        if (w.__block) throw new DOMException('full', 'QuotaExceededError')
        return set.call(this, k, v)
      }
    })
    await finish(page)
    await expect(page.locator('.score')).toHaveText('2/15')
    await expect(page.getByText('Your score is not saved on this device yet.')).toBeVisible()
    expect(await stored(page, ':attempt:')).toEqual([])
    expect((await stored(page, ':draft:'))[0].status).toBe('in-progress')
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toHaveCount(1)
    await page.locator('.round').click()

    await page.getByRole('button', { name: 'Save again' }).click()
    await expect(page.getByText('Your score is not saved on this device yet.')).toBeVisible()
    await page.evaluate(() => ((window as unknown as { __block: boolean }).__block = false))
    await page.getByRole('button', { name: 'Save again' }).click()
    await expect(page.getByText('Your score is not saved on this device yet.')).toHaveCount(0)
    expect(await stored(page, ':attempt:')).toHaveLength(1)
    expect((await stored(page, ':draft:'))[0].status).toBe('submitted')
  })

  test('an old round shows what was saved, even after the questions change (P17)', async ({ page }) => {
    await seeded(page, allRight)
    await finish(page)
    await page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.includes(':attempt:'))!
      const env = JSON.parse(localStorage.getItem(k)!)
      const r = env.data
      r.contentVersion = '2026-01-01.1'
      r.score.correct = 14
      r.groups[3].rows[0] = { label: 'Box 1', given: 'petal', answer: 'flower', status: 'wrong' }
      localStorage.setItem(k, JSON.stringify({ ...env, data: r }))
    })
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openDiscovery(page)
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toContainText('14/15')
    await page.locator('.round').click()
    await expect(page.locator('.score')).toHaveText('14/15')
    await page.locator('summary', { hasText: 'Label the Plant' }).click()
    await expect(page.locator('details[open] .answer', { hasText: 'Box 1 · petal' })).toContainText('Answer · flower')
  })
})

for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1366, 768]]) {
  test(`layout ${width}x${height}: check, results and history fit, buttons at least 48px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    const shot = async (name: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button, summary')].filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width > 0 && (r.width < 47.99 || r.height < 47.99) // 47.99: WebKit lays a 48px box out as 47.99998
        }).length,
      )
      expect(small).toBe(0)
      await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true })
    }
    await seeded(page, swapped, 'Minh Nguyệt')
    await expect(page.getByRole('heading', { name: 'Hi, Minh Nguyệt!' })).toBeVisible()
    expect((await page.getByRole('button', { name: 'My results' }).boundingBox())!.height).toBeLessThan(60) // one line
    await shot('garden')
    await review(page)
    await expect(dialog(page).getByRole('button', { name: 'Finish test' })).toBeInViewport()
    await shot('check')
    await dialog(page).getByRole('button', { name: 'Finish test' }).click()
    await expect(dialog(page).getByRole('button', { name: 'Finish', exact: true })).toBeInViewport()
    await shot('confirm')
    await dialog(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await page.locator('summary', { hasText: 'Label the Plant' }).click()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
    await shot('results')
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toHaveCount(1)
    await shot('history')
  })
}

// Phase 2: practice-test results and history. Answers are put in the saved draft from the content keys,
// one letter per item: R right, W wrong, anything else blank.
const load = (f: string) => JSON.parse(readFileSync(`src/content/${f}.json`, 'utf8'))
const tests = { 'Mock Test 1': load('mock-test-1'), 'Mock Test 2': load('mock-test-2'), 'Science Mini Test': load('science-mini-test') }
type Title = keyof typeof tests
type Plan = Record<string, string>

/** Tile ids in the order that makes the key. */
function tileIds(it: any, join: string): string[] {
  const left = [...it.tiles]
  const take = (text: string) => left.splice(left.findIndex((t) => t.text === text), 1)[0].id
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
function answersFor(c: any, plan: Plan): Answers {
  const out: Answers = {}
  for (const g of c.groups) {
    const a: Record<string, unknown> = {}
    g.items.forEach((it: any, i: number) => {
      const s = plan[g.id]?.[i]
      if (s !== 'R' && s !== 'W') return
      const right = s === 'R'
      if (g.type === 'match') a[it.ref] = right ? g.key[it.ref] : g.people.find((p: any) => p.id !== g.key[it.ref]).id
      else if (g.type === 'colour') a[it.ref] = right ? g.key[it.ref] : g.colours.find((x: string) => x !== g.key[it.ref])
      else if (g.type === 'label') a[it.ref] = right ? g.key[it.ref] : g.labels.find((l: any) => l.id !== g.key[it.ref]).id
      else if (g.type === 'choice') a[it.id] = right ? it.key : (it.options ?? g.options).find((o: string) => o !== it.key)
      else if (g.type === 'write') a[it.id] = right ? (it.mask ? [...it.key].filter((_: string, j: number) => it.mask[j] === '_').join('') : it.key) : 'qq'
      else a[it.id] = right ? tileIds(it, g.join) : tileIds(it, g.join).reverse() // no key here reads the same backwards
    })
    if (Object.keys(a).length) out[g.id] = a
  }
  return out
}
const all = (n: number) => 'R'.repeat(n)
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
const kicker = (page: Page) => page.locator('main .kicker').first()
async function startTest(page: Page, title: string, mode: 'No timer' | '40 min' = 'No timer') {
  await card(page, title).click()
  if (mode === '40 min') await ready(page).getByRole('button', { name: '40 min' }).click()
  const sound = ready(page).getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
}
async function finishTest(page: Page) {
  await page.getByRole('button', { name: 'All tasks' }).click()
  await dialog(page).getByRole('button', { name: 'Finish test' }).click()
  await dialog(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}
/** A new round of this test with these answers, then Finish. The player must be on the garden. */
async function submitWith(page: Page, title: Title, plan: Plan, name = 'Mây') {
  await startTest(page, title)
  const id = tests[title].testId
  await page.evaluate(
    ([id, answers]) => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))!
      const env = JSON.parse(localStorage.getItem(k)!)
      localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, answers } }))
    },
    [id, answersFor(tests[title], plan)] as const,
  )
  await page.reload()
  await page.getByRole('button', { name }).click()
  await openTests(page)
  await card(page, title).click()
  await finishTest(page)
}
/** Changes the newest saved record, then reloads and opens it from My results. */
async function editRecord(page: Page, edit: string) {
  await page.evaluate((edit) => {
    const keys = Object.keys(localStorage).filter((x) => x.includes(':attempt:'))
    const envs = keys.map((k) => [k, JSON.parse(localStorage.getItem(k)!)] as const).sort((a, b) => b[1].data.submittedAt - a[1].data.submittedAt)
    const [k, env] = envs[0]
    new Function('r', edit)(env.data)
    localStorage.setItem(k, JSON.stringify(env))
  }, edit)
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await openTests(page)
  await page.getByRole('button', { name: 'My results' }).click()
  await page.locator('.round').first().click()
}
const open = (page: Page, n: number) => page.locator('summary', { hasText: new RegExp(`^${n}\\. `) }).click()
const row = (page: Page, text: string) => page.locator('details[open] .answer', { hasText: text })

test.describe('Practice test results', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await newPlayer(page)
    await openTests(page)
  })

  test('§5.2 Mock Test 1: 39/48 with a practice score per part; T23 an old record reads back as saved', async ({ page }) => {
    const plan = { 'M1.L1': all(5), 'M1.L2': 'RRR', 'M1.R1': all(8), 'M1.R2': all(5), 'M1.R3': all(5), 'M1.R4': all(5), 'M1.R5': all(5), 'M1.R6': 'RRR' }
    await submitWith(page, 'Mock Test 1', plan)
    await expect(kicker(page)).toHaveText(/^Mock Test 1 · Round 1 · \d{2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}$/)
    await expect(page.getByRole('heading', { name: 'Let’s check your answers!' })).toBeVisible()
    await expect(page.locator('.score')).toHaveText('39/48')
    await expect(page.getByText('Listening 8/10 · 8.0/10')).toBeVisible()
    await expect(page.getByText('Reading & Writing 31/38 · 8.2/10')).toBeVisible()
    await expect(page.getByText('Practice scores only.')).toBeVisible()
    await expect(page.getByText('0 to practise · 9 skipped')).toBeVisible()
    await expect(page.getByText(/^No timer · Took \d+ min$/)).toBeVisible()
    await expect(page.getByText('Not assessed')).toHaveCount(0)
    await expect(page.locator('summary')).toHaveText([/^1\. /, /^2\. /, /^3\. /, /^4\. /, /^5\. /, /^6\. /, /^7\. /, /^8\. /, /^9\. /])
    await open(page, 3)
    const pic = page.locator('details[open] .answer img').first()
    await expect(pic).toBeVisible()
    await expect(pic).toHaveAttribute('alt', 'Picture for question 1')

    // T23: a newer content version must not change what this round shows, and a missing picture leaves the text
    await editRecord(
      page,
      `r.contentVersion = '2026-01-01.1'; r.score.correct = 38; const g = r.groups[2]; g.rows[0] = { ...g.rows[0], label: '1. Old words', image: '/content/gone.jpg' }`,
    )
    await expect(page.locator('.score')).toHaveText('38/48')
    await open(page, 3)
    await expect(row(page, '1. Old words')).toContainText('Well done!')
    await expect(row(page, '1. Old words').locator('img')).toBeHidden()
  })

  test('§5.2 Mock Test 2: 41/43, Speaking not assessed, and a sound problem is noted without changing the score', async ({ page }) => {
    const plan = { 'M2.L1': all(5), 'M2.L2': 'RRRR', 'M2.R1': all(8), 'M2.R2': all(5), 'M2.R3': all(5), 'M2.R4': all(5), 'M2.R5': all(5), 'M2.R6': 'RRRR' }
    await submitWith(page, 'Mock Test 2', plan)
    await expect(page.locator('.score')).toHaveText('41/43')
    await expect(page.getByText('Listening 9/10 · 9.0/10')).toBeVisible()
    await expect(page.getByText('Reading & Writing 32/33 · 9.7/10')).toBeVisible()
    await expect(page.getByText('Speaking · Not assessed')).toBeVisible()
    await expect(page.getByText('Speaking 0')).toHaveCount(0)
    await expect(page.getByText('There was a sound problem.', { exact: false })).toHaveCount(0)

    await editRecord(page, 'r.audioIssue = true')
    await expect(page.getByText('There was a sound problem. This is not a standard test result.')).toBeVisible()
    await expect(page.locator('.score')).toHaveText('41/43')
  })

  test('§5.2 Science: 24/30 in three parts, no score out of 10', async ({ page }) => {
    await submitWith(page, 'Science Mini Test', { 'S.A1': all(3), 'S.A2': all(2), 'S.A3': 'RRR', 'S.B1': all(7), 'S.B2': 'RR', 'S.C1': all(4), 'S.C2': 'RRR' })
    await expect(page.locator('.score')).toHaveText('24/30')
    for (const t of ['Living things 8/9', 'Sound 9/11', 'Materials 7/10']) await expect(page.getByText(t, { exact: true })).toBeVisible()
    await expect(page.getByText('0 to practise · 6 skipped')).toBeVisible()
    await expect(page.locator('main')).not.toContainText(/\d\.\d\/10/)
    await expect(page.getByText('Practice scores only.')).toHaveCount(0)
  })

  test('T19: ✗ at M2.R3.03 and ✓ at M2.R3.05 are both right with their pictures, and both wrong the other way', async ({ page }) => {
    await submitWith(page, 'Mock Test 2', { 'M2.R3': '..R.R' })
    await open(page, 5)
    for (const [n, text] of [[3, '3. I’m making glasses for my puppet. · ✗'], [5, '5. ']] as const) {
      const r = n === 3 ? row(page, text) : page.locator('details[open] .answer').nth(4)
      await expect(r).toContainText('Well done!')
      await expect(r.locator('img')).toHaveAttribute('alt', `Picture for question ${n}`)
      await expect(r.locator('img')).toBeVisible()
    }
    await expect(page.getByText(/check with a grown-up|check together/i)).toHaveCount(0)
    await expect(page.getByText('Speaking · Not assessed')).toBeVisible()
    await expect(page.locator('.score')).toHaveText('2/43')

    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await submitWith(page, 'Mock Test 2', { 'M2.R3': '..W.W' })
    await expect(kicker(page)).toContainText('Mock Test 2 · Round 2')
    await open(page, 5)
    await expect(row(page, '3. I’m making glasses for my puppet. · ✓')).toContainText('Answer · ✗')
    await expect(page.locator('details[open] .answer').nth(4)).toContainText('Answer · ✓')
    await expect(page.getByText('2 to practise · 41 skipped')).toBeVisible()
  })

  test('T24: right, wrong and skipped always add up to 48', async ({ page }) => {
    const cases: [Plan, string, string][] = [
      [Object.fromEntries(tests['Mock Test 1'].groups.map((g: any) => [g.id, all(g.items.length)])), '48/48', '0 to practise · 0 skipped'],
      [{}, '0/48', '0 to practise · 48 skipped'],
      [Object.fromEntries(tests['Mock Test 1'].groups.map((g: any) => [g.id, 'W'.repeat(g.items.length)])), '0/48', '48 to practise · 0 skipped'],
      [{ 'M1.L1': all(5), 'M1.L2': all(5), 'M1.R1': all(8), 'M1.R3': 'RRWWW', 'M1.R4': 'WWWWW', 'M1.R6': 'WW' }, '20/48', '10 to practise · 18 skipped'],
    ]
    for (const [plan, score, rest] of cases) {
      await submitWith(page, 'Mock Test 1', plan)
      await expect(page.locator('.score')).toHaveText(score)
      await expect(page.getByText(rest)).toBeVisible()
      await page.getByRole('button', { name: 'Home', exact: true }).click()
    }
    await expect(page.getByText('Listening 10/10 · 10.0/10')).toHaveCount(0) // on the garden now
    const records = await stored(page, ':attempt:')
    for (const r of records) {
      expect(r.score.correct + r.score.wrong + r.score.blank).toBe(48)
      expect(r.score.sections).toMatchObject({ Listening: { total: 10 }, 'Reading & Writing': { total: 38 } })
    }
    const last = records.find((r: any) => r.score.correct === 20)
    expect(last.score.sections.Listening.correct).toBe(10)
  })
})

test.describe('My results across tests', () => {
  test('DG, then Mock Test 1 40 min time-up, then No timer: rounds per test, newest first (D3)', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-19T09:00:00') })
    await start(page) // Discovery Garden, Mây
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await finish(page)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await openTests(page)

    await startTest(page, 'Mock Test 1', '40 min')
    await page.clock.fastForward('41:00')
    await expect(page.getByRole('heading', { name: 'Time’s up!' })).toBeVisible()
    await expect(kicker(page)).toContainText('Mock Test 1 · Round 1')
    await expect(page.getByText('40 min · Took 40 min')).toBeVisible()
    await page.getByRole('button', { name: 'Home', exact: true }).click()

    await startTest(page, 'Mock Test 1')
    await finishTest(page)
    await expect(page.getByText(/^No timer · Took \d+ min$/)).toBeVisible()
    await page.getByRole('button', { name: 'My results' }).click()
    const rows = page.locator('.round')
    await expect(rows).toHaveCount(3)
    await expect(rows.nth(0)).toContainText('Mock Test 1 · Round 2')
    await expect(rows.nth(0)).toContainText('No timer')
    await expect(rows.nth(0)).not.toContainText('Time’s up')
    await expect(rows.nth(1)).toContainText('Mock Test 1 · Round 1')
    await expect(rows.nth(1)).toContainText('40 min · Time’s up')
    await expect(rows.nth(1)).toContainText('0/48')
    await expect(rows.nth(2)).toContainText('Discovery Garden · Round 1')
    await expect(rows.nth(2)).not.toContainText('timer')
    await rows.nth(1).click()
    await expect(page.getByRole('heading', { name: 'Time’s up!' })).toBeVisible()
    await expect(kicker(page)).toContainText('Mock Test 1 · Round 1')

    // another player sees none of it (P03)
    await page.locator('header .profile').click()
    await page.getByRole('button', { name: 'Add a player' }).click()
    await newPlayer(page, 'Nắng')
    await openDiscovery(page)
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.getByText('No scores yet. Finish a round to see your score here.')).toBeVisible()
    await expect(rows).toHaveCount(0)
  })

  test('a Phase 1 record (subjects, no title, no mode) still shows as before', async ({ page }) => {
    await seeded(page, swapped)
    await finish(page)
    await page.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.includes(':attempt:'))!
      const env = JSON.parse(localStorage.getItem(k)!)
      const r = env.data
      for (const f of ['title', 'mode', 'reason', 'deadlineAt', 'notAssessed']) delete r[f]
      r.score.subjects = { english: r.score.sections.English, science: r.score.sections.Science }
      delete r.score.sections
      for (const g of r.groups) delete g.section
      localStorage.setItem(k, JSON.stringify(env))
    })
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openDiscovery(page)
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toContainText('Discovery Garden · Round 1')
    await page.locator('.round').click()
    await expect(page.getByText('English 0/11 · Science 2/4')).toBeVisible()
    await expect(kicker(page)).toHaveText(/^Round 1 · /)
    await expect(page.getByText(/No timer|Took/)).toHaveCount(0)
  })
})

test.describe('My results with a mock test pack (mt37-pack3 5.6, U20)', () => {
  test('a Mock Test 1 round and two parts of Mock Test 3: the Mock Test 3 filter shows only those two, one row per part', async ({ page }) => {
    await page.goto('/')
    await newPlayer(page)
    await openTests(page)
    await startTest(page, 'Mock Test 1')
    await finishTest(page)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    const panel = page.getByRole('dialog', { name: 'Mock Test 3 · School Day' })
    await page.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
    await panel.getByRole('button', { name: 'Get ready: Science' }).click()
    await ready(page).getByRole('button', { name: 'Start test' }).click()
    await finishTest(page)
    await page.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
    await panel.getByRole('button', { name: 'Start: Speaking' }).click()
    await page.getByRole('button', { name: 'Needs practice', exact: true }).click()
    await page.getByRole('button', { name: 'Finish speaking' }).click()
    await page.getByRole('dialog', { name: 'Finish speaking?' }).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'You finished Speaking!' })).toBeVisible()
    await page.getByRole('button', { name: 'My results' }).click()
    const rows = page.locator('.round')
    await expect(rows).toHaveCount(3)
    await page.getByRole('button', { name: 'Mock Test 3', exact: true }).click()
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText('Mock Test 3 · Speaking · Round 1')
    await expect(rows.nth(0)).toContainText('1 needs practice · 8 skipped')
    await expect(rows.nth(0).locator('b')).toHaveCount(0) // levels, never a score
    await expect(rows.nth(1)).toContainText('Mock Test 3 · Science · Round 1')
    await expect(rows.nth(1)).toContainText('0/30')
    await page.getByRole('button', { name: 'Tests', exact: true }).click()
    await expect(rows).toHaveCount(3)
    await page.getByRole('button', { name: 'Speaking', exact: true }).click()
    await expect(rows).toHaveCount(0)
    await page.getByRole('button', { name: 'Mock Test 3', exact: true }).click()
    await rows.nth(0).click()
    await expect(page.getByRole('heading', { name: 'You finished Speaking!' })).toBeVisible()
  })
})
