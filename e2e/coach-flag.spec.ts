// p6-inventory-compat D5 (A01, C01): with the Speaking Coach flag Off (src/speaking/policy.json; since 1.1.0-rc.1 the flag is On,
// so the dev server's `?coach=0` shows the flag-Off app, the one-commit rollback), Home, Learn · Speaking,
// a speaking card, Garden Quest stage 7 and Parent Hub show the same headings and buttons as before Phase 6
// (e2e/fixtures/p6-flag-off-screens.json), a spoken round and a quest stage leave no `:speak:` or `:coach` key, and
// nothing asks for the microphone. CAPTURE=1 rewrites the fixture (only when a screen is meant to change).
import { readFileSync, writeFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { goHome, newPlayer, openLearn, openQuest } from './helpers.ts'

const FIXTURE = 'e2e/fixtures/p6-flag-off-screens.json'
const policy = JSON.parse(readFileSync('src/speaking/policy.json', 'utf8'))
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })

/** Headings and button names of the page, in document order (times as {time}). Text only: no prompt or picture, which may change by seed. */
const screen = (page: Page) =>
  page.evaluate(() => ({
    headings: [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => h.textContent!.replace(/\s+/g, ' ').trim()),
    buttons: [...document.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') ?? b.textContent!).replace(/\s+/g, ' ').trim().replace(/\d{1,2} \w{3} \d{4}, \d{2}:\d{2}/, '{time}')),
  }))
const keys = (page: Page) => page.evaluate(() => Object.keys(localStorage))
const micCalls = (page: Page) => page.evaluate(() => (window as unknown as { __mic: number }).__mic)

test.beforeEach(async ({ page }) => {
  // Counts every way a page can ask for the microphone; the real call is never made.
  await page.addInitScript(() => {
    const w = window as unknown as { __mic: number }
    w.__mic = 0
    const deny = () => {
      w.__mic++
      return Promise.reject(new DOMException('Not allowed in this test', 'NotAllowedError'))
    }
    if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: deny, configurable: true })
    for (const k of ['getUserMedia', 'webkitGetUserMedia']) Object.defineProperty(navigator, k, { value: deny, configurable: true })
  })
  await page.goto('/?coach=0')
})

test('flag Off: the five screens are as before Phase 6, no speaking keys, no microphone', async ({ page }) => {
  expect(policy.enabled).toBe(true) // On in policy.json; ?coach=0 turns it off for this page
  const seen: Record<string, Awaited<ReturnType<typeof screen>>> = {}
  await newPlayer(page, 'Player A')
  seen.home = await screen(page)

  await openLearn(page)
  await expect(page.getByRole('tab', { name: 'Speaking' })).toHaveAttribute('aria-selected', 'true')
  seen.learnSpeaking = await screen(page)

  // A spoken round to the end: Describe the Picture, one round of five cards.
  await page.locator('.practice-lesson').filter({ has: page.getByText('Describe the Picture', { exact: true }) }).click()
  await expect(button(page, 'On my own')).toBeVisible()
  seen.speakingCard = await screen(page)
  await button(page, 'On my own').click()
  await button(page, 'Parent').click()
  await button(page, 'Show an example').click()
  await button(page, 'With help').click()
  for (let k = 0; k < 3; k++) await button(page, 'Skip').click()
  await button(page, 'See my results').click()
  await expect(page.getByText('On my own 1/2 rated')).toBeVisible()

  // Garden Quest stage 7 (Speaking): one card rated, then Finish stage.
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  await expect(page.getByRole('group', { name: 'How did it go?' })).toBeVisible()
  seen.questSpeaking = await screen(page)
  await button(page, 'On my own').click()
  await button(page, 'Finish stage').click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('On my own 1/1 rated')).toBeVisible()

  await goHome(page)
  await button(page, 'For parents').click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(page.getByRole('navigation', { name: 'Parent Hub' })).toBeVisible()
  seen.parentHub = await screen(page)

  if (process.env.CAPTURE === '1') writeFileSync(FIXTURE, JSON.stringify(seen, null, 1) + '\n')
  expect(seen).toEqual(JSON.parse(readFileSync(FIXTURE, 'utf8')))
  const all = await keys(page)
  expect(all.filter((k) => k.includes(':attempt:'))).toHaveLength(2)
  expect(all.filter((k) => k.includes(':speak:') || k.includes(':speak-') || k.includes(':coach'))).toEqual([])
  expect(await micCalls(page)).toBe(0)
})

test('url-routing: flag Off, #/coach opens Learn and asks for no microphone', async ({ page }) => {
  await newPlayer(page)
  await page.evaluate(() => (location.hash = '#/coach'))
  await expect(page.getByRole('tab', { name: 'Speaking' })).toHaveAttribute('aria-selected', 'true')
  expect(await page.evaluate(() => location.hash)).toBe('#/learn/speaking')
  expect(await micCalls(page)).toBe(0)
})
