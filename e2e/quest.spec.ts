// p4-quest-play: the Garden Quest map, playing and finishing stages, quest records, My results and the quest summary.
// The seed is random, so tests read the snapshot from localStorage. Keys of the listening and Science stages come from
// the content files; keys of the mixed stages 2–4 (built from test and practice banks) come from keyAnswers on the dev server.
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { myResults, openLearn, openQuest } from './helpers.ts'

const load = (f: string) => JSON.parse(readFileSync(`src/content/${f}.json`, 'utf8'))
const m1 = load('mock-test-1')
const sci = load('science-mini-test')
const group = (c: any, id: string) => c.groups.find((g: any) => g.id === id)
const label = group(sci, 'S.A3')
const word = (ref: string) => label.labels.find((l: any) => l.id === label.key[ref]).word

async function newPlayer(page: Page, name = 'Mây', buddy?: number) {
  await page.getByLabel('What’s your name?').fill(name)
  if (buddy !== undefined) await page.getByRole('group', { name: 'Pick a buddy' }).getByRole('button').nth(buddy).click()
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const spot = (page: Page, id: string) => page.locator(`[data-spot="${id}"]`)
const stop = (page: Page, name: string) => page.locator('.node').filter({ hasText: name })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const kicker = (page: Page) => page.locator('main .kicker').first()
const local = (page: Page, suffix: string) =>
  page.evaluate((s) => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(s))
    return k ? JSON.parse(localStorage.getItem(k)!).data : null
  }, suffix)
const records = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))
async function reenter(page: Page, name = 'Mây', nth = 0) {
  await page.reload()
  await page.getByRole('button', { name }).nth(nth).click()
}
/** Home → Garden Quest, then Start quest or New quest when there is one: the map. */
async function toMap(page: Page) {
  await openQuest(page)
  const start = page.getByRole('button', { name: /^(Start quest|New quest)/ })
  if (await start.isVisible()) await start.click()
  await expect(page.locator('.map')).toBeVisible()
}
async function labels(page: Page, wrongFirst = false) {
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  for (const ref of ['box-1', 'box-2', 'box-3', 'box-4']) {
    await button(page, wrongFirst && ref === 'box-1' ? word('box-2') : word(ref)).click()
    await spot(page, ref).click()
  }
}
async function finishStage(page: Page) {
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
}
/** The key of stage k of the saved quest, worked out on the dev server. */
const keysOf = (page: Page, k: number) =>
  page.evaluate(async (k) => {
    const q = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((x) => x.endsWith(':draft:garden-quest'))!)!).data
    const quest = await import('/src/quest.ts' as string)
    const check = await import('/src/content/check.ts' as string)
    return check.keyAnswers(quest.questStage(q, k))
  }, k)
async function setAnswers(page: Page, testId: string, answers: unknown) {
  await page.evaluate(
    ([id, answers]) => {
      const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))!
      const env = JSON.parse(localStorage.getItem(k)!)
      localStorage.setItem(k, JSON.stringify({ ...env, rev: env.rev + 1, data: { ...env.data, answers } }))
    },
    [testId, answers] as const,
  )
}
const VIET = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i
const noVietnamese = async (page: Page) => expect((await page.locator('main').innerText()).replaceAll('Mây', '')).not.toMatch(VIET)

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('2.1: Start quest saves the snapshot first; any order; reload keeps map, stage and snapshot', async ({ page }) => {
  await newPlayer(page)
  await expect(page.locator('.activity').filter({ hasText: 'A seven-stage mixed challenge' })).toBeVisible()
  await openQuest(page)
  await button(page, 'Start quest').click()
  await expect(page.locator('.node')).toHaveCount(7)
  for (const s of await page.locator('.node').all()) await expect(s).toContainText('Not started')
  await expect(page.getByRole('button', { name: /New quest|Start a new quest/ })).toHaveCount(0)
  const saved = await local(page, ':draft:garden-quest')
  expect(saved.snapshot.questNo).toBe(1)
  expect(saved.snapshot.stages[0].groups.map((g: any) => g.id)).toEqual(['M1.L1', 'M1.L2'])
  const json = JSON.stringify(saved)
  expect(json).not.toMatch(/\/content\/|\.mp3/)
  for (const text of [group(m1, 'M1.L1').instruction, label.instruction, word('box-1')]) expect(json).not.toContain(text)
  expect(await local(page, ':draft:quest-s5')).toBeNull()

  await stop(page, 'Science').click()
  await expect(kicker(page)).toHaveText('Garden Quest 1 · Science · Task 1')
  await labels(page)
  await button(page, 'Map').click()
  await expect(stop(page, 'Science')).toContainText('4/30 answered')
  await expect(stop(page, 'Listening')).toContainText('Not started')
  await expect(stop(page, 'Science')).toContainText('Next')

  await reenter(page)
  await toMap(page)
  await expect(page.locator('.pct')).toHaveText('0 / 7 stages')
  await expect(stop(page, 'Science')).toContainText('4/30 answered')
  await button(page, 'Continue').click()
  await expect(page.getByText('4/30 answered')).toBeVisible()

  // A practice round after the quest was made never changes it.
  await button(page, 'Map').click()
  await button(page, 'Home').click()
  await openLearn(page)
  await page.getByRole('tab', { name: 'English' }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText('Is or are?', { exact: true }) }).click()
  await page.locator('.round').filter({ hasText: 'Cards 1–5' }).click()
  while (!(await button(page, 'See my results').isVisible())) await button(page, (await button(page, 'Skip').isVisible()) ? 'Skip' : 'Next').click()
  await button(page, 'See my results').click()
  await reenter(page)
  expect(JSON.stringify(await local(page, ':draft:garden-quest'))).toBe(json)
})

