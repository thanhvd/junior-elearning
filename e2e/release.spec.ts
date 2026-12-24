// p5-release-gate D5: the release cases not covered elsewhere — U02 (switching player while sound plays), U04 (keyboard
// only, start to finish), U03 (360 px + Extra large, and 640×400 ≈ 1280×800 at 200% zoom) and the data contract a
// rollback depends on. Chromium and WebKit, dev server.
import { expect, type Locator, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { newPlayer, openTests } from './helpers.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
const audio = (page: Page) => page.evaluate(() => {
  const a = (window as unknown as { __audio?: HTMLAudioElement }).__audio
  return a ? { paused: a.paused, time: a.currentTime } : null
})
const keys = (page: Page, part: string) => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)), part)

async function startTest(page: Page, title: string) {
  await openTests(page)
  await card(page, title).click()
  const sound = ready(page).getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(button(page, 'All tasks')).toBeVisible()
}
async function openHub(page: Page) {
  await button(page, 'For parents').click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(nav(page)).toBeVisible()
}
async function switchTo(page: Page, name: string) {
  await page.locator('header .profile').click()
  await button(page, 'Switch player').click()
  await page.getByRole('button', { name }).click()
}

test('U02: switching player while a recording or the read-aloud voice plays stops both, keeps the place, and shows the new player nothing of the old', async ({ page }) => {
  // Headless browsers have no voices: a fake speechSynthesis that keeps "speaking" until cancel().
  await page.addInitScript(() => {
    let speaking = false
    const synth = {
      get speaking() { return speaking },
      getVoices: () => [{ lang: 'en-GB', localService: true, name: 'gb' }],
      addEventListener() {},
      removeEventListener() {},
      speak() { speaking = true },
      cancel() { speaking = false },
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
    Object.assign(window, { SpeechSynthesisUtterance: class { lang = ''; constructor(public text: string) {} } })
  })
  await page.goto('/')
  await newPlayer(page, 'Mây')
  await startTest(page, 'Mock Test 2')
  await button(page, 'Play').click()
  await expect(button(page, 'Pause')).toBeVisible()
  await page.evaluate(() => ((window as unknown as { __audio: HTMLAudioElement }).__audio.currentTime = 60))
  await expect(page.locator('.track-time')).toHaveText(/^1:0\d \/ 4:33$/)
  await page.locator('header .profile').click()
  expect((await audio(page))!.paused).toBe(true) // stopped as soon as the player menu opens
  await button(page, 'Add a player').click()
  await newPlayer(page, 'Nắng')
  expect((await audio(page))!.paused).toBe(true)

  // The new player: no draft, no answers of Mây.
  const [mayId, nangId] = await page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data.map((p: { profileId: string }) => p.profileId))
  expect(await keys(page, `${nangId}:draft:`)).toEqual([])
  expect(await keys(page, `${mayId}:draft:mock-test-2`)).toHaveLength(1)
  await openTests(page)
  await expect(card(page, 'Mock Test 2')).not.toContainText('Continue')

  // The voice: Nắng listens to a Speaking question, then opens the player menu.
  await page.getByRole('button', { name: 'Little Explorer home' }).click()
  await page.getByRole('region', { name: 'What shall we do?' }).getByRole('button', { name: /^Learn/ }).click()
  await page.getByRole('tab', { name: 'Speaking' }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText('Describe the Picture', { exact: true }) }).click()
  await button(page, 'Listen to the question').click()
  await expect.poll(() => page.evaluate(() => speechSynthesis.speaking)).toBe(true) // after the sound output wakes (≤ 0.4 s)
  await switchTo(page, 'Mây')
  expect(await page.evaluate(() => speechSynthesis.speaking)).toBe(false)

  // Back to Mây: the round is where it was left.
  await openTests(page)
  await expect(card(page, 'Mock Test 2')).toContainText('Continue')
  await card(page, 'Mock Test 2').click()
  await expect(page.locator('.track-time')).toHaveText(/^1:0\d \/ 4:33$/)
  expect((await audio(page))!.paused).toBe(true)
})

/** The focused element shows a ring: an outline or a box-shadow. */
const ringed = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null
    if (!el || el === document.body) return 'body'
    // The name box draws its ring on its frame (.entry:focus-within), as in the prototype.
    const s = getComputedStyle(el.closest('.entry') ?? el)
    const ok = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== 'none'
    return ok ? '' : `${el.tagName.toLowerCase()}.${el.className} "${(el.getAttribute('aria-label') ?? el.getAttribute('placeholder') ?? el.textContent ?? '').trim().slice(0, 40)}"`
  })
