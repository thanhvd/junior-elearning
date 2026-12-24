// p4-garden-report: My garden (seeds, flowers, stickers worked out from records), the parent Report, layout at 360–1024 px
// and a damaged quest draft. Nothing about rewards is ever saved.
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openQuest } from './helpers.ts'

const sci = JSON.parse(readFileSync('src/content/science-mini-test.json', 'utf8'))
const label = sci.groups.find((g: any) => g.id === 'S.A3')
const word = (ref: string) => label.labels.find((l: any) => l.id === label.key[ref]).word

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const spot = (page: Page, id: string) => page.locator(`[data-spot="${id}"]`)
const stop = (page: Page, name: string) => page.locator('.node').filter({ hasText: name })
const bed = (page: Page, name: string) => page.locator('.bed').filter({ hasText: name })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const keys = (page: Page) => page.evaluate(() => Object.keys(localStorage).sort())
const VIET = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i
const noVietnamese = async (page: Page) => expect((await page.locator('main').innerText()).replaceAll('Mây', '')).not.toMatch(VIET)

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
/** From the Garden: For parents, the grown-up check (read from the question), then the Parent Hub. */
async function openHub(page: Page) {
  await button(page, 'For parents').click()
  const gate = page.getByRole('dialog', { name: 'A quick grown-up check' })
  const [, a, b] = (await gate.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate.getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate.getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(button(page, 'Child home')).toBeVisible()
}
/** From the quest map: Home, Parent Hub, Quest report. */
async function toReport(page: Page) {
  await button(page, 'Home').click()
  await openHub(page)
  await button(page, 'Quest report').click()
}
/** From the Report back to the quest map, through the Parent Hub and the Garden. */
async function reportToMap(page: Page) {
  await button(page, 'Child home').click()
  await openQuest(page)
}
async function reenter(page: Page, name = 'Mây') {
  await page.reload()
  await page.getByRole('button', { name }).click()
}
async function finishStage(page: Page) {
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}
/** Science: the 4 plant labels only, box 1 wrong (3/30), then Finish stage. */
async function science(page: Page) {
  await stop(page, 'Science').click()
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  for (const ref of ['box-1', 'box-2', 'box-3', 'box-4']) {
    await button(page, ref === 'box-1' ? 'leaf' : word(ref)).click()
    await spot(page, ref).click()
  }
  await finishStage(page)
}
/** Speaking: card 1 On my own, card 2 Not assessed, the rest skipped. */
async function speaking(page: Page) {
  await stop(page, 'Speaking').click()
  await button(page, 'On my own').click()
  await button(page, 'Not assessed').click()
  await button(page, 'Finish stage').click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('On my own 1/1 rated')).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('1.2: seven empty beds; Science gives one seed that reloads never add to; a blank stage gives none; beds open stages', async ({ page }) => {
  await newPlayer(page)
  await button(page, 'See my garden').click()
  await expect(page.locator('.bed')).toHaveCount(7)
  for (const b of await page.locator('.bed').all()) await expect(b).toContainText('0 seeds')
  await expect(page.getByText('0 flowers')).toBeVisible()
  await expect(page.locator('.sticker')).toHaveCount(0)
  await button(page, 'Start quest').click()
  await expect(page.locator('.map')).toBeVisible()

  await science(page)
  await expect(page.locator('.score')).toHaveText('3/30')
  await expect(page.getByText('+1 seed')).toBeVisible()
  await button(page, 'Back to map').click()
  await button(page, 'See my garden').click()
  await expect(bed(page, 'Science')).toContainText('1 seed')

  // Reload and open the result again three times: still one seed.
  for (let i = 0; i < 3; i++) {
    await reenter(page)
    await openQuest(page)
    await stop(page, 'Science').click()
    await expect(page.getByText('+1 seed')).toBeVisible()
    await button(page, 'Back to map').click()
  }
  await button(page, 'See my garden').click()
  await expect(bed(page, 'Science')).toContainText('1 seed')
  await expect(page.locator('.garden-sum')).toContainText('1 seed')

  // Story Time left blank: finished, no seed.
  await button(page, 'Continue quest').click()
  await stop(page, 'Story Time').click()
  await finishStage(page)
  await expect(page.getByText('+1 seed')).toHaveCount(0)
  await button(page, 'Back to map').click()
  await button(page, 'See my garden').click()
  await expect(bed(page, 'Story Time')).toContainText('0 seeds')

  // A bed opens its stage: a finished one shows its result, an open one starts it.
  await bed(page, 'Science').click()
  await expect(page.locator('.score')).toHaveText('3/30')
  await button(page, 'Back to map').click()
  await button(page, 'See my garden').click()
  await bed(page, 'Listening').click()
  await expect(page.locator('main .kicker').first()).toHaveText(/^Garden Quest 1 · Listening/)

  // Nothing about rewards or progress is saved.
  const saved = await keys(page)
  expect(saved.filter((k) => k.endsWith(':progress') || /reward|seed|flower|sticker|garden(?!-quest)/.test(k))).toEqual([])

  // Reduced motion: no animation in the beds; without it the sprouts pop once.
  await button(page, 'Map').click()
  await button(page, 'See my garden').click()
  expect(await page.locator('.sprouts .art').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('sprout')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('.bed').first().hover()
  const names = await page.locator('.beds, .beds *').evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName))
  expect(names.length).toBeGreaterThan(7)
  expect(names.every((n) => n === 'none')).toBe(true)
  await noVietnamese(page)
})