test('2.2 and no lockout: an id gone from the banks closes that stage only, and a new quest can start', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await stop(page, 'Science').click()
  await labels(page)
  await button(page, 'Map').click()
  const old = await local(page, ':draft:garden-quest')
  await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(':draft:garden-quest'))!
    const env = JSON.parse(localStorage.getItem(k)!)
    env.data.snapshot.stages[1].groups.find((g: any) => g.slot === 'vowel').items[0] = 'E4-99'
    localStorage.setItem(k, JSON.stringify(env))
  })
  await reenter(page)
  await toMap(page)
  await expect(stop(page, 'Word Hunt')).toContainText('This stage can’t open right now.')
  await expect(stop(page, 'Word Hunt')).toBeDisabled()
  await stop(page, 'Listening').click()
  await expect(kicker(page)).toHaveText('Garden Quest 1 · Listening · Task 1')
  await button(page, 'Map').click()
  await expect(stop(page, 'Science')).toContainText('4/30 answered')

  await button(page, 'Start a new quest').click()
  await expect(kicker(page)).toHaveText('Mixed challenge · Quest 2')
  for (const s of await page.locator('.node').all()) await expect(s).toContainText('Not started')
  // The old quest is kept, not deleted: its snapshot and its unfinished Science answers.
  expect((await local(page, `:draft:garden-quest-${old.questId}`)).questId).toBe(old.questId)
  expect(Object.keys((await local(page, `:draft:quest-s5-${old.questId}`)).answers['S.A3'])).toHaveLength(4)
  expect((await local(page, ':draft:garden-quest')).snapshot.questNo).toBe(2)
})

test('3.1: Listening has no clock; Map and Continue keep the question and the names on the picture', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await stop(page, 'Listening').click()
  await expect(page.getByRole('timer')).toHaveCount(0)
  await expect(button(page, 'Play')).toBeVisible()
  const g = group(m1, 'M1.L1')
  const ref = g.items[0].ref
  await button(page, ref).click()
  await spot(page, g.key[ref]).click()
  await button(page, 'Next').click()
  await button(page, 'Map').click()
  await expect(stop(page, 'Listening')).toContainText('1/10 answered')
  await button(page, 'Continue').click()
  await expect(page.getByRole('button', { name: /^Question 2/ })).toHaveAttribute('aria-current', 'step')
  await expect(spot(page, g.key[ref])).toHaveAccessibleName(new RegExp(ref))
})

