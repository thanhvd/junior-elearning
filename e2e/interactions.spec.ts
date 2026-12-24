import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openDiscovery } from './helpers.ts'

const content = JSON.parse(readFileSync('src/content/discovery-garden.json', 'utf8'))
const group = (id: string) => content.groups.find((g: { id: string }) => g.id === id)

async function start(page: Page, path = '/') {
  await page.goto(path)
  await page.getByLabel('What’s your name?').fill('Mây')
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
}
async function openGame(page: Page, title: string) {
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await page.getByRole('button', { name: new RegExp(title) }).click()
}
const answers = (page: Page) =>
  page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.includes(':draft:'))!
    return JSON.parse(localStorage.getItem(k)!).data.answers
  })
const spot = (page: Page, id: string) => page.locator(`[data-spot="${id}"]`)
const status = (page: Page) => page.locator('.status')
const audio = (page: Page) => page.evaluate(() => {
  const a = (window as unknown as { __audio?: HTMLAudioElement }).__audio
  return a ? { paused: a.paused, time: a.currentTime, muted: a.muted } : null
})

test.describe('audio', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Audio is checked in Chromium')

  test('plays only the clip of the open question and stops at its end (P05)', async ({ page }) => {
    await start(page)
    await page.getByRole('button', { name: 'Question 2' }).click()
    await page.getByRole('button', { name: 'Listen · 2' }).click()
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible() // after the muted jump to the clip
    const { time, muted } = (await audio(page))!
    expect(muted).toBe(false)
    expect(time).toBeGreaterThanOrEqual(79.8)
    expect(time).toBeLessThan(99.2)
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    await page.evaluate(() => ((window as unknown as { __audio: HTMLAudioElement }).__audio.currentTime = 99.1))
    await expect.poll(async () => (await audio(page))?.paused, { timeout: 5000 }).toBe(true)
    await expect(page.getByRole('button', { name: 'Listen · 2' })).toBeVisible()
  })

  test('tapping many times then changing question never plays two sounds (P05)', async ({ page }) => {
    await start(page)
    await page.getByRole('button', { name: 'Question 2' }).click()
    for (let i = 0; i < 5; i++) await page.locator('.listen').click()
    await page.getByRole('button', { name: 'Question 3' }).click()
    expect((await audio(page))!.paused).toBe(true)
    await page.getByRole('button', { name: 'Listen · 3' }).click()
    await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
    const { time } = (await audio(page))!
    expect(time).toBeGreaterThanOrEqual(102.8)
    expect(time).toBeLessThan(118)
    expect(await page.locator('audio').count()).toBe(0) // the one shared element is not in the page
  })

  test('switching player stops the sound (P03)', async ({ page }) => {
    await start(page)
    await page.getByRole('button', { name: 'Listen · 1' }).click()
    await expect.poll(async () => (await audio(page))?.paused).toBe(false)
    await page.getByRole('button', { name: 'Mây' }).click()
    expect((await audio(page))!.paused).toBe(true)
    await page.getByRole('button', { name: 'Switch player' }).click()
    expect((await audio(page))!.paused).toBe(true)
  })

  test('a missing sound file shows a message and changes nothing (P06)', async ({ page }) => {
    await page.route('**/*.mp3', (r) => r.abort())
    await start(page)
    await page.getByRole('button', { name: 'Listen · 1' }).click()
    await expect(page.getByText('The sound didn’t play. Tap Listen to try again.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Listen · 1' })).toBeEnabled()
    expect(await answers(page)).toEqual({})
  })
})

test.describe('picture board', () => {
  test('the lorry picture has no overlapping targets on a 360 px phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await start(page)
    await openGame(page, 'Listen and Colour')
    await expect.poll(() => page.locator('.frame').evaluate((f) => f.scrollWidth > f.clientWidth)).toBe(true) // picture loaded, widened
    const boxes = await page.locator('.spot').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
    // Targets are 48 px circles (taps outside the rounded corners miss), so compare centre distances.
    for (const a of boxes)
      for (const b of boxes)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(48)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })

  test('targets stay on their people after rotating and zooming (P09)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await start(page)
    // The picture and every target are measured in one frame: measured one by one, a layout change in between (a scroll bar
    // coming or going after the resize or zoom, ~15 px × the target's ratio) moved the picture but not the stale target box.
    const check = async () => {
      const people: { id: string; at: [number, number] }[] = group('match').people
      const { img, spots } = await page.evaluate((ids) => {
        const box = (e: Element) => {
          const r = e.getBoundingClientRect()
          return { x: r.x, y: r.y, width: r.width, height: r.height }
        }
        return { img: box(document.querySelector('.board img')!), spots: ids.map((id) => box(document.querySelector(`[data-spot="${id}"]`)!)) }
      }, people.map((p) => p.id))
      people.forEach((person, k) => {
        const b = spots[k]
        expect(Math.abs(b.x + b.width / 2 - (img.x + person.at[0] * img.width))).toBeLessThanOrEqual(2)
        expect(Math.abs(b.y + b.height / 2 - (img.y + person.at[1] * img.height))).toBeLessThanOrEqual(2)
      })
    }
    await expect.poll(() => page.locator('.board img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
    await check()
    await page.setViewportSize({ width: 844, height: 390 })
    await check()
    await page.getByRole('button', { name: 'Zoom in' }).click()
    await check()
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeVisible()
  })
})

