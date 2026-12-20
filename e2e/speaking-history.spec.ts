// p6-history-parent-hub 1.1, 2.3, 3.x, 7.x (C01, C04, C06, C07, inventory R01–R16, S19–S21, U18, U19): Parent Hub · Speaking
// report after real Coach rounds (dev server ?coach=1, FAKE recognition, synthetic microphone: coach-helpers.ts), a grown-up's
// level as a new review record, saved speaking text, and a refused save. WebKit is an iPad (tablet-wasm): every automatic
// result there is "Needs a check", so the numbers are asserted per project.
import { expect, test, type Page } from '@playwright/test'
import { button, desktop, gate, keys, openCoach, speak, stubCoach } from './coach-helpers.ts'
import { newPlayer, openLearn } from './helpers.ts'

test.beforeEach(({ page }) => stubCoach(page))

const solveGate = async (page: Page) => {
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
}
const hubNav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const rows = (page: Page) => page.locator('.coach-report > .table > .entry')
const stats = (page: Page) => page.locator('.coach-report .stat strong')
/** Every hk1 key with its text, under a prefix part. */
const dump = (page: Page, part = '') => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)).sort().map((k) => [k, localStorage.getItem(k)!] as [string, string]), part)

test('S19–S21, C04, C06: a round → "For parents" → Speaking report; a level is a new review, the AI result and the tries stay', async ({ page }, info) => {
  await openCoach(page)
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'For parents' }).click()
  await solveGate(page)
  // S19: before any card (the prototype's empty state, real-mode words L12)
  await expect(page.getByRole('heading', { name: 'Speaking report' })).toBeVisible()
  await expect(hubNav(page).getByRole('button', { name: 'Speaking report' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.coach-report .tag').first()).toHaveText('For parents')
  await expect(page.getByText('Mây · Last 7 days')).toBeVisible()
  await expect(stats(page)).toHaveText(['0', '0', '0'])
  await expect(page.getByText('AI-verified answers: Not assessed · 0 skipped. Pronunciation: Not available in this version.')).toBeVisible()
  await expect(page.locator('.coach-report .table > .subtle')).toHaveText('No cards yet. Complete a round to see the report.')
  await expect(page.locator('.coach-report select')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
  await expect(page.getByText('Your voice is processed on this device. Recordings are not saved. Results are kept separately for each player.')).toBeVisible()
  await expect(button(page, 'Clear saved speaking text')).toBeVisible()

  // The prototype's round: verified (example opened after), partial, skipped
  await hubNav(page).getByRole('button', { name: 'Local Speaking Coach' }).click()
  await button(page, 'Back to speaking →').click()
  await button(page, 'Continue →').click()
  await speak(page, 'She’s riding a horse. The horse is brown.')
  await button(page, 'Show an example').click()
  await button(page, 'Next →').click()
  await speak(page, 'It a robot.')
  await button(page, 'Next →').click()
  await button(page, 'Skip card').click()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'For parents' }).click()
  await solveGate(page)

  // S20
  const pc = desktop(info.project.name)
  await expect(stats(page)).toHaveText(pc ? ['1', '1', '0'] : ['0', '0', '2'])
  await expect(page.getByText(pc ? 'AI-verified answers: 1 of 2 checked · 1 skipped. Pronunciation: Not available in this version.' : 'AI-verified answers: Not assessed · 1 skipped. Pronunciation: Not available in this version.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Card results' })).toBeVisible()
  await expect(rows(page).locator('b').first()).toHaveText('Picture Detective · P6-01')
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).nth(0)).toContainText(pc ? 'AI: Verified' : 'AI: Needs a check')
  // opened after the verified answer; on the iPad nothing was verified, so it came before any success
  if (pc) await expect(rows(page).nth(0)).not.toContainText('Example opened before success')
  else await expect(rows(page).nth(0)).toContainText('Example opened before success')
  await expect(rows(page).nth(0)).toContainText('Parent: Not assessed')
  await expect(rows(page).nth(0)).toContainText(/Model Xenova\/whisper-base\.en · Rubric \S+/)
  await expect(rows(page).nth(1).locator('.badge')).toHaveText(pc ? 'Keep practising' : 'Needs a check')
  await expect(rows(page).nth(2)).toContainText('AI: Skipped')
  await expect(rows(page).nth(2).getByRole('button')).toHaveCount(0) // no levels on a skipped card (R11)
  await expect(rows(page).nth(0).getByRole('button')).toHaveText(['On my own', 'With help', 'Needs practice'])
  await expect(page.locator('.coach-report select')).toHaveCount(3)
  if (pc) await expect(page.locator('.measures')).toHaveAttribute('open', '')
  await expect(page.locator('.measures')).toContainText('Pronunciation')
  await expect(page.locator('.measures')).not.toContainText(/independent/i)

  // S21, C04: "Needs practice" on the AI's verified card: a new review record; the round and its tries never change
  const before = { tries: await dump(page, ':speak:'), rounds: await dump(page, ':draft:speak-'), reviews: await keys(page, ':review:') }
  await rows(page).nth(0).getByRole('button', { name: 'Needs practice' }).click()
  await expect(rows(page).nth(0)).toContainText('Parent: Needs practice')
  await expect(rows(page).nth(0)).toContainText(pc ? 'AI: Verified' : 'AI: Needs a check')
  await rows(page).nth(0).getByRole('button', { name: 'With help' }).click()
  await expect(rows(page).nth(0)).toContainText('Parent: With help')
  // the grown-up's latest level is announced as pressed (a11y); the others are not
  await expect(rows(page).nth(0).getByRole('button', { name: 'With help' })).toHaveAttribute('aria-pressed', 'true')
  await expect(rows(page).nth(0).getByRole('button', { name: 'Needs practice' })).toHaveAttribute('aria-pressed', 'false')
  await expect(rows(page).nth(1).getByRole('button', { name: 'With help' })).toHaveAttribute('aria-pressed', 'false')
  expect(await dump(page, ':speak:')).toEqual(before.tries)
  expect(await dump(page, ':draft:speak-')).toEqual(before.rounds)
  const reviews = await keys(page, ':review:')
  expect(reviews.length).toBe(before.reviews.length + 2) // each level its own record, never written over
  const mark = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).data, reviews.find((k) => !before.reviews.includes(k))!)
  expect(mark).toMatchObject({ kind: 'speaking-parent', itemId: 'P6-01', aiVerdict: pc ? 'verified' : 'uncertain' })
  await expect(stats(page)).toHaveText(pc ? ['1', '1', '0'] : ['0', '0', '2']) // the AI's numbers stay

  // Filters (D3) and "Speaking settings" → Local Speaking Coach
  await page.getByRole('combobox', { name: 'Results' }).selectOption({ label: 'Skipped' })
  await expect(rows(page)).toHaveCount(1)
  await page.getByRole('combobox', { name: 'Dates' }).selectOption({ label: 'All time' })
  await expect(page.getByText('Mây · All time')).toBeVisible()
  await button(page, 'Speaking settings').click()
  await expect(page.getByRole('heading', { name: 'Local Speaking Coach' })).toBeVisible()
})