test('3.1, 4.1, 5.1: finish Science and Speaking, look at Try It Out, then My results', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  // Science: four labels, the first one wrong.
  await stop(page, 'Science').click()
  await labels(page, true)
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await expect(check(page).getByRole('heading', { name: 'Finish stage?' })).toBeVisible()
  await expect(check(page)).toContainText('26 questions left.')
  await check(page).getByRole('button', { name: 'Go back' }).click()
  expect(await records(page)).toHaveLength(0)
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).dblclick()
  await expect(page.locator('.score')).toHaveText('3/30')
  await expect(page.getByText('1 to practise · 26 skipped')).toBeVisible()
  await expect(kicker(page)).toHaveText(/^Garden Quest 1 · Science · /)
  await expect(page.getByRole('button', { name: /Try again|Play again|Practise this skill/ })).toHaveCount(0)
  await reenter(page)
  expect((await records(page)).filter((r) => r.testId === 'quest-s5')).toHaveLength(1)
  await toMap(page)
  await expect(page.locator('.pct')).toHaveText('1 / 7 stages')
  await expect(stop(page, 'Science')).toContainText('Finished')
  await expect(page.getByText('Science 3/30')).toBeVisible()
  await stop(page, 'Science').click()
  await expect(page.locator('.score')).toHaveText('3/30')
  await expect(page.locator('main input, main [data-spot]')).toHaveCount(0)
  await button(page, 'Back to map').click()

  // Speaking: the Parent rates by default; three cards done, then Finish stage.
  await stop(page, 'Speaking').click()
  await expect(page.getByRole('group', { name: 'Who is rating?' }).getByRole('button', { name: 'Parent' })).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Show an example').click()
  await button(page, 'With help').click()
  await button(page, 'On my own').click()
  await button(page, 'Not assessed').click()
  await expect(page.getByRole('heading', { name: 'One or many?' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'How did it go?' })).toHaveCount(1)
  const prompt = await page.evaluate(async () => {
    const q = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((x) => x.endsWith(':draft:garden-quest'))!)!).data
    const quest = await import('/src/quest.ts' as string)
    return quest.questStage(q, 7).cards[3].prompt as string
  })
  await expect(page.locator('main .prompt')).toHaveText(prompt) // both asks, one card
  await button(page, 'Finish stage').click()
  const sure = page.getByRole('dialog', { name: 'Finish stage?' })
  await expect(sure).toContainText('6 not done. They will be skipped.')
  await sure.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('On my own 1/2 rated')).toBeVisible()
  await expect(page.locator('.tally li').filter({ hasText: 'Not assessed' })).toHaveText('1 Not assessed')
  await expect(page.locator('.tally li').filter({ hasText: 'Skipped' })).toHaveText('6 Skipped')
  await expect(page.locator('main')).not.toContainText(/\/9|\/10/)
  await noVietnamese(page)
  await button(page, 'Back to map').click()
  await expect(page.getByText('Speaking 2/9 rated')).toBeVisible()

  // Try It Out task 5: the picture, and the example only after Show an example.
  await stop(page, 'Try It Out').click()
  for (let i = 0; i < 4; i++) await button(page, 'Skip').click()
  await expect(page.getByRole('heading', { name: 'Sort the objects' })).toBeVisible()
  await expect(page.locator('main figure img').first()).toBeVisible()
  await expect(page.getByText(/Wood · block and spoon/)).toHaveCount(0)
  await button(page, 'Show an example').click()
  await expect(page.getByText(/Wood · block and spoon/)).toBeVisible()
  await button(page, 'Map').click()

  // My results (from the Garden): the Quest filter, a quest row back to the map, and no quest rows under Tests.
  await button(page, 'Home').click()
  await myResults(page)
  await page.getByRole('button', { name: 'Quest', exact: true }).click()
  await expect(page.locator('.round')).toHaveCount(2)
  await expect(page.locator('.round').nth(0)).toContainText('Garden Quest 1 · Speaking')
  await expect(page.locator('.round').nth(0)).toContainText('2/9 rated')
  await expect(page.locator('.round').nth(1)).toContainText('Garden Quest 1 · Science')
  await expect(page.locator('.round').nth(1)).toContainText('3/30')
  await noVietnamese(page)
  await page.getByRole('button', { name: 'Tests', exact: true }).click()
  await expect(page.locator('.round')).toHaveCount(0)
  await page.getByRole('button', { name: 'Quest', exact: true }).click()
  await page.locator('.round').nth(1).click()
  await noVietnamese(page)
  await button(page, 'Back to map').click()
  await expect(page.locator('.map')).toBeVisible()
})

test('3.2 F01: moving between stages while listening never plays two sounds and keeps each place', async ({ page }) => {
  await page.addInitScript(() => {
    const all = new Set<HTMLMediaElement>()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      all.add(this)
      return play.call(this)
    }
    ;(window as any).__playing = () => [...all].filter((m) => !m.paused).length
  })
  await page.reload() // the init script runs from the next load
  const playing = () => page.evaluate(() => (window as any).__playing() as number)
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await stop(page, 'Listening').click()
  await page.getByRole('button', { name: /^Question 2/ }).click()
  await button(page, 'Play').click()
  expect(await playing()).toBeLessThanOrEqual(1)
  await button(page, 'Map').click()
  expect(await playing()).toBe(0)
  await stop(page, 'Science').click()
  await button(page, 'Map').click()
  await stop(page, 'Story Time').click()
  await expect(kicker(page)).toHaveText('Garden Quest 1 · Story Time · Task 1')
  expect(await playing()).toBe(0)
  await button(page, 'Map').click()
  await stop(page, 'Listening').click()
  await expect(page.getByRole('button', { name: /^Question 2/ })).toHaveAttribute('aria-current', 'step')
  expect(await playing()).toBeLessThanOrEqual(1)
})

