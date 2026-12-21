// p6-coach-every-card (owner 2026-12-21: every spoken card lets the child speak): with the Coach on for the player, every
// spoken card starts as the Coach card of Garden Quest stage 7 (A4), then turns to the grown-up's rating. FAKE recognition
// and the synthetic microphone of coach-helpers.ts; cards without an approved rubric never reach recognition ("Parent check").
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { button, keys, openCoach, speak, status, stubCoach } from './coach-helpers.ts'
import { openLearn, openQuest, openTests } from './helpers.ts'

const oral = JSON.parse(readFileSync('src/content/mock-tests/mock-test-3-oral.json', 'utf8'))
const coachCard = (page: Page) => page.locator('.stage-coach')
const transcribed = (page: Page) => page.evaluate(() => (window as unknown as { __asked?: string[] }).__asked ?? [])
const records = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))

/** Practice Garden → tab → lesson (→ the first round when the lesson asks for one). */
async function lesson(page: Page, area: string, title: string) {
  await openLearn(page)
  await page.getByRole('tab', { name: area }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText(title, { exact: true }) }).click()
}

test.beforeEach(async ({ page }) => {
  await stubCoach(page)
  // Which items the FAKE recognition was asked about: a card without a rubric must never be among them.
  await page.addInitScript(() => {
    const w = window as unknown as { __coachFakeAsr: { reply: (id: string) => unknown }; __asked: string[] }
    w.__asked = []
    const reply = w.__coachFakeAsr.reply
    w.__coachFakeAsr.reply = (id: string) => (w.__asked.push(id), reply(id))
  })
})

test('English: an EV1 card starts with Tap to speak; Parent check, no recognition; then the grown-up rates, "No recording" stays', async ({ page }) => {
  await openCoach(page)
  await lesson(page, 'English', 'Actions and body parts')
  await page.locator('.round').first().click()
  await expect(coachCard(page).getByText('Card 1 of 6')).toBeVisible()
  await expect(coachCard(page).locator('aside .option span')).toHaveText(['EV1-01', 'EV1-02', 'EV1-03', 'EV1-04', 'EV1-05', 'EV1-06'])
  await expect(coachCard(page).locator('aside .option b').first()).toContainText('Actions and body parts')
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  await speak(page, 'Clap your hands.')
  await expect(status(page).locator('.tag')).toHaveText('Parent check')
  await expect(status(page)).toContainText('Ask a grown-up to check your answer.')
  await expect(status(page).getByText('I heard')).toHaveCount(0)
  await expect(button(page, '🔊 Hear myself')).toBeEnabled()
  expect(await transcribed(page)).toEqual([]) // no rubric: the words are never read
  await button(page, 'Next →').click()
  await expect(page.getByRole('group', { name: 'How did it go?' })).toBeVisible()
  await expect(page.getByText('No recording', { exact: true })).toBeVisible()
  await expect(button(page, 'Speak with Little Explorer')).toBeVisible()
  await button(page, 'With help').click()
  // Card 2 starts with the Coach again; Skip card keeps the round going.
  await expect(coachCard(page).getByText('Card 2 of 6')).toBeVisible()
  await button(page, 'Skip card').click()
  await expect(coachCard(page).getByText('Card 3 of 6')).toBeVisible()
  const tries = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':speak:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))
  expect(tries.map((t: { itemId: string; assessment: { verdict: string } }) => [t.itemId, t.assessment.verdict])).toEqual([['EV1-01', 'parent-required']])
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith(':draft:practice-EV1-r1'))!)!).data)
  expect(draft.practice.log['EV1-01']).toMatchObject({ level: 'help', ai: { verdict: 'parent-required' } })
  expect(draft.practice.log['EV1-02']).toMatchObject({ level: 'skipped' })
})

test('Science: a round that mixes cards keeps the closed card as before; the Coach card lists the spoken cards only', async ({ page }) => {
  await openCoach(page)
  await lesson(page, 'Science', 'Make a sound')
  await expect(page.locator('.stage-coach')).toHaveCount(0) // card 1 is a closed card
  await expect(button(page, 'Check')).toBeVisible()
  await page.getByRole('button', { name: /^Skip/ }).click()
  await expect(coachCard(page).getByText('Card 1 of 3')).toBeVisible()
  await expect(coachCard(page).locator('aside .option span')).toHaveText(['S2C-02', 'S2C-03', 'S2C-SAY'])
  await coachCard(page).locator('aside .option').nth(2).click()
  await expect(coachCard(page).getByText('Card 3 of 3')).toBeVisible()
  await expect(page.locator('.practice-card')).toHaveCount(0) // the Phase 3 frame is away while the Coach card is on
  await button(page, 'Save & exit').click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
})