test('parent-hub: "Review my cards" after Round finished opens that player’s Speaking report; another player’s is empty (R16)', async ({ page }) => {
  await openCoach(page)
  await button(page, 'Continue →').click()
  await speak(page, 'She’s riding a horse.')
  await button(page, 'Next →').click()
  for (let i = 0; i < 4; i++) await button(page, 'Skip card').click()
  await button(page, 'Review my cards').click()
  await solveGate(page)
  await expect(page.getByRole('heading', { name: 'Speaking report' })).toBeVisible()
  await expect(rows(page)).toHaveCount(5)
  await expect(page.getByText('AI-verified answers:')).toContainText('4 skipped')
  // Another player on this device: their own report, empty
  await hubNav(page).getByRole('button', { name: 'Child home' }).click()
  await page.getByRole('button', { name: 'Mây', exact: true }).click()
  await page.getByRole('button', { name: 'Add a player' }).click()
  await newPlayer(page, 'Nắng')
  await page.getByRole('button', { name: 'For parents' }).click()
  await solveGate(page)
  await hubNav(page).getByRole('button', { name: 'Speaking report' }).click()
  await expect(page.getByText('Nắng · Last 7 days')).toBeVisible()
  await expect(page.getByText('No cards yet. Complete a round to see the report.')).toBeVisible()
  await expect(stats(page)).toHaveText(['0', '0', '0'])
})

