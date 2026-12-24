import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openTests } from './helpers.ts'

// Exam conditions: Get ready, the 40-minute clock (driven by page.clock) and the full-track player.
const MIN = 60_000

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await expect(page.getByRole('heading', { name: `Hello, ${name}!` })).toBeVisible()
  await openTests(page)
}
async function addPlayer(page: Page, from: string, to: string) {
  await page.getByRole('button', { name: from }).click()
  await page.getByRole('button', { name: 'Add a player' }).click()
  await newPlayer(page, to)
}
async function switchTo(page: Page, from: string, to: string) {
  await page.getByRole('button', { name: from }).click()
  await page.getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name: to }).click()
  await openTests(page)
}
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const timer = (page: Page) => page.getByRole('timer', { name: 'Time left' })
const player = (page: Page) => page.locator('.track-time')
const profileId = (page: Page, i = 0) => page.evaluate((n) => JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[n].profileId, i)
const draftKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':draft:')))
const draft = (page: Page, testId: string, who?: string) =>
  page.evaluate(
    ([id, p]) => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`) && (!p || x.includes(p)))
      return k ? JSON.parse(localStorage.getItem(k)!).data : null
    },
    [testId, who] as const,
  )
const records = (page: Page) =>
  page.evaluate(() =>
    Object.keys(localStorage)
      .filter((x) => x.includes(':attempt:'))
      .map((k) => ({ key: k, ...JSON.parse(localStorage.getItem(k)!).data })),
  )
const audio = (page: Page) =>
  page.evaluate(() => {
    const a = (window as unknown as { __audio?: HTMLAudioElement }).__audio
    return a ? { paused: a.paused, time: a.currentTime } : null
  })
const seek = (page: Page, t: number) => page.evaluate((x) => ((window as unknown as { __audio: HTMLAudioElement }).__audio.currentTime = x), t)
const seconds = async (page: Page) => {
  const [m, s] = (await timer(page).innerText()).split(':').map(Number)
  return m * 60 + s
}

/** Taps a test card and starts a new round from Get ready. */
async function start(page: Page, title: string, mode: 'No timer' | '40 min' = 'No timer') {
  await card(page, title).click()
  await expect(ready(page)).toBeVisible()
  if (mode === '40 min') await ready(page).getByRole('button', { name: '40 min' }).click()
  const sound = ready(page).getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
}
async function task(page: Page, n: number) {
  await page.getByRole('button', { name: 'All tasks' }).click()
  await check(page).locator('.person').nth(n - 1).click()
  await expect(check(page)).toHaveCount(0)
}
async function answerAlice(page: Page) {
  await page.getByRole('button', { name: 'Alice', exact: true }).click()
  await page.locator('[data-spot="red-dress-girl"]').click()
}

test.describe('Get ready', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await newPlayer(page)
  })

  test('T04: Start test waits for the sound check, and nothing is saved before it', async ({ page }) => {
    await card(page, 'Mock Test 1').click()
    await expect(ready(page)).toContainText('Mock Test 1')
    await expect(ready(page)).toContainText('Listening · 10 questions')
    await expect(ready(page)).toContainText('Reading & Writing · 38 questions')
    await expect(ready(page).getByRole('button', { name: 'No timer' })).toHaveAttribute('aria-pressed', 'true')
    await expect(ready(page)).toContainText('You can stop and come back later.')
    await ready(page).getByRole('button', { name: '40 min' }).click()
    await expect(ready(page)).toContainText('The clock keeps running if you leave.')
    await expect(ready(page).getByRole('button', { name: 'Start test' })).toBeDisabled()
    await page.keyboard.press('Escape')
    await expect(ready(page)).toHaveCount(0)
    expect(await draftKeys(page)).toEqual([])

    await card(page, 'Mock Test 1').click()
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await expect(ready(page)).toContainText('If you heard the voice, you’re ready.', { timeout: 20_000 })
    expect(await draftKeys(page)).toEqual([])
    const before = await page.evaluate(() => Date.now())
    await ready(page).getByRole('button', { name: 'Start test' }).click()
    const d = await draft(page, 'mock-test-1')
    expect(d.startedAt).toBeGreaterThanOrEqual(before)
    expect(d.startedAt - before).toBeLessThan(5000)
    expect(d.mode).toBe('untimed')
    expect(d.deadlineAt).toBeUndefined()
    await expect(page.locator('.clock')).toHaveText('No timer')
  })

  test('T04: a recording that will not load keeps Start test locked', async ({ page }) => {
    await page.route('**/task-1.mp3', (r) => r.abort())
    await card(page, 'Mock Test 1').click()
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await expect(ready(page)).toContainText('The sound didn’t play. Check your speakers, then try again.', { timeout: 20_000 })
    await expect(ready(page).getByRole('button', { name: 'Try again' })).toBeVisible()
    await expect(ready(page).getByRole('button', { name: 'Start test' })).toBeDisabled()
    await ready(page).getByRole('button', { name: 'Back' }).click()
    await expect(ready(page)).toHaveCount(0)
    expect(await draftKeys(page)).toEqual([])
  })

  test('iOS: a recording that never answers does not block Start test once the speaker test played (D5)', async ({ page }) => {
    await page.clock.install()
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await page.route('**/task-1.mp3', () => {}) // no answer at all, as when iOS never loads the metadata
    await card(page, 'Mock Test 1').click()
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await expect(ready(page).getByRole('button', { name: 'Listen…' })).toBeDisabled()
    await page.clock.fastForward('00:16') // the probe gives up after 15 s
    await expect(ready(page)).toContainText('If you heard the voice, you’re ready.', { timeout: 20_000 })
    await ready(page).getByRole('button', { name: 'Start test' }).click()
    await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
    expect(await draftKeys(page)).toHaveLength(1)
    await page.unrouteAll({ behavior: 'ignoreErrors' })
  })

  test('Science has no timer and no sound check; a round in progress opens straight away', async ({ page }) => {
    await card(page, 'Science Mini Test').click()
    await expect(ready(page)).toContainText('Take your time. You can come back later.')
    await expect(ready(page).getByRole('button', { name: '40 min' })).toHaveCount(0)
    await expect(ready(page).getByRole('button', { name: 'Test my sound' })).toHaveCount(0)
    await ready(page).getByRole('button', { name: 'Start test' }).click()
    await expect(page.locator('.clock')).toHaveText('No timer')
    // Keyboard: Check your work opens from All tasks and Escape puts focus back on it (not lost on the page).
    await page.getByRole('button', { name: 'All tasks' }).focus()
    await page.keyboard.press('Enter')
    await expect(check(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(check(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'All tasks' })).toBeFocused()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await card(page, 'Science Mini Test').click()
    await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
    await expect(ready(page)).toHaveCount(0)
  })

  test('Try again on Mock Test 2 goes through Get ready and links the new round', async ({ page }) => {
    await start(page, 'Mock Test 2')
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toBeVisible()
    const [first] = await records(page)
    expect(first).toMatchObject({ mode: 'untimed', reason: 'finished' })
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(ready(page)).toContainText('Mock Test 2')
    expect(await draftKeys(page)).toHaveLength(1) // the submitted one, not a new round
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
    const d = await draft(page, 'mock-test-2')
    expect(d).toMatchObject({ status: 'in-progress', parentAttemptId: first.attemptId })
  })
})

test.describe('the 40-minute clock', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-19T09:00:00') })
    await page.goto('/')
    await newPlayer(page)
  })

  test('§2 step 8 and T16: the clock runs from the deadline, through Home and a reload', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    const d = await draft(page, 'mock-test-1')
    expect(d.deadlineAt - d.startedAt).toBe(40 * MIN)
    expect(await seconds(page)).toBeGreaterThan(39 * 60 + 50)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(card(page, 'Mock Test 1')).toContainText('0/48 answered · 40 min left')
    const at = await page.evaluate(() => Date.now())
    await page.clock.fastForward('00:15')
    await card(page, 'Mock Test 1').click()
    const left = await seconds(page)
    expect(left).toBeLessThanOrEqual(Math.ceil((d.deadlineAt - at) / 1000) - 15)
    await page.clock.fastForward('02:00')
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await card(page, 'Mock Test 1').click()
    expect(await seconds(page)).toBeLessThanOrEqual(left - 120)
    expect((await draft(page, 'mock-test-1')).deadlineAt).toBe(d.deadlineAt)
  })

  test('T16: a No timer round never submits itself', async ({ page }) => {
    await start(page, 'Mock Test 2')
    await expect(page.locator('.clock')).toHaveText('No timer')
    await page.clock.fastForward('02:00:00')
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await expect(card(page, 'Mock Test 2')).toContainText('Continue')
    expect(await records(page)).toEqual([])
  })

  test('with 4:59 left the clock changes colour and says 5 minutes left, with no sound', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await expect(page.locator('.clock-low')).toHaveCount(0)
    const d = await draft(page, 'mock-test-1')
    await page.clock.pauseAt(d.deadlineAt - (4 * MIN + 59_000))
    await expect(timer(page)).toHaveText('4:59')
    await expect(page.locator('.clock-low')).toContainText('5 minutes left')
    const a = await audio(page)
    expect(a === null || a.paused).toBe(true)
  })

  test('T17: time up while Finish test? is open closes it and submits once', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await answerAlice(page)
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await expect(check(page)).toContainText('Finish test?')
    const d = await draft(page, 'mock-test-1')
    await page.clock.fastForward('40:00')
    await expect(page.locator('.score')).toBeVisible()
    await expect(check(page)).toHaveCount(0)
    const list = await records(page)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ attemptId: d.attemptId, mode: 'timed', reason: 'time-up', submittedAt: d.deadlineAt })
    expect(list[0].answers['M1.L1']).toEqual({ Alice: 'red-dress-girl' })
  })

  test('T17: a round that runs out under another player is submitted when its player comes back', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await addPlayer(page, 'Mây', 'Nắng')
    await page.clock.fastForward('41:00')
    await expect(card(page, 'Mock Test 1')).toContainText('48 questions')
    expect(await records(page)).toEqual([])
    await switchTo(page, 'Nắng', 'Mây')
    await expect(card(page, 'Mock Test 1')).not.toContainText('Continue')
    const [may, nang] = [await profileId(page, 0), await profileId(page, 1)]
    const list = await records(page)
    expect(list).toHaveLength(1)
    expect(list[0].key).toContain(may)
    expect(list.some((r) => r.key.includes(nang))).toBe(false)
  })

  test('T17: closed before the deadline, opened after it: one record at the deadline', async ({ page, context }) => {
    await start(page, 'Mock Test 1', '40 min')
    await answerAlice(page)
    const d = await draft(page, 'mock-test-1')
    await page.close()
    const later = await context.newPage()
    await later.clock.install({ time: new Date(d.deadlineAt + 60 * MIN) })
    await later.goto('/')
    await later.getByRole('button', { name: 'Mây' }).click()
    await openTests(later)
    await expect(card(later, 'Mock Test 1')).toBeVisible()
    await expect(card(later, 'Mock Test 1')).not.toContainText('Continue')
    const list = await records(later)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ reason: 'time-up', submittedAt: d.deadlineAt, answers: { 'M1.L1': { Alice: 'red-dress-girl' } } })
  })

  test('T18: Finish tapped twice right at the deadline makes one record and no new round', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await expect(check(page).getByRole('button', { name: 'Finish', exact: true })).toBeVisible()
    const d = await draft(page, 'mock-test-1')
    await page.clock.pauseAt(d.deadlineAt - 2000)
    await page.clock.setFixedTime(d.deadlineAt)
    // Both taps in one go, before the app redraws.
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('dialog button')].find((x) => x.textContent?.trim() === 'Finish') as HTMLButtonElement
      b.click()
      b.click()
    })
    await expect(page.locator('.score')).toBeVisible()
    const list = await records(page)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ attemptId: d.attemptId, reason: 'time-up', submittedAt: d.deadlineAt })
    expect(await draftKeys(page)).toHaveLength(1)
    expect(await draft(page, 'mock-test-1')).toMatchObject({ attemptId: d.attemptId, status: 'submitted' })
  })
})

test.describe('full-track player', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Audio is checked in Chromium')
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await newPlayer(page)
  })

  test('§2 step 2 and T03: each recording sits with its own picture and length', async ({ page }) => {
    await start(page, 'Mock Test 1')
    await expect(page.locator('.board img')).toHaveAttribute('src', /street\.jpg/)
    await expect(page.getByRole('button', { name: 'Nick · Example' })).toBeDisabled()
    await expect(player(page)).toHaveText('0:00 / 4:31')
    await expect(page.getByRole('button', { name: /^Listen/ })).toHaveCount(0)
    await task(page, 2)
    await expect(page.locator('.board img')).toHaveAttribute('src', /objects\.jpg/)
    await expect(player(page)).toHaveText('0:00 / 0:24')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await start(page, 'Mock Test 2')
    await expect(page.locator('.board img')).toHaveAttribute('src', /classroom\.jpg/)
    await expect(player(page)).toHaveText('0:00 / 4:33')
    await task(page, 2)
    await expect(page.locator('.board img')).toHaveAttribute('src', /trucks\.jpg/)
    await expect(player(page)).toHaveText('0:00 / 6:36')
  })

  test('T05: a new question keeps the recording playing; a new task stops it and keeps its place', async ({ page }) => {
    await start(page, 'Mock Test 1')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 70)
    await page.getByRole('button', { name: 'Question 3' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    const a = (await audio(page))!
    expect(a.paused).toBe(false)
    expect(a.time).toBeGreaterThanOrEqual(70)
    await page.getByRole('button', { name: 'Question 5' }).click()
    await page.getByRole('button', { name: 'Next task' }).click()
    await expect(page.locator('.board img')).toHaveAttribute('src', /objects\.jpg/)
    expect((await audio(page))!.paused).toBe(true)
    const at = (await draft(page, 'mock-test-1')).audio['M1.L1'].at
    expect(at).toBeGreaterThanOrEqual(70)
    expect(at).toBeLessThan(80)
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(player(page)).toHaveText(/^1:1\d \/ 4:31$/)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    expect((await audio(page))!.time).toBeGreaterThanOrEqual(at - 0.5)
  })

  test('a timed round plays each recording once', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await task(page, 2)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 22)
    await expect(page.getByRole('button', { name: 'Played' })).toBeDisabled({ timeout: 10_000 })
    await expect(page.getByRole('button', { name: 'Start again' })).toHaveCount(0)
    expect((await draft(page, 'mock-test-1')).audio['M1.L2']).toMatchObject({ done: true })
  })

  test('a timed round never loses unheard audio: a dialog, a hidden page or a reload resumes from the place', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 60)
    await expect.poll(async () => (await audio(page))!.time).toBeGreaterThan(60)
    // An accidental tap on All tasks opens a dialog: the recording stops and keeps its place.
    await page.getByRole('button', { name: 'All tasks' }).click()
    expect((await audio(page))!.paused).toBe(true)
    await check(page).getByRole('button', { name: 'Back' }).click()
    await expect(player(page)).toHaveText(/^1:0\d \/ 4:31$/)
    await expect(page.getByRole('button', { name: 'Start again' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    expect((await audio(page))!.time).toBeGreaterThanOrEqual(60)
    // The page is hidden (screen locked, another app): it stops and saves the place.
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect((await audio(page))!.paused).toBe(true)
    const at = (await draft(page, 'mock-test-1')).audio['M1.L1'].at
    expect(at).toBeGreaterThanOrEqual(60)
    // A reload: the place is still there, Play goes on from it, never from 0:00 and never "Played".
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await card(page, 'Mock Test 1').click()
    await expect(player(page)).toHaveText(/^1:0\d \/ 4:31$/)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    expect((await audio(page))!.time).toBeGreaterThanOrEqual(at - 0.5)
  })

  test('No timer: Start again plays from the beginning', async ({ page }) => {
    await start(page, 'Mock Test 1')
    await task(page, 2)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 22)
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible({ timeout: 10_000 })
    await page.getByRole('button', { name: 'Start again' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    expect((await audio(page))!.time).toBeLessThan(3)
  })

  test('an error mid-recording keeps the answers, marks the round and plays on from its place', async ({ page }) => {
    await start(page, 'Mock Test 1', '40 min')
    await answerAlice(page)
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 60)
    await expect.poll(async () => (await audio(page))!.time).toBeGreaterThan(60)
    // The network drops: further requests fail and the element reports an error.
    await page.route('**/*.mp3', (r) => r.abort())
    await page.evaluate(() => (window as unknown as { __audio: HTMLAudioElement }).__audio.dispatchEvent(new Event('error')))
    await expect(page.getByText('The recording didn’t play. Tap Try again.')).toBeVisible()
    const d = await draft(page, 'mock-test-1')
    expect(d.audio['M1.L1'].errors).toBe(1)
    expect(d.audio['M1.L1'].at).toBeGreaterThanOrEqual(60)
    expect(d.answers).toEqual({ 'M1.L1': { Alice: 'red-dress-girl' } })
    await page.unroute('**/*.mp3')
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    expect((await audio(page))!.time).toBeGreaterThanOrEqual(d.audio['M1.L1'].at - 0.5)
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toBeVisible()
    expect((await records(page))[0]).toMatchObject({ reason: 'finished', audioIssue: true })
  })

  test('T20: each player keeps their own place, and switching player stops the sound', async ({ page }) => {
    await start(page, 'Mock Test 2')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 60)
    await page.getByRole('button', { name: 'Pause' }).click()
    await expect(player(page)).toHaveText(/^1:0\d \/ 4:33$/)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await addPlayer(page, 'Mây', 'Nắng')
    await start(page, 'Mock Test 2')
    await page.getByRole('button', { name: 'Play' }).click()
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
    await seek(page, 20)
    await page.getByRole('button', { name: 'Nắng' }).click()
    expect((await audio(page))!.paused).toBe(true) // the menu is a dialog: stopped at once
    await page.getByRole('button', { name: 'Switch player' }).click()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await card(page, 'Mock Test 2').click()
    await expect(player(page)).toHaveText(/^1:0\d \/ 4:33$/)
    await switchTo(page, 'Mây', 'Nắng')
    await card(page, 'Mock Test 2').click()
    await expect(player(page)).toHaveText(/^0:2\d \/ 4:33$/)
    expect((await audio(page))!.paused).toBe(true)
  })
})
