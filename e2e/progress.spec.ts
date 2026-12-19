// p3-progress-links: progress rebuilt from records, seeds, My results filters, and links from test results to practice.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const load = (f: string) => JSON.parse(readFileSync(`src/content/${f}.json`, 'utf8'))
const science = load('science-mini-test')
const mock2 = load('mock-test-2')

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const kicker = (page: Page) => page.locator('main .kicker').first()
const option = (page: Page, name: string) => page.getByRole('group', { name: 'Answers' }).getByRole('button', { name, exact: true })
const block = (page: Page) => page.locator('.banner').filter({ hasText: 'Quick practice' })
const seeds = (page: Page) => page.locator('.seeds')
const records = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))
/** Garden → Practice Garden → tab → lesson (→ round). */
async function open(page: Page, area: string, title: string, round?: string) {
  if (await block(page).isVisible()) await block(page).getByRole('button', { name: 'Quick practice' }).click()
  await page.getByRole('tab', { name: area }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText(title, { exact: true }) }).click()
  if (round) await page.locator('.round').filter({ hasText: round }).click()
}
async function skipAll(page: Page) {
  while (!(await button(page, 'See my results').isVisible())) await button(page, (await button(page, 'Skip').isVisible()) ? 'Skip' : 'Next').click()
  await button(page, 'See my results').click()
  await expect(page.getByText('You finished the round!')).toBeVisible()
}
async function reenter(page: Page, name = 'Mây') {
  await page.reload()
  await page.getByRole('button', { name }).click()
}

/** Answers from the keys: one letter per item, R right, W wrong, anything else blank (choice and label tasks only). */
function answersFor(c: any, plan: Record<string, string>) {
  const out: Record<string, Record<string, unknown>> = {}
  for (const g of c.groups) {
    const a: Record<string, unknown> = {}
    g.items.forEach((it: any, i: number) => {
      const s = plan[g.id]?.[i]
      if (s !== 'R' && s !== 'W') return
      if (g.type === 'label') a[it.ref] = s === 'R' ? g.key[it.ref] : g.labels.find((l: any) => l.id !== g.key[it.ref]).id
      else if (g.type === 'choice') a[it.id] = s === 'R' ? it.key : (it.options ?? g.options).find((o: string) => o !== it.key)
      else if (g.type === 'write') a[it.id] = s === 'R' ? it.key : 'qq'
    })
    if (Object.keys(a).length) out[g.id] = a
  }
  return out
}
/** A new round of a practice test with these answers in its draft, then Finish. Starts and ends on the garden's results. */
async function submitTest(page: Page, c: any, plan: Record<string, string>) {
  await page.getByRole('button', { name: new RegExp(c.title) }).click()
  const ready = page.getByRole('dialog', { name: 'Get ready' })
  const sound = ready.getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
  await page.evaluate(
    ([id, answers]) => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))!
      const env = JSON.parse(localStorage.getItem(k)!)
      localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, answers } }))
    },
    [c.testId, answersFor(c, plan)] as const,
  )
  await reenter(page)
  await page.getByRole('button', { name: new RegExp(c.title) }).click()
  const dialog = page.getByRole('dialog', { name: 'Check your work' })
  await page.getByRole('button', { name: 'All tasks' }).click()
  await dialog.getByRole('button', { name: 'Finish test' }).click()
  await dialog.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}
const testRecord = async (page: Page, testId: string) => JSON.stringify((await records(page)).find((r) => r.testId === testId))
// S.A3 has one wrong label; every other task is right.
const sciencePlan = { 'S.A1': 'RRR', 'S.A2': 'RR', 'S.A3': 'WRRR', 'S.B1': 'RRRRRRR', 'S.B2': 'RRRR', 'S.C1': 'RRRR', 'S.C2': 'RRRR', 'S.C3': 'RR' }

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await newPlayer(page)
})

