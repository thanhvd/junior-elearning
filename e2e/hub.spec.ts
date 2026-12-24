// p5-today-parent-hub: the grown-up check, Parent Hub sections (Overview, Results with the day filter, Review plan,
// Settings, About), display settings applied to the whole app, and the shorter quest map.
import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { openDiscovery, openLearn, openQuest, openTests } from './helpers.ts'

const sci = JSON.parse(readFileSync('src/content/science-mini-test.json', 'utf8'))
const label = sci.groups.find((g: any) => g.id === 'S.A3')
const word = (ref: string) => label.labels.find((l: any) => l.id === label.key[ref]).word
const HOUR = 3_600_000
const DAY = 24 * HOUR

async function newPlayer(page: Page, name = 'Mây') {
  await page.getByLabel('What’s your name?').fill(name)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await expect(page.getByRole('heading', { name: `Hello, ${name}!` })).toBeVisible()
}
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const sections = (page: Page) => page.locator('main nav.side .name')
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
const VIET = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i

/** The two numbers of the question, read from the dialog. */
async function product(page: Page) {
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  return Number(a) * Number(b)
}
async function pass(page: Page) {
  await gate(page).getByRole('textbox').fill(String(await product(page)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(gate(page)).toHaveCount(0)
}
async function openHub(page: Page) {
  await button(page, 'For parents').click()
  await pass(page)
}
async function reenter(page: Page, name = 'Mây') {
  await page.reload()
  await page.getByRole('button', { name }).click()
}
/** Saves a round straight to the device through the app's own code (dev server): a finished one at `at`, or one in progress. */
async function seed(page: Page, testId: string, at: number, finished = true) {
  await page.evaluate(
    async ([testId, at, finished]) => {
      const pid = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
      const session = await import('/src/session.ts' as string)
      const attempts = await import('/src/attempts.ts' as string)
      const practice = await import('/src/content/practice.ts' as string)
      const index = await import('/src/content/index.ts' as string)
      const c = practice.practiceRound(testId) ?? index.tests.find((t: { testId: string }) => t.testId === testId)
      const d = session.createDraft(pid, c, at)
      const [key, data] = finished ? [`attempt:${d.attemptId}`, attempts.buildRecord(d, c, at)] : [`draft:${testId}`, d]
      localStorage.setItem(`hk1:v1:${pid}:${key}`, JSON.stringify({ v: 1, rev: 1, data }))
    },
    [testId, at, finished] as const,
  )
}
/** Moves every saved record of the player back in time. */
async function shift(page: Page, ms: number) {
  await page.evaluate((ms) => {
    for (const k of Object.keys(localStorage).filter((x) => x.includes(':attempt:'))) {
      const env = JSON.parse(localStorage.getItem(k)!)
      env.data.submittedAt -= ms
      env.data.startedAt -= ms
      localStorage.setItem(k, JSON.stringify(env))
    }
  }, ms)
}
async function finishStage(page: Page) {
  await button(page, 'All tasks').click()
  await check(page).getByRole('button', { name: 'Finish stage' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?coach=0') // the Phase 5 Hub: the flag-Off app (since 1.1.0-rc.1 the flag is On; coach specs cover On)
})

test('3.1: the grown-up check — wrong, Escape, right; no player → only Backup, Settings and About; asked again after leaving', async ({ page }) => {
  await button(page, 'For parents').click()
  await expect(gate(page)).toContainText('This is not a password.')
  await expect(gate(page).getByRole('textbox')).toBeFocused() // keyboard: type the answer, then Enter
  await page.keyboard.type('7') // never a product of 3–9
  await page.keyboard.press('Enter')
  await expect(gate(page).getByRole('alert')).toHaveText('That’s not right. Try again.')
  await expect(gate(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(gate(page)).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Parent Hub' })).toHaveCount(0)

  await openHub(page)
  await expect(page.getByRole('navigation', { name: 'Parent Hub' })).toBeVisible()
  await expect(sections(page)).toHaveText(['Backup', 'Device check', 'Settings', 'About'])
  await button(page, 'About').click()
  await expect(page.getByText('Choosing a player is not a password.')).toBeVisible()
  await button(page, 'Back').click()
  await expect(page.getByLabel('What’s your name?')).toBeVisible()
  await button(page, 'For parents').click()
  await expect(gate(page)).toBeVisible() // asked again
  await page.keyboard.press('Escape')

  // A player: seven sections under their name, from the Today block and from the player menu; reload asks again.
  await newPlayer(page, 'Minh Nguyệt')
  await openHub(page)
  await expect(page.locator('.panel .who')).toHaveText('Minh Nguyệt')
  await expect(sections(page)).toHaveText(['Overview', 'Results', 'Practice progress', 'Quest report', 'Review plan', 'Backup', 'Device check', 'Settings', 'About'])
  for (const name of ['', 'Overview', 'Review plan', 'Backup', 'Settings', 'About']) {
    if (name) await button(page, name).click()
    expect((await page.locator('main').innerText()).replaceAll('Minh Nguyệt', '')).not.toMatch(VIET)
  }
  await button(page, 'Child home').click()
  await page.getByRole('button', { name: 'Minh Nguyệt' }).click()
  await page.getByRole('dialog', { name: 'Minh Nguyệt' }).getByRole('button', { name: 'For parents' }).click()
  await expect(gate(page)).toBeVisible()
  await pass(page)
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Parent Hub' })).toHaveCount(0)
})

test('6.2: one Hub screen — opens at Settings without a player, at Overview with one; sections switch without the check', async ({ page }) => {
  await openHub(page)
  const nav = page.getByRole('navigation', { name: 'Parent Hub' })
  await expect(nav.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(sections(page)).toHaveCount(4)
  await expect(nav.getByRole('button', { name: 'Back', exact: true })).toBeVisible()
  await nav.getByRole('button', { name: 'Back', exact: true }).click()

  await newPlayer(page)
  await openHub(page)
  await expect(nav.getByRole('button', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('button', { name: 'Child home' })).toBeVisible()
  for (const [name, heading] of [['Results', 'Results'], ['Practice progress', 'Practice progress'], ['Quest report', 'Report'], ['Review plan', 'Review plan'], ['About', 'About']]) {
    await nav.getByRole('button', { name }).click()
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    await expect(nav.getByRole('button', { name })).toHaveAttribute('aria-current', 'page')
    await expect(gate(page)).toHaveCount(0)
  }
  await expect(nav.getByRole('button', { name: 'Overview' })).not.toHaveAttribute('aria-current', 'page')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await noSideScroll(page)).toBe(true)
})

test('3.2: Overview — empty first; then Mock Test 2 finished + E8 in progress; no answer of a test in progress anywhere (I02)', async ({ page }) => {
  await newPlayer(page)
  await openHub(page)
  await button(page, 'Overview').click()
  await expect(page.getByText('No finished rounds yet.')).toBeVisible()
  await expect(page.locator('main')).not.toContainText('%')

  const now = await page.evaluate(() => Date.now())
  await seed(page, 'mock-test-2', now - HOUR)
  await seed(page, 'practice-E8-r1', now - 10 * 60_000, false)
  // Mock Test 1 "40 min" in progress, with a written answer.
  await seed(page, 'mock-test-1', now - 5 * 60_000, false)
  await page.evaluate((now) => {
    const k = Object.keys(localStorage).find((x) => x.endsWith(':draft:mock-test-1'))!
    const env = JSON.parse(localStorage.getItem(k)!)
    env.data = { ...env.data, mode: 'timed', deadlineAt: now + 35 * 60_000, answers: { 'M1.R4': { 'M1.R4.01': 'Xylophonezz' } } }
    localStorage.setItem(k, JSON.stringify(env))
  }, now)
  await reenter(page)
  await openHub(page)
  await button(page, 'Overview').click()
  await expect(page.locator('main')).toContainText('Next · Continue test · Mock Test 1')
  await expect(page.locator('main')).toContainText('Is or are? · Cards 1–5 · 0/5 done')
  const row = page.locator('main .round').filter({ hasText: 'Mock Test 2' })
  await expect(row).toContainText('Listening 0/')
  await expect(row).toContainText('Reading & Writing 0/')
  await expect(row).toContainText('Speaking · Not assessed')
  for (const name of ['Overview', 'Results', 'Review plan']) {
    await button(page, name).click()
    await expect(page.locator('main')).not.toContainText('Xylophonezz')
  }
  await button(page, 'Overview').click()
  await row.click()
  await expect(page.locator('main .kicker').first()).toContainText('Mock Test 2')
  await button(page, 'Back to Overview').click() // not "Try again": a new round never starts from the Hub
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await row.click()
  await button(page, 'Home').click()
  await expect(page.locator('.panel .who')).toHaveText('Mây') // back in the Hub, not asked again

  // Without the timed test, the next thing is the practice round.
  await page.evaluate(() => localStorage.removeItem(Object.keys(localStorage).find((x) => x.endsWith(':draft:mock-test-1'))!))
  await reenter(page)
  await openHub(page)
  await button(page, 'Overview').click()
  await expect(page.locator('main')).toContainText('Next · Continue · Is or are?')
})

test('4.3 (mt37-packs-4-7): Mock Test parts in Overview and Results by name, with progress and date; no answer of the part in progress, no total across parts', async ({ page }) => {
  await newPlayer(page)
  const now = await page.evaluate(() => Date.now())
  await page.evaluate(async (now) => {
    const pid = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
    const session = await import('/src/session.ts' as string)
    const attempts = await import('/src/attempts.ts' as string)
    const check = await import('/src/content/check.ts' as string)
    const packs = await import('/src/content/packContent.ts' as string)
    const find = (id: string) => [...packs.packTests, ...packs.oralExams].find((c: { testId: string }) => c.testId === id)
    const put = (k: string, data: unknown) => localStorage.setItem(`hk1:v1:${pid}:${k}`, JSON.stringify({ v: 1, rev: 1, data }))
    const en = find('mock-test-3-english')
    const e = attempts.buildRecord({ ...session.createDraft(pid, en, now - 7_200_000), answers: check.keyAnswers(en) }, en, now - 3_600_000)
    put(`attempt:${e.attemptId}`, e)
    const oral = find('mock-test-3-oral')
    const od = session.createDraft(pid, oral, now - 3_000_000)
    const o = attempts.buildRecord({ ...od, practice: { ...od.practice, log: { [oral.cards[0].id]: { level: 'own', rater: 'parent' } } } }, oral, now - 2_400_000)
    put(`attempt:${o.attemptId}`, o)
    // Mock Test 6 Science in progress: two answers, one a written word that must show nowhere.
    const sc = find('mock-test-6-science')
    const key = check.keyAnswers(sc)
    put('draft:mock-test-6-science', { ...session.createDraft(pid, sc, now - 600_000), answers: { 'M6.S.A3': key['M6.S.A3'], 'M6.S.C1': { 'M6.S.C1.01': 'Xylophonezz' } } })
  }, now)
  await reenter(page)
  await openHub(page)
  await button(page, 'Overview').click()
  const main = page.locator('main')
  await expect(main).toContainText('Mock Test 6 · Science · 5/30 answered')
  const en = page.locator('main .round').filter({ hasText: 'Mock Test 3 · English' })
  await expect(en).toContainText(/\d{1,2} \w{3} \d{4}, \d{2}:\d{2}/)
  await expect(en).toContainText('Listening 10/10 · Reading & Writing 38/38')
  const oral = page.locator('main .round').filter({ hasText: 'Mock Test 3 · Speaking' })
  await expect(oral).toContainText(/\d{2}:\d{2} · 1 on my own · 8 skipped/)
  await expect(main).not.toContainText('48/48')
  await expect(main).not.toContainText(/\b\d+\/(78|87|57)\b/) // never English + Science (+ Speaking) added up
  for (const name of ['Overview', 'Results', 'Review plan']) {
    await button(page, name).click()
    await expect(main).not.toContainText('Xylophonezz')
    await expect(main).not.toContainText('roots') // the label key of the part in progress
  }
  await button(page, 'Results').click()
  await expect(page.locator('main .round').filter({ hasText: 'Mock Test 3 · English' })).toHaveCount(1)
  await expect(page.locator('main .round').filter({ hasText: 'Mock Test 3 · Speaking' })).toHaveCount(1)
  await expect(page.locator('main .round').filter({ hasText: 'Mock Test 6' })).toHaveCount(0) // a part in progress is no result
})

test('3.2: Review plan — a Science item right yesterday is Due today; Not assessed and Skipped are named apart', async ({ page }) => {
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Science' }).click()
  await button(page, 'All tasks').click()
  await check(page).locator('.person').nth(2).click()
  for (const ref of ['box-1', 'box-2', 'box-3', 'box-4']) {
    await button(page, ref === 'box-1' ? 'leaf' : word(ref)).click()
    await page.locator(`[data-spot="${ref}"]`).click()
  }
  await finishStage(page)
  await button(page, 'Back to map').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  await button(page, 'On my own').click()
  await button(page, 'Not assessed').click()
  await button(page, 'Finish stage').click()
  await page.getByRole('dialog', { name: 'Finish stage?' }).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.tally')).toBeVisible()
  await shift(page, 25 * HOUR)
  await reenter(page)
  await openHub(page)
  await button(page, 'Review plan').click()
  await expect(block(page, 'Try again')).toContainText('S.A3.01 · Wrong answer')
  await expect(block(page, 'Memory check').locator('.round').first()).toContainText('Due today')
  await expect(block(page, 'Memory check').locator('.round')).toHaveCount(4) // 3 plant labels + 1 spoken card on its own
  await expect(block(page, 'Finish later').locator('.round').filter({ hasText: '· Not assessed' })).toHaveCount(1)
  await expect(block(page, 'Finish later').locator('.round').filter({ hasText: '· Skipped' }).first()).toBeVisible()
  await block(page, 'Try again').locator('.round').first().click()
  await expect(page.locator('.score')).toHaveText('3/30')
  await button(page, 'Back to Review plan').click()
  await expect(page.getByRole('heading', { name: 'Review plan' })).toBeVisible()
})

test('3.3: Results day filter; Settings — Large stays after reload; Reduce motion; sound effects stay off', async ({ page }) => {
  await newPlayer(page)
  const now = await page.evaluate(() => Date.now())
  await seed(page, 'practice-E8-r1', now - 60_000)
  await seed(page, 'mock-test-1', now - 10 * DAY)
  await reenter(page)
  await openHub(page)
  await button(page, 'Results').click()
  await expect(page.locator('.round')).toHaveCount(2)
  await button(page, 'Last 7 days').click()
  await expect(page.locator('.round')).toHaveCount(1)
  await expect(page.locator('.round')).toContainText('Is or are?')
  await button(page, 'Tests').click()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
  await button(page, 'Practice progress').click()
  await expect(page.getByRole('heading', { name: 'Practice progress' })).toBeVisible()
  await expect(sections(page)).toHaveCount(9)

  await button(page, 'Settings').click()
  await button(page, 'Large').click()
  await expect(page.locator('html')).toHaveAttribute('data-text', 'large')
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1.15')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-text', 'large')
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith(':settings')))).toEqual(['hk1:v1:settings'])

  await page.getByRole('button', { name: 'Mây' }).click()
  await openHub(page)
  await button(page, 'Settings').click()
  await expect(button(page, 'Large')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Reduce motion').click()
  await button(page, 'Child home').click()
  await button(page, 'See my garden').click()
  await expect(page.locator('.bed')).toHaveCount(7)
  const names = await page.locator('.beds, .beds *').evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName))
  expect(names.every((n) => n === 'none')).toBe(true)

  await button(page, 'Turn off sound effects').click()
  await page.reload()
  await expect(button(page, 'Turn on sound effects')).toHaveAttribute('aria-pressed', 'false')
})

test('3.3: Extra large at 360×800 — Garden, Listen and Match and Check your work fit; a picture target still takes a tap', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await newPlayer(page)
  await openHub(page)
  await button(page, 'Settings').click()
  await button(page, 'Extra large').click()
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1.3')
  await button(page, 'Child home').click()
  expect(await noSideScroll(page)).toBe(true)
  await expect(button(page, 'Start today’s plan')).toBeInViewport() // the main button is on the first screen
  await openDiscovery(page)
  await page.locator('.banner', { hasText: 'My progress' }).getByRole('button', { name: 'Start', exact: true }).click()
  await expect.poll(() => page.locator('.board img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  expect(await noSideScroll(page)).toBe(true)
  await button(page, 'Anna').click()
  await page.locator('[data-spot="board-girl"]').click()
  await expect(page.locator('[data-spot="board-girl"]')).toHaveAccessibleName('Person F, Anna')
  await button(page, 'All tasks').click()
  await expect(check(page).getByRole('button', { name: 'Finish test' })).toBeVisible()
  expect(await noSideScroll(page)).toBe(true)
  expect(await check(page).evaluate((d) => d.getBoundingClientRect().right <= window.innerWidth)).toBe(true)
})

test('3.4: the quest map at 360×740 has two buttons at the top (My results, Home) and no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await newPlayer(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await expect(page.locator('main .quest-home > .top button')).toHaveText(['My results', 'Home'])
  expect(await noSideScroll(page)).toBe(true)
})

/** Every picture target is hit where it is painted: the middle of each one is that target (CSS zoom must not shift taps). */
const spotsHitTrue = (page: Page) =>
  page.locator('[data-spot]').evaluateAll((els) =>
    els.every((el) => {
      const r = el.getBoundingClientRect()
      el.scrollIntoView({ block: 'center' })
      const s = el.getBoundingClientRect()
      return r.width > 0 && document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2)?.closest('[data-spot]') === el
    }),
  )

