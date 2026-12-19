import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const english = JSON.parse(readFileSync('src/content/practice/english.json', 'utf8'))
const speaking = JSON.parse(readFileSync('src/content/practice/speaking.json', 'utf8'))
const e8keys: string[] = english.ex8.items.map((x: { key: string }) => x.key)

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
const block = (page: Page) => page.locator('.banner').filter({ hasText: 'Quick practice' })
const kicker = (page: Page) => page.locator('.kicker').first()
const answers = (page: Page) => page.getByRole('group', { name: 'Answers' })
const option = (page: Page, name: string) => answers(page).getByRole('button', { name, exact: true })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
/** Garden → Practice Garden → tab → lesson (→ round). */
async function open(page: Page, area: string, title: string, round?: string) {
  if (await block(page).isVisible()) await block(page).getByRole('button', { name: 'Quick practice' }).click()
  await page.getByRole('tab', { name: area }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText(title, { exact: true }) }).click()
  if (round) await page.locator('.round').filter({ hasText: round }).click()
}
const stored = (page: Page, part: string) =>
  page.evaluate((part) => Object.keys(localStorage).filter((k) => k.includes(part)).map((k) => JSON.parse(localStorage.getItem(k)!).data), part)
const draftOf = async (page: Page, testId: string) => (await stored(page, `:draft:${testId}`))[0]
async function rate(page: Page, level: string) {
  await button(page, level).click()
}
async function switchTo(page: Page, name: string) {
  await page.locator('header .profile').click()
  await page.getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name }).click()
}
/** E8 round 1: card 1 wrong then right, cards 2–5 right first time. */
async function playE8(page: Page) {
  await open(page, 'English', 'Is or are?', 'Cards 1–5')
  await option(page, 'is').click()
  await button(page, 'Check').click()
  await option(page, 'are').click()
  await button(page, 'Check').click()
  for (const key of e8keys.slice(1, 5)) {
    await button(page, 'Next').click()
    await option(page, key).click()
    await button(page, 'Check').click()
    await expect(page.getByText('Well done!')).toBeVisible()
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await newPlayer(page)
})

test.describe('Practice Garden and rounds', () => {
  test('Quick practice opens Speaking; lessons, rounds and one-round lessons', async ({ page }) => {
    await expect(block(page).getByRole('button', { name: 'Continue' })).toHaveCount(0)
    await block(page).getByRole('button', { name: 'Quick practice' }).click()
    await expect(page.getByRole('heading', { name: 'Practice Garden' })).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Speaking' })).toHaveAttribute('aria-selected', 'true')

    await page.getByRole('tab', { name: 'English' }).click()
    await expect(page.locator('.practice-lesson')).toHaveCount(15)
    await expect(page.locator('h3')).toHaveText(['Picture words', 'Say a sentence', 'Phonics', 'Workbook games'])
    await expect(page.locator('.practice-lesson').filter({ hasText: 'Spell the word' })).toContainText('10 cards · 0/2 rounds done')

    await page.getByRole('tab', { name: 'Speaking' }).click()
    await page.locator('.practice-lesson').filter({ has: page.getByText('Animals', { exact: true }) }).click()
    await expect(page.locator('.round')).toHaveText([/^Cards 1–6.*Start$/, /^Cards 7–12.*Start$/, /^Cards 13–19.*Start$/])
    await button(page, 'Back').click()

    await open(page, 'English', 'Build a sentence')
    await expect(kicker(page)).toHaveText('Build a sentence · Card 1/7')
  })

  test('Continue opens the round touched last, at its card', async ({ page }) => {
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await option(page, 'is').click()
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Animals', 'Cards 7–12')
    await rate(page, 'On my own')
    await expect(kicker(page)).toHaveText('Animals · Card 2/6')
    await button(page, 'Home').click()
    await expect(page.locator('.practice-lesson').filter({ has: page.getByText('Animals', { exact: true }) })).toContainText('1 of 6 cards done')
    await button(page, 'Home').click()
    await block(page).getByRole('button', { name: 'Continue' }).click()
    await expect(kicker(page)).toHaveText('Animals · Card 2/6')
  })

  test('two players keep their own rounds and results (QA10)', async ({ page }) => {
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await option(page, 'is').click()
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Animals', 'Cards 1–6')
    await rate(page, 'On my own')
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Describe the Picture')
    for (let i = 0; i < 5; i++) await button(page, 'Skip').click()
    await button(page, 'See my results').click()
    await expect(page.getByText('You finished the round!')).toBeVisible()

    await page.locator('header .profile').click()
    await page.getByRole('button', { name: 'Add a player' }).click()
    await newPlayer(page, 'Nắng')
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await option(page, 'are').click()
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Animals', 'Cards 1–6')
    await rate(page, 'With help')

    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await expect(option(page, 'is')).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Animals', 'Cards 1–6')
    await expect(kicker(page)).toHaveText('Animals · Card 2/6')
    await button(page, 'Back').click()
    await expect(button(page, 'On my own')).toHaveAttribute('aria-pressed', 'true')

    await switchTo(page, 'Nắng')
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await expect(option(page, 'are')).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Animals', 'Cards 1–6')
    await button(page, 'Back').click()
    await expect(button(page, 'With help')).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Home').click()
    await button(page, 'Home').click()
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.getByText('No scores yet. Finish a round to see your score here.')).toBeVisible()
  })
})

