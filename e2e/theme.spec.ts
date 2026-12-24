import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { goHome, newPlayer, openDiscovery, openLearn, openQuest, openTests } from './helpers.ts'

// p5-visual-theme: interaction states, toast, backdrop and reduced motion, measured as computed styles (Chromium).
test.skip(({ browserName }) => browserName !== 'chromium', 'Computed styles are checked in Chromium')

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const go = (page: Page) => button(page, 'Let’s go!')
const style = (l: Locator, prop: string) => l.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop)
/** Pointer on the element, then wait out the .15s transition. */
async function hover(page: Page, l: Locator) {
  const b = (await l.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(250)
}
async function listenAndMatch(page: Page) {
  await page.getByLabel('What’s your name?').fill('Mây')
  await go(page).click()
  await openDiscovery(page)
  await button(page, 'Start').click()
  await expect(page.getByRole('heading', { name: 'Listen and Match' })).toBeVisible()
}
async function expectStill(page: Page) {
  await hover(page, go(page))
  expect(await style(go(page), 'transform')).toBe('none')
  expect(await style(go(page), 'transition-duration')).toBe('0s')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('the main button lifts and brightens on hover, sinks with a short lip when pressed', async ({ page }) => {
  expect(await style(go(page), 'transition-duration')).toBe('0.15s, 0.15s')
  await hover(page, go(page))
  expect(await style(go(page), 'transform')).toBe('matrix(1, 0, 0, 1, 0, -2)')
  expect(await style(go(page), 'filter')).toBe('brightness(1.04)')
  await page.mouse.down()
  await page.waitForTimeout(250)
  expect(await style(go(page), 'transform')).toBe('matrix(1, 0, 0, 1, 0, 2)')
  expect(await style(go(page), 'box-shadow')).toContain('0px 2px 0px')
  await page.mouse.move(1, 1) // let go off the button: no submit
  await page.mouse.up()
})

test('Listen and Match: names light up on hover, the open question is dark, a hint pops up at the bottom', async ({ page }) => {
  await listenAndMatch(page)
  const sue = button(page, 'Sue')
  await hover(page, sue)
  expect(await style(sue, 'background-color')).toBe('rgb(234, 247, 255)')

  const current = page.getByRole('button', { name: 'Question 1' })
  await expect(current).toHaveAttribute('aria-current', 'step')
  expect(await style(current, 'background-color')).toBe('rgb(25, 57, 88)')
  expect(await style(current, 'color')).toBe('rgb(255, 255, 255)')

  await page.locator('[data-spot]').first().click()
  const toast = page.getByRole('status').filter({ hasText: 'Pick a name first.' })
  await expect(toast).toBeVisible()
  expect(await style(toast, 'position')).toBe('fixed')
  const box = (await toast.boundingBox())!
  expect(page.viewportSize()!.height - (box.y + box.height)).toBeLessThan(40)
  await page.waitForTimeout(3500)
  await expect(page.locator('.toast')).toHaveText('')
  await expect(page.locator('.toast')).toBeHidden()

  await sue.click() // picked: stays dark with white text on hover
  await hover(page, sue)
  expect(await style(sue, 'background-color')).toBe('rgb(25, 57, 88)')
  expect(await style(sue, 'color')).toBe('rgb(255, 255, 255)')
})

test('a disabled button does not move on hover', async ({ page }) => {
  await page.getByLabel('What’s your name?').fill('Mây')
  await go(page).click()
  await openTests(page)
  await page.getByRole('button', { name: /Mock Test 1/ }).click()
  const start = page.getByRole('dialog', { name: 'Get ready' }).getByRole('button', { name: 'Start test' })
  await expect(start).toBeDisabled()
  await hover(page, start)
  expect(await style(start, 'transform')).toBe('none')
  expect(await style(start, 'opacity')).toBe('0.48')
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('dialog')!, '::backdrop').backdropFilter)).toBe('blur(5px)')
})

test('the background picture is hidden, cannot be focused and never blocks a tap', async ({ page }) => {
  const art = page.locator('.backdrop')
  await expect(art).toHaveAttribute('aria-hidden', 'true')
  expect(await style(art, 'pointer-events')).toBe('none')
  expect(await art.locator('a, button, input, [tabindex]').count()).toBe(0)
  await page.mouse.click(30, 600) // empty scenery left of the card
  await expect(page.getByRole('heading', { name: 'Hello, explorer!' })).toBeVisible()
  await page.getByLabel('What’s your name?').fill('Mây')
  await go(page).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
})