/** Presses Tab (only the keyboard) until `target` has focus; every stop on the way must show its focus ring. */
async function tabTo(page: Page, target: Locator, unringed: string[], max = 120) {
  for (let n = 0; n < max; n++) {
    await page.keyboard.press('Tab')
    const r = await ringed(page)
    if (r && r !== 'body') unringed.push(r)
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return
  }
  throw new Error(`Tab never reached ${target}`)
}

test('U04: keyboard only — a new player, Discovery Garden, one answer, Check your work opened and closed, Finish, My results; focus always visible', async ({ page }) => {
  await page.goto('/')
  const unringed: string[] = []
  await tabTo(page, page.getByLabel('What’s your name?'), unringed)
  await page.keyboard.type('Mây')
  await tabTo(page, button(page, 'Let’s go!'), unringed)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()

  await tabTo(page, page.getByRole('region', { name: 'What shall we do?' }).getByRole('button', { name: /^Learn/ }), unringed)
  await page.keyboard.press('Enter')
  await tabTo(page, page.getByRole('button', { name: /^Discovery Garden/ }), unringed)
  await page.keyboard.press('Enter')
  await tabTo(page, button(page, 'Start'), unringed)
  await page.keyboard.press('Enter')
  await tabTo(page, button(page, 'Anna'), unringed)
  await page.keyboard.press('Space')
  await expect(button(page, 'Anna')).toHaveAttribute('aria-pressed', 'true')
  await tabTo(page, page.locator('[data-spot="board-girl"]'), unringed)
  await page.keyboard.press('Space')
  await expect(page.locator('[data-spot="board-girl"]')).toHaveAccessibleName('Person F, Anna')

  await tabTo(page, button(page, 'All tasks'), unringed)
  await page.keyboard.press('Enter')
  await expect(check(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(check(page)).toHaveCount(0)
  await expect(button(page, 'All tasks')).toBeFocused() // focus comes back, not lost on the page
  await page.keyboard.press('Enter')
  await tabTo(page, check(page).getByRole('button', { name: 'Finish test' }), unringed)
  await page.keyboard.press('Enter')
  await tabTo(page, check(page).getByRole('button', { name: 'Finish', exact: true }), unringed)
  await page.keyboard.press('Enter')
  await expect(page.locator('.score')).toBeVisible()
  await tabTo(page, button(page, 'My results'), unringed)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: /results/i }).first()).toBeVisible()
  expect(unringed).toEqual([])
})

/** Scrolls the main button of the screen into view: it must be reachable and fully inside the window, with no sideways scroll. */
async function fits(page: Page, what: string, main: Locator) {
  expect(await noSideScroll(page), `${what}: no sideways scroll`).toBe(true)
  // Measured in the page (Extra large is a CSS zoom). A box scrolled sideways to show it means a clipped button.
  const box = await main.evaluate((el) => {
    el.scrollIntoView({ block: 'center' })
    const r = el.getBoundingClientRect()
    let clipped = false
    for (let a = el.parentElement; a; a = a.parentElement) clipped ||= a.scrollLeft > 0
    return { width: r.width, top: r.top, left: r.left, bottom: r.bottom, right: r.right, inside: !clipped && r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 }
  })
  expect(box.width, `${what}: main button shown`).toBeGreaterThan(0)
  expect(box.inside, `${what}: main button in view ${JSON.stringify(box)}`).toBe(true)
}

