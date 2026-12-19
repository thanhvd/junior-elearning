import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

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
  await page.getByRole('button', { name: 'Start' }).click()
}
/** Starts a round, puts these answers in its saved draft, reloads and opens the garden. */
async function seeded(page: Page, answers: Answers, name = 'Mây') {
  await page.goto('/')
  await newPlayer(page, name)
  await page.getByRole('button', { name: 'Start' }).click()
  await page.evaluate((answers) => {
    const k = Object.keys(localStorage).find((x) => x.includes(':draft:'))!
    const env = JSON.parse(localStorage.getItem(k)!)
    localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, answers } }))
  }, answers)
  await page.reload()
  await page.getByRole('button', { name }).click()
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
  await page.getByRole('button', { name: 'Home' }).click()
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
  await page.getByRole('button', { name: 'Home' }).click()
}

test.describe('Check your answers', () => {
  test('lists each game, counts what is skipped, and goes back to a game', async ({ page }) => {
    await reviewScript(page)
    await expect(page.getByText('7/15')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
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
    await expect(page.getByText('15/15')).toBeVisible()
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
    await page.getByRole('button', { name: 'Home' }).click()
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
    await page.getByRole('button', { name: 'Home' }).click()
    await finish(page) // round 2: nothing answered
    await expect(page.locator('.score')).toHaveText('0/15')

    await page.getByRole('button', { name: 'My results' }).click()
    const rows = page.locator('.round')
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText('Round 2')
    await expect(rows.nth(0)).toContainText('0/15')
    await expect(rows.nth(1)).toContainText('Round 1')
    await expect(rows.nth(1)).toContainText('2/15')

    await page.getByRole('button', { name: 'Home' }).click()
    await page.getByRole('button', { name: 'Start' }).click() // a round in progress
    await page.getByRole('button', { name: 'Home' }).click()
    await page.getByRole('button', { name: 'My results' }).click()
    await rows.nth(1).click()
    await expect(page.locator('.score')).toHaveText('2/15')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('heading', { name: 'Listen and Match' })).toBeVisible()

    // another player sees none of this (P03)
    await page.locator('header .profile').click()
    await page.getByRole('button', { name: 'Add a player' }).click()
    await newPlayer(page, 'Nắng')
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.getByText('No scores yet. Finish a round to see your score here.')).toBeVisible()
    await expect(rows).toHaveCount(0)
    await page.getByRole('button', { name: 'Home' }).click()
    await expect(page.getByRole('heading', { name: 'Hi, Nắng!' })).toBeVisible()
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
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible()
    await expect(page.getByText('0/15')).toBeVisible()
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toHaveCount(1)
  })

  test('a second tab cannot submit the same round again (P16)', async ({ page, context }) => {
    await seeded(page, swapped)
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('button', { name: 'Mây' }).click()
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
          return r.width > 0 && (r.width < 48 || r.height < 48)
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
