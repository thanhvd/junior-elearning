// p6-coach-ui-games 6.1–6.2 (UI-D1, inventory B07, B09, B10, G01–G05): the Coach preview rebuilds docs/PHASE-6.html word for
// word. Each walk below runs the same taps on the prototype (file://, kept out of git: skipped without docs/) and on the
// preview, and the words on screen must be the same. The preview never asks for the microphone, never requests /models/
// and leaves localStorage as it was.
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'

const PROTO = 'docs/PHASE-6.html'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const tap = (name: string) => (p: Page) => button(p, name).first().click()
const option = (name: string) => (p: Page) => p.locator('.option', { hasText: name }).click()
const card = (i: number) => (p: Page) => p.locator('aside .option').nth(i).click()
/** Done speaking, then the 650 ms simulated check. */
const speak = async (p: Page) => (await tap('Tap to speak')(p), await tap('✓ Done speaking')(p), await p.locator('.feedback .tag').filter({ hasNotText: /Listening/ }).first().waitFor())
type Step = (p: Page) => Promise<unknown>
const SCENARIOS = ['Correct answer', 'Incomplete answer', 'Clear mismatch', 'Unclear speech', 'Microphone issue']

/** The walks of design-shots.mjs (design-shots/index.txt), by name. */
const WALKS: Record<string, Step[]> = {
  'play ready': [],
  home: [tap('Speaking')],
  setup: [tap('Setup')],
  'setup microphone message': [tap('Setup'), tap('Check microphone')],
  'report empty': [tap('For parents')],
  recording: [tap('Tap to speak')],
  'example shown': [speak, tap('Show an example')],
  'listen to the example': [option('Incomplete answer'), speak, tap('Show an example'), tap('🔊 Listen to the example')],
  'hear myself': [speak, tap('🔊 Hear myself')],
  'listen to the question': [tap('🔊 Listen to the question')],
  'speak together': [tap('Speak together')],
  'speak together done': [tap('Speak together'), tap('I have spoken')],
  'speak together from unclear': [option('Unclear speech'), speak, tap('Speak together')],
  'try again': [option('Clear mismatch'), speak, tap('Try again')],
  'save and exit on card 2': [speak, tap('Next →'), tap('Save & exit')],
  summary: [...[0, 1, 2, 3].flatMap(() => [speak, tap('Next →')]), tap('Skip card')],
  'report with rows': [speak, tap('Show an example'), tap('Next →'), option('Incomplete answer'), speak, tap('Next →'), tap('Skip card'), tap('For parents')],
  'report marked': [speak, tap('Next →'), tap('For parents'), tap('With help')],
  'report cleared': [speak, tap('Next →'), tap('For parents'), tap('Clear demo results')],
  'setup off, play': [tap('Setup'), (p) => p.getByRole('switch', { name: 'Enable local speaking' }).click(), tap('Play')],
  'tiny not downloaded, play': [tap('Setup'), (p) => p.locator('button.model', { hasText: 'Tiny English' }).click(), tap('Play')],
  'tiny downloaded': [tap('Setup'), (p) => p.locator('button.model', { hasText: 'Tiny English' }).click(), tap('Simulate model download')],
  'demo model removed': [tap('Setup'), tap('Remove demo model')],
  'alex setup': [(p) => p.getByLabel('Demo player').selectOption('Alex'), tap('Setup')],
  'alex report': [(p) => p.getByLabel('Demo player').selectOption('Alex'), tap('For parents')],
}
// Every card with every simulated outcome (shots 06–41).
for (let i = 0; i < 5; i++) for (const s of SCENARIOS) WALKS[`card ${i + 1} · ${s}`] = [card(i), option(s), speak]

/** Maya and Alex, as the prototype's "Demo player" list; then Parent Hub → Local Speaking Coach → Open coach preview. */
async function openPreview(page: Page) {
  await page.goto('/?coach=1')
  await page.evaluate(() => {
    const mk = (n: string, a: string) => ({ profileId: crypto.randomUUID(), displayName: n, normalizedName: n.toLowerCase(), avatarId: a, createdAt: Date.now(), version: 1 })
    localStorage.setItem('hk1:v1:profiles', JSON.stringify({ v: 1, rev: 1, data: [mk('Maya', 'rabbit'), mk('Alex', 'fox')] }))
  })
  await page.reload()
  await page.getByRole('button', { name: /Maya/ }).first().click()
  await page.getByRole('button', { name: 'For parents' }).first().click()
  const gate = page.getByRole('dialog', { name: 'A quick grown-up check' })
  const [, a, b] = (await gate.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate.getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate.getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Local Speaking Coach' }).click()
  await button(page, 'Open coach preview').click()
  await expect(page.locator('.p6.coach-preview')).toBeVisible()
}
const words = (page: Page, root: string) => page.locator(root).evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, ' ').trim())

