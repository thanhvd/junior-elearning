import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openTests } from './helpers.ts'

// Keys come straight from the content files; the taps are worked out here, not by app code.
const load = (f: string) => JSON.parse(readFileSync(`src/content/${f}.json`, 'utf8'))
const m1 = load('mock-test-1')
const m2 = load('mock-test-2')
const sci = load('science-mini-test')
const packs: { n: number; title: string }[] = load('mock-tests/packs')
const group = (c: any, id: string) => c.groups.find((g: any) => g.id === id)
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await expect(page.getByRole('heading', { name: `Hello, ${name}!` })).toBeVisible()
  await openTests(page)
}
async function switchTo(page: Page, from: string, to: string) {
  await page.getByRole('button', { name: from }).click()
  await page.getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name: to }).click()
  await openTests(page)
}
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
/** A new round starts through Get ready: No timer, and the sound check when the test has listening. */
async function getReady(page: Page) {
  const ready = page.getByRole('dialog', { name: 'Get ready' })
  await expect(ready.or(page.getByRole('button', { name: 'All tasks' }))).toBeVisible()
  if (!(await ready.isVisible())) return
  const sound = ready.getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(ready).toHaveCount(0)
}
/** Taps a test card: a round in progress opens at once, a new one goes through Get ready. */
async function open(page: Page, title: string) {
  await card(page, title).click()
  await getReady(page)
}
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const kicker = (page: Page) => page.locator('main .kicker').first()
const spot = (page: Page, id: string) => page.locator(`[data-spot="${id}"]`)
const choices = (page: Page) => page.getByRole('group', { name: 'Answers' })
const nextButton = (page: Page) => page.getByRole('button', { name: /^(Next|Next task|Check my work)$/ })
const question = (page: Page, n: number) => page.getByRole('button', { name: new RegExp(`^Question ${n}(, answered)?$`) })
const draft = (page: Page, testId: string) =>
  page.evaluate((id) => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(`:draft:${id}`))
    return k ? JSON.parse(localStorage.getItem(k)!).data : null
  }, testId)
const attempts = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((x) => x.includes(':attempt:')))