test.describe('Closed cards', () => {
  test('wrong, then fixed (QA06); a done card is read-only', async ({ page }) => {
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await expect(page.locator('.feedback')).toBeEmpty()
    await option(page, 'is').click()
    await button(page, 'Check').click()
    await expect(page.getByText('Not yet.')).toBeVisible()
    await expect(page.getByText('Use “are” with you, we, they or more than one.')).toBeVisible()
    await option(page, 'are').click()
    await button(page, 'Check').click()
    await expect(page.getByText('You fixed it!')).toBeVisible()
    await expect(page.getByText('The children are playing.')).toBeVisible()
    await expect(page.locator('.feedback')).toHaveAttribute('aria-live', 'polite')
    await expect(option(page, 'is')).toBeDisabled()
    const before = await draftOf(page, 'practice-E8-r1')
    await option(page, 'is').click({ force: true })
    expect(await draftOf(page, 'practice-E8-r1')).toEqual(before)
    expect(before.practice.log['E8-01']).toEqual({ checks: [{ given: 'is', ok: false }, { given: 'are', ok: true }] })
  })

  test('two wrong tries show the answer (QA06)', async ({ page }) => {
    await open(page, 'English', 'Odd one out', 'Cards 1–5')
    await option(page, 'throw').click()
    await button(page, 'Check').click()
    await button(page, 'Check').click()
    await expect(page.getByText('The answer is knee.')).toBeVisible()
    await expect(page.getByText('The other three are actions.')).toBeVisible()
  })

  test('Check stays off until every letter is placed', async ({ page }) => {
    await open(page, 'English', 'Spell the word', 'Cards 1–5')
    for (let i = 0; i < 4; i++) await button(page, 'Skip').click()
    await expect(kicker(page)).toHaveText('Spell the word · Card 5/5')
    for (const l of 'glas') await page.getByRole('group', { name: 'Letters' }).locator('button:enabled', { hasText: new RegExp(`^${l}$`) }).first().click()
    await expect(button(page, 'Check')).toBeDisabled()
  })

  test('pick many: one missing, then fixed (QA07)', async ({ page }) => {
    await open(page, 'Science', 'Make a sound')
    await expect(page.getByText('Choose two.')).toBeVisible()
    await option(page, 'radio').click()
    await button(page, 'Check').click()
    await expect(page.getByText('Not yet.')).toBeVisible()
    await option(page, 'mobile phone').click()
    await expect(option(page, 'radio')).toHaveAttribute('aria-pressed', 'true')
    await button(page, 'Check').click()
    await expect(page.getByText('You fixed it!')).toBeVisible()
  })

  test('the reading text shows on every card of On the farm', async ({ page }) => {
    await open(page, 'English', 'On the farm')
    for (const line of english.ex9.passage) await expect(page.locator('.passage')).toContainText(line)
    await option(page, 'Yes').click()
    await button(page, 'Check').click()
    await button(page, 'Next').click()
    await expect(kicker(page)).toHaveText('On the farm · Card 2/6')
    for (const line of english.ex9.passage) await expect(page.locator('.passage')).toContainText(line)
    await expect(option(page, 'Yes')).toBeVisible()
    await expect(option(page, 'No')).toBeVisible()
  })
})

