// p6-coverage-evaluation (carry-over of the p6-local-inference verify): the production build in dist/ — what the
// live site serves, flag On since 1.1.0-rc.1 with consent Off for every player — still works offline end to end, and nothing
// asks for the microphone before a tap. The "offline" project runs the VITE_COACH=1 copy (dist-e2e/); this one
// runs `vite build` as deployed, served by `vite preview` on :4175. Cheap on purpose: one walk.
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { newPlayer, openLearn, openTests } from './helpers.ts'

const policy = JSON.parse(readFileSync('src/speaking/policy.json', 'utf8'))

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const offlineRow = (page: Page) => page.locator('.device-row').filter({ has: page.getByText('Offline', { exact: true }) })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const loaded = (img: ReturnType<Page['locator']>) => expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)

test('deploy build: Save for offline use → offline reload → a practice card with its picture and a test with its recording', async ({ page, context }) => {
  test.setTimeout(150_000)
  await page.addInitScript(() => {
    const w = window as unknown as { __mic: number }
    w.__mic = 0
    const gum = MediaDevices.prototype.getUserMedia
    MediaDevices.prototype.getUserMedia = function (c) {
      w.__mic++
      return gum.call(this, c)
    }
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as any).__el = this
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await newPlayer(page)
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(nav(page).getByRole('button', { name: 'Local Speaking Coach' })).toHaveCount(policy.enabled ? 1 : 0) // the flag of this build
  // Consent is Off for a new player (verify V1): Practice progress is the PHASE-3 screen, no AI line.
  await nav(page).getByRole('button', { name: 'Practice progress' }).click()
  await expect(page.getByText('Seen · 0/320')).toBeVisible()
  await expect(page.getByText(/Answer checked by AI/)).toHaveCount(0)
  await nav(page).getByRole('button', { name: 'Device check' }).click()
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(offlineRow(page)).toContainText('Ready offline', { timeout: 120_000 })

  await context.setOffline(true)
  try {
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openLearn(page)
    await page.getByRole('tab', { name: 'Speaking' }).click()
    await page.locator('.practice-lesson').filter({ has: page.getByText('Animals', { exact: true }) }).click()
    await page.locator('.round').filter({ hasText: 'Cards 1–6' }).click()
    await loaded(page.locator('main img[src*="/content/practice/"]').first())
    await expect(page.getByRole('button', { name: /^Speak with/ })).toHaveCount(0) // consent Off: no AI way in on a child screen

    await openTests(page)
    // Only packs the owner released show in the deploy build; a draft pack never does (mt37-pack3 verify).
    const released = (JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')) as { pack: string; released: boolean }[]).filter((p) => p.released)
    await expect(page.getByRole('heading', { name: 'New mock tests' })).toHaveCount(released.length ? 1 : 0)
    await expect(page.locator('[data-pack]')).toHaveCount(released.length)
    await page.getByRole('button', { name: /Mock Test 1/ }).click()
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
    await loaded(page.locator('img[src*="street"]').first())
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect.poll(() => page.evaluate(() => (window as any).__el?.currentTime ?? 0), { timeout: 15_000 }).toBeGreaterThan(0.5)
    expect(await page.evaluate(() => (window as any).__el.src)).toContain('/content/mock-test-1/task-1.mp3')
    expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0) // A01: Hub, Learn · Speaking, a test: no microphone
  } finally {
    await context.setOffline(false)
  }
})