/** Opens task n (1-based, as listed on Check your work) of the open test. */
async function task(page: Page, n: number) {
  await page.getByRole('button', { name: 'All tasks' }).click()
  await dialog(page).locator('.person').nth(n - 1).click()
  await expect(dialog(page)).toHaveCount(0)
}
async function finishTest(page: Page) {
  await dialog(page).getByRole('button', { name: 'Finish test' }).click()
  await dialog(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}

/** Tile texts in the order that makes the key. */
function tileOrder(it: any, join: string): string[] {
  const left = [...it.tiles]
  const take = (text: string) => left.splice(left.findIndex((t) => t.text === text), 1)[0].text
  if (join === 'letters') return [...it.key].filter((ch) => /\p{L}/u.test(ch)).map(take)
  const out: string[] = []
  let rest: string = it.key
  while (rest) {
    const t = left.filter((x) => rest.startsWith(x.text)).sort((a, b) => b.text.length - a.text.length)[0]
    out.push(take(t.text))
    rest = rest.slice(t.text.length).trimStart()
  }
  return out
}
const optionName = (o: string) => (o === '✓' ? 'Tick' : o === '✗' ? 'Cross' : o)

/** Answers item i of group g correctly, by taps and typing only. */
async function answer(page: Page, g: any, i: number) {
  const it = g.items[i]
  if (g.type === 'match') {
    await page.getByRole('button', { name: it.ref, exact: true }).click()
    await spot(page, g.key[it.ref]).click()
  } else if (g.type === 'colour') {
    await page.getByRole('button', { name: cap(g.key[it.ref]), exact: true }).click()
    await spot(page, it.ref).click()
  } else if (g.type === 'label') {
    await page.getByRole('button', { name: g.labels.find((l: any) => l.id === g.key[it.ref]).word, exact: true }).click()
    await spot(page, it.ref).click()
  } else if (g.type === 'choice') await choices(page).getByRole('button', { name: optionName(it.key), exact: true }).click()
  else if (g.type === 'write')
    await page.getByRole('textbox').fill(it.mask ? [...it.key].filter((_: string, j: number) => it.mask[j] === '_').join('') : it.key)
  else {
    const tiles = page.getByRole('group', { name: g.join === 'words' ? 'Words' : 'Letters' })
    for (const t of tileOrder(it, g.join)) await tiles.getByRole('button', { name: t, exact: true, disabled: false }).first().click()
  }
}

/** Every item right, one question per screen, then the last Next opens Check your work. */
async function walk(page: Page, c: any) {
  for (const g of c.groups) {
    await expect(page.getByRole('heading', { name: g.title })).toBeVisible()
    if (g.type === 'label') for (let i = 0; i < g.items.length; i++) await answer(page, g, i)
    for (let i = 0; i < (g.type === 'label' ? 1 : g.items.length); i++) {
      if (g.type !== 'label') await answer(page, g, i)
      await nextButton(page).click()
    }
  }
  await expect(dialog(page)).toContainText('All done! Ready to finish?')
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test.describe('Practice tests on the garden', () => {
  test('a new player sees three tests; Mock Test 1 starts at task 1 question 1', async ({ page }) => {
    await newPlayer(page)
    await expect(card(page, 'Mock Test 1')).toContainText('48 questions · 40 min or no timer')
    await expect(card(page, 'Mock Test 2')).toContainText('43 questions · 40 min or no timer')
    await expect(card(page, 'Science Mini Test')).toContainText('30 questions · No timer')
    await open(page, 'Mock Test 1')
    await expect(kicker(page)).toHaveText('Mock Test 1 · Listening · Task 1')
    await expect(page.getByRole('heading', { name: 'Listen and draw lines. There is one example.' })).toBeVisible()
    await expect(question(page, 1)).toHaveAttribute('aria-current', 'step')
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':draft:')))
    const id = await page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId)
    expect(keys).toEqual([`hk1:v1:${id}:draft:mock-test-1`])
  })

  test('E01 (mt37-pack3 5.1): the three original cards, then New mock tests with one card per pack, never its parts', async ({ page }) => {
    await newPlayer(page)
    const shelf = page.getByRole('region', { name: 'New mock tests' })
    await expect(page.locator('.testgrid').first().locator('.testbook')).toHaveCount(3)
    await expect(page.locator('.testgrid').first().locator('.testbook .body b')).toHaveText(['Mock Test 1', 'Mock Test 2', 'Science Mini Test'])
    await expect(shelf.locator('.kicker').first()).toHaveText('Term 1 · More practice')
    await expect(shelf.getByRole('heading', { name: 'New mock tests' })).toBeVisible()
    await expect(shelf.locator('.testbook')).toHaveCount(packs.length) // dev server: draft packs show (mt37-packs-4-7 2.4)
    await expect(shelf.locator('.testbook .body b')).toHaveText(packs.map((p) => `Mock Test ${p.n} · ${p.title}`))
    const pack = shelf.getByRole('button', { name: /Mock Test 3 · School Day/ })
    await expect(pack).toContainText('English · Science · Speaking')
    await expect(pack).toContainText('0 of 3 parts finished')
    await expect(pack).toContainText('Choose a part')
    await expect(pack.locator('.cover svg')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('.testbook')).toHaveCount(3 + packs.length) // no card per part
    await expect(page.getByRole('button', { name: /Mock Test 3 · (English|Science|Speaking)/ })).toHaveCount(0)
    await pack.click()
    await expect(page.getByRole('dialog', { name: 'Mock Test 3 · School Day' })).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Get ready' })).toHaveCount(0)
  })

  test('§2 steps 3–5 and T20: three tests open at once, per player, then Mock Test 1 scores 3/48', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    // step 3: Alice to person E (the girl in the red dress, letters left to right), red for the bag
    await expect(page.getByRole('button', { name: 'Nick · Example' })).toBeDisabled()
    await page.getByRole('button', { name: 'Alice', exact: true }).click()
    await spot(page, 'red-dress-girl').click()
    await expect(spot(page, 'red-dress-girl')).toHaveAccessibleName('Person E, Alice')
    await task(page, 2)
    await expect(page.getByText('Example · Yellow')).toBeVisible()
    await page.getByRole('button', { name: 'Red', exact: true }).click()
    await spot(page, 'bag').click()
    await expect(page.getByText('2/48 answered')).toBeVisible()
    await expect(page.getByText(/correct|wrong|well done/i)).toHaveCount(0)
    // step 4: d, u, then another player
    await task(page, 4)
    for (const l of 'du') await page.getByRole('group', { name: 'Letters' }).getByRole('button', { name: l, exact: true }).click()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(card(page, 'Mock Test 1')).toContainText('2/48 answered')
    await page.getByRole('button', { name: 'Mây' }).click()
    await page.getByRole('button', { name: 'Add a player' }).click()
    await newPlayer(page, 'Nắng')
    await expect(card(page, 'Mock Test 1')).toContainText('48 questions')
    await expect(page.getByText('answered')).toHaveCount(0)
    await switchTo(page, 'Nắng', 'Mây')
    await open(page, 'Mock Test 1')
    await expect(kicker(page)).toHaveText('Mock Test 1 · Reading & Writing · Task 2')
    await expect(page.getByRole('group', { name: 'Your word' }).getByRole('button', { name: /^Remove letter/ })).toHaveText(['d', 'u'])
    for (const l of 'ck') await page.getByRole('group', { name: 'Letters' }).getByRole('button', { name: l, exact: true }).click()
    // T20: two more tests in progress
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await open(page, 'Mock Test 2')
    await task(page, 5)
    await question(page, 3).click()
    await choices(page).getByRole('button', { name: 'Cross' }).click()
    await question(page, 5).click()
    await choices(page).getByRole('button', { name: 'Tick' }).click()
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await open(page, 'Science Mini Test')
    await task(page, 3)
    for (let i = 0; i < 4; i++) await answer(page, group(sci, 'S.A3'), i)
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await expect(card(page, 'Mock Test 1')).toContainText('3/48 answered')
    await expect(card(page, 'Mock Test 2')).toContainText('2/43 answered')
    await expect(card(page, 'Science Mini Test')).toContainText('4/30 answered')
    for (const t of ['Mock Test 1', 'Mock Test 2', 'Science Mini Test']) await expect(card(page, t)).toContainText('Continue')
    await open(page, 'Mock Test 2')
    await expect(kicker(page)).toHaveText('Mock Test 2 · Reading & Writing · Task 3')
    await expect(question(page, 5)).toHaveAttribute('aria-current', 'step')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await open(page, 'Science Mini Test')
    await expect(page.getByRole('heading', { name: 'Label the plant.' })).toBeVisible()
    await page.getByRole('button', { name: 'Home', exact: true }).click()

    // step 5: check, confirm, go back, then finish
    await open(page, 'Mock Test 1')
    await expect(kicker(page)).toHaveText('Mock Test 1 · Reading & Writing · Task 2')
    await page.getByRole('button', { name: 'All tasks' }).click()
    await expect(dialog(page).locator('.person')).toHaveCount(9)
    await expect(dialog(page).locator('.person').first()).toHaveText(/^1\. Listen and draw lines/)
    await expect(dialog(page)).toContainText('45 left. Tap a task to go back.')
    await dialog(page).getByRole('button', { name: 'Finish test' }).click()
    await expect(dialog(page)).toContainText('Finish test?')
    await expect(dialog(page)).toContainText('45 questions left. Once you finish, you can’t change your answers.')
    await dialog(page).getByRole('button', { name: 'Go back' }).click()
    await expect(dialog(page)).toContainText('45 left. Tap a task to go back.')
    expect(await attempts(page)).toEqual([])
    await finishTest(page)
    await expect(page.locator('.score')).toHaveText('3/48')
    await expect(page.getByText('Listening 2/10 · 2.0/10')).toBeVisible()
    await expect(page.getByText('Reading & Writing 1/38 · 0.3/10')).toBeVisible()
    await expect(page.getByText('0 to practise · 45 skipped')).toBeVisible()

    // Another test in progress does not count: Try again starts Mock Test 1, Mock Test 2 is kept
    const before = await draft(page, 'mock-test-2')
    await page.getByRole('button', { name: 'Try again' }).click()
    await getReady(page)
    await expect(kicker(page)).toHaveText('Mock Test 1 · Listening · Task 1')
    expect((await draft(page, 'mock-test-1')).answers).toEqual({})
    expect(await draft(page, 'mock-test-2')).toEqual(before)
  })
})