test('3.3: Extra large — every target of a colour picture and a listening match picture is hit where it is painted', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.evaluate(() => localStorage.setItem('hk1:v1:settings', JSON.stringify({ v: 1, rev: 1, data: { text: 'xlarge', motion: 'device', effects: true } })))
  await page.reload()
  await newPlayer(page)
  expect(await page.evaluate(() => document.documentElement.dataset.text)).toBe('xlarge')

  await openDiscovery(page)
  await page.getByRole('button', { name: /Listen and Colour/ }).click()
  await expect.poll(() => page.locator('.board img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  expect(await spotsHitTrue(page)).toBe(true)
  await button(page, 'Blue').click()
  await page.locator('[data-spot="between"]').click()
  await expect(page.locator('[data-spot="between"]')).toContainText('Blue')
  expect(await noSideScroll(page)).toBe(true)
  await button(page, 'Home').click()

  await openTests(page)
  await page.getByRole('button', { name: /Mock Test 1/ }).click()
  const ready = page.getByRole('dialog', { name: 'Get ready' })
  const sound = ready.getByRole('button', { name: 'Test my sound' })
  if (await sound.count()) await sound.click()
  await ready.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect.poll(() => page.locator('.board img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  expect(await page.locator('[data-spot]').count()).toBeGreaterThan(3)
  expect(await spotsHitTrue(page)).toBe(true)
  await button(page, 'Alice').click()
  await page.locator('[data-spot="red-dress-girl"]').click()
  await expect(page.locator('[data-spot="red-dress-girl"]')).toHaveAccessibleName(/Alice/)
  expect(await noSideScroll(page)).toBe(true)

  // Long words in list buttons wrap instead of pushing the page sideways.
  await button(page, 'Home').click()
  await openLearn(page)
  await expect(page.getByRole('tablist', { name: 'Practice areas' })).toBeVisible()
  expect(await noSideScroll(page)).toBe(true)
  await button(page, 'Home').click()
  await openQuest(page)
  await button(page, 'Start quest').click()
  await expect(page.getByRole('button', { name: /^My review list/ })).toBeVisible()
  expect(await noSideScroll(page)).toBe(true)
})

test('settings changed in another tab apply here at once and never stop a child in the middle of a test', async ({ page, context }) => {
  await newPlayer(page)
  await openDiscovery(page)
  await page.getByRole('button', { name: /Listen and Colour/ }).click()
  await button(page, 'Blue').click()

  const parent = await context.newPage()
  await parent.goto('/')
  await parent.getByRole('button', { name: 'Mây' }).click()
  await openHub(parent)
  await button(parent, 'Settings').click()
  await button(parent, 'Large').click()
  await parent.getByRole('group', { name: 'Sound effects' }).getByRole('button', { name: 'Off', exact: true }).click()

  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.text)).toBe('large')
  await expect(button(page, 'Turn on sound effects')).toBeVisible()
  await expect(page.getByText('This page is out of date.')).toHaveCount(0)
  await page.locator('[data-spot="between"]').click() // the child's answer still saves
  await expect(page.locator('[data-spot="between"]')).toContainText('Blue')
  await button(page, 'Turn on sound effects').click() // the child's tab may change them back
  await expect(page.getByText('This page is out of date.')).toHaveCount(0)
  await reenter(page)
  await expect(button(page, 'Turn off sound effects')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.dataset.text)).toBe('large')
  await openDiscovery(page)
  await page.getByRole('button', { name: /Listen and Colour/ }).click()
  await expect(page.locator('[data-spot="between"]')).toContainText('Blue')
})