test.describe('Spoken cards', () => {
  test('the example stays hidden until asked (QA02); the rater stays for the round', async ({ page }) => {
    await open(page, 'Speaking', 'Describe the Picture')
    await button(page, 'Show an example').click()
    await rate(page, 'On my own')
    await expect(kicker(page)).toHaveText('Describe the Picture · Card 2/5')
    expect(await page.content()).not.toContain('It’s a robot.')
    await expect(page.getByRole('img', { name: 'Picture for card 2' })).toBeVisible()
    expect((await draftOf(page, 'practice-P6-r1')).practice.log['P6-01']).toEqual({ example: true, level: 'own', rater: 'self' })
    await button(page, 'Parent').click()
    await rate(page, 'With help')
    await expect(button(page, 'Parent')).toHaveAttribute('aria-pressed', 'true')
    expect((await draftOf(page, 'practice-P6-r1')).practice.log['P6-02']).toEqual({ level: 'help', rater: 'parent' })
  })

  test('a colour card never names its colour before the example', async ({ page }) => {
    await open(page, 'Speaking', 'Colours', 'Cards 1–5')
    await expect(page.getByRole('img', { name: 'A colour patch' })).toBeVisible()
    const html = (await page.locator('main').innerHTML()).toLowerCase()
    for (const c of speaking.colours.slice(0, 5)) expect(html).not.toMatch(new RegExp(`\\b${c.text}\\b`))
    await button(page, 'Show an example').click()
    await expect(page.getByText(`Example · It’s ${speaking.colours[0].text}.`)).toBeVisible()
  })
})

test.describe('Saving', () => {
  test('a half-spelt word with two s tiles comes back after reload (QA05)', async ({ page }) => {
    await open(page, 'English', 'Spell the word', 'Cards 1–5')
    for (let i = 0; i < 4; i++) await button(page, 'Skip').click()
    for (const l of 'glass') await page.getByRole('group', { name: 'Letters' }).locator('button:enabled', { hasText: new RegExp(`^${l}$`) }).first().click()
    await button(page, 'Home').click()
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await block(page).getByRole('button', { name: 'Continue' }).click()
    await expect(kicker(page)).toHaveText('Spell the word · Card 5/5')
    await expect(page.getByRole('group', { name: 'Your word' }).locator('.placed')).toHaveText(['g', 'l', 'a', 's', 's'])
    const tiles: string[] = (await draftOf(page, 'practice-E2-r1')).answers['g:E2-05']['E2-05']
    expect(tiles).toHaveLength(5)
    expect(new Set(tiles).size).toBe(5)
  })

  test('keeps playing when the browser refuses to save (QA12)', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      }
    })
    await page.goto('/')
    await page.getByRole('button', { name: 'Mây' }).click()
    await open(page, 'English', 'Is or are?', 'Cards 1–5')
    await expect(page.getByText('This browser can’t save your work.')).toBeVisible()
    await option(page, 'are').click()
    await button(page, 'Check').click()
    await expect(page.getByText('Well done!')).toBeVisible()
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Describe the Picture')
    for (let i = 0; i < 5; i++) await button(page, 'Skip').click()
    await button(page, 'See my results').click()
    await expect(page.getByText('Your round is not saved on this device yet.')).toBeVisible()
  })
})