test('reduced motion from the device: no lift and no transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expectStill(page)
})

test('Reduce motion in Settings: no lift and no transition', async ({ page }) => {
  await button(page, 'For parents').click()
  const gate = page.getByRole('dialog', { name: 'A quick grown-up check' })
  const [, a, b] = (await gate.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate.getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate.getByRole('button', { name: 'Open Parent Hub' }).click()
  await button(page, 'Settings').click()
  await button(page, 'Reduce motion').click()
  await page.reload() // back to the start screen, setting kept
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
  await expectStill(page)
})

test('every button stays at least 48 × 48 on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const small = () =>
    page.locator('button:visible').evaluateAll((els) =>
      els.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 48 || r.height < 48).map((r) => `${r.width}×${r.height}`),
    )
  expect(await small()).toEqual([])
  await listenAndMatch(page)
  expect(await small()).toEqual([])
})

// p5-visual-screens 7.1: the restyled screens fit a phone — no sideways scroll, every button at least 48 × 48.
for (const [width, height] of [[390, 844], [360, 740]]) {
  test(`restyled screens fit ${width}×${height}`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    const fits = async (where: string) => {
      const sideways = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
      const small = await page.locator('main button:visible, dialog[open] button:visible').evaluateAll((els) =>
        els.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 47.5 || r.height < 47.5).map((r) => `${Math.round(r.width)}×${Math.round(r.height)}`),
      )
      expect({ where, sideways, small }).toEqual({ where, sideways: false, small: [] })
    }
    await newPlayer(page)
    await openLearn(page)
    await page.locator('.practice-lesson').filter({ has: page.getByText('Animals', { exact: true }) }).click()
    await fits('round picker')
    await page.locator('dialog .round').first().click()
    await fits('spoken card')
    await button(page, 'Show an example').click()
    await fits('spoken card with example')
    for (let i = 0; i < 6; i++) await button(page, 'On my own').click()
    await button(page, 'See my results').click()
    await fits('practice result')
    await button(page, 'Home').click()
    await page.getByRole('tab', { name: 'English' }).click()
    await page.locator('.practice-lesson').filter({ has: page.getByText('Is or are?', { exact: true }) }).click()
    await page.locator('dialog .round').first().click()
    await button(page, 'is').click()
    await button(page, 'Check').click()
    await fits('closed card')
    await button(page, 'Home').click()
    await goHome(page)
    await openQuest(page)
    await button(page, 'Start quest').click()
    await page.getByRole('button', { name: /^Stage 6,/ }).click()
    await fits('quest Try It Out')
    await button(page, 'Map').click()
    await page.getByRole('button', { name: /^Stage 4,/ }).click()
    await fits('quest Story Time')
    await button(page, 'Map').click()
    await page.getByRole('button', { name: /^My review list/ }).click()
    await fits('review list')
    await goHome(page)
    await button(page, 'For parents').click()
    const gate = page.getByRole('dialog', { name: 'A quick grown-up check' })
    await fits('grown-up check')
    const [, a, b] = (await gate.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
    await gate.getByRole('textbox').fill(String(Number(a) * Number(b)))
    await gate.getByRole('button', { name: 'Open Parent Hub' }).click()
    for (const name of ['Overview', 'Results', 'Practice progress', 'Quest report', 'Review plan', 'Backup', 'Device check', 'Settings', 'About']) {
      await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name }).click()
      await fits(`Parent Hub ${name}`)
    }
  })
}

// p5-visual-screens verify: with Extra large text on a small phone, names, words and counts never break inside a word.
test('Extra large text at 360×740: option chips and Get ready counts stay on one line', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.evaluate(() => localStorage.setItem('hk1:v1:settings', JSON.stringify({ v: 1, rev: 1, data: { text: 'xlarge', motion: 'device', effects: true } })))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-text', 'xlarge')
  /** Texts laid out on more than one line (a word split across lines). */
  const broken = (sel: string) =>
    page.locator(sel).evaluateAll((els) =>
      els.filter((e) => {
        const r = document.createRange()
        r.selectNodeContents(e)
        return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1
      }).map((e) => e.textContent),
    )
  await listenAndMatch(page)
  await button(page, 'Sue').click() // picked: the name and its tick
  expect(await broken('.options .chip')).toEqual([])
  await openTests(page)
  await page.getByRole('button', { name: /Mock Test 1/ }).click()
  expect(await broken('.ready-parts b')).toEqual([])
})