test.describe('Listen and Match', () => {
  test('pick a name, then tap a person; move and rub out a line', async ({ page }) => {
    await start(page)
    await spot(page, 'board-girl').click()
    await expect(status(page)).toHaveText('Pick a name first.')
    expect(await answers(page)).toEqual({})

    await page.getByRole('button', { name: 'Anna' }).click()
    await spot(page, 'board-girl').click()
    expect((await answers(page)).match).toEqual({ Anna: 'board-girl' })
    await expect(page.locator('.mark', { hasText: /^Anna$/ })).toBeVisible()
    await expect(spot(page, 'board-girl')).toHaveAccessibleName('Person F, Anna')
    await expect(page.locator('.mark', { hasText: 'Kim · Example' })).toBeVisible()

    await spot(page, 'teacher').click() // Anna is still picked: the line moves
    expect((await answers(page)).match).toEqual({ Anna: 'teacher' })
    await expect(page.locator('.lines g')).toHaveCount(1)

    await page.getByRole('button', { name: 'Rubber' }).click()
    await spot(page, 'teacher').click()
    expect((await answers(page)).match).toEqual({})
    await expect(page.getByRole('button', { name: 'Question 1, answered' })).toHaveCount(0)
  })

  test('one person keeps one name, and nothing says right or wrong (P07)', async ({ page }) => {
    await start(page)
    await page.getByRole('button', { name: 'Lucy' }).click()
    await spot(page, 'teacher').click()
    await page.getByRole('button', { name: 'Anna' }).click()
    await spot(page, 'teacher').click()
    await expect(status(page)).toHaveText('Lucy is on this person. Use the rubber first.')
    expect((await answers(page)).match).toEqual({ Lucy: 'teacher' })
    await page.getByRole('button', { name: 'Dan' }).click()
    await spot(page, 'window-boy').click()
    expect((await answers(page)).match).toEqual({ Lucy: 'teacher', Dan: 'window-boy' })
    await expect(page.getByText(/correct|wrong|well done/i)).toHaveCount(0)
    // Lucy is the name of question 2, and Dan belongs to no question
    await expect(page.locator('.num.done')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Question 2, answered' })).toBeVisible()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(page.getByRole('button', { name: /Listen and Match/ })).toContainText('1/5 done')
    await page.getByRole('button', { name: /Listen and Match/ }).click()
    await expect(page.getByRole('button', { name: 'Question 1' })).toHaveAttribute('aria-current', 'step')
  })

  test('a picked name is not saved (temporary choice)', async ({ page }) => {
    await start(page)
    await page.getByRole('button', { name: 'Anna' }).click()
    await expect(status(page)).toHaveText('You picked Anna.')
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openDiscovery(page)
    await page.locator('.banner', { hasText: 'My progress' }).getByRole('button', { name: 'Continue' }).click()
    expect(await answers(page)).toEqual({})
    await expect(page.getByRole('button', { name: 'Anna' })).toHaveAttribute('aria-pressed', 'false')
  })
})

test('Listen and Colour: pick a colour, tap a lorry, recolour, rub out, example locked', async ({ page }) => {
  await start(page)
  await openGame(page, 'Listen and Colour')
  await spot(page, 'between').click()
  await expect(status(page)).toHaveText('Pick a colour first.')

  await page.getByRole('button', { name: 'Blue' }).click()
  await spot(page, 'between').click()
  await expect(spot(page, 'between')).toContainText('Blue')
  // Question 1 is about this lorry: no ring may show it (that would come from the key, a hint before submit).
  await expect(page.locator('.spot.picked')).toHaveCount(0)
  await page.getByRole('button', { name: 'Orange' }).click()
  await spot(page, 'in-bag').click()
  await page.getByRole('button', { name: 'Yellow' }).click()
  await spot(page, 'in-bag').click()
  await page.getByRole('button', { name: 'Pink' }).click()
  await spot(page, 'on-wall').dblclick()
  await page.getByRole('button', { name: 'Green' }).click()
  await spot(page, 'in-tree').click()
  expect((await answers(page)).colour).toEqual({ between: 'blue', 'in-bag': 'yellow', 'on-wall': 'pink', 'in-tree': 'green' })

  await expect(page.locator('.num.done')).toHaveCount(3) // the lorry in the tree is not a question
  await page.getByRole('button', { name: 'Rubber' }).click()
  await spot(page, 'in-tree').click()
  expect((await answers(page)).colour).not.toHaveProperty('in-tree')
  await expect(page.locator('.num.done')).toHaveCount(3)
  await spot(page, 'in-bag').click()
  await expect(page.locator('.num.done')).toHaveCount(2)

  await expect(spot(page, 'next-to-tree')).toHaveCount(0)
  await expect(page.locator('.mark', { hasText: 'Red · Example' })).toBeVisible()
})

test('Spell the Word: take out a middle letter and spell again (P10, P04)', async ({ page }) => {
  await start(page)
  await openGame(page, 'Spell the Word')
  const tile = (l: string) => page.getByRole('group', { name: 'Letters' }).getByRole('button', { name: l, exact: true })
  for (const l of ['g', 'a', 'o']) await tile(l).click()
  await page.getByRole('button', { name: 'Remove letter a' }).click()
  expect((await answers(page)).spell).toEqual({ 'M2-RW2-02': ['tile-g', 'tile-o'] })
  await expect(tile('g')).toBeDisabled()

  await page.reload() // P04: half-spelt word survives a reload and is not counted
  await page.getByRole('button', { name: 'Mây' }).click()
  await openDiscovery(page)
  await expect(page.getByRole('button', { name: /Spell the Word/ })).toContainText('0/1 done')
  await page.getByRole('button', { name: /Spell the Word/ }).click()
  await expect(page.getByRole('button', { name: 'Remove letter g' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove letter o' })).toBeVisible()

  for (const l of ['a', 't']) await tile(l).click()
  expect((await answers(page)).spell).toEqual({ 'M2-RW2-02': ['tile-g', 'tile-o', 'tile-a', 'tile-t'] })
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('button', { name: /Spell the Word/ })).toContainText('1/1 done')

  await page.getByRole('button', { name: /Spell the Word/ }).click()
  await page.getByRole('button', { name: 'Start over' }).click()
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('button', { name: /Spell the Word/ })).toContainText('0/1 done')
})

test('Label the Plant: pick a word, tap a box, swap and rub out (P11 actions)', async ({ page }) => {
  await start(page)
  await openGame(page, 'Label the Plant')
  await spot(page, 'box-1').click()
  await expect(status(page)).toHaveText('Pick a word first.')
  for (const [word, box] of [['flower', 1], ['stem', 2], ['leaf', 3], ['roots', 4]] as const) {
    await page.getByRole('button', { name: word, exact: true }).click()
    await spot(page, `box-${box}`).click()
  }
  await expect(spot(page, 'box-2')).toHaveText('2 · stem')
  await expect(page.getByText(/correct|wrong|well done/i)).toHaveCount(0)
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('button', { name: /Label the Plant/ })).toContainText('4/4 done')

  await page.getByRole('button', { name: /Label the Plant/ }).click()
  await page.getByRole('button', { name: 'leaf', exact: true }).click()
  await spot(page, 'box-2').click()
  await expect(spot(page, 'box-2')).toHaveText('2 · leaf') // one word in two boxes
  await page.getByRole('button', { name: 'Rubber' }).click()
  await spot(page, 'box-3').click()
  expect((await answers(page)).label).toEqual({ 'box-1': 'flower', 'box-2': 'leaf', 'box-4': 'roots' })
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByRole('button', { name: /Label the Plant/ })).toContainText('3/4 done')
})