test.describe('Test screen', () => {
  test('header, Back across tasks, and Check my work at the end', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 2')
    await task(page, 5)
    await expect(kicker(page)).toHaveText('Mock Test 2 · Reading & Writing · Task 3')
    await expect(page.getByText('0/43 answered')).toBeVisible()
    await page.getByRole('button', { name: 'Home', exact: true }).click()

    await open(page, 'Mock Test 1')
    await task(page, 3)
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(kicker(page)).toHaveText('Mock Test 1 · Listening · Task 2')
    await expect(question(page, 5)).toHaveAttribute('aria-current', 'step')
    await page.getByRole('button', { name: 'Home', exact: true }).click()

    await open(page, 'Science Mini Test')
    await task(page, 8)
    await question(page, 2).click()
    await page.getByRole('button', { name: 'Check my work' }).click()
    await expect(dialog(page)).toContainText('30 left. Tap a task to go back.')
    expect(await attempts(page)).toEqual([])
  })

  test('T15: Go back, change an answer, close: nothing is sent and the change is kept', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Science Mini Test')
    await choices(page).getByRole('button', { name: 'L · Living', exact: true }).click()
    await page.getByRole('button', { name: 'All tasks' }).click()
    await dialog(page).getByRole('button', { name: 'Finish test' }).click()
    await dialog(page).getByRole('button', { name: 'Go back' }).click()
    await dialog(page).locator('.person').first().click()
    await question(page, 1).click()
    await choices(page).getByRole('button', { name: 'N · Non-living', exact: true }).click()
    await page.getByRole('button', { name: 'All tasks' }).click()
    await expect(dialog(page).getByText(/well done|answer ·|\bwrong\b|correct!/i)).toHaveCount(0) // task titles may say "correct"
    await dialog(page).getByRole('button', { name: 'Close' }).click()
    expect(await attempts(page)).toEqual([])
    expect((await draft(page, 'science-mini-test')).answers['S.A1']).toEqual({ 'S.A1.01': 'N · Non-living' })
  })
})