test.describe('Finishing a round', () => {
  test('counts by outcome (QA03), reviews the cards, and lists the round in My results', async ({ page }) => {
    await open(page, 'Speaking', 'Describe the Picture')
    await expect(button(page, 'See my results')).toHaveCount(0)
    await rate(page, 'On my own')
    await button(page, 'Parent').click()
    await button(page, 'Show an example').click()
    await rate(page, 'With help')
    await button(page, 'Self').click()
    await rate(page, 'On my own')
    await rate(page, 'Not assessed')
    await button(page, 'Skip').click()
    await button(page, 'See my results').click()
    await expect(page.getByText('On my own 2/3 rated')).toBeVisible()
    await expect(page.locator('.tally li')).toHaveText(['2 On my own', '1 With help', '0 Needs practice', '1 Not assessed', '1 Skipped'])
    await expect(page.getByText(/\/10/)).toHaveCount(0)
    await page.getByText('Review the cards').click()
    const robot = page.locator('.answer').nth(1)
    await expect(robot.getByRole('img', { name: 'Picture for card 2' })).toBeVisible()
    await expect(robot).toContainText('It’s a robot. It’s got two arms.')
    await expect(robot.getByText('With help', { exact: true })).toBeVisible()
    await expect(robot.getByText('Rated by Parent', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round').first()).toContainText('Describe the Picture · Cards 1–5 · Round 1')
    await expect(page.locator('.round').first()).toContainText('2 on my own · 1 with help · 1 not assessed · 1 skipped')
  })

  test('a round of skips still finishes, with nothing wrong (QA04); Play again is a new round', async ({ page }) => {
    await open(page, 'Speaking', 'Describe the Picture')
    await rate(page, 'On my own')
    for (let i = 0; i < 4; i++) await button(page, 'Skip').click()
    await button(page, 'See my results').click()
    const first = (await stored(page, ':attempt:'))[0]
    await button(page, 'Play again').click()
    await expect(kicker(page)).toHaveText('Describe the Picture · Card 1/5')
    for (let i = 0; i < 5; i++) await button(page, 'Skip').click()
    await button(page, 'See my results').click()
    await expect(page.getByText('Speaking · Not assessed')).toBeVisible()
    await expect(page.locator('.tally li')).toHaveText(['0 On my own', '0 With help', '0 Needs practice', '0 Not assessed', '5 Skipped'])
    const all = await stored(page, ':attempt:')
    expect(all).toHaveLength(2)
    const second = all.find((r: { attemptId: string }) => r.attemptId !== first.attemptId)
    expect(second.parentAttemptId).toBe(first.attemptId)
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toHaveCount(2)
    await page.locator('.round').nth(1).click()
    await expect(page.locator('.kicker')).toContainText('Round 1')
    await expect(page.getByText('On my own 1/1 rated')).toBeVisible()
    expect((await stored(page, ':attempt:')).find((r: { attemptId: string }) => r.attemptId === first.attemptId)).toEqual(first)
  })

  test('E8 in My results and in the lesson card', async ({ page }) => {
    await playE8(page)
    await button(page, 'See my results').click()
    await expect(page.locator('.tally li')).toHaveText(['4 First try', '1 Corrected', '0 Answer shown', '0 Skipped'])
    await expect(page.getByText('Speaking · Not assessed')).toHaveCount(0)
    const r = (await stored(page, ':attempt:'))[0]
    expect(r.cards[0]).toMatchObject({ id: 'E8-01', first: 'is', final: 'are', answer: 'are', outcome: 'corrected' })
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round').first()).toContainText('Is or are? · Cards 1–5 · Round 1')
    await expect(page.locator('.round').first()).toContainText('4 first try · 1 corrected')
    await expect(page.locator('.round').first()).not.toContainText('/5')
    await button(page, 'Home').click()
    await open(page, 'English', 'Is or are?')
    await expect(page.locator('.round')).toHaveText([/^Cards 1–5.*Play again$/, /^Cards 6–10.*Start$/])
    await button(page, 'Back').click()
    await expect(page.locator('.practice-lesson').filter({ hasText: 'Is or are?' })).toContainText('10 cards · 1/2 rounds done')
  })

  test('two taps or two tabs make one record (QA11)', async ({ page, context }) => {
    await open(page, 'Speaking', 'Describe the Picture')
    for (let i = 0; i < 5; i++) await button(page, 'Skip').click()
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('button', { name: 'Mây' }).click()
    await block(other).getByRole('button', { name: 'Continue' }).click()
    await expect(button(other, 'See my results')).toBeVisible()

    await button(page, 'See my results').dblclick()
    await expect(page.getByText('You finished the round!')).toBeVisible()
    expect(await stored(page, ':attempt:')).toHaveLength(1)
    await button(other, 'See my results').click()
    await expect(other.getByText('This page is out of date. Reload to keep going.')).toBeVisible()
    await expect(other.getByText('You finished the round!')).toHaveCount(0)
    expect(await stored(page, ':attempt:')).toHaveLength(1)
  })
})

test('fits small and large screens; buttons are big enough; keys work (QA14)', async ({ page }) => {
  const check = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    const small = await page.locator('main button:visible').evaluateAll((list) =>
      list.map((b) => b.getBoundingClientRect()).filter((r) => r.height < 47.5 || r.width < 47.5).length,
    )
    expect(small).toBe(0)
  }
  for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1280, 800]]) {
    await page.setViewportSize({ width, height })
    await open(page, 'English', 'Is or are?')
    await check()
    await page.locator('.round').first().click()
    await check()
    await button(page, 'Home').click()
    await open(page, 'English', 'On the farm')
    await check()
    await button(page, 'Home').click()
    await open(page, 'Speaking', 'Spot the Difference')
    await check()
    await button(page, 'Home').click()
    await page.getByRole('tab', { name: 'Speaking' }).click()
    await check()
  }
  await open(page, 'Speaking', 'Describe the Picture')
  await button(page, 'Show an example').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText(/^Example · /)).toBeVisible()
  await button(page, 'Self').focus()
  await page.keyboard.press('Tab') // Parent
  await page.keyboard.press('Enter')
  await expect(button(page, 'Parent')).toHaveAttribute('aria-pressed', 'true')
})