test('U18, U19, 7.1–7.3: saved speaking text is Off; on, a colour card keeps its words only; Clear removes only that; no audio, no heard text, no name', async ({ page }) => {
  await openCoach(page)
  await page.locator('.game', { hasText: 'Colours & Numbers' }).click() // a new player: P2C-01 red, P2C-02 blue, …
  await speak(page, 'It’s red.')
  await button(page, 'Next →').click()
  expect(await keys(page, ':speak-text:')).toEqual([])
  const all = JSON.stringify(await dump(page))
  for (const bad of ['blob:', 'base64', 'data:audio', 'It’s red', 'it is red', 'rawText']) expect(all).not.toContain(bad)
  expect((await dump(page)).filter(([, v]) => v.includes('Mây')).map(([k]) => k)).toEqual(['hk1:v1:profiles'])
  expect(JSON.stringify(await dump(page, 'hk1:v1:log'))).not.toMatch(/red/i)

  // A grown-up turns it on (U18)
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Setup' }).click()
  await solveGate(page)
  const save = page.getByRole('switch', { name: 'Save speaking text' })
  await expect(save).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByText('Keep short answers for closed questions, like colours and numbers.')).toBeVisible()
  await save.click()
  await expect(save).toHaveAttribute('aria-checked', 'true')
  await button(page, 'Back to speaking →').click()
  await button(page, 'Continue →').click() // the colours round, card 2
  await speak(page, 'It’s blue.') // P2C-02: every word is the card's
  await button(page, 'Next →').click()
  await speak(page, 'Yellow. My name is Mây.') // P2C-03: words outside the card → nothing kept
  await button(page, 'Next →').click()
  const saved = await keys(page, ':speak-text:')
  expect(saved).toHaveLength(1)
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).data.text, saved[0])).toBe('it is blue')
  expect(JSON.stringify(await dump(page, ':speak:'))).not.toMatch(/it is blue|It’s blue|safeTranscript/) // the try itself never holds the text

  // U19: Clear saved speaking text removes the speak-text: keys only; then Off stops new text
  const others = (await dump(page)).filter(([k]) => !k.includes(':speak-text:') && !k.endsWith(':coach'))
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Setup' }).click()
  await solveGate(page)
  await button(page, 'Clear saved speaking text').click()
  await expect(page.getByText('Saved speaking text cleared.')).toBeVisible()
  expect(await keys(page, ':speak-text:')).toEqual([])
  expect((await dump(page)).filter(([k]) => !k.endsWith(':coach'))).toEqual(others)
  await save.click()
  await expect(save).toHaveAttribute('aria-checked', 'false')
  await button(page, 'Back to speaking →').click()
  await button(page, 'Continue →').click()
  await speak(page, 'It’s green.')
  expect(await keys(page, ':speak-text:')).toEqual([])
})