test.describe('Choice', () => {
  test('§2 step 6: ✗ then ✓ on the tick-or-cross task, both correct after Finish', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 2')
    await task(page, 5)
    await question(page, 3).click()
    await choices(page).getByRole('button', { name: 'Cross' }).click()
    await expect(choices(page).getByRole('button', { name: 'Cross' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Question 3, answered' })).toBeVisible()
    expect((await draft(page, 'mock-test-2')).answers['M2.R3']).toEqual({ 'M2.R3.03': '✗' })
    await question(page, 5).click()
    await choices(page).getByRole('button', { name: 'Tick' }).click()
    await page.getByRole('button', { name: 'All tasks' }).click()
    await finishTest(page)
    await page.locator('summary', { hasText: 'Read and put a tick' }).click()
    await expect(page.locator('details[open] .answer', { hasText: 'Well done!' })).toHaveCount(2)
  })

  test('change then Clear says nothing about right or wrong', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 2')
    await task(page, 5)
    await choices(page).getByRole('button', { name: 'Tick' }).click()
    await choices(page).getByRole('button', { name: 'Cross' }).click()
    await expect(choices(page).getByRole('button', { name: 'Tick' })).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(choices(page).getByRole('button', { pressed: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Question 1, answered' })).toHaveCount(0)
    await expect(page.getByText(/correct|wrong|well done/i)).toHaveCount(0)
    expect((await draft(page, 'mock-test-2')).answers['M2.R3']).toEqual({})
  })

  test('T12: an answer used in another question is not taken', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 2')
    await task(page, 7)
    await expect(page.getByText('Example · Are you planting seeds? → Yes, I am!')).toBeVisible()
    await expect(choices(page).getByRole('button', { name: /Yes, I am!/ })).toHaveCount(0)
    await question(page, 3).click()
    await choices(page).getByRole('button', { name: 'There are four.', exact: true }).click()
    await question(page, 1).click()
    const used = choices(page).getByRole('button', { name: /^There are four\./ })
    await expect(used).toContainText('Used in question 3')
    await used.click()
    await expect(page.locator('.status')).toHaveText('That answer is in question 3.')
    expect((await draft(page, 'mock-test-2')).answers['M2.R5']).toEqual({ 'M2.R5.03': 'There are four.' })
    await page.getByRole('button', { name: 'Go to question 3' }).click()
    await expect(question(page, 3)).toHaveAttribute('aria-current', 'step')
  })

  test('T13: the YES/NO tasks keep their own picture, with Zoom', async ({ page }) => {
    await newPlayer(page)
    for (const [title, n, picture, other] of [['Mock Test 1', 9, 'beach.jpg', 'farm.jpg'], ['Mock Test 2', 8, 'farm.jpg', 'beach.jpg']] as const) {
      await open(page, title)
      await task(page, n)
      for (let q = 1; q <= 5; q++) {
        await question(page, q).click()
        await expect(page.locator('.board img')).toHaveAttribute('src', new RegExp(picture))
        await expect(page.locator(`img[src*="${other}"]`)).toHaveCount(0)
        await expect(page.getByRole('button', { name: 'Zoom in' })).toBeVisible()
      }
      await page.getByRole('button', { name: 'Home', exact: true }).click()
    }
  })

  test('Science L/N and Loud/Quiet need no picture', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Science Mini Test')
    await expect(page.getByRole('img', { name: 'Picture for question 1' })).toBeVisible()
    await choices(page).getByRole('button', { name: 'L · Living', exact: true }).click()
    await expect(choices(page).getByRole('button', { name: 'L · Living', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await task(page, 5)
    await expect(page.getByText('A fire engine siren')).toBeVisible()
    await choices(page).getByRole('button', { name: 'Loud', exact: true }).click()
    expect((await draft(page, 'science-mini-test')).answers['S.B2']).toEqual({ 'S.B2.01': 'Loud' })
  })
})

test.describe('Write', () => {
  test('T10: missing letters are saved as typed and survive a reload', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    await task(page, 6)
    const input = page.getByRole('textbox', { name: 'Missing letters' })
    await input.pressSequentially('o')
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openTests(page)
    await open(page, 'Mock Test 1')
    await expect(page.locator('.mask')).toHaveText('b o _ t s')
    await expect(input).toHaveValue('o')
    await expect(page.getByRole('button', { name: 'Question 1, answered' })).toHaveCount(0)
    await input.pressSequentially('o')
    await expect(page.getByRole('button', { name: 'Question 1, answered' })).toBeVisible()
    await input.fill('')
    await input.pressSequentially('xy')
    await input.fill('')
    await input.pressSequentially('o-o!')
    await expect(input).toHaveValue('oo')
    await expect(page.locator('.mask')).toHaveText('b o o t s')
    expect((await draft(page, 'mock-test-1')).answers['M1.R4']).toEqual({ 'M1.R4.01': 'oo' })
  })

  test('the word bank is only to read, and nothing is filled in for the child', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Science Mini Test')
    await task(page, 6)
    for (const w of ['metal', 'glass', 'wood', 'fabric']) await expect(page.locator('.bank')).toContainText(w)
    await page.locator('.bank').getByText('wood').click()
    const input = page.getByRole('textbox', { name: 'Your word' })
    await expect(input).toHaveValue('')
    for (const [q, word] of [[1, 'wood'], [2, 'glass'], [3, 'metal']] as const) {
      await question(page, q).click()
      await input.fill(word)
    }
    await question(page, 4).click()
    await expect(input).toHaveValue('')
  })

  test('at 360 × 800 the input scrolls into view when focused', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    await task(page, 6)
    const input = page.getByRole('textbox', { name: 'Missing letters' })
    await input.focus()
    await expect(input).toBeInViewport()
    await expect(input).toHaveAttribute('autocapitalize', 'off')
    await expect(input).toHaveAttribute('spellcheck', 'false')
  })
})

test.describe('Spell', () => {
  test('T09: fixed hyphen, repeated letters, and a long word', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    await task(page, 4)
    await question(page, 2).click()
    const word = page.getByRole('group', { name: 'Your word' })
    const letters = page.getByRole('group', { name: 'Letters' })
    await expect(word.locator('.tile')).toHaveCount(7)
    await expect(word.locator('.tile').nth(1)).toHaveText('-')
    await expect(letters.getByRole('button')).toHaveText(['T', 'r', 't', 's', 'h', 'i'])

    await question(page, 3).click()
    for (const l of 'tent') await letters.getByRole('button', { name: l, exact: true, disabled: false }).first().click()
    await word.getByRole('button', { name: 'Remove letter t' }).first().click()
    await letters.getByRole('button', { name: 't', exact: true, disabled: false }).click()
    await expect(word.getByRole('button', { name: /^Remove letter/ })).toHaveText(['e', 'n', 't', 't'])
    await page.getByRole('button', { name: 'Home', exact: true }).click()

    await open(page, 'Mock Test 2')
    await task(page, 4)
    await question(page, 5).click()
    await answer(page, group(m2, 'M2.R2'), 4)
    await expect(page.getByRole('button', { name: 'Question 5, answered' })).toBeVisible()
  })

  test('T11: word tiles make a sentence, with ? next to the last word', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    await task(page, 7)
    await question(page, 4).click()
    const words = page.getByRole('group', { name: 'Words' })
    await expect(words.getByRole('button', { name: 'a ball?', exact: true })).toHaveCount(1)
    for (const w of ['Can', 'you', 'throw', 'a ball?']) await words.getByRole('button', { name: w, exact: true }).click()
    await expect(page.locator('.sentence')).toHaveText('Can you throw a ball?')
    await question(page, 5).click()
    for (const w of ['What', 'is', 'she', 'wearing', '?']) await words.getByRole('button', { name: w, exact: true }).click()
    await expect(page.locator('.sentence')).toHaveText('What is she wearing?')
    await page.getByRole('button', { name: 'Start over' }).click()
    await expect(page.getByRole('button', { name: 'Question 5, answered' })).toHaveCount(0)
  })
})

