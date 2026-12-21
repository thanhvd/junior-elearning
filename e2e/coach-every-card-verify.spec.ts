// p6-coach-every-card verify: the risky spots of the Coach card in every round (mixed-round card numbers, focus after the
// Coach card, a resumed mock Speaking part, Try It Out, the review record, object URLs), FAKE recognition as in coach.spec.
import { expect, test, type Page } from '@playwright/test'
import { button, keys, openCoach, speak, status, stubCoach } from './coach-helpers.ts'
import { openLearn, openQuest, openTests } from './helpers.ts'

const coachCard = (page: Page) => page.locator('.stage-coach')
const data = (page: Page, part: string) =>
  page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)).map((k) => JSON.parse(localStorage.getItem(k)!).data), part)
const focused = (page: Page) => page.evaluate(() => document.activeElement?.className ?? '')

async function lesson(page: Page, area: string, title: string) {
  await openLearn(page)
  await page.getByRole('tab', { name: area }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText(title, { exact: true }) }).click()
}

test.beforeEach(async ({ page }) => {
  await stubCoach(page)
  await page.addInitScript(() => {
    const w = window as unknown as { __urls: Set<string> }
    w.__urls = new Set()
    const make = URL.createObjectURL.bind(URL)
    const revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (o) => {
      const u = make(o)
      w.__urls.add(u)
      return u
    }
    URL.revokeObjectURL = (u) => (w.__urls.delete(u), revoke(u))
  })
})

test('mixed round: Back, card list and Skip land on the right card; the record keeps closed and spoken cards apart', async ({ page }) => {
  await openCoach(page)
  await lesson(page, 'Science', 'Make a sound')
  await expect(page.locator('.kicker')).toContainText('Card 1/4')
  await page.getByRole('button', { name: /^Skip/ }).click() // closed card 1: skipped, answer shown
  // Spoken card S2C-02 = round card 2, Coach "Card 1 of 3".
  await expect(coachCard(page).getByText('Card 1 of 3')).toBeVisible()
  // Keyboard: the Skip button went away, the Coach card's first button takes the focus (never the microphone).
  await expect.poll(() => focused(page)).toBe('listen')
  await speak(page, 'A drum.')
  await expect(status(page).locator('.tag')).toHaveText('Parent check')
  await button(page, 'Next →').click()
  // Back on the Phase 3 frame: card 2 of the round, focus on its heading (keyboard).
  await expect(page.locator('.kicker')).toContainText('Card 2/4')
  await expect.poll(() => focused(page)).toContain('card-head')
  await expect.poll(() => page.evaluate(() => (window as unknown as { __urls: Set<string> }).__urls.size), { message: 'Hear myself URL revoked' }).toBe(0)
  await page.getByRole('button', { name: /Back/ }).click()
  await expect(page.locator('.kicker')).toContainText('Card 1/4')
  await expect(page.locator('.stage-coach')).toHaveCount(0)
  await page.getByRole('button', { name: /^Next/ }).click()
  await expect(page.locator('.kicker')).toContainText('Card 2/4')
  await button(page, 'With help').click()
  // Card 3 (S2C-03) opens with the Coach as card 2 of 3; the list jumps to S2C-SAY (round card 4).
  await expect(coachCard(page).getByText('Card 2 of 3')).toBeVisible()
  await coachCard(page).locator('aside .option').nth(2).click()
  await expect(coachCard(page).getByText('Card 3 of 3')).toBeVisible()
  await expect(coachCard(page).locator('aside .option.active span')).toHaveText('S2C-SAY')
  // Skip card from the last card: the first card not done (S2C-03).
  await button(page, 'Skip card').click()
  await expect(coachCard(page).getByText('Card 2 of 3')).toBeVisible()
  await button(page, 'Speak together').click()
  await button(page, 'I have spoken').click()
  await button(page, 'Next →').click()
  await button(page, 'On my own').click()
  await button(page, 'See my results').click()
  const [rec] = await data(page, ':attempt:')
  expect(rec).toMatchObject({ testId: 'practice-S2C-r1', mode: 'practice' })
  expect(rec.cards.map((c: { id: string; outcome: string; ai?: { verdict: string } }) => [c.id, c.outcome, c.ai?.verdict ?? null])).toEqual([
    [rec.cards[0].id, 'skipped', null],
    ['S2C-02', 'help', 'parent-required'],
    ['S2C-03', 'own', 'parent-required'],
    ['S2C-SAY', 'skipped', null],
  ])
  expect((await data(page, ':speak:')).map((t: { itemId: string; roundId: string }) => [t.itemId, t.roundId === rec.attemptId])).toEqual(
    expect.arrayContaining([['S2C-02', true], ['S2C-03', true]]),
  )
})

