// p5-device-offline: offline use on a production build (vite preview :4173, project "offline", Chromium only, D5).
// The service worker registers here; WebKit's Playwright support for service workers is limited, so iPad is manual (6.2).
import { expect, test, type Page } from '@playwright/test'
import { newPlayer, openTests } from './helpers.ts'

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const offlineRow = (page: Page) => page.locator('.device-row').filter({ has: page.getByText('Offline', { exact: true }) })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
/** The app's one audio element (production has no window.__audio): caught on its first play(). */
const audio = (page: Page) => page.evaluate(() => {
  const a = (window as any).__el as HTMLAudioElement | undefined
  return a ? { paused: a.paused, time: a.currentTime, src: a.src } : null
})

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as any).__el = this
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
})

async function openDeviceCheck(page: Page) {
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await nav(page).getByRole('button', { name: 'Device check' }).click()
}

async function startMock1(page: Page, mode?: '40 min') {
  await openTests(page)
  await card(page, 'Mock Test 1').click()
  if (mode) await ready(page).getByRole('button', { name: mode }).click()
  await ready(page).getByRole('button', { name: 'Test my sound' }).click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
}

test('U07: Save for offline use → Ready offline; offline, a reload opens the app, the round, its picture and its recording from the saved place', async ({ page, context }) => {
  test.setTimeout(150_000)
  await newPlayer(page)
  await openDeviceCheck(page)
  await expect(offlineRow(page)).toContainText('Not ready offline')
  const build = await page.evaluate(async () => (await (await fetch('/asset-manifest.json')).json()).build)
  await expect(page.locator('.device-row').first()).toContainText(`Build ${build}`)
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(offlineRow(page)).toContainText(/Saving \d+ of \d+/)
  await expect(offlineRow(page)).toContainText('Ready offline', { timeout: 120_000 })
  await expect(page.getByText('Some files could not be saved. Try again later.')).toHaveCount(0)

  // A listening round: play a few seconds, pause (the place is saved), go Home.
  await page.getByRole('button', { name: 'Child home' }).click()
  await startMock1(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audio(page))?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(3)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  const saved = (await audio(page))!.time
  await page.getByRole('button', { name: 'Home', exact: true }).click()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  await openTests(page)
  await expect(card(page, 'Mock Test 1')).toContainText('Continue')
  await card(page, 'Mock Test 1').click()
  const picture = page.locator('img[src*="street"]').first()
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audio(page))?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(0)
  expect((await audio(page))!.time).toBeGreaterThanOrEqual(saved - 1) // from the saved place, not from 0
  await expect.poll(async () => (await audio(page))!.time, { timeout: 15_000 }).toBeGreaterThan(saved + 1)
  const a = (await audio(page))!
  expect(a.paused).toBe(false)
  expect(a.src).toContain('/content/mock-test-1/task-1.mp3')
})

test('a file whose hash does not match is not saved: Some files could not be saved, and the log says offline-save', async ({ page, context }) => {
  test.setTimeout(150_000)
  await context.route('**/content/mock-test-1/task-2.mp3', (r) => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'not the recording' }))
  await openDeviceCheck(page)
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(page.getByText('Some files could not be saved. Try again later.')).toBeVisible({ timeout: 120_000 })
  await expect(offlineRow(page)).toContainText('Not ready offline')
  await expect(offlineRow(page)).toContainText('1 of')
  expect(await page.evaluate(() => caches.open('le-content').then((c) => c.match('/content/mock-test-1/task-2.mp3')))).toBeUndefined()
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:log') ?? '[]'))
  expect(log).toContainEqual(expect.objectContaining({ code: 'offline-save', safe: '/content/mock-test-1/task-2.mp3' }))
})

test('the service worker leaves other origins alone and answers the app’s own files', async ({ page, context }) => {
  await context.route('https://other.example/**', (r) => r.fulfill({ status: 200, body: 'hi', headers: { 'access-control-allow-origin': '*' } }))
  const [other] = await Promise.all([page.waitForResponse('https://other.example/x'), page.evaluate(() => fetch('https://other.example/x').then((r) => r.text()))])
  expect(other.fromServiceWorker()).toBe(false)
  const [own] = await Promise.all([page.waitForResponse('**/manifest.webmanifest'), page.evaluate(() => fetch('/manifest.webmanifest').then((r) => r.json()))])
  expect(own.fromServiceWorker()).toBe(true)
  // Not saved for offline use yet: nothing is fetched or stored before a grown-up taps.
  expect(await page.evaluate(() => caches.open('le-content').then((c) => c.keys()).then((k) => k.length))).toBe(0)
})

test('an update never reloads a round in progress: a 40 min test keeps going and can be finished', async ({ page }) => {
  await newPlayer(page)
  await startMock1(page, '40 min')
  await page.evaluate(() => ((window as any).__marker = 1))
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  await page.waitForTimeout(2000)
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
  await page.getByRole('button', { name: 'Alice', exact: true }).click()
  await page.locator('[data-spot="red-dress-girl"]').click()
  await page.getByRole('button', { name: 'All tasks' }).click()
  await check(page).getByRole('button', { name: 'Finish test' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
})
