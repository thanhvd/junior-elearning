// url-routing: every screen has a hash address; a reload keeps the place and the tab's player, a link opens its page after a
// player is chosen, Back/Forward follow the screens, an address that can't open goes to its area screen.
import { expect, test, type Page } from '@playwright/test'
import { newPlayer, openLearn, openTests } from './helpers.ts'

const hash = (page: Page) => page.evaluate(() => location.hash)
const go = (page: Page, h: string) => page.evaluate((x) => (location.hash = x), h)
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const keys = (page: Page, part: string) => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)), part)
const draft = (page: Page, testId: string) =>
  page.evaluate((id) => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))
    return k ? JSON.parse(localStorage.getItem(k)!).data : null
  }, testId)
const playing = (page: Page) => page.evaluate(() => {
  const a = (window as unknown as { __audio?: HTMLAudioElement }).__audio
  return !!a && !a.paused
})
async function start(page: Page, title: string, mode: 'No timer' | '40 min' = 'No timer') {
  await page.getByRole('button', { name: new RegExp(title) }).click()
  if (mode === '40 min') await ready(page).getByRole('button', { name: '40 min' }).click()
  const sound = ready(page).getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
}

test.describe('with a player', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await newPlayer(page)
  })

  test('the URL follows each screen; a dialog keeps it; Back goes to the screen before', async ({ page }) => {
    expect(await hash(page)).toBe('#/home')
    await openLearn(page)
    expect(await hash(page)).toBe('#/learn/speaking')
    await page.locator('.discovery-banner').filter({ hasText: 'Word Garden' }).click()
    expect(await hash(page)).toBe('#/words')
    await page.goBack()
    await expect(page.getByRole('tablist', { name: 'Practice areas' })).toBeVisible()
    expect(await hash(page)).toBe('#/learn/speaking')
    await page.goForward()
    await expect(page.getByRole('heading', { name: 'Science words' })).toBeVisible()
    await openTests(page)
    expect(await hash(page)).toBe('#/tests')
    await page.getByRole('button', { name: /Mock Test 1/ }).click()
    await expect(ready(page)).toBeVisible()
    expect(await hash(page)).toBe('#/tests')
    await page.goBack() // Back closes the dialog
    await expect(ready(page)).toHaveCount(0)
    expect(await keys(page, ':draft:')).toEqual([])
  })

  test('a reload keeps the player, the Learn tab and a pack panel', async ({ page }) => {
    await openLearn(page)
    await page.getByRole('tab', { name: 'Science' }).click()
    expect(await hash(page)).toBe('#/learn/science')
    await page.reload()
    await expect(page.getByRole('tab', { name: 'Science' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('heading', { name: 'Who’s playing today?' })).toHaveCount(0)
    await go(page, '#/tests/m3')
    const panel = page.getByRole('dialog', { name: /^Mock Test 3/ })
    await expect(panel).toBeVisible()
    await page.reload()
    await expect(panel).toBeVisible()
    expect(await hash(page)).toBe('#/tests/m3')
  })

  test('a reload in a timed test opens the same task with the same deadline', async ({ page }) => {
    await openTests(page)
    await start(page, 'Mock Test 2', '40 min')
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).locator('.person').nth(1).click()
    const before = await draft(page, 'mock-test-2')
    expect(before.deadlineAt).toBeGreaterThan(0)
    expect(await hash(page)).toBe('#/play/mock-test-2')
    await page.reload()
    await expect(page.getByRole('timer', { name: 'Time left' })).toBeVisible()
    const after = await draft(page, 'mock-test-2')
    expect(after.stageId).toBe(before.stageId)
    expect(after.question).toBe(before.question)
    expect(after.deadlineAt).toBe(before.deadlineAt)
    expect(after.startedAt).toBe(before.startedAt)
  })

  test('a reload on a result shows it again', async ({ page }) => {
    await openTests(page)
    await start(page, 'Science Mini Test')
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toBeVisible()
    expect(await hash(page)).toMatch(/^#\/results\/[\w-]+$/)
    const at = await hash(page)
    await page.reload()
    await expect(page.locator('.score')).toBeVisible()
    expect(await hash(page)).toBe(at)
  })

  test('an address that can’t open goes to its area screen and creates nothing', async ({ page }) => {
    await go(page, '#/results/missing')
    await expect.poll(() => hash(page)).toBe('#/history')
    await go(page, '#/play/quest-s3')
    await expect(page.getByRole('button', { name: 'Start quest' })).toBeVisible()
    expect(await hash(page)).toBe('#/quest')
    expect(await keys(page, ':draft:garden-quest')).toEqual([])
    await go(page, '#/abc')
    await expect.poll(() => hash(page)).toBe('#/home')
    await go(page, '#/play/no-such-test')
    await expect.poll(() => hash(page)).toBe('#/home')
    await go(page, '#/play/mock-test-1')
    await expect(ready(page)).toBeVisible()
    expect(await keys(page, ':draft:')).toEqual([])
  })

  test('a practice round opens by its address, as a tap would', async ({ page }) => {
    await go(page, '#/play/practice-P2C-r1')
    await expect(page.locator('main.play')).toBeVisible()
    expect(await keys(page, ':draft:practice-P2C-r1')).toHaveLength(1)
    expect(await hash(page)).toBe('#/play/practice-P2C-r1')
  })

  test('Back out of a test stops the sound and keeps the round', async ({ page }) => {
    await openTests(page)
    await start(page, 'Mock Test 1')
    await page.getByRole('button', { name: 'Play', exact: true }).first().click()
    await expect.poll(() => playing(page)).toBe(true)
    await page.goBack()
    await expect.poll(() => playing(page)).toBe(false)
    expect(await hash(page)).toBe('#/tests')
    await expect(page.getByRole('button', { name: /Mock Test 1/ }).first()).toContainText('Continue')
  })

  test('Switch player ends the tab’s player', async ({ page }) => {
    await page.getByRole('button', { name: 'Mây' }).click()
    await page.getByRole('button', { name: 'Switch player' }).click()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Who’s playing today?' })).toBeVisible()
  })
})