test('2.2: Report — empty first, then Science 3/30 and Speaking On my own, rows open the stage result; review list returns to itself', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await toReport(page)
  await expect(page.getByText('No quest results yet.')).toBeVisible()
  await expect(page.locator('main')).not.toContainText('%')
  await reportToMap(page)

  await science(page)
  await button(page, 'Back to map').click()
  await speaking(page)
  await button(page, 'Back to map').click()
  await toReport(page)
  await expect(block(page, 'Science').locator('.report-row')).toHaveCount(1)
  await expect(block(page, 'Science').locator('.report-row')).toContainText('Quest 1 · 3/30')
  await expect(block(page, 'Science').locator('.report-row')).not.toContainText('Review · same questions')
  await expect(block(page, 'Science')).toContainText('Tried 4 · Mastered 0 · To review 1')
  await expect(block(page, 'Speaking').locator('.report-row')).toContainText('On my own 1/1 rated · 1 Not assessed · 7 Skipped')
  await expect(block(page, 'Listening')).toContainText('Not finished yet')
  await expect(page.getByText('Game types tried: 2 of 7')).toBeVisible()
  await expect(page.getByText(/Items asked: \d+ of \d+/)).toBeVisible()
  await expect(page.locator('main')).not.toContainText('%')
  await noVietnamese(page)

  await block(page, 'Science').locator('.report-row').click()
  await expect(page.locator('.score')).toHaveText('3/30')
  await button(page, 'Back to report').click()
  await expect(page.getByRole('heading', { name: 'Report' })).toBeVisible()
  await reportToMap(page)
  await expect(page.locator('.map')).toBeVisible()

  // "See the quest result" from My review list comes back to the list.
  await page.getByRole('button', { name: /^My review list/ }).click()
  await page.getByRole('region', { name: 'Try again', exact: true }).getByRole('button', { name: 'See the quest result' }).first().click()
  await expect(page.locator('.score')).toHaveText('3/30')
  await button(page, 'Back to my list').click()
  await expect(page.getByRole('heading', { name: 'My review list' })).toBeVisible()
})

test('6.1 sticker: seven stages each with an answer → Quest complete! with a sticker in the map and the garden', async ({ page }) => {
  test.setTimeout(120_000)
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  for (const name of ['Listening', 'Word Hunt', 'Sentence Lab', 'Story Time']) {
    await stop(page, name).click()
    await button(page, 'Map').click()
  }
  for (const k of [1, 2, 3, 4]) await setAnswers(page, `quest-s${k}`, await keysOf(page, k))
  await reenter(page)
  await openQuest(page)
  for (const name of ['Listening', 'Word Hunt', 'Sentence Lab', 'Story Time']) {
    await stop(page, name).click()
    await finishStage(page)
    await button(page, 'Back to map').click()
  }
  await science(page)
  await button(page, 'Back to map').click()
  await speaking(page)
  await button(page, 'Back to map').click()
  await stop(page, 'Try It Out').click()
  await button(page, 'Not assessed').click()
  await button(page, 'Finish stage').click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByText('+1 seed')).toBeVisible()
  await button(page, 'Back to map').click()
  await expect(page.getByRole('heading', { name: 'Quest complete!' })).toBeVisible()
  await expect(page.locator('.sticker')).toHaveText('Sticker · Quest 1')
  await button(page, 'See my garden').click()
  await expect(page.locator('.garden-sum')).toContainText('7 seeds')
  await expect(page.locator('.sticker')).toHaveText('Quest 1')
  await expect(button(page, 'New quest')).toBeVisible()
})