test.describe('Listening pictures', () => {
  test('T06: the printed example is locked; a wrong person is still taken', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    await expect(page.getByRole('button', { name: /Listen ·/ })).toHaveCount(0) // sound comes with the timed test
    await expect(page.getByRole('button', { name: 'Nick · Example' })).toBeDisabled()
    await page.getByRole('button', { name: 'Bill', exact: true }).click()
    await spot(page, 'dog-boy').click()
    expect((await draft(page, 'mock-test-1')).answers['M1.L1']).toEqual({ Bill: 'dog-boy' })
    await expect(page.getByText(/correct|wrong|well done/i)).toHaveCount(0)
  })

  test('T07: the lorry in the tree can be coloured, nothing colours itself', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 2')
    await task(page, 2)
    await expect(page.locator('.mark', { hasText: 'Red · Example' })).toBeVisible()
    await page.getByRole('button', { name: 'Green', exact: true }).click()
    await spot(page, 'in-tree').click()
    expect((await draft(page, 'mock-test-2')).answers['M2.L2']).toEqual({ 'in-tree': 'green' })
    await expect(page.locator('.spot.filled')).toHaveCount(1)
  })

  test('a coloured lorry never shows which question it belongs to before submit', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 2')
    await task(page, 2)
    const ref = group(m2, 'M2.L2').items[2].ref // question 3's lorry
    await page.getByRole('button', { name: 'Blue', exact: true }).click()
    await spot(page, ref).click()
    // Only the count shows: question 1 lights up, the real question does not
    await expect(page.getByRole('button', { name: 'Question 1, answered' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Question 3, answered' })).toHaveCount(0)
    await expect(page.locator('.num.done')).toHaveCount(1)
    // The lorry in the tree belongs to no question, and still counts
    await spot(page, 'in-tree').click()
    await expect(page.locator('.num.done')).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Question 2, answered' })).toBeVisible()
    await page.getByRole('button', { name: 'All tasks' }).click()
    await expect(dialog(page).locator('.person').nth(1)).toContainText('2/5')
  })

  test('T08: street targets stay on their people after zoom and rotation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    const check = async () => {
      const img = (await page.locator('.board img').boundingBox())!
      for (const person of group(m1, 'M1.L1').people) {
        const b = (await spot(page, person.id).boundingBox())!
        expect(Math.abs(b.x + b.width / 2 - (img.x + person.at[0] * img.width))).toBeLessThanOrEqual(2)
        expect(Math.abs(b.y + b.height / 2 - (img.y + person.at[1] * img.height))).toBeLessThanOrEqual(2)
      }
    }
    await expect.poll(() => page.locator('.board img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
    await check()
    await page.getByRole('button', { name: 'Zoom in' }).click()
    await page.setViewportSize({ width: 844, height: 390 })
    await check()
  })

  test('street and objects pictures have no overlapping targets on a 360 px phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    for (const n of [1, 2]) {
      await task(page, n)
      await expect.poll(() => page.locator('.board img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
      const boxes = await page.locator('.spot').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
      for (const a of boxes) for (const b of boxes) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(48)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    }
  })
})