for (const [label, width, height, text] of [['360×800, Extra large', 360, 800, 'xlarge'], ['640×400 (1280×800 at 200%), Normal', 640, 400, 'normal']] as const)
  test(`U03: ${label} — Today, Garden, a listening task, Check your work, Parent Hub, Backup and Device check keep their main button and never scroll sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate((text) => localStorage.setItem('hk1:v1:settings', JSON.stringify({ v: 1, rev: 1, data: { text, motion: 'device', effects: true } })), text)
    await page.reload()
    await newPlayer(page)
    expect(await page.evaluate(() => document.documentElement.dataset.text)).toBe(text)
    await fits(page, 'Today', button(page, 'Start today’s plan'))
    await page.getByRole('region', { name: 'What shall we do?' }).getByRole('button', { name: /^Learn/ }).click()
    await page.getByRole('button', { name: /^Discovery Garden/ }).click()
    await fits(page, 'Garden', button(page, 'Start'))
    await button(page, 'Little Explorer home').click()
    await startTest(page, 'Mock Test 1')
    await expect.poll(() => page.locator('img[src*="street"]').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
    await fits(page, 'Listening task', button(page, 'Play'))
    await button(page, 'All tasks').click()
    await fits(page, 'Check your work', check(page).getByRole('button', { name: 'Finish test' }))
    expect(await check(page).evaluate((d) => d.getBoundingClientRect().right <= window.innerWidth)).toBe(true)
    await page.keyboard.press('Escape')
    await button(page, 'Home').click()
    await openHub(page)
    await fits(page, 'Parent Hub', nav(page).getByRole('button', { name: 'Child home' }))
    await nav(page).getByRole('button', { name: 'Backup' }).click()
    await fits(page, 'Backup', button(page, 'Export all family data'))
    await nav(page).getByRole('button', { name: 'Device check' }).click()
    await fits(page, 'Device check', button(page, 'Save for offline use'))
  })

test('rollback contract: what this build saves keeps envelope v: 1 and records at schemaVersion: 1 (backup files 2), and the same records opened in a fresh browser show the player, the round in progress and the result', async ({ page, browser }) => {
  await page.goto('/')
  await newPlayer(page)
  // A finished Discovery Garden (one answer) and a Mock Test 1 in progress.
  await page.getByRole('region', { name: 'What shall we do?' }).getByRole('button', { name: /^Learn/ }).click()
  await page.getByRole('button', { name: /^Discovery Garden/ }).click()
  await button(page, 'Start').click()
  await button(page, 'Anna').click()
  await page.locator('[data-spot="board-girl"]').click()
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish test' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
  await button(page, 'Little Explorer home').click()
  await startTest(page, 'Mock Test 1')
  await button(page, 'Alice').click()
  await page.locator('[data-spot="red-dress-girl"]').click()
  await button(page, 'Home').click()

  const saved: Record<string, string> = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('hk1:v1:')).map((k) => [k, localStorage.getItem(k)!])))
  const records = Object.entries(saved).filter(([k]) => /:(profiles|active|settings|attempt:|draft:|review:)/.test(k) || k === 'hk1:v1:profiles')
  expect(records.some(([k]) => k.includes(':attempt:'))).toBe(true)
  expect(records.some(([k]) => k.endsWith(':draft:mock-test-1'))).toBe(true)
  for (const [k, text] of records) {
    if (k === 'hk1:v1:active') continue
    const env = JSON.parse(text)
    expect(env.v, k).toBe(1)
    expect(Number.isInteger(env.rev), k).toBe(true)
    if (env.data && typeof env.data === 'object' && 'schemaVersion' in env.data) expect(env.data.schemaVersion, k).toBe(1)
  }
  // A backup made now is schemaVersion 2 (p6-history-parent-hub D6: adds speak: tries); builds before it refuse it as newer,
  // so a rollback keeps the device records above but not files exported after this build (deploy/README.md).
  await openHub(page)
  await nav(page).getByRole('button', { name: 'Backup' }).click()
  const [d] = await Promise.all([page.waitForEvent('download'), button(page, 'Export all family data').click()])
  const file = JSON.parse(await (await d.createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8')))
  expect(file).toMatchObject({ format: 'little-explorer-backup', schemaVersion: 2 })

  // Same origin, another build: only the saved records carry over.
  const other = await browser.newContext({ viewport: { width: 1024, height: 768 } })
  const p2 = await other.newPage()
  await p2.goto(page.url().replace(/\/[^/]*$/, '/'))
  await p2.evaluate((s) => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)), saved)
  await p2.reload()
  await p2.getByRole('button', { name: 'Mây' }).click()
  await expect(p2.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  await openTests(p2)
  await expect(card(p2, 'Mock Test 1')).toContainText('Continue')
  await card(p2, 'Mock Test 1').click()
  await expect(p2.locator('[data-spot="red-dress-girl"]')).toHaveAccessibleName(/Alice/)
  await button(p2, 'Home').click()
  await button(p2, 'My results').click()
  await expect(p2.getByText('Discovery Garden').first()).toBeVisible()
  await other.close()
})
