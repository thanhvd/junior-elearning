import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openDiscovery } from './helpers.ts'

async function addPlayer(page: Page, name: string, buddy = 'Rabbit') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: buddy, exact: true }).click()
  await page.getByRole('button', { name: 'Let’s go!' }).click()
}
const draftOf = (page: Page) =>
  page.evaluate(() => {
    const k = Object.keys(localStorage).find((x) => x.includes(':draft:'))
    return k ? JSON.parse(localStorage.getItem(k)!).data : null
  })
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.beforeEach(async ({ page }) => {
  await page.goto('/?dev')
})

test('P01 rejects a blank name with the app’s own message', async ({ page }) => {
  await page.getByLabel('What’s your name?').fill('   ')
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await expect(page.getByText('Please type your name.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hello, explorer!' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('hk1:v1:profiles'))).toBeNull()
})

test('P02 offers the old profile for the same name, or a new one', async ({ page }) => {
  await addPlayer(page, 'Mây')
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  await page.getByRole('button', { name: 'Mây' }).click()
  await page.getByRole('button', { name: 'Add a player' }).click()

  await addPlayer(page, ' Ma\u0302y ') // spaces + combining marks
  const dialog = page.getByRole('dialog', { name: 'Is this you?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Make a new profile' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Who’s playing today?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mây' })).toHaveCount(2)
})

test('P19 shows a name as plain text and keeps the layout', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await addPlayer(page, '<b>Tom & Jerry</b>')
  await expect(page.getByRole('heading', { name: 'Hello, <b>Tom & Jerry</b>!' })).toBeVisible()
  expect(await page.locator('main b, header b').filter({ hasText: 'Tom & Jerry' }).count()).toBe(0)
  await page.getByRole('button', { name: '<b>Tom & Jerry</b>' }).click()
  await page.getByRole('button', { name: 'Add a player' }).click()
  await addPlayer(page, 'Abcdefghijklmnopqrstuvwxyzabcdef') // cut to 28
  await expect(page.getByRole('heading', { name: 'Hello, Abcdefghijklmnopqrstuvwxyzab!' })).toBeVisible()
  expect(await noSideScroll(page)).toBe(true)
})

test('switching players keeps each child’s work apart; renaming keeps the work', async ({ page }) => {
  await addPlayer(page, 'Mây')
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Dev: fill' }).click()
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByText('1/15', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Mây' }).click()
  await page.getByRole('button', { name: 'Add a player' }).click()
  await addPlayer(page, 'Nắng', 'Panda')
  await openDiscovery(page)
  await expect(page.getByText('0/15', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Nắng' }).click()
  await page.getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name: 'Mây' }).click()
  await openDiscovery(page)
  await expect(page.getByText('1/15', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Mây' }).click()
  await page.getByRole('button', { name: 'Change my name or buddy' }).click()
  await page.getByLabel('What’s your name?').fill('Mây Mây')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Hi, Mây Mây!' })).toBeVisible()
  await expect(page.getByText('1/15', { exact: true })).toBeVisible()
})

test('Start, stage cards, Continue and reload all open the right place', async ({ page }) => {
  await addPlayer(page, 'Mây')
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Listen and Match' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Question 1' })).toHaveAttribute('aria-current', 'step')

  await page.getByRole('button', { name: 'Dev: fill' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Dev: fill' }).click()
  await expect(page.getByRole('button', { name: 'Question 2, answered' })).toBeVisible()
  const { attemptId } = await draftOf(page)
  expect(attemptId).toMatch(/^[0-9a-f]{32}$/)

  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByText('2/15', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /Listen and Match/ }).click()
  await expect(page.getByRole('button', { name: 'Question 3' })).toHaveAttribute('aria-current', 'step')

  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await page.getByRole('button', { name: /Spell the Word/ }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await openDiscovery(page)
  await page.locator('.banner', { hasText: 'My progress' }).getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Spell the Word' })).toBeVisible()
  expect((await draftOf(page)).attemptId).toBe(attemptId)
})

test('P15 keeps playing when the browser refuses to save', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
  })
  await page.goto('/?dev')
  await addPlayer(page, 'Mây')
  await expect(page.getByText('This browser can’t save your work.')).toBeVisible()
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Dev: fill' }).click()
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await expect(page.getByText('1/15', { exact: true })).toBeVisible()
})

test('P16 a second tab cannot overwrite newer work', async ({ page, context }) => {
  await addPlayer(page, 'Mây')
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()

  const other = await context.newPage()
  await other.goto('/?dev')
  await other.getByRole('button', { name: 'Mây' }).click()
  await openDiscovery(other)
  await other.locator('.banner', { hasText: 'My progress' }).getByRole('button', { name: 'Continue' }).click()
  await other.getByRole('button', { name: 'Dev: fill' }).click()

  await expect(page.getByText('This page is out of date. Reload to keep going.')).toBeVisible()
  await page.getByRole('button', { name: 'Dev: fill' }).click() // refused
  await page.getByRole('button', { name: 'Next' }).click() // refused
  const saved = await draftOf(other)
  expect(saved.answers.match).toEqual({ Anna: 'board-girl' })
  expect(saved.question).toBe(0)
})

test('a damaged saved draft is kept aside and the garden still opens', async ({ page }) => {
  await addPlayer(page, 'Mây')
  await page.evaluate(() => {
    const id = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
    localStorage.setItem(`hk1:v1:${id}:draft:discovery-garden`, '{broken')
  })
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await openDiscovery(page)
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  const kept = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':quarantine:')))
  expect(kept).toHaveLength(1)
})

test('dialogs close with Escape and buttons work from the keyboard', async ({ page }) => {
  await page.getByRole('button', { name: 'For parents' }).click()
  await expect(page.getByRole('dialog', { name: 'A quick grown-up check' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByLabel('What’s your name?').fill('Mây')
  await page.getByRole('button', { name: 'Panda', exact: true }).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', { name: 'Let’s go!' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
})

for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1366, 768]]) {
  test(`layout ${width}x${height}: no sideways page scroll, buttons at least 48px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height })
    const shot = async (name: string) => {
      expect(await noSideScroll(page)).toBe(true)
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button')].filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width > 0 && (r.width < 47.99 || r.height < 47.99) // 47.99: WebKit lays a 48px box out as 47.99998
        }).length,
      )
      expect(small).toBe(0)
      await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true })
    }
    await shot('welcome')
    await addPlayer(page, 'Minh Nguyệt')
    await shot('home')
    await openDiscovery(page)
    await shot('discovery')
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    const picture = page.getByRole('img', { name: 'A classroom with a teacher and children.' })
    await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(1184)
    await expect(page.locator('.profile .name')).toHaveText('Minh Nguyệt')
    expect(await page.locator('.profile .name').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await shot('stage')
  })
}