test('Back to Coach: "Speak with Little Explorer" opens the Coach card again; Save & exit in a Practice round has no Finish stage', async ({ page }) => {
  await openCoach(page)
  await lesson(page, 'English', 'Actions and body parts')
  await page.locator('.round').first().click()
  await expect(coachCard(page).getByRole('button', { name: /Finish/ })).toHaveCount(0)
  await speak(page, 'Clap your hands.')
  await button(page, 'Next →').click()
  await button(page, 'Speak with Little Explorer').click()
  await expect(coachCard(page).getByText('Card 1 of 6')).toBeVisible()
  await button(page, 'Save & exit').click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { __urls: Set<string> }).__urls.size)).toBe(0)
})

test('mock Speaking resumed: the Coach card again, ratings kept, never a speak: key or an example', async ({ page }) => {
  test.setTimeout(120_000)
  await openCoach(page)
  await openTests(page)
  const start = async () => {
    await page.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
    await page.getByRole('dialog', { name: 'Mock Test 3 · School Day' }).locator('.pack-part').filter({ hasText: /^Speaking · / }).getByRole('button', { name: /^(Start|Continue)/ }).click()
  }
  await start()
  await button(page, 'I have spoken').click()
  await button(page, 'Next →').click()
  await button(page, 'Needs practice').click()
  await expect(coachCard(page).getByText('Card 2 of 9')).toBeVisible()
  await speak(page, 'It’s blue.')
  await button(page, 'Save & exit').click()
  // Save & exit goes back to the pack's panel.
  await page.getByRole('dialog', { name: 'Mock Test 3 · School Day' }).locator('.pack-part').filter({ hasText: /^Speaking · / }).getByRole('button', { name: /^(Start|Continue)/ }).click()
  await expect(coachCard(page).getByText('Card 2 of 9')).toBeVisible()
  await expect(button(page, 'Show an example')).toHaveCount(0)
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  const [draft] = await data(page, ':draft:mock-test-3-oral')
  expect(Object.values(draft.practice.log).filter((l) => (l as { ai?: unknown }).ai)).toEqual([])
  expect(await keys(page, ':speak')).toEqual([])
})

test('Try It Out (stage 6) with the Coach on: the hand card, never a blank page or the Coach card', async ({ page }) => {
  await openCoach(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Try It Out' }).click()
  await expect(page.locator('.practice-card')).toBeVisible()
  await expect(page.locator('.stage-coach')).toHaveCount(0)
  await expect(button(page, 'Tap to speak')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Finish stage/ })).toBeVisible()
})