test('Speaking deck opened the Phase 3 way ("Speak together"): a card starts with Tap to speak; P1-01 never does', async ({ page }) => {
  await openCoach(page)
  await lesson(page, 'Speaking', 'Colours')
  await page.getByRole('dialog', { name: 'Colours' }).getByRole('button', { name: 'Speak together' }).click()
  await page.getByRole('dialog', { name: 'Colours' }).locator('.round').first().click()
  await expect(coachCard(page).getByText('Card 1 of 5')).toBeVisible()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  await speak(page, 'It’s red.')
  expect(await transcribed(page)).toEqual(['P2C-01']) // a rubric card: recognition as in the Coach area
  await button(page, 'Next →').click()
  await expect(page.getByRole('group', { name: 'How did it go?' })).toBeVisible()
  // About Me: the real-name question is Speak together only.
  await lesson(page, 'Speaking', 'About Me')
  await page.getByRole('dialog', { name: 'About Me' }).getByRole('button', { name: 'Speak together' }).click()
  await page.getByRole('dialog', { name: 'About Me' }).locator('.round').first().click()
  await expect(coachCard(page).locator('aside .option.active span')).toHaveText('P1-01')
  await expect(button(page, 'I have spoken')).toBeVisible()
  await expect(button(page, 'Tap to speak')).toHaveCount(0)
  await expect(button(page, 'Use AI coach')).toHaveCount(0)
})