test('3.2 F13: a damaged quest draft is kept aside with a notice; the old stage result still opens; no key is deleted', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await science(page)
  const before = await keys(page)
  await page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(':draft:garden-quest'))!
    localStorage.setItem(k, '{broken')
  })
  await reenter(page)
  await expect(page.getByText('We couldn’t open some saved work. It has been kept safe.')).toBeVisible()
  await openQuest(page)
  await expect(button(page, 'Start quest')).toBeVisible()
  const after = await keys(page)
  expect(before.every((k) => after.includes(k))).toBe(true)
  expect(after.filter((k) => k.includes(':quarantine:') && k.includes(':draft:garden-quest'))).toHaveLength(1)
  await button(page, 'My results').click()
  await page.locator('.round').filter({ hasText: 'Garden Quest 1 · Science' }).click()
  await expect(page.locator('.score')).toHaveText('3/30')
  // The garden still counts the seed of the finished stage.
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await button(page, 'See my garden').click()
  await expect(bed(page, 'Science')).toContainText('1 seed')
})

test('3.2 F13: a damaged stage record is kept aside once; garden and Report still open', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.evaluate(() => {
    const pid = Object.keys(localStorage).find((x) => x.endsWith(':draft:garden-quest'))!.split(':')[2]
    localStorage.setItem(`hk1:v1:${pid}:attempt:broken`, '{broken')
  })
  await reenter(page)
  await expect(page.getByText('We couldn’t open some saved work. It has been kept safe.')).toBeVisible()
  await button(page, 'See my garden').click()
  await button(page, 'Garden').click()
  await openHub(page)
  await button(page, 'Quest report').click()
  await expect(page.getByText('No quest results yet.')).toBeVisible()
  const saved = await keys(page)
  expect(saved.filter((k) => k.endsWith(':attempt:broken'))).toHaveLength(1)
  expect(saved.filter((k) => k.includes(':quarantine:'))).toHaveLength(1)
})

test('3.1 F15: map, Listening, review list, garden and Report fit 360–1024 px; buttons ≥ 48 px; main buttons reached by keyboard', async ({ page }, info) => {
  test.setTimeout(120_000)
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await science(page)
  await button(page, 'Back to map').click()
  const screens: [string, () => Promise<void>, () => ReturnType<Page['locator']>][] = [
    ['map', async () => {}, () => page.locator('.now .action')],
    ['listening', () => stop(page, 'Listening').click(), () => button(page, 'All tasks')],
    ['review', () => page.getByRole('button', { name: /^My review list/ }).click(), () => page.locator('.review-row .person').first()],
    ['garden', () => button(page, 'See my garden').click(), () => button(page, 'Continue quest')],
    ['report', () => toReport(page), () => page.locator('.report-row').first()],
  ]
  for (const [width, height] of [[360, 740], [390, 844], [768, 1024], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    for (const [name, open, main] of screens) {
      await open()
      await expect(main()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${name} ${width}`).toBe(true)
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button, summary')].filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width > 0 && (r.width < 47.99 || r.height < 47.99) // 47.99: WebKit lays a 48px box out as 47.99998
        }).length,
      )
      expect(small, `${name} ${width}`).toBe(0)
      // Keyboard: Tab from the top of the page reaches the main button.
      await page.locator('header button').first().focus()
      let reached = false
      for (let i = 0; i < 60 && !reached; i++) {
        await page.keyboard.press('Tab')
        reached = await main().evaluate((el) => el === document.activeElement)
      }
      expect(reached, `${name} ${width}: Tab reaches the main button`).toBe(true)
      await page.screenshot({ path: info.outputPath(`${name}-${width}.png`), fullPage: true })
      if (name === 'report') await reportToMap(page)
      else if (name !== 'map') await button(page, name === 'garden' ? 'Continue quest' : 'Map').click()
      await expect(page.locator('.map')).toBeVisible()
    }
  }
})