test('My review list with the Coach: focus on the heading after Next →; the review is written once, the quest record never changes', async ({ page }) => {
  test.setTimeout(120_000)
  await openCoach(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  await button(page, 'Skip card').click()
  await speak(page, 'It’s red.')
  await button(page, 'Next →').click()
  await speak(page, 'Three.')
  await button(page, 'Next →').click()
  await button(page, 'Needs practice').click()
  await coachCard(page).getByRole('button', { name: 'Finish stage', exact: true }).click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await button(page, 'Back to map').click()
  const before = JSON.stringify(await data(page, ':attempt:'))
  await page.getByRole('button', { name: /^My review list/ }).click()
  await page.locator('.review-row').filter({ hasText: 'Count and name the colour' }).locator('.person').click()
  await expect(coachCard(page).getByText('Card 1 of 1')).toBeVisible()
  await speak(page, 'It’s red.')
  await button(page, 'Next →').click()
  await speak(page, 'Three.')
  await button(page, 'Next →').focus() // keyboard
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Count and name the colour' })).toBeVisible()
  await expect.poll(() => focused(page)).toContain('card-head')
  await button(page, 'With help').click()
  await expect(page.getByText('Saved · With help')).toBeVisible()
  const reviews = await data(page, ':review:')
  expect(reviews).toHaveLength(1)
  expect(reviews[0]).toMatchObject({ answer: 'help', rater: 'parent', sourceStage: 7 })
  expect(reviews[0].ai).toBeUndefined()
  expect(JSON.stringify(await data(page, ':attempt:'))).toBe(before)
  const quest = JSON.parse(before).find((r: { mode: string; quest?: { stage: number } }) => r.quest?.stage === 7)
  const tries = await data(page, ':speak:')
  expect(tries.every((t: { roundId: string }) => t.roundId === quest.attemptId)).toBe(true)
})

test('flag Off (?coach=0): the hand card with "No recording", no Coach card', async ({ page }) => {
  await page.goto('/?coach=0')
  const { newPlayer } = await import('./helpers.ts')
  await newPlayer(page)
  await lesson(page, 'English', 'Actions and body parts')
  await page.locator('.round').first().click()
  await expect(page.getByText('No recording', { exact: true })).toBeVisible()
  await expect(page.locator('.stage-coach')).toHaveCount(0)
  await expect(button(page, 'Speak with Little Explorer')).toHaveCount(0)
})

// Phones and Extra large text: the Coach card inside a round fits, its buttons stay ≥ 48 px, Tab shows the ring.
const fits = async (page: Page, where: string) => {
  const box = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: innerWidth }))
  expect(box.doc, `${where}: no sideways scroll`).toBeLessThanOrEqual(box.win)
  const small = await page.locator('.stage-coach button:visible, .practice-card button:visible').evaluateAll((list) =>
    list.map((b) => [b.textContent!.trim(), (b as HTMLElement).getBoundingClientRect()] as const).filter(([, r]) => r.height < 47.99 || r.width < 47.99).map(([t, r]) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`))
  expect(small, `${where}: buttons under 48 px`).toEqual([])
}
for (const [w, h, text] of [[390, 844, 'normal'], [360, 740, 'normal'], [390, 844, 'xlarge'], [360, 740, 'xlarge']] as const)
  test(`${w}×${h}${text === 'xlarge' ? ', Extra large' : ''}: the Coach card in an English round and its hand card fit`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    if (text === 'xlarge') await page.addInitScript(() => localStorage.setItem('hk1:v1:settings', JSON.stringify({ v: 1, rev: 1, data: { text: 'xlarge', motion: 'device', effects: true } })))
    await openCoach(page)
    await lesson(page, 'English', 'Actions and body parts')
    await page.locator('.round').first().click()
    await expect(coachCard(page).getByText('Card 1 of 6')).toBeVisible()
    await fits(page, 'ready')
    await page.locator('.question h2').click()
    await page.keyboard.press('Tab')
    const ring = await page.evaluate(() => { const e = document.activeElement as HTMLElement; return e.tagName === 'BUTTON' ? getComputedStyle(e).outlineWidth : 'not a button' })
    expect(text === 'xlarge' ? ['3px', '2.30769px'] : ['3px']).toContain(ring)
    await speak(page, 'Clap your hands.')
    await fits(page, 'feedback')
    await button(page, 'Next →').click()
    await expect(page.getByText('No recording', { exact: true })).toBeVisible()
    await fits(page, 'hand card')
  })

test('reduced motion: the wave of the Coach card in a round stands still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openCoach(page)
  await lesson(page, 'English', 'Actions and body parts')
  await page.locator('.round').first().click()
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0) // never before the tap
  await button(page, 'Tap to speak').click()
  await expect(page.locator('.wave i').first()).toHaveCSS('animation-name', 'none')
  await button(page, 'Cancel').click()
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(1)
})