test('all 15 items can be done with taps alone, and a game works from the keyboard (P18)', async ({ page }) => {
  await start(page)
  const pairs: [string, string][] = [['Anna', 'board-girl'], ['Lucy', 'teacher'], ['Tom', 'hand-up-boy'], ['Sue', 'bag-girl'], ['Bill', 'book-boy']]
  for (const [name, person] of pairs) {
    await page.getByRole('button', { name, exact: true }).click()
    await spot(page, person).click()
  }
  await openGame(page, 'Listen and Colour')
  for (const [lorry, colour] of Object.entries(group('colour').key) as [string, string][]) {
    await page.getByRole('button', { name: colour[0].toUpperCase() + colour.slice(1), exact: true }).click()
    await spot(page, lorry).click()
  }
  await openGame(page, 'Spell the Word')
  for (const l of 'goat') await page.getByRole('group', { name: 'Letters' }).getByRole('button', { name: l, exact: true }).click()

  await openGame(page, 'Label the Plant') // keyboard only
  for (const [box, word] of Object.entries(group('label').key) as [string, string][]) {
    await page.getByRole('button', { name: word, exact: true }).focus()
    await page.keyboard.press('Enter')
    await spot(page, box).focus()
    await expect(spot(page, box)).toBeFocused()
    await page.keyboard.press('Space')
  }
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByText('15/15', { exact: true })).toBeVisible()
})
