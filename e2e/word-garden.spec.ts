// word-garden-science: the Word Garden banner in Learn, its lessons, Learn cards, Play and Check rounds, results, the
// learned count, and that it never touches Practice progress or seeds. Card keys come from the app's own content module.
import { readFileSync } from 'node:fs'
import { expect, type Download, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { myResults, newPlayer, openLearn } from './helpers.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const banner = (page: Page) => page.locator('.discovery-banner').filter({ hasText: 'Word Garden' })
const lessonCard = (page: Page, title: string) => page.locator('.word-lesson').filter({ has: page.getByText(title, { exact: true }) })
const answers = (page: Page) => page.getByRole('group', { name: 'Answers' })
const VI = /[ăâđêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]/i

interface CardInfo { id: string; type: string; key: string; options: string[]; pictures: boolean; mask?: string }
const cardsOf = (page: Page, testId: string) =>
  page.evaluate(async (testId) => {
    const words = await import('/src/content/words.ts' as string)
    return words.wordRound(testId).cards.map((c: { id: string; group: { type: string; options?: string[]; pictures?: object; items: { key: string; mask?: string }[] } }) => ({
      id: c.id, type: c.group.type, key: c.group.items[0].key, options: c.group.options ?? [], pictures: !!c.group.pictures, mask: c.group.items[0].mask,
    }))
  }, testId) as Promise<CardInfo[]>

async function give(page: Page, c: CardInfo, value: string) {
  if (c.type === 'write') return page.getByLabel('Missing letters').fill([...value].filter((_, i) => c.mask![i] === '_').join(''))
  const target = c.pictures ? `Picture ${c.options.indexOf(value) + 1}` : value
  await answers(page).getByRole('button', { name: target, exact: true }).click()
}
/** Answers every card of the open round right first time and opens its results. */
async function playAll(page: Page, testId: string) {
  const cards = await cardsOf(page, testId)
  for (const [i, c] of cards.entries()) {
    await give(page, c, c.key)
    await button(page, 'Check').click()
    await button(page, i === cards.length - 1 ? 'See my results' : 'Next').click()
  }
}
async function openWords(page: Page) {
  if (!(await banner(page).isVisible())) await openLearn(page)
  await banner(page).click()
  await expect(page.getByRole('heading', { name: 'Science words' })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await newPlayer(page)
})

test('banner under Discovery Garden shows 0/47; Home goes back to Learn', async ({ page }) => {
  await openLearn(page)
  const banners = page.locator('.practice-garden > .discovery-banner')
  await expect(banners.nth(0)).toContainText('Discovery Garden')
  await expect(banners.nth(1)).toContainText('Word Garden')
  await expect(banners.nth(1)).toContainText('Science words · 0/47')
  await openWords(page)
  await expect(page.locator('.word-lesson')).toHaveCount(8)
  await button(page, 'Home').click()
  await expect(banner(page)).toBeVisible()
})

test('Play in Sound lists its five games, no Odd one out', async ({ page }) => {
  await openWords(page)
  await lessonCard(page, 'Sound').getByRole('button', { name: 'Play: Sound' }).click()
  const dialog = page.getByRole('dialog', { name: 'Sound' })
  await expect(dialog.locator('.round > span:first-child')).toHaveText([/Picture words/, /Listen and find/, /What does it mean\?/, /Missing letters/, /Opposites/])
  await expect(dialog).not.toContainText('Odd one out')
})

test('Learn shows rigid with its Vietnamese meaning, marked Vietnamese, and saves nothing', async ({ page }) => {
  const before = await page.evaluate(() => Object.keys(localStorage).sort())
  await openWords(page)
  await lessonCard(page, 'More properties').getByRole('button', { name: 'Learn: More properties' }).click()
  await button(page, 'Next').click()
  await expect(page.locator('.kicker').first()).toHaveText('More properties · Word 2 of 7')
  await expect(page.locator('.learn-word .big')).toHaveText('rigid')
  await expect(page.locator('.learn-word')).toContainText('Does not bend easily.')
  await expect(page.locator('.learn-word [lang="vi"]')).toHaveText('khó uốn')
  await expect(page.getByRole('img', { name: 'A brick.' })).toBeVisible()
  await expect(button(page, 'Listen')).toBeVisible()
  for (let i = 0; i < 5; i++) await button(page, 'Next').click()
  await expect(button(page, 'Play now')).toBeVisible()
  await button(page, 'Play now').click()
  await expect(page.getByRole('dialog', { name: 'More properties' })).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual(before)
})

test('a Check counts learned words; Practice progress and seeds stay the same; results and My results name it', async ({ page }) => {
  await openLearn(page)
  const seeds = await page.locator('.seeds').innerText()
  await openWords(page)
  await lessonCard(page, 'Recycling').getByRole('button', { name: 'Check: Recycling' }).click()
  await playAll(page, 'words-science-recycling-check')
  await expect(page.locator('.results-card .kicker').first()).toContainText('Word Garden · Recycling · Check')
  await button(page, 'Home').click()
  await expect(page.getByText('3/47 words')).toBeVisible()
  await expect(lessonCard(page, 'Recycling')).toContainText('3 of 3 words')
  await button(page, 'Home').click()
  await expect(banner(page)).toContainText('Science words · 3/47')
  expect(await page.locator('.seeds').innerText()).toBe(seeds)
  await myResults(page)
  await button(page, 'Science').click()
  await expect(page.locator('.round')).toContainText(['Word Garden · Recycling · Check'])
  await expect(page.locator('.round').first()).toContainText('3 first try')
  await button(page, 'Tests').click()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})

test('wrong then right: a hint, then Corrected; the round reopens at the next card after a reload', async ({ page }) => {
  await openWords(page)
  await lessonCard(page, 'Materials').getByRole('button', { name: 'Check: Materials' }).click()
  const cards = await cardsOf(page, 'words-science-materials-check')
  const first = cards[0]
  await give(page, first, first.type === 'write' ? first.key.replace(/[aeiou]/g, 'z') : first.options.find((o) => o !== first.key)!)
  await button(page, 'Check').click()
  await expect(page.locator('.feedback')).toContainText('Not yet.')
  await give(page, first, first.key)
  await button(page, 'Check').click()
  await expect(page.locator('.feedback')).toContainText('You fixed it!')
  await button(page, 'Next').click()
  for (const c of cards.slice(1, 3)) {
    await give(page, c, c.key)
    await button(page, 'Check').click()
    await button(page, 'Next').click()
  }
  await page.reload()
  await button(page, 'Mây').click()
  await openWords(page)
  await lessonCard(page, 'Materials').getByRole('button', { name: 'Check: Materials' }).click()
  await expect(page.locator('.kicker').first()).toContainText('Card 4/8')
})

test('a picture option is chosen with the keyboard and reads "Picture n"; the spoken word is not on the card', async ({ page }) => {
  await openWords(page)
  await lessonCard(page, 'Materials').getByRole('button', { name: 'Play: Materials' }).click()
  await page.getByRole('dialog', { name: 'Materials' }).locator('.round').filter({ hasText: 'Listen and find' }).click()
  const [c] = await cardsOf(page, 'words-science-materials-listen')
  await expect(button(page, 'Listen')).toBeVisible()
  await expect(page.locator('.practice-card')).not.toContainText(c.key)
  const second = answers(page).getByRole('button', { name: 'Picture 2', exact: true })
  await second.focus()
  await page.keyboard.press('Enter')
  await expect(second).toHaveAttribute('aria-pressed', 'true')
  const box = await second.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(48)
})

test('no Vietnamese on any Check card of the 8 lessons, before or after the card is done', async ({ page }) => {
  for (const l of ['Living things', 'Plant parts', 'Sound', 'Materials', 'Properties', 'More properties', 'Changing shapes', 'Recycling']) {
    await openWords(page)
    await lessonCard(page, l).getByRole('button', { name: `Check: ${l}` }).click()
    // Skip moves on by itself; the results then list every card done (answer and explanation).
    while (!(await button(page, 'See my results').isVisible())) {
      expect(await page.locator('.practice-card').innerText()).not.toMatch(VI)
      await button(page, 'Skip').click()
    }
    await button(page, 'See my results').click()
    expect(await page.locator('.results-card').innerText()).not.toMatch(VI)
    await button(page, 'Home').click()
  }
})

test('a backup with a Word Garden round restores it into My results under Science', async ({ page }) => {
  await openWords(page)
  await lessonCard(page, 'Recycling').getByRole('button', { name: 'Check: Recycling' }).click()
  await playAll(page, 'words-science-recycling-check')
  const gate = page.getByRole('dialog', { name: 'A quick grown-up check' })
  const openBackup = async () => {
    await button(page, 'For parents').click()
    const [, a, b] = (await gate.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
    await gate.getByRole('textbox').fill(String(Number(a) * Number(b)))
    await gate.getByRole('button', { name: 'Open Parent Hub' }).click()
    await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Backup' }).click()
  }
  await openBackup()
  const [download]: [Download, void] = await Promise.all([page.waitForEvent('download'), button(page, 'Export this player').click()])
  const file = readFileSync((await download.path())!, 'utf8')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openBackup()
  await page.locator('input[type="file"]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(file) })
  await button(page, 'Restore backup').click()
  await button(page, 'Back').click()
  await button(page, 'Mây').click()
  await myResults(page)
  await button(page, 'Science').click()
  await expect(page.locator('.round')).toContainText(['Word Garden · Recycling · Check'])
  await openWords(page)
  await expect(page.getByText('3/47 words')).toBeVisible()
})