test('a closed round and a spoken round with keys only; focus never drops to the page', async ({ page }) => {
  /** Tab to the control with this name, then press Enter. */
  const press = async (name: string) => {
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press('Tab')
      if ((await page.evaluate(() => document.activeElement?.textContent?.trim())) === name) return page.keyboard.press('Enter')
    }
    throw new Error(`No ${name}`)
  }
  const focusKept = async () => expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true)
  await open(page, 'English', 'Is or are?', 'Cards 1–5')
  for (const key of e8keys.slice(0, 5)) {
    await press(key)
    await press('Check')
    await expect(page.getByText('Well done!')).toBeVisible()
    await focusKept()
    await page.keyboard.press('Enter') // Next, or See my results on the last card
  }
  await expect(page.getByText('You finished the round!')).toBeVisible()
  await button(page, 'Home').click()
  await open(page, 'Speaking', 'Describe the Picture')
  for (let k = 0; k < 4; k++) await press('On my own')
  await press('Skip')
  await focusKept()
  await press('See my results')
  await expect(page.getByText('On my own 4/4 rated')).toBeVisible()
})

test('an open round and a closed round, to the end, on two players (milestone 3.2)', async ({ page }) => {
  for (const name of ['Mây', 'Nắng']) {
    if (name === 'Nắng') {
      await page.locator('header .profile').click()
      await page.getByRole('button', { name: 'Add a player' }).click()
      await newPlayer(page, name)
    }
    await open(page, 'Speaking', 'Animals', 'Cards 1–6')
    for (let i = 0; i < 6; i++) await rate(page, 'On my own')
    await button(page, 'See my results').click()
    await expect(page.getByText('On my own 6/6 rated')).toBeVisible()
    await button(page, 'Home').click()
    await playE8(page)
    await button(page, 'See my results').click()
    await expect(page.locator('.tally li').first()).toHaveText('4 First try')
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toHaveCount(2)
    await button(page, 'Home').click()
  }
})
