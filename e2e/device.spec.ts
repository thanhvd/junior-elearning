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

test('fourteen recordings on seven tests, each with its picture; Middle plays the middle; leaving the section stops it (D2, E13)', async ({ page, browserName }) => {
  const mp3: string[] = []
  page.on('request', (r) => r.url().endsWith('.mp3') && mp3.push(new URL(r.url()).pathname))
  await page.goto('/')
  await newPlayer(page)
  expect(mp3).toEqual([]) // Home loads no recording
  await openDeviceCheck(page)
  await expect(row(page, 'Learning recordings')).toContainText('Play the start, middle and end of all 14 recordings below.')
  await expect(page.getByText('Listen to all 14 recordings', { exact: true })).toBeVisible()
  const names = ['Mock Test 1 · Task 1', 'Mock Test 1 · Task 2', 'Mock Test 2 · Task 1', 'Mock Test 2 · Task 2']
  // Mock Test 1 and 2 open as before; Mock Test 3–7 closed, nothing of theirs loaded (no block, no file asked for).
  await expect(page.locator('.recording > small')).toHaveText(names)
  const groups = page.locator('.device-section details')
  await expect(groups.locator('summary')).toHaveText(['Mock Test 3 · School Day', 'Mock Test 4 · A Day on the Farm', 'Mock Test 5 · At Home', 'Mock Test 6 · Play and Sports', 'Mock Test 7 · Little Explorers'])
  for (const d of await groups.all()) await expect(d).not.toHaveAttribute('open')
  expect(mp3.filter((u) => u.includes('/mock-tests/'))).toEqual([])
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
  // Opening a group stops the sound and loads only that pack's two tracks (metadata).
  await page.getByText('Mock Test 6 · Play and Sports', { exact: true }).click()
  await expect.poll(async () => (await audio(page)).every((x) => x.paused)).toBe(true) // the toggle event comes just after the tap
  await expect(block(page, 'Mock Test 6 · Task 1').locator('img')).toHaveAttribute('src', '/content/mock-tests/v1/m6/scene-1.svg')
  await expect(block(page, 'Mock Test 6 · Task 2').locator('img')).toHaveAttribute('src', '/content/mock-tests/v1/m6/scene-2.svg')
  await expect.poll(() => [...new Set(mp3.filter((u) => u.includes('/mock-tests/')))].sort()).toEqual(['/content/mock-tests/v1/m6/listen-1.mp3', '/content/mock-tests/v1/m6/listen-2.mp3'])
  await block(page, 'Mock Test 6 · Task 1').getByRole('button', { name: 'Middle', exact: true }).click()
  if (browserName === 'chromium') {
    await expect(block(page, 'Mock Test 6 · Task 1').getByText('Playing…')).toBeVisible()
    await expect.poll(async () => (await audio(page)).find((a) => !a.paused)?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(0)
    const [a] = (await audio(page)).filter((x) => !x.paused)
    expect(Math.abs(a.time - a.duration / 2)).toBeLessThan(8)
    expect(await page.evaluate(() => (window as any).__audio?.src ?? document.querySelector('audio')?.src)).toContain('/m6/listen-1.mp3')
    // Another block: the first stops, never two sounds at once.
    await block(page, 'Mock Test 6 · Task 2').getByRole('button', { name: 'Start', exact: true }).click()
    await expect(block(page, 'Mock Test 6 · Task 2').getByText('Playing…')).toBeVisible()
    await expect(block(page, 'Mock Test 6 · Task 1').getByText('Playing…')).toHaveCount(0)
    expect((await audio(page)).filter((x) => !x.paused).length).toBeLessThanOrEqual(1)
  }
  // Every group open: 14 blocks on 7 tests, each with its own picture and Start/Middle/End.
  for (const d of await groups.all()) if ((await d.getAttribute('open')) === null) await d.locator('summary').click()
  const all = [...names, ...[3, 4, 5, 6, 7].flatMap((n) => [`Mock Test ${n} · Task 1`, `Mock Test ${n} · Task 2`])]
  await expect(page.locator('.recording > small')).toHaveText(all)
  for (const n of all.slice(4)) {
    const k = n.match(/Mock Test (\d) · Task (\d)/)!
    await expect(block(page, n).locator('img')).toHaveAttribute('src', `/content/mock-tests/v1/m${k[1]}/scene-${k[2]}.svg`)
    for (const p of ['Start', 'Middle', 'End']) await expect(block(page, n).getByRole('button', { name: p, exact: true })).toBeVisible()
  }
  await nav(page).getByRole('button', { name: 'Settings' }).click()
  expect((await audio(page)).every((x) => x.paused)).toBe(true)
})

test('closing a pack group while its recording plays stops it (D2)', async ({ page, browserName }) => {
  await page.goto('/')
  await newPlayer(page)
  await openDeviceCheck(page)
  const summary = page.getByText('Mock Test 4 · A Day on the Farm', { exact: true })
  await summary.click()
  await block(page, 'Mock Test 4 · Task 2').getByRole('button', { name: 'Start', exact: true }).click()
  if (browserName === 'chromium') await expect.poll(async () => (await audio(page)).some((x) => !x.paused), { timeout: 15_000 }).toBe(true)
  await summary.click()
  await expect(block(page, 'Mock Test 4 · Task 2')).toBeHidden()
  await expect.poll(async () => (await audio(page)).every((x) => x.paused)).toBe(true)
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

// mt37-packs-4-7 verify: the pack parts' chunk failed to load (offline before "Save for offline use"): the group says so, and
// closing and opening it tries again.
test('a pack group whose recordings fail to load says so; opening it again tries again', async ({ page }) => {
  await page.goto('/')
  await newPlayer(page)
  await page.route(/packContent/, (r) => r.abort())
  await openDeviceCheck(page)
  const summary = page.getByText('Mock Test 5 · At Home', { exact: true })
  await summary.click()
  await expect(page.getByText('These recordings didn’t load. Close and open again to try again.')).toBeVisible()
  await page.unroute(/packContent/)
  await summary.click()
  await summary.click()
  await expect(page.getByText('These recordings didn’t load.', { exact: false })).toHaveCount(0)
  await expect(block(page, 'Mock Test 5 · Task 1').locator('img')).toHaveAttribute('src', '/content/mock-tests/v1/m5/scene-1.svg')
})