test('Progress lists a card whose answer was shown, with its source, and opens its lesson (2.1, QA15)', async ({ page }) => {
  await open(page, 'English', 'Is or are?', 'Cards 1–5')
  await option(page, 'is').click() // the key is "are"
  await button(page, 'Check').click()
  await button(page, 'Check').click()
  await expect(page.getByText('The answer is are.')).toBeVisible()
  await skipAll(page)
  await expect(seeds(page)).toHaveText('+1 seed')
  await button(page, 'Home').click()
  await expect(seeds(page)).toHaveText('1 seed')

  await button(page, 'Progress').click()
  const row = page.locator('.progress-row').filter({ hasText: 'E8-01' })
  await expect(row).toHaveText(/^E8-01 · Answer shown · Is or are\? · E \/ .+Practise$/)
  await expect(page.locator('.progress-area').filter({ hasText: 'English' })).toContainText('Seen · 1/')
  await expect(page.locator('.progress-area').filter({ hasText: 'Speaking' })).toContainText('First try · Not assessed')
  await expect(page.locator('.progress-row').filter({ hasText: 'E8-02 · Skipped' })).toBeVisible() // Not checked yet
  await row.getByRole('button', { name: /^Practise/ }).click()
  await expect(page.getByRole('heading', { name: 'Is or are?' })).toBeVisible()

  await reenter(page)
  await open(page, 'English', 'Is or are?')
  await button(page, 'Back').click()
  await expect(seeds(page)).toHaveText('1 seed')
  await button(page, 'Progress').click()
  await expect(page.locator('.progress-row').filter({ hasText: 'E8-01 · Answer shown' })).toBeVisible()
  await button(page, 'Back').click()
  await button(page, 'Home').click()
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'My results' }).click()
    await page.locator('.round').first().click()
    await expect(seeds(page)).toHaveText('+1 seed')
    await button(page, 'Home').click()
    await expect(seeds(page)).toHaveText('1 seed')
    await button(page, 'Home').click()
  }
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith(':progress')))).toEqual([])

  // Take the record away by hand: everything is worked out again from what is left.
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).forEach((k) => localStorage.removeItem(k)))
  await reenter(page)
  await block(page).getByRole('button', { name: 'Quick practice' }).click()
  await expect(seeds(page)).toHaveText('0 seeds')
  await button(page, 'Progress').click()
  await expect(page.getByText('Nothing to practise yet.')).toBeVisible()
})

test('My results filters by tests and by area, from the keyboard too (3.1)', async ({ page }) => {
  await submitTest(page, science, {})
  await button(page, 'Home').click()
  await open(page, 'Speaking', 'Animals', 'Cards 1–6')
  await skipAll(page)
  await button(page, 'Home').click()
  await open(page, 'Science', 'Living or non-living?')
  await skipAll(page)

  await page.getByRole('button', { name: 'My results' }).click()
  const rows = page.locator('main .round')
  await expect(button(page, 'All')).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveCount(3)
  await button(page, 'Tests').click()
  await expect(rows).toHaveText([/^Science Mini Test · Round 1/])
  await button(page, 'Speaking').focus()
  await page.keyboard.press('Enter')
  await expect(button(page, 'Speaking')).toHaveAttribute('aria-pressed', 'true')
  await expect(rows).toHaveText([/^Animals · Cards 1–6/])
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(rows).toHaveText([/^Living or non-living\?/])
  await button(page, 'English').click()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})

test('Practise this skill from the Science Mini Test links the new round and changes nothing in the test (4.2, QA13)', async ({ page }) => {
  // A round of Plant parts already open: following the link continues it and keeps it unlinked.
  await open(page, 'Science', 'Plant parts')
  await button(page, 'Skip').click()
  await button(page, 'Home').click()
  await button(page, 'Home').click()

  await submitTest(page, science, sciencePlan)
  const score = await page.locator('.score').textContent()
  const before = await testRecord(page, science.testId)
  const testId = JSON.parse(before).attemptId
  await expect(page.getByRole('button', { name: /^Practise this skill/ })).toHaveCount(1) // tasks all right have none
  await page.getByRole('button', { name: 'Practise this skill: Label the plant.' }).click()
  await expect(kicker(page)).toHaveText('Plant parts · Card 2/4')
  await skipAll(page)
  expect((await records(page)).find((r) => r.lessonId === 'S1D').sourceAttemptId).toBeUndefined()

  // A new round from the link carries the test round's id.
  await page.getByRole('button', { name: 'My results' }).click()
  await page.locator('.round').filter({ hasText: 'Science Mini Test' }).click()
  await expect(page.getByText('Practice from this test')).toHaveCount(0)
  await page.getByRole('button', { name: 'Practise this skill: Label the plant.' }).click()
  await expect(kicker(page)).toHaveText('Plant parts · Card 1/4')
  await skipAll(page)
  const linked = (await records(page)).filter((r) => r.sourceAttemptId === testId)
  expect(linked).toHaveLength(1)

  await page.getByRole('button', { name: 'My results' }).click()
  await page.locator('.round').filter({ hasText: 'Science Mini Test' }).click()
  await expect(page.locator('.score')).toHaveText(score!)
  await expect(page.getByRole('heading', { name: 'Practice from this test' })).toBeVisible()
  await page.locator('.round').filter({ hasText: 'Plant parts · Round 2' }).click()
  await expect(page.getByText('You finished the round!')).toBeVisible()
  expect(await testRecord(page, science.testId)).toBe(before)
})