test('2.3, C07: the device refuses a try → "Not saved…" and "Save a backup file"; the result stays in this page and its report; nothing deleted', async ({ page }) => {
  await openCoach(page)
  const before = await dump(page)
  await page.evaluate(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k: string, v: string) {
      if (k.includes(':speak:')) throw new DOMException('quota', 'QuotaExceededError')
      return set.call(this, k, v)
    }
  })
  await button(page, 'Continue →').click()
  await speak(page, 'She’s riding a horse.')
  await expect(page.getByText('Not saved. Ask a grown-up to free some space or export a backup.')).toBeVisible()
  await expect(button(page, 'Save a backup file')).toBeVisible()
  await expect(page.locator('.question .feedback .tag')).not.toHaveText(/Saved/)
  expect(await keys(page, ':speak:')).toEqual([])
  for (const [k, v] of before) expect(await page.evaluate((key) => localStorage.getItem(key), k!)).toBe(v)
  await button(page, 'Next →').click()
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'For parents' }).click()
  await solveGate(page)
  await expect(rows(page)).toHaveCount(1) // the round's card, from this page
  await expect(rows(page).first()).toContainText('Picture Detective · P6-01')
})

test('C01: with the flag Off there is no Speaking report or Coach section, and nothing of the Coach is stored', async ({ page }) => {
  await page.goto('/?coach=0') // the flag is On since 1.1.0-rc.1: ?coach=0 is the rollback app
  await newPlayer(page)
  await page.getByRole('button', { name: 'For parents' }).click()
  await solveGate(page)
  await expect(hubNav(page).getByRole('button', { name: 'Overview' })).toBeVisible()
  await expect(hubNav(page).getByRole('button', { name: 'Speaking report' })).toHaveCount(0)
  await expect(hubNav(page).getByRole('button', { name: 'Local Speaking Coach' })).toHaveCount(0)
  await hubNav(page).getByRole('button', { name: 'Review plan' }).click()
  await expect(page.getByRole('heading', { name: /^Needs a check/ })).toHaveCount(0)
  await hubNav(page).getByRole('button', { name: 'Practice progress' }).click()
  await expect(page.getByText(/Answer checked by AI/)).toHaveCount(0)
  expect(await keys(page, ':speak')).toEqual([])
  expect(await keys(page, ':coach')).toEqual([])
})

// p6-verification-pilot verify V1: the flag is On live and consent is Off for every player. Such a player's Practice progress
// (Learn and the Hub) and Review plan are the PHASE-3/5 screens; the AI lines come once a grown-up turns the Coach on.
test('flag On, consent Off: Practice progress and Review plan have no AI lines; consent On adds them', async ({ page }) => {
  await page.goto('/?coach=1') // the flag On (policy.json, or this dev-server switch after a rollback)
  await newPlayer(page)
  await openLearn(page)
  await button(page, 'Progress').click()
  await expect(page.getByRole('heading', { name: 'Progress' })).toBeVisible()
  await expect(page.getByText(/Answer checked by AI/)).toHaveCount(0)
  await page.getByRole('button', { name: 'For parents' }).click()
  await solveGate(page)
  await expect(hubNav(page).getByRole('button', { name: 'Local Speaking Coach' })).toBeVisible()
  await hubNav(page).getByRole('button', { name: 'Practice progress' }).click()
  await expect(page.getByText(/Answer checked by AI/)).toHaveCount(0)
  await hubNav(page).getByRole('button', { name: 'Review plan' }).click()
  await expect(page.getByRole('heading', { name: /^Speaking to practise/ })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /^Needs a check/ })).toHaveCount(0)

  await hubNav(page).getByRole('button', { name: 'Local Speaking Coach' }).click()
  await page.getByRole('switch', { name: 'Enable local speaking' }).click()
  await hubNav(page).getByRole('button', { name: 'Review plan' }).click()
  await expect(page.getByRole('heading', { name: 'Speaking to practise · 0' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Needs a check · 0' })).toBeVisible()
  await hubNav(page).getByRole('button', { name: 'Practice progress' }).click()
  await expect(page.getByText('Answer checked by AI · 0')).toHaveCount(3)
})
