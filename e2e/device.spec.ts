// p5-device-offline: Parent Hub · Device check (D6) and the technical log (D7). Runs on the dev server (no service worker).
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { newPlayer } from './helpers.ts'

const VERSION: string = JSON.parse(readFileSync('package.json', 'utf8')).version
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const row = (page: Page, name: string) => page.locator('.device-row').filter({ has: page.getByText(name, { exact: true }) })
const block = (page: Page, name: string) => page.getByRole('group', { name, exact: true })
const log = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:log') ?? '[]') as { code: string; safe?: string; screen: string }[])
const audio = (page: Page) => page.evaluate(() => [...document.querySelectorAll('audio')].concat((window as any).__audio ?? []).map((a: HTMLAudioElement) => ({ paused: a.paused, time: a.currentTime, duration: a.duration })))

async function openDeviceCheck(page: Page) {
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await nav(page).getByRole('button', { name: 'Device check' }).click()
  await expect(page.getByRole('heading', { name: 'Is this device ready?' })).toBeVisible()
}

test('from the welcome screen: Device check shows the checks, no one’s data, and leaves no test key', async ({ page }) => {
  await page.goto('/')
  await openDeviceCheck(page)
  await expect(page.getByText('Automatic checks help. Listening and touch still need a real person.')).toBeVisible()
  await expect(row(page, 'App version')).toContainText(`Version ${VERSION} · Build dev`)
  await expect(row(page, 'Browser storage')).toContainText('A test value was written and removed.')
  await expect(row(page, 'Browser storage')).toContainText('Pass')
  await expect(row(page, 'Screen size')).toContainText('Pass')
  await expect(row(page, 'Connection')).toContainText('The browser reports an internet connection.')
  await expect(row(page, 'Offline')).toContainText(/Not ready offline|This browser can’t work offline/) // no service worker on the dev server
  for (const name of ['Space', 'Keep data', 'Motion', 'English voice']) await expect(row(page, name)).toHaveCount(1)
  await expect(page.locator('.tag.who')).toHaveCount(0)
  const keys = await page.evaluate(() => Object.keys(localStorage))
  expect(keys).not.toContain('hk1:v1:device-check')
  expect(keys.filter((k) => !['hk1:v1:log', 'hk1:v1:settings'].includes(k))).toEqual([])
})

test('blocked storage: Needs attention, and no key is removed', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('hk1:v1:settings', JSON.stringify({ v: 1, rev: 1, data: { text: 'normal', motion: 'device', effects: true, log: true } }))
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
  })
  await page.goto('/')
  await openDeviceCheck(page)
  await expect(row(page, 'Browser storage')).toContainText('This browser can’t save. Use a backup file.')
  await expect(row(page, 'Browser storage')).toContainText('Needs attention')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['hk1:v1:settings'])
})

test('a 320 px screen needs attention', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  await openDeviceCheck(page)
  await expect(row(page, 'Screen size')).toContainText('320 × 640')
  await expect(row(page, 'Screen size')).toContainText('Needs attention')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
})

test('U06: no English voice is Check manually, with the grown-up line', async ({ page }) => {
  await page.addInitScript(() => {
    if (globalThis.speechSynthesis) speechSynthesis.getVoices = () => []
  })
  await page.goto('/')
  await openDeviceCheck(page)
  await expect(row(page, 'English voice')).toContainText('No English voice. A grown-up can read the prompts.')
  await expect(row(page, 'English voice')).toContainText('Check manually')
})

test('four recordings from the tests, each with its picture; Middle plays the middle; leaving the section stops it', async ({ page, browserName }) => {
  await page.goto('/')
  await newPlayer(page)
  await openDeviceCheck(page)
  const names = ['Mock Test 1 · Task 1', 'Mock Test 1 · Task 2', 'Mock Test 2 · Task 1', 'Mock Test 2 · Task 2']
  await expect(page.locator('.recording > small')).toHaveText(names)
  for (const n of names) {
    await expect(block(page, n).locator('img')).toHaveCount(1)
    for (const p of ['Start', 'Middle', 'End']) await expect(block(page, n).getByRole('button', { name: p, exact: true })).toBeVisible()
  }
  await expect(block(page, 'Mock Test 2 · Task 2').locator('img')).toHaveAttribute('src', /trucks/)
  expect((await audio(page)).every((a) => a.paused)).toBe(true) // nothing plays before a tap
  await block(page, 'Mock Test 2 · Task 2').getByRole('button', { name: 'Middle', exact: true }).click()
  if (browserName === 'chromium') {
    // Playback timing is checked in Chromium; iPad Safari is a manual check (6.2).
    await expect(block(page, 'Mock Test 2 · Task 2').getByText('Playing…')).toBeVisible()
    await expect.poll(async () => (await audio(page)).find((a) => !a.paused)?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(0)
    const [a] = (await audio(page)).filter((x) => !x.paused)
    expect(Math.abs(a.time - a.duration / 2)).toBeLessThan(8)
  }
  await nav(page).getByRole('button', { name: 'Settings' }).click()
  expect((await audio(page)).every((x) => x.paused)).toBe(true)
})

test('a recording that does not load says so and is logged; Clear log empties only the log', async ({ page }) => {
  await page.route('**/content/discovery-garden/track-10.mp3', (r) => r.fulfill({ status: 404, body: '' }))
  await page.goto('/')
  await newPlayer(page)
  await openDeviceCheck(page)
  await expect(block(page, 'Mock Test 2 · Task 2')).toContainText('This recording didn’t load.')
  await expect.poll(async () => (await log(page)).find((e) => e.code === 'audio-error')).toMatchObject({ safe: '/content/discovery-garden/track-10.mp3', screen: 'device' })
  await expect(page.locator('.log-list li').first()).toContainText('audio-error')
  const raw = await page.evaluate(() => localStorage.getItem('hk1:v1:log')!)
  expect(raw).not.toContain('Mây')
  const before = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== 'hk1:v1:log')))
  await page.getByRole('button', { name: 'Clear log' }).click()
  await expect(page.getByText('Nothing logged.')).toBeVisible()
  expect(await log(page)).toEqual([])
  expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k !== 'hk1:v1:log')))).toEqual(before)
})

test('Technical log off in Settings: a picture that fails is not logged; on, it is', async ({ page }) => {
  await page.route('**/content/mock-test-1/street.jpg', (r) => r.fulfill({ status: 404, body: '' }))
  await page.goto('/')
  await openDeviceCheck(page)
  await expect.poll(async () => (await log(page)).filter((e) => e.code === 'image-error').map((e) => e.safe)).toEqual(['/content/mock-test-1/street.jpg'])
  await page.getByRole('button', { name: 'Clear log' }).click()
  await nav(page).getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('group', { name: 'Technical log' }).getByRole('button', { name: 'Off' }).click()
  await nav(page).getByRole('button', { name: 'Device check' }).click()
  await expect(page.locator('.recording img').first()).toBeAttached()
  await page.waitForTimeout(500)
  expect(await log(page)).toEqual([])
})

test('another tab writing the log never makes this page out of date', async ({ page, context }) => {
  await page.goto('/')
  await newPlayer(page)
  const other = await context.newPage()
  await other.goto('/')
  await other.evaluate(() => localStorage.setItem('hk1:v1:log', JSON.stringify([{ at: Date.now(), v: '0', screen: 'stage', code: 'image-error' }])))
  await other.close()
  await page.waitForTimeout(300)
  await expect(page.getByText('This page is out of date.')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
})