test('Mock Test 3 Speaking: the Coach listens, nothing is stored, no example before the rating, the grown-up decides', async ({ page }) => {
  test.setTimeout(120_000)
  await openCoach(page)
  await openTests(page)
  await page.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
  await page.getByRole('dialog', { name: 'Mock Test 3 · School Day' }).locator('.pack-part').filter({ hasText: /^Speaking · / }).getByRole('button', { name: /^Start/ }).click()
  // O1 asks the real name (bank P1-01): Speak together only.
  await expect(coachCard(page).getByText('Card 1 of 9')).toBeVisible()
  await expect(coachCard(page).locator('aside .option b').first()).toContainText('About me')
  await expect(button(page, 'Tap to speak')).toHaveCount(0)
  await button(page, 'I have spoken').click()
  await expect(button(page, 'Show an example')).toHaveCount(0)
  await button(page, 'Next →').click()
  await expect(page.getByText('Rated by Parent')).toBeVisible()
  await expect(page.locator('.model')).toHaveCount(0)
  await button(page, 'On my own').click()
  // O2: Tap to speak, Parent check, Hear myself; never an example, never recognition.
  await expect(coachCard(page).getByText('Card 2 of 9')).toBeVisible()
  await expect(page.getByText(oral.cards[1].example)).toHaveCount(0)
  await speak(page, 'It’s blue. Five.')
  await expect(status(page).locator('.tag')).toHaveText('Parent check')
  await expect(button(page, 'Show an example')).toHaveCount(0)
  await expect(page.getByText(oral.cards[1].example)).toHaveCount(0)
  await button(page, 'Next →').click()
  await expect(page.locator('.model')).toHaveCount(0)
  await expect(page.getByText('No recording', { exact: true })).toBeVisible()
  await button(page, 'With help').click()
  await expect(page.locator('.model')).toHaveCount(0)
  // Finish speaking from the Coach card: the same question; the rest are skipped.
  await expect(coachCard(page).getByText('Card 3 of 9')).toBeVisible()
  await coachCard(page).getByRole('button', { name: 'Finish speaking', exact: true }).click()
  await page.getByRole('dialog', { name: 'Finish speaking?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'You finished Speaking!' })).toBeVisible()
  await expect(page.locator('.tally li')).toHaveText(['1 On my own', '1 With help', '0 Needs practice', '0 Not assessed', '7 Skipped'])
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(1)
  expect(await transcribed(page)).toEqual([])
  expect(await keys(page, ':speak')).toEqual([]) // listened in memory only
  const [rec] = await records(page)
  expect(rec).toMatchObject({ testId: 'mock-test-3-oral', mode: 'untimed' })
  expect(rec.cards.map((c: { outcome: string }) => c.outcome)).toEqual(['own', 'help', ...Array(7).fill('skipped')])
  expect(rec.cards.filter((c: { ai?: unknown }) => c.ai)).toEqual([])
})

test('My review list: a Speaking card of stage 7 starts with the Coach; the grown-up rating is saved as before', async ({ page }) => {
  test.setTimeout(120_000)
  await openCoach(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  // Card 1 is an About Me item (P1-01 asks the name: together only; the others offer Tap to speak and Speak together).
  await expect(coachCard(page).getByText('Card 1 of 9')).toBeVisible()
  if (await button(page, 'Speak together').isVisible()) await button(page, 'Speak together').click()
  await button(page, 'I have spoken').click()
  await button(page, 'Next →').click()
  await button(page, 'With help').click()
  await coachCard(page).getByRole('button', { name: 'Finish stage', exact: true }).click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await button(page, 'Back to map').click()
  await page.getByRole('button', { name: /^My review list/ }).click()
  // About me: the Coach card first (one card); P1-01 would be Speak together only.
  await page.locator('.review-row').filter({ hasText: 'About me' }).locator('.person').click()
  await expect(coachCard(page).getByText('Card 1 of 1')).toBeVisible()
  const id = (await coachCard(page).locator('aside .option.active span').innerText()).trim()
  await expect(button(page, 'Tap to speak')).toHaveCount(id === 'P1-01' ? 0 : 1)
  if (await button(page, 'Speak together').isVisible()) await button(page, 'Speak together').click()
  await button(page, 'I have spoken').click()
  await button(page, 'Next →').click()
  await expect(page.getByRole('heading', { name: 'About me' })).toBeVisible()
  await expect(button(page, 'Speak with Little Explorer')).toBeVisible()
  await button(page, 'On my own').click()
  await expect(page.getByText('Saved · On my own')).toBeVisible()
  const rated = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':review:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))
  expect(rated).toHaveLength(1)
  expect(rated[0]).toMatchObject({ answer: 'own', rater: 'parent', sourceStage: 7 })
  expect(rated[0].ai).toBeUndefined()
})

test('a review card that is not the name question offers Tap to speak', async ({ page }) => {
  test.setTimeout(120_000)
  await openCoach(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  await button(page, 'Skip card').click()
  await expect(coachCard(page).getByText('Card 2 of 9')).toBeVisible()
  await speak(page, 'It’s red.')
  await button(page, 'Next →').click()
  await speak(page, 'Three.')
  await button(page, 'Next →').click()
  await button(page, 'Needs practice').click()
  await coachCard(page).getByRole('button', { name: 'Finish stage', exact: true }).click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await button(page, 'Back to map').click()
  await page.getByRole('button', { name: /^My review list/ }).click()
  await page.locator('.review-row').filter({ hasText: 'Count and name the colour' }).locator('.person').click()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  await expect(coachCard(page).getByText('Card 1 of 1')).toBeVisible()
})

test('Coach off for the player: English, Science and the mock Speaking part are the hand cards with "No recording"', async ({ page }) => {
  await openCoach(page, false)
  await lesson(page, 'English', 'Actions and body parts')
  await page.locator('.round').first().click()
  await expect(page.getByText('No recording', { exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'How did it go?' })).toBeVisible()
  await expect(button(page, 'Tap to speak')).toHaveCount(0)
  await expect(button(page, 'Speak with Little Explorer')).toHaveCount(0)
  await expect(page.locator('.stage-coach')).toHaveCount(0)
  await openTests(page)
  await page.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
  await page.getByRole('dialog', { name: 'Mock Test 3 · School Day' }).locator('.pack-part').filter({ hasText: /^Speaking · / }).getByRole('button', { name: /^Start/ }).click()
  await expect(page.getByText('Rated by Parent')).toBeVisible()
  await expect(button(page, 'Tap to speak')).toHaveCount(0)
  await expect(page.locator('.stage-coach')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0)
})
