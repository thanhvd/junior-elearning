// p5-today-parent-hub: the Today block at the top of the Garden — one main button, See all, Today's plan, On my own /
// With a grown-up, and nothing opened or played by itself.
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { goHome, openDiscovery, openQuest, openTests } from './helpers.ts'

const sci = JSON.parse(readFileSync('src/content/science-mini-test.json', 'utf8'))
const label = sci.groups.find((g: any) => g.id === 'S.A3')
const word = (ref: string) => label.labels.find((l: any) => l.id === label.key[ref]).word

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await expect(page.getByRole('heading', { name: `Hello, ${name}!` })).toBeVisible()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const today = (page: Page) => page.getByRole('region', { name: 'Today', exact: true })
const plan = (page: Page) => today(page).getByRole('list', { name: 'Today’s plan' }).getByRole('button')
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
const drafts = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':draft:')).map((k) => k.split(':draft:')[1]).sort())
const silent = (page: Page) =>
  page.evaluate(() => {
    const shared = (window as unknown as { __audio?: HTMLAudioElement }).__audio // the one player, kept out of the page (dev only)
    return [...document.querySelectorAll('audio'), ...(shared ? [shared] : [])].every((a) => a.paused) && !globalThis.speechSynthesis?.speaking
  })

async function startTest(page: Page, title: string, mode: 'No timer' | '40 min') {
  await card(page, title).click()
  await expect(ready(page)).toBeVisible()
  if (mode === '40 min') await ready(page).getByRole('button', { name: '40 min' }).click()
  const sound = ready(page).getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(button(page, 'All tasks')).toBeVisible()
}
async function reenter(page: Page, name = 'Mây') {
  await page.reload()
  await page.getByRole('button', { name }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('2.2: a new player → Today comes first, nothing plays, and Start today’s plan opens Find the picture', async ({ page }) => {
  await newPlayer(page)
  const first = await page.locator('main .home-top > *').first().getAttribute('aria-label')
  expect(first).toBe('Today')
  await expect(today(page).getByText('Find the picture')).toHaveCount(2) // the main step and the plan
  await expect(plan(page)).toHaveCount(1)
  expect(await silent(page)).toBe(true)
  expect(await drafts(page)).toEqual([])
  await today(page).getByRole('button', { name: 'Start today’s plan' }).click()
  await expect(page.locator('main')).toContainText('Find the picture')
  expect(await drafts(page)).toEqual(['practice-E5-r1'])
})

test('2.2: Mock Test 1 "40 min" in progress → Continue test with the minutes left, at the same question, no Get ready', async ({ page }) => {
  await newPlayer(page)
  await openTests(page)
  await startTest(page, 'Mock Test 1', '40 min')
  await page.getByRole('button', { name: /^Question 3(, answered)?$/ }).click()
  await button(page, 'Home').click()
  await goHome(page)
  await expect(today(page)).toContainText('Mock Test 1')
  await expect(today(page)).toContainText(/\d+ min left/)
  expect(await silent(page)).toBe(true)
  await today(page).getByRole('button', { name: 'Continue test' }).click()
  await expect(ready(page)).toHaveCount(0)
  await expect(page.locator('.num[aria-current="step"]')).toHaveText('3')

  // Its deadline passes while the app is closed: it is finished once at the deadline, before Today shows.
  await button(page, 'Home').click()
  await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(':draft:mock-test-1'))!
    const env = JSON.parse(localStorage.getItem(k)!)
    localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, deadlineAt: Date.now() - 60_000 } }))
  })
  await reenter(page)
  await expect(today(page)).toBeVisible()
  await expect(today(page).getByRole('button', { name: 'Continue test' })).toHaveCount(0)
  await openTests(page)
  await button(page, 'My results').click()
  await expect(page.locator('.round')).toHaveCount(1)
  await expect(page.locator('.round').filter({ hasText: 'Time’s up' })).toHaveCount(1)
})

test('2.2: two rounds in progress → See all lists both and opens one; the other is kept', async ({ page }) => {
  await newPlayer(page)
  await openDiscovery(page)
  await button(page, 'Start').click()
  await button(page, 'Home').click()
  await goHome(page)
  await expect(plan(page).first()).toContainText('Odd one out · Round 1') // the first new English round with no spoken card
  await plan(page).first().click()
  await button(page, 'Home').click()
  await button(page, 'Home').click()
  expect(await drafts(page)).toEqual(['discovery-garden', 'practice-E1-r1'])
  await expect(today(page).getByRole('button', { name: 'Continue', exact: true })).toBeVisible()
  await today(page).getByRole('button', { name: 'See all' }).click()
  const rows = today(page).getByRole('list', { name: 'Not finished' }).getByRole('button')
  await expect(rows).toHaveCount(2)
  await rows.filter({ hasText: 'Discovery Garden' }).click()
  await expect(button(page, 'All tasks')).toBeVisible()
  await button(page, 'Home').click()
  expect(await drafts(page)).toEqual(['discovery-garden', 'practice-E1-r1'])
})

test('2.2: a wrong quest answer → a Try again step opens its review card; the stage score stays; With a grown-up adds a spoken step', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  // Science: box 1 wrong (leaf), boxes 2–4 right.
  await page.locator('.node').filter({ hasText: 'Science' }).click()
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  for (const ref of ['box-1', 'box-2', 'box-3', 'box-4']) {
    await button(page, ref === 'box-1' ? 'leaf' : word(ref)).click()
    await page.locator(`[data-spot="${ref}"]`).click()
  }
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toHaveText('3/30')
  await button(page, 'Back to map').click()
  await button(page, 'Home').click()

  await expect(plan(page).first()).toContainText('Try again · Wrong answer')
  await expect(plan(page).filter({ hasText: 'With a grown-up' })).toHaveCount(0)
  await today(page).getByRole('button', { name: 'With a grown-up' }).click()
  await expect(plan(page).last()).toContainText('With a grown-up · ')
  await today(page).getByRole('button', { name: 'On my own' }).click()
  await expect(plan(page).filter({ hasText: 'With a grown-up' })).toHaveCount(0)

  await plan(page).first().click()
  await expect(page.locator('main .kicker').first()).toContainText('My review list · Garden Quest 1 · Science · Wrong answer')
  await button(page, 'My list').click()
  await expect(today(page)).toBeVisible()
  await openTests(page)
  await button(page, 'My results').click()
  await expect(page.locator('.round').filter({ hasText: 'Garden Quest 1 · Science' })).toContainText('3/30')
})