test('3.2 F12: two players called Mây keep their own quests; switching keeps the letters placed', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await stop(page, 'Word Hunt').click()
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  await page.getByRole('group', { name: 'Letters' }).getByRole('button').first().click()
  const placed = await page.getByRole('group', { name: 'Your word' }).getByRole('button', { name: /^Remove letter/ }).allInnerTexts()
  expect(placed).toHaveLength(1)
  await page.locator('header .profile').click()
  await button(page, 'Add a player').click()
  await newPlayer(page, 'Nắng')
  await openQuest(page)
  await expect(button(page, 'Start quest')).toBeVisible() // Nắng has no quest
  await page.locator('header .profile').click()
  await button(page, 'Switch player').click()
  await page.getByRole('button', { name: 'Mây' }).click()
  await toMap(page)
  await button(page, 'Continue').click()
  await expect(page.getByRole('group', { name: 'Your word' }).getByRole('button', { name: /^Remove letter/ })).toHaveText(placed)

  // A second Mây with another buddy makes a quest of their own.
  await page.locator('header .profile').click()
  await button(page, 'Add a player').click()
  await newPlayer(page, 'Mây', 3)
  await page.getByRole('dialog', { name: 'Is this you?' }).getByRole('button', { name: 'Make a new profile' }).click()
  await openQuest(page)
  await button(page, 'Start quest').click()
  await stop(page, 'Science').click()
  await labels(page)
  await button(page, 'Map').click()
  await reenter(page, 'Mây', 1)
  await toMap(page)
  await expect(stop(page, 'Science')).toContainText('4/30 answered')
  await expect(stop(page, 'Word Hunt')).toContainText('Not started')
  await reenter(page, 'Mây', 0)
  await toMap(page)
  await expect(stop(page, 'Word Hunt')).toContainText('0/15 answered')
  await expect(stop(page, 'Science')).toContainText('Not started')
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith(':draft:garden-quest')).length)).toBe(2)
})

test('6.1 F05: the summary waits for all English stages; seven stages finish the quest; quest 2 uses Mock 2', async ({ page }) => {
  test.setTimeout(120_000)
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  // Open stages 1–4 so each has a draft, then put the key in each and reload.
  for (const name of ['Listening', 'Word Hunt', 'Sentence Lab', 'Story Time']) {
    await stop(page, name).click()
    await button(page, 'Map').click()
  }
  for (const k of [1, 2, 3, 4]) await setAnswers(page, `quest-s${k}`, await keysOf(page, k))
  await reenter(page)
  await toMap(page)
  for (const name of ['Listening', 'Word Hunt', 'Sentence Lab']) {
    await stop(page, name).click()
    await finishStage(page)
    await expect(page.getByText('Great job! You got them all right!')).toBeVisible()
    await button(page, 'Back to map').click()
  }
  await expect(page.getByText('3 of 4 English stages finished')).toBeVisible()
  await expect(page.locator('main')).not.toContainText(/English \d+\/43|Science 0\/30/)
  await stop(page, 'Story Time').click()
  await finishStage(page)
  await button(page, 'Back to map').click()
  await expect(page.getByText('English 43/43')).toBeVisible()
  await stop(page, 'Science').click()
  await finishStage(page)
  await button(page, 'Back to map').click()
  await expect(page.getByText('Science 0/30')).toBeVisible()
  for (const name of ['Try It Out', 'Speaking']) {
    await stop(page, name).click()
    await button(page, 'Finish stage').click()
    await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
    await button(page, 'Back to map').click()
  }
  await expect(page.getByRole('heading', { name: 'Quest complete!' })).toBeVisible()
  await expect(page.getByText('Try It Out 0/8 rated')).toBeVisible()
  await button(page, 'New quest').click()
  await expect(kicker(page)).toHaveText('Mixed challenge · Quest 2')
  expect((await local(page, ':draft:garden-quest')).snapshot.stages[0].groups.map((g: any) => g.id)).toEqual(['M2.L1', 'M2.L2'])
  await stop(page, 'Listening').click()
  await expect(page.locator('.board img')).toHaveAttribute('src', /classroom\.jpg/) // Track 07's picture
})
