// p4-review-queue: My review list after a quest stage, one-Check reviews, flowers, the 24/72 h schedule on a mock clock
// (page.clock, never the system clock), parent ratings, keyboard use. The quest score never changes.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { openQuest } from './helpers.ts'

const sci = JSON.parse(readFileSync('src/content/science-mini-test.json', 'utf8'))
const label = sci.groups.find((g: any) => g.id === 'S.A3')
const word = (ref: string) => label.labels.find((l: any) => l.id === label.key[ref]).word
const HOUR = 3_600_000

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const spot = (page: Page, id: string) => page.locator(`[data-spot="${id}"]`)
const stop = (page: Page, name: string) => page.locator('.node').filter({ hasText: name })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const rows = (page: Page, name: string) => block(page, name).locator('.review-row')
const local = (page: Page, part: string) =>
  page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)).map((k) => JSON.parse(localStorage.getItem(k)!).data), part)
const VIET = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i
const noVietnamese = async (page: Page) => expect((await page.locator('main').innerText()).replaceAll('Mây', '').replaceAll('Nắng', '')).not.toMatch(VIET)

/** Science: the given boxes only (box 1 = leaf, wrong; the others right), then Finish stage. */
async function science(page: Page, boxes = ['box-1', 'box-2', 'box-3', 'box-4']) {
  await stop(page, 'Science').click()
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  for (const ref of boxes) {
    await button(page, ref === 'box-1' ? 'leaf' : word(ref)).click()
    await spot(page, ref).click()
  }
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}
async function toList(page: Page) {
  await page.getByRole('button', { name: /^My review list/ }).click()
  await expect(page.getByRole('heading', { name: 'My review list' })).toBeVisible()
}
/** Opens the first card of a block, puts a word in box 1 and checks. */
async function fix(page: Page, from: string, w: string) {
  await rows(page, from).first().locator('.person').click()
  await button(page, w).click()
  await spot(page, 'box-1').click()
  await button(page, 'Check').click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('3.1: Science with box 1 wrong → one Try again card → fixed with a flower; the score stays 3/30', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await toList(page)
  await expect(page.getByText('Nothing to review yet.')).toBeVisible()

  // Word Hunt left open with an answer: nothing of it shows (its keys stay hidden until it is finished).
  await button(page, 'Map').click()
  await stop(page, 'Word Hunt').click()
  await page.locator('main .choices button, main .tile:not([disabled])').first().click()
  await button(page, 'Map').click()

  await science(page)
  await expect(page.locator('.score')).toHaveText('3/30')
  const before = JSON.stringify((await local(page, ':attempt:'))[0])
  await button(page, 'Back to map').click()
  await toList(page)
  await expect(rows(page, 'Try again')).toHaveCount(1)
  await expect(rows(page, 'Try again')).toContainText('Label the plant.')
  await expect(rows(page, 'Try again')).toContainText('Garden Quest 1 · Science · Wrong answer')
  await expect(rows(page, 'Try again')).toContainText('S / Page 17 · Mini Test A · Task 3 / 1')
  await expect(rows(page, 'Finish later')).toHaveCount(26)
  await expect(rows(page, 'Memory check')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText('Word Hunt')
  await expect(page.locator('main')).not.toContainText('%')
  await noVietnamese(page)

  // Wrong again first: the answer shows, no flower, still in Try again.
  await fix(page, 'Try again', 'leaf')
  await expect(page.getByText('Answer · flower')).toBeVisible()
  await expect(page.getByText('You grew a flower!')).toHaveCount(0)
  await expect(button(page, 'Check')).toHaveCount(0)
  await button(page, 'Back to my list').click()
  await expect(rows(page, 'Try again')).toHaveCount(1)

  await fix(page, 'Try again', 'flower')
  await expect(page.getByText('Well done!')).toBeVisible()
  await expect(page.getByText('You grew a flower!')).toBeVisible()
  await expect(page.getByText(/^Next check · /)).toBeVisible()
  await noVietnamese(page)
  await button(page, 'Back to my list').click()
  await expect(rows(page, 'Try again')).toHaveCount(0)
  const reviews = await local(page, ':review:')
  expect(reviews).toHaveLength(2)
  expect(reviews.filter((r: any) => r.rewardId)).toHaveLength(1)

  // The quest record is untouched: still 3/30, box 1 still wrong.
  expect(JSON.stringify((await local(page, ':attempt:'))[0])).toBe(before)
  await rows(page, 'Finish later').first().getByRole('button', { name: 'See the quest result' }).click()
  await expect(page.locator('.score')).toHaveText('3/30')

  // Another player has an empty list.
  await page.locator('header .profile').click()
  await button(page, 'Add a player').click()
  await newPlayer(page, 'Nắng')
  await openQuest(page)
  await button(page, 'Start quest').click()
  await toList(page)
  await expect(page.getByText('Nothing to review yet.')).toBeVisible()
  await expect(button(page, 'Quick practice')).toBeVisible()
  await expect(page.locator('main')).not.toContainText('%')
})

test('3.2: memory check at +24 h on a mock clock, +72 h after a second right answer, a slip back to Try again; a parent rating', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 19, 18, 0) })
  await page.goto('/')
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await science(page, ['box-1'])
  await button(page, 'Back to map').click()
  await toList(page)
  await fix(page, 'Try again', 'flower')
  await expect(page.getByText('You grew a flower!')).toBeVisible()
  await button(page, 'Back to my list').click()

  const reopen = async () => {
    await button(page, 'Map').click()
    await toList(page)
  }
  await page.clock.fastForward('23:59:00')
  await reopen()
  await expect(rows(page, 'Memory check')).toHaveCount(0)
  await page.clock.fastForward('01:00')
  await reopen()
  await expect(rows(page, 'Memory check')).toHaveCount(1)
  await expect(rows(page, 'Memory check')).toContainText('Memory check')

  await fix(page, 'Memory check', 'flower')
  await expect(page.getByText('Well done!')).toBeVisible()
  await expect(page.getByText('You grew a flower!')).toHaveCount(0)
  await expect(page.getByText(/^Next check · /)).toBeVisible()
  const last = (await local(page, ':review:')).sort((a: any, b: any) => a.at - b.at).at(-1)
  expect(last.nextDue - last.at).toBe(72 * HOUR)
  expect(last.rewardId).toBeUndefined()
  await button(page, 'Back to my list').click()
  await expect(rows(page, 'Memory check')).toHaveCount(0)

  // Wrong at the next memory check → Try again; fixing it again grows no second flower (F10, F11).
  await page.clock.fastForward(72 * HOUR)
  await reopen()
  await fix(page, 'Memory check', 'leaf')
  await expect(page.getByText('Answer · flower')).toBeVisible()
  await button(page, 'Back to my list').click()
  await expect(rows(page, 'Try again')).toHaveCount(1)
  await fix(page, 'Try again', 'flower')
  await expect(page.getByText('Well done!')).toBeVisible()
  await expect(page.getByText('You grew a flower!')).toHaveCount(0)
  await button(page, 'Back to my list').click()
  expect((await local(page, ':review:')).filter((r: any) => r.rewardId)).toHaveLength(1)

  // Speaking: About me With help → Try again; the parent rates it On my own → it leaves Try again.
  await button(page, 'Map').click()
  await stop(page, 'Speaking').click()
  await button(page, 'Show an example').click()
  await button(page, 'With help').click()
  await button(page, 'Finish stage').click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await button(page, 'Back to map').click()
  await toList(page)
  const about = rows(page, 'Try again').filter({ hasText: 'About me' })
  await expect(about).toContainText('Garden Quest 1 · Speaking · With help')
  await about.locator('.person').click()
  await expect(page.getByRole('heading', { name: 'About me' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Who is rating?' })).toHaveCount(0)
  await expect(button(page, 'Skip')).toHaveCount(0)
  await button(page, 'On my own').click()
  await expect(page.getByText('Saved · On my own')).toBeVisible()
  await expect(page.getByText('You grew a flower!')).toBeVisible()
  await expect(rows(page, 'Try again').filter({ hasText: 'About me' })).toHaveCount(0)
  const rated = (await local(page, ':review:')).find((r: any) => r.kind === 'card')
  expect(rated).toMatchObject({ answer: 'own', rater: 'parent', outcome: 'independent', previous: 'help', sourceStage: 7 })
})

test('3.3: keyboard only — Tab to the first card, Enter opens, Check with keys', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await science(page, ['box-1'])
  await button(page, 'Back to map').click()
  await toList(page)
  const focused = () => page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null
    return { text: el?.textContent?.trim() ?? '', spot: el?.dataset.spot ?? '', row: !!el?.closest('.review-row') && el.classList.contains('person') }
  })
  const tabTo = async (ok: (f: Awaited<ReturnType<typeof focused>>) => boolean, key = 'Tab') => {
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press(key)
      if (ok(await focused())) return
    }
    throw new Error('not reached by keyboard')
  }
  await tabTo((f) => f.row)
  expect((await focused()).text).toContain('Label the plant.')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Label the plant.' })).toBeFocused()
  await tabTo((f) => f.text === 'flower')
  await page.keyboard.press('Enter')
  await tabTo((f) => f.spot === 'box-1', 'Shift+Tab')
  await page.keyboard.press('Enter')
  await tabTo((f) => f.text === 'Check')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Well done!')).toBeVisible()
  await noVietnamese(page)
})