test('Practise speaking from Mock Test 2 keeps Speaking not assessed (4.2, QA13)', async ({ page }) => {
  await submitTest(page, mock2, {})
  await expect(page.locator('.score')).toHaveText('0/43')
  const before = await testRecord(page, mock2.testId)
  await page.getByRole('button', { name: 'Practise speaking' }).click()
  await expect(page.getByRole('tab', { name: 'Speaking' })).toHaveAttribute('aria-selected', 'true')
  await page.locator('.practice-lesson').filter({ has: page.getByText('Questions and answers', { exact: true }) }).click()
  await page.locator('.round').filter({ hasText: 'Cards 1–5' }).click()
  while (await button(page, 'Not assessed').isEnabled().catch(() => false)) {
    await button(page, 'Not assessed').click()
    if (await button(page, 'See my results').isVisible()) break
  }
  await button(page, 'See my results').click()
  await button(page, 'Home').click()
  await button(page, 'Home').click()
  await page.getByRole('button', { name: 'My results' }).click()
  await page.locator('.round').filter({ hasText: 'Mock Test 2' }).click()
  await expect(page.getByText('Speaking · Not assessed')).toBeVisible()
  await expect(page.locator('.score')).toHaveText('0/43')
  await expect(page.locator('.round').filter({ hasText: 'Questions and answers · Round 1' })).toBeVisible()
  expect(await testRecord(page, mock2.testId)).toBe(before)
})

test('another player with the same name never shows in this player’s test results', async ({ page }) => {
  await submitTest(page, science, sciencePlan)
  const testId = JSON.parse(await testRecord(page, science.testId)).attemptId
  await page.locator('header .profile').click()
  await page.getByRole('button', { name: 'Add a player' }).click()
  await newPlayer(page)
  await page.getByRole('dialog', { name: 'Is this you?' }).getByRole('button', { name: 'Make a new profile' }).click()
  // The second Mây's round claims the first Mây's test round.
  await page.evaluate((testId) => {
    const second = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[1].profileId
    const r = { attemptId: 'other', profileId: second, testId: 'practice-S1D-r1', title: 'Plant parts', contentVersion: 'x', startedAt: 1, submittedAt: 2, mode: 'practice', answers: {}, score: { correct: 0, total: 0, wrong: 0, blank: 0 }, groups: [], lessonId: 'S1D', round: 1, cardRange: [1, 4], sourceAttemptId: testId, cards: [{ id: 'S1D-01', kind: 'closed', prompt: 'x', answer: 'x', outcome: 'skipped' }] }
    localStorage.setItem(`hk1:v1:${second}:attempt:other`, JSON.stringify({ v: 1, rev: 1, data: r }))
  }, testId)
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).nth(1).click()
  await page.getByRole('button', { name: 'My results' }).click()
  await expect(page.locator('.round')).toHaveText([/^Plant parts/]) // the second Mây has only their own round
  await page.locator('header .profile').click()
  await page.getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name: 'Mây' }).first().click()
  await page.getByRole('button', { name: 'My results' }).click()
  await page.locator('.round').filter({ hasText: 'Science Mini Test' }).click()
  await expect(page.getByRole('button', { name: /^Practise this skill/ })).toHaveCount(1)
  await expect(page.getByText('Practice from this test')).toHaveCount(0)
})

test('Progress, filters and test links fit a small phone with big buttons (QA14)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await submitTest(page, science, sciencePlan)
  await page.getByRole('button', { name: 'Practise this skill: Label the plant.' }).click()
  await skipAll(page)
  const fits = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    for (const h of await page.locator('main button').evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(48)
  }
  await button(page, 'Home').click()
  await button(page, 'Progress').click()
  await expect(page.locator('.progress-row').first()).toBeVisible()
  await fits()
  await button(page, 'Back').click()
  await button(page, 'Home').click()
  await page.getByRole('button', { name: 'My results' }).click()
  await fits()
  await page.locator('.round').filter({ hasText: 'Science Mini Test' }).click()
  await expect(page.getByText('Practice from this test')).toBeVisible()
  await fits()
})