test.describe('Science', () => {
  test('§2 step 7 and T14: plant labels only', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Science Mini Test')
    await task(page, 3)
    for (let i = 0; i < 4; i++) await answer(page, group(sci, 'S.A3'), i)
    await page.getByRole('button', { name: 'All tasks' }).click()
    await finishTest(page)
    await expect(page.locator('.score')).toHaveText('4/30')
    for (const t of ['Living things 4/9', 'Sound 0/11', 'Materials 0/10']) await expect(page.getByText(t, { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Try again' }).click()
    await getReady(page)
    await task(page, 3)
    for (const [box, word] of [['box-1', 'flower'], ['box-2', 'stem'], ['box-3', 'leaf'], ['box-4', 'roots']]) {
      await page.getByRole('button', { name: word, exact: true }).click()
      await spot(page, box).click()
    }
    await page.getByRole('button', { name: 'All tasks' }).click()
    await finishTest(page)
    await expect(page.getByText('Living things 2/9')).toBeVisible()
    await expect(page.locator('summary', { hasText: 'Label the plant.' })).toContainText('2/4')
  })
})

test.describe('Whole tests by taps and typing alone', () => {
  test('Science Mini Test 30/30', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Science Mini Test')
    await walk(page, sci)
    await finishTest(page)
    await expect(page.locator('.score')).toHaveText('30/30')
  })

  test('Mock Test 1 48/48', async ({ page }) => {
    await newPlayer(page)
    await open(page, 'Mock Test 1')
    await walk(page, m1)
    await dialog(page).getByRole('button', { name: 'Finish test' }).click()
    await expect(dialog(page)).toContainText('All questions answered. Once you finish, you can’t change your answers.')
    await dialog(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toHaveText('48/48')
    await expect(page.getByText('Listening 10/10 · 10.0/10')).toBeVisible()
    await expect(page.getByText('Reading & Writing 38/38 · 10.0/10')).toBeVisible()
  })
})

test('T22: a choice and a write item by keyboard alone', async ({ page }) => {
  await newPlayer(page)
  await open(page, 'Mock Test 1')
  await task(page, 5)
  await choices(page).getByRole('button', { name: 'Tick' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Question 1, answered' })).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(question(page, 2)).toHaveAttribute('aria-current', 'step')
  await task(page, 6)
  await page.getByRole('textbox', { name: 'Missing letters' }).focus()
  await page.keyboard.type('oo')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Question 1, answered' })).toBeVisible()
})

for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1366, 768]]) {
  test(`layout ${width}x${height}: one item of each new kind fits`, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    const fits = async (name: string) => {
      await page.mouse.move(1, 1) // no hover lift half-way through its transition while the boxes are measured
      await page.waitForTimeout(200)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button, summary')].filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width > 0 && (r.width < 47.99 || r.height < 47.99) // 47.99: WebKit lays a 48px box out as 47.99998
        }).length,
      )
      expect(small).toBe(0)
      await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true })
    }
    await newPlayer(page, 'Minh Nguyệt')
    await fits('garden')
    await card(page, 'Mock Test 1').click()
    await expect(page.getByRole('dialog', { name: 'Get ready' }).getByRole('button', { name: 'Start test' })).toBeInViewport()
    await fits('get-ready')
    await getReady(page)
    for (const [n, name] of [[3, 'choice'], [4, 'letters'], [6, 'write'], [7, 'words'], [8, 'match-answers'], [9, 'yes-no']] as const) {
      await task(page, n)
      await expect(nextButton(page)).toBeVisible()
      await fits(name)
    }
    // Nine tasks: Finish test must still be on screen without scrolling.
    await page.getByRole('button', { name: 'All tasks' }).click()
    await expect(dialog(page).getByRole('button', { name: 'Finish test' })).toBeInViewport({ ratio: 1 })
    await fits('check')
    await finishTest(page)
    await page.locator('summary', { hasText: /^9\. / }).click()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
    await fits('results')
    await page.getByRole('button', { name: 'My results' }).click()
    await expect(page.locator('.round')).toContainText('Mock Test 1 · Round 1')
    await fits('history')
  })
}