test('the preview frame: header, "Demo player", Design preview bar, footer; Exit coach preview goes back to Setup', async ({ page }) => {
  await openPreview(page)
  await expect(page.locator('.coach-preview .leaf')).toHaveText('🌱')
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button')).toHaveText(['Speaking', 'Play', 'For parents', 'Setup'])
  await expect(page.getByLabel('Demo player').locator('option')).toHaveText(['Maya', 'Alex'])
  await expect(page.locator('.coach-preview .notice')).toHaveText('Design preview · Simulated speech and results. No microphone access, AI model, or saved personal data.')
  await expect(page.locator('.coach-preview footer')).toHaveText('Little Explorer · Local AI Speaking Coach · Phase 6 review')
  await expect(page.locator('header .brand')).toHaveCount(1) // the app's header is not drawn under the preview
  await button(page, 'Exit coach preview').click()
  await expect(page.getByRole('heading', { name: 'Local Speaking Coach' })).toBeVisible()
})

test('B10: a whole preview round asks for no microphone, requests nothing under /models/ and leaves localStorage as it was', async ({ page }) => {
  const models: string[] = []
  page.on('request', (r) => new URL(r.url()).pathname.startsWith('/models/') && models.push(r.url()))
  await page.addInitScript(() => {
    const w = window as unknown as { __mic: number }
    w.__mic = 0
    MediaDevices.prototype.getUserMedia = () => (w.__mic++, Promise.reject(new DOMException('no', 'NotAllowedError')))
  })
  await openPreview(page)
  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
  for (const s of SCENARIOS) await option(s)(page).then(() => speak(page)).then(() => (s === 'Microphone issue' ? tap('Skip card')(page) : tap('Next →')(page)))
  await expect(page.getByText('Round finished')).toBeVisible()
  await expect(page.getByText('AI-verified answers: 1 of 3 checked · 1 skipped. Pronunciation: Not available in this version.')).toBeVisible()
  await tap('Review my cards')(page)
  await expect(page.locator('.entry')).toHaveCount(5)
  await tap('Setup')(page)
  await tap('Check microphone')(page)
  await tap('Remove demo model')(page)
  await tap('Simulate model download')(page)
  expect(await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))).toBe(before)
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0)
  expect(models).toEqual([])
  // Leaving the preview drops its results: opening it again starts empty.
  await button(page, 'Exit coach preview').click()
  await button(page, 'Open coach preview').click()
  await tap('For parents')(page)
  await expect(page.getByText('No cards yet. Complete a simulated round to see the report.')).toBeVisible()
})

test.describe('word for word with docs/PHASE-6.html', () => {
  test.skip(!existsSync(PROTO), 'docs/ is not in this checkout')
  for (const [name, steps] of Object.entries(WALKS))
    test(name, async ({ page, browser }) => {
      const proto = await browser.newPage({ viewport: page.viewportSize()! })
      await proto.goto(pathToFileURL(PROTO).href)
      await openPreview(page)
      // The device's voice list loads late on a fresh page: both pages wait for it, so "Listen" says the same on both.
      for (const p of [proto, page])
        await p.evaluate(() => new Promise<void>((r) => (speechSynthesis.getVoices().length ? r() : ((speechSynthesis.onvoiceschanged = () => r()), setTimeout(r, 2000)))))
      for (const s of steps) {
        await s(proto)
        await s(page)
      }
      for (const [a, b] of [['header', '.coach-preview header'], ['.notice', '.coach-preview .notice'], ['main', '.coach-preview main'], ['footer', '.coach-preview footer']])
        expect(await words(page, b), `${name}: ${a}`).toBe(await words(proto, a))
      await proto.close()
    })
})

for (const [w, h] of [[390, 844], [320, 640], [820, 1180]])
  test(`9.3 ${w}×${h}: the preview's play, report and setup fit and every button is at least 48 px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openPreview(page)
    for (const steps of [[], [speak], [tap('Next →'), tap('For parents')], [tap('Setup')]] as Step[][]) {
      for (const s of steps) await s(page)
      const box = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: innerWidth }))
      expect(box.doc).toBeLessThanOrEqual(box.win)
      // Layout size (offset*), so a press or hover transform caught mid-transition never counts. The switch is drawn 35 px high as in the prototype; its touch area is 51 px (::after, as in Setup).
      const small = await page.locator('.coach-preview button:visible').evaluateAll((list) =>
        list.map((b) => [b.textContent!.trim(), { width: (b as HTMLElement).offsetWidth, height: (b as HTMLElement).offsetHeight }, b.classList.contains('switch')] as const).filter(([, r, sw]) => (sw ? r.height < 35 : r.height < 48) || r.width < 48).map(([t, r]) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`))
      expect(small).toEqual([])
    }
  })