test('a new tab asks who is playing; a shared link opens its page after the player is chosen', async ({ page, context }) => {
  await page.goto('/')
  await newPlayer(page)
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.getByRole('heading', { name: 'Who’s playing today?' })).toBeVisible()
  await other.goto('/#/words')
  await other.reload()
  await expect(other.getByRole('heading', { name: 'Who’s playing today?' })).toBeVisible()
  expect(await hash(other)).toBe('#/words')
  await other.getByRole('button', { name: 'Mây' }).click()
  await expect(other.getByRole('heading', { name: 'Science words' })).toBeVisible()
  expect(await hash(other)).toBe('#/words')
  // The tab's player lives in this tab only: never in localStorage.
  expect(await keys(other, 'active')).toEqual([])
})

test('a device with no player: create one, then the linked pack opens', async ({ page }) => {
  await page.goto('/#/tests/m4')
  await page.getByLabel('What’s your name?').fill('Na')
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await expect(page.getByRole('dialog', { name: /^Mock Test 4/ })).toBeVisible()
  expect(await hash(page)).toBe('#/tests/m4')
})

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function pass(page: Page) {
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(gate(page)).toHaveCount(0)
}
async function openHub(page: Page) {
  await button(page, 'For parents').click()
  await pass(page)
}

test.describe('Hub addresses (url-routing D7)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await newPlayer(page)
  })

  test('a reload on Backup asks the check, then opens Backup; sections switch without it', async ({ page }) => {
    await openHub(page)
    await button(page, 'Backup').click()
    expect(await hash(page)).toBe('#/parent/backup')
    await page.reload()
    await expect(gate(page)).toBeVisible()
    expect(await hash(page)).toBe('#/parent/backup')
    await pass(page)
    await expect(page.getByRole('navigation', { name: 'Parent Hub' })).toBeVisible()
    await expect(page.locator('main.backup')).toBeVisible()
    await button(page, 'Settings').click()
    expect(await hash(page)).toBe('#/parent/settings')
    await page.goBack()
    await expect(page.locator('main.backup')).toBeVisible()
    await expect(gate(page)).toHaveCount(0)
  })

  test('closing the check lands on Home', async ({ page }) => {
    await page.evaluate(() => (location.hash = '#/parent/backup'))
    await expect(gate(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(gate(page)).toHaveCount(0)
    await expect.poll(() => hash(page)).toBe('#/home')
    await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  })

  test('Child home then Back asks a new check', async ({ page }) => {
    await openHub(page)
    await button(page, 'Child home').click()
    await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
    await page.goBack()
    await expect(gate(page)).toBeVisible()
    await pass(page)
    await expect(page.getByRole('navigation', { name: 'Parent Hub' })).toBeVisible()
    expect(await hash(page)).toBe('#/parent/overview')
  })
})

test('a reload on the first-visit screen asks who is playing once there are players', async ({ page }) => {
  await page.goto('/')
  await expect.poll(() => hash(page)).toBe('#/welcome')
  await page.evaluate(() => {
    const p = { profileId: crypto.randomUUID(), displayName: 'Bin', normalizedName: 'bin', avatarId: 'fox', createdAt: Date.now(), version: 1 }
    localStorage.setItem('hk1:v1:profiles', JSON.stringify({ v: 1, rev: 1, data: [p] }))
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Who’s playing today?' })).toBeVisible()
  expect(await hash(page)).toBe('#/players')
})

test('a tab whose player is no longer on this device asks who is playing', async ({ page }) => {
  await page.goto('/')
  await newPlayer(page)
  await page.evaluate(() => sessionStorage.setItem('hk1:v1:active', 'not-a-player-here'))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Who’s playing today?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Little Explorer home' })).toHaveCount(0)
})
