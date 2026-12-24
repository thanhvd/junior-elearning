// p5-visual-shell: the header, Home (Today, My garden, three activities), the area screens and where "Home" goes.
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { goHome, newPlayer, openDiscovery, openLearn, openQuest, openTests } from './helpers.ts'

const sci = JSON.parse(readFileSync('src/content/science-mini-test.json', 'utf8'))
const label = sci.groups.find((g: any) => g.id === 'S.A3')
const word = (ref: string) => label.labels.find((l: any) => l.id === label.key[ref]).word

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const logo = (page: Page) => page.getByRole('button', { name: 'Little Explorer home' })
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const gardenCard = (page: Page) => page.getByRole('region', { name: 'My garden', exact: true })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const draftKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':draft:')))

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('1.1: the logo goes Home once a player is in; "For parents" in the header opens the check on the map; the Hub goes back Home', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Hello, explorer!' })).toBeVisible()
  await expect(logo(page)).toHaveCount(0) // the welcome screen has no home button
  await newPlayer(page)
  await openTests(page)
  await expect(page.getByRole('heading', { name: 'Pick a test, Mây!' })).toBeVisible()
  await logo(page).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Today', exact: true }).getByRole('button', { name: 'For parents' })).toHaveCount(0)

  await openQuest(page)
  await button(page, 'For parents').click()
  await expect(gate(page)).toBeVisible()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(page.locator('.panel .who')).toHaveText('Mây')
  await button(page, 'Child home').click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
})

test('2.2: a new player is ready to grow with three 0s; a quest stage with a seed → Keep growing! and the same seeds as My garden', async ({ page }) => {
  await newPlayer(page)
  await expect(gardenCard(page)).toContainText('Ready to grow')
  await expect(gardenCard(page).locator('.stats b')).toHaveText(['0', '0', '0'])

  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Science' }).click()
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  await button(page, word('box-1')).click()
  await page.locator('[data-spot="box-1"]').click()
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
  await goHome(page)

  await expect(gardenCard(page)).toContainText('Keep growing!')
  await expect(gardenCard(page).locator('.stats b')).toHaveText(['1', '0', '0'])
  await gardenCard(page).getByRole('button', { name: 'See my garden' }).click()
  await expect(page.locator('main .garden-sum .sum-box').first()).toHaveText('1 seed')
})

test('2.3: Learn opens Practice Garden on Speaking; Garden Quest makes no quest by itself; Practice Tests greets the player', async ({ page }) => {
  await newPlayer(page)
  await openLearn(page)
  await expect(page.locator('main .kicker').first()).toHaveText('Practice Garden')
  await expect(page.getByRole('tab', { name: 'Speaking' })).toHaveAttribute('aria-selected', 'true')

  await openQuest(page)
  await expect(page.locator('.map')).toBeVisible()
  await expect(button(page, 'Start quest')).toBeVisible()
  expect((await draftKeys(page)).filter((k) => k.endsWith(':draft:garden-quest'))).toEqual([])

  await openTests(page)
  await expect(page.getByRole('heading', { name: 'Pick a test, Mây!' })).toBeVisible()
  expect(await draftKeys(page)).toEqual([])
})

test('3.4: the quest map at 360×740 — seven stops of 48 px or more, none on top of another, status text, no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  const nodes = page.locator('.node')
  await expect(nodes).toHaveCount(7)
  const boxes = await nodes.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
  for (const r of boxes) {
    expect(r.width).toBeGreaterThanOrEqual(48)
    expect(r.height).toBeGreaterThanOrEqual(48)
  }
  const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))
  expect(overlaps).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  await expect(page.locator('main .quest-home > .top button')).toHaveText(['My results', 'Home'])
  await expect(page.locator('.stop-list li')).toHaveCount(7)
  for (const li of await page.locator('.stop-list li').all()) await expect(li).toContainText('Not started')
})

for (const text of ['large', 'xlarge']) {
  test(`3.4: the quest map at 360×740 with ${text} text — stops still 48 px or more and none on top of another`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.evaluate((t) => localStorage.setItem('hk1:v1:settings', JSON.stringify({ v: 1, rev: 1, data: { text: t, motion: 'device', effects: true } })), text)
    await page.reload()
    await newPlayer(page)
    await openQuest(page)
    const boxes = await page.locator('.node').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
    expect(boxes).toHaveLength(7)
    for (const r of boxes) expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(48)
    const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))
    expect(overlaps).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  })
}

test('4.1: "Home" goes back to the area — Today’s Find the picture → Practice Garden, Mock Test 2 → Practice Tests, a Discovery game → Discovery Garden', async ({ page }) => {
  await newPlayer(page)
  await page.getByRole('region', { name: 'Today', exact: true }).getByRole('button', { name: 'Start today’s plan' }).click()
  await expect(page.locator('main')).toContainText('Find the picture')
  await button(page, 'Home').click()
  await expect(page.locator('main .kicker').first()).toHaveText('Practice Garden')
  await expect(page.getByRole('tablist', { name: 'Practice areas' })).toBeVisible()

  await openTests(page)
  await page.getByRole('button', { name: /Mock Test 2/ }).click()
  const ready = page.getByRole('dialog', { name: 'Get ready' })
  const sound = ready.getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await page.getByRole('button', { name: /^Question 2(, answered)?$/ }).click()
  await button(page, 'Home').click()
  await expect(page.getByRole('heading', { name: 'Pick a test, Mây!' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Mock Test 2/ })).toContainText('0/43 answered')

  await openDiscovery(page)
  await button(page, 'Start').click()
  await expect(page.getByRole('heading', { name: 'Listen and Match' })).toBeVisible()
  await button(page, 'Home').click()
  await expect(page.getByRole('heading', { name: 'Hi, Mây!' })).toBeVisible()
  await expect(page.getByText('Try all four games!')).toBeVisible()
})
