// p5-backup-restore: export from Parent Hub · Backup, check and preview a file, restore without overwriting, and the
// "Save a backup file" button when the browser can't save.
import { readFileSync } from 'node:fs'
import { expect, type Download, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { myResults, newPlayer, openDiscovery } from './helpers.ts'
import { openCoach, speak, stubCoach } from './coach-helpers.ts'

const VERSION: string = JSON.parse(readFileSync('package.json', 'utf8')).version
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const preview = (page: Page) => page.getByRole('region', { name: 'Backup preview' })
const fileInput = (page: Page) => page.locator('input[type="file"]')
const players = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data as { profileId: string; displayName: string }[])
/** Every hk1 key and its text: two equal snapshots mean not one byte changed. */
const snapshot = (page: Page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])))
/** Keys under one player with their saved data (revisions left out). */
const recordsOf = (page: Page, pid: string) =>
  page.evaluate((pid) => Object.keys(localStorage).filter((k) => k.startsWith(`hk1:v1:${pid}:`)).sort().map((k) => [k.slice(`hk1:v1:${pid}:`.length), JSON.parse(localStorage.getItem(k)!).data]), pid)

async function openBackup(page: Page) {
  await button(page, 'For parents').click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Backup' }).click()
  await expect(page.getByRole('heading', { name: 'Backup' })).toBeVisible()
}
async function save(page: Page, name: string) {
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, name).click()])
  return download
}
const text = async (d: Download) => readFileSync((await d.path())!, 'utf8')
const choose = (page: Page, name: string, body: string | Buffer) => fileInput(page).setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(body) })

/** Saves records straight to the device through the app's own code (dev server). */
async function seed(page: Page, rounds: { testId: string; at: number; finished: boolean; mode?: 'timed' }[]) {
  await page.evaluate(async (rounds) => {
    const pid = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
    const session = await import('/src/session.ts' as string)
    const attempts = await import('/src/attempts.ts' as string)
    const practice = await import('/src/content/practice.ts' as string)
    const index = await import('/src/content/index.ts' as string)
    for (const { testId, at, finished, mode } of rounds) {
      const c = practice.practiceRound(testId) ?? index.tests.find((t: { testId: string }) => t.testId === testId)
      const d = session.createDraft(pid, c, at, undefined, mode)
      const [key, data] = finished ? [`attempt:${d.attemptId}`, attempts.buildRecord(d, c, at + 60_000)] : [`draft:${testId}`, d]
      localStorage.setItem(`hk1:v1:${pid}:${key}`, JSON.stringify({ v: 1, rev: 1, data }))
    }
  }, rounds)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('3.1: a new device has family export and restore; a player adds "Export this player"; the file is named by date', async ({ page }) => {
  await openBackup(page)
  await expect(button(page, 'Export all family data')).toBeVisible()
  await expect(button(page, 'Restore from a file')).toBeVisible()
  await expect(button(page, 'Export this player')).toHaveCount(0)
  await expect(page.locator('.warning')).toHaveText('Backup files contain player names and learning history. They are not encrypted. Keep them private.')
  await button(page, 'Back').click()

  await newPlayer(page)
  await openBackup(page)
  await expect(button(page, 'Export this player')).toBeVisible()
  const d = await save(page, 'Export all family data')
  const day = await page.evaluate(() => {
    const n = new Date()
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
  })
  expect(d.suggestedFilename()).toBe(`little-explorer-family-${day}.json`)
  const file = JSON.parse(await text(d))
  expect(file.checksum).toMatch(/^[0-9a-f]{64}$/)
  expect(file).toMatchObject({ format: 'little-explorer-backup', schemaVersion: 2, appVersion: VERSION, scope: 'family' })
  expect(file.profiles.map((p: { profile: { displayName: string } }) => p.profile.displayName)).toEqual(['Mây'])
  const one = await save(page, 'Export this player')
  expect(one.suggestedFilename()).toBe(`little-explorer-player-${day}.json`)
  // Targets of at least 48 px, measured at rest: the button just clicked is mid hover lift (a transform), and Chromium maps a
  // transformed box in single precision (48 px read as 47.99997). Then the keyboard reaches the restore button.
  await page.mouse.move(0, 0)
  for (const name of ['Export this player', 'Export all family data', 'Restore from a file']) {
    await button(page, name).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    expect((await button(page, name).boundingBox())!.height).toBeGreaterThanOrEqual(48)
  }
  await button(page, 'Export all family data').focus()
  await page.keyboard.press('Tab')
  await expect(button(page, 'Restore from a file')).toBeFocused()
})

test('B01 + 3.2: export Mây, clear the browser, restore: same keys, same records, same results', async ({ page }) => {
  await newPlayer(page)
  const T = Date.now() - 3 * 86_400_000
  await seed(page, [
    { testId: 'science-mini-test', at: T, finished: true },
    { testId: 'mock-test-1', at: T + 3_600_000, finished: true },
    { testId: 'practice-E1-r1', at: T, finished: false },
  ])
  await page.evaluate(() => {
    const pid = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
    for (const n of [1, 2, 3])
      localStorage.setItem(`hk1:v1:${pid}:review:rev-${n}`, JSON.stringify({ v: 1, rev: 1, data: { schemaVersion: 1, reviewId: `rev-${n}`, profileId: pid, sourceAttemptId: 'none', sourceStage: 1, questNo: 1, itemId: `S-A1-0${n}`, kind: 'item', group: 'try-again', previous: 'wrong', answer: 'x', outcome: 'help', at: Date.now() } }))
  })
  await page.reload()
  await button(page, 'Mây').click()
  await myResults(page)
  const before = await page.locator('.round').allInnerTexts()
  expect(before).toHaveLength(2)
  const [{ profileId }] = await players(page)
  const records = await recordsOf(page, profileId)
  expect(records.map(([k]) => k.split(':')[0])).toEqual(['attempt', 'attempt', 'draft', 'review', 'review', 'review'])

  await openBackup(page)
  const file = await text(await save(page, 'Export this player'))
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openBackup(page)
  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added: Mây')
  await expect(preview(page)).toContainText('2 results · 1 round in progress · 3 reviews')
  await expect(preview(page)).toContainText(/Exported \d{1,2} \w{3} \d{4}/)
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  expect(await players(page)).toEqual([expect.objectContaining({ profileId, displayName: 'Mây' })])
  expect(await recordsOf(page, profileId)).toEqual(records)
  await button(page, 'Back').click()
  await button(page, 'Mây').click()
  await myResults(page)
  expect(await page.locator('.round').allInnerTexts()).toEqual(before)
})

test('B03: a broken, newer or too big file is refused with a reason and nothing changes', async ({ page }) => {
  await newPlayer(page)
  await openBackup(page)
  const good = await text(await save(page, 'Export all family data'))
  const before = await snapshot(page)
  const cases: [string | Buffer, string][] = [
    [good.slice(0, good.length / 2), 'This file is not a Little Explorer backup.'],
    [JSON.stringify({ ...JSON.parse(good), format: 'something-else' }), 'This file is not a Little Explorer backup.'],
    [JSON.stringify({ ...JSON.parse(good), schemaVersion: 3 }), 'This backup is from a newer version of the app.'],
    [JSON.stringify({ ...JSON.parse(good), exportedAt: '2020-01-01T00:00:00.000Z' }), 'This file has been changed or damaged.'],
    [Buffer.alloc(6 * 1024 * 1024, 32), 'This file is too big. Export one player at a time.'],
  ]
  for (const [body, reason] of cases) {
    await choose(page, 'backup.json', body)
    await expect(page.getByRole('alert').filter({ hasText: reason })).toBeVisible()
    await expect(preview(page)).toHaveCount(0)
  }
  expect(await snapshot(page)).toBe(before)
})

test('B04: the same file on the same device comes back as a copy; Cancel first changes nothing; the copy is its own player', async ({ page }) => {
  await newPlayer(page)
  await openDiscovery(page)
  await button(page, 'Start').click()
  await button(page, 'Anna').click()
  await page.locator('[data-spot="board-girl"]').click()
  await openBackup(page)
  const file = await text(await save(page, 'Export this player'))
  const before = await snapshot(page)

  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added as a copy: Mây (copy)')
  await button(page, 'Cancel').click()
  await expect(preview(page)).toHaveCount(0)
  expect(await snapshot(page)).toBe(before)

  const [{ profileId }] = await players(page)
  const mine = await recordsOf(page, profileId)
  await choose(page, 'backup.json', file)
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  const list = await players(page)
  expect(list.map((p) => p.displayName)).toEqual(['Mây', 'Mây (copy)'])
  expect(await recordsOf(page, profileId)).toEqual(mine)
  const copy = list[1].profileId
  expect((await recordsOf(page, copy)).map(([k, d]) => [k, d.profileId])).toEqual(mine.map(([k]) => [k, copy]))

  // A move in the copy leaves Mây as she was
  await button(page, 'Child home').click()
  await button(page, 'Mây').click()
  await page.getByRole('dialog', { name: 'Mây' }).getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name: /Mây \(copy\)/ }).click()
  await openDiscovery(page)
  await page.locator('.banner').getByRole('button', { name: 'Continue' }).click()
  await button(page, 'Lucy').click()
  await page.locator('[data-spot="teacher"]').click()
  expect(await recordsOf(page, profileId)).toEqual(mine)
  expect(JSON.stringify(await recordsOf(page, copy))).toContain('Lucy')
})

test('p6 B01, B08 (schemaVersion 2): a Coach round is in the file as speak: tries, never :coach or audio; restored, the Speaking report is the same', async ({ page }) => {
  await stubCoach(page)
  await openCoach(page)
  await button(page, 'Continue →').click()
  await speak(page, 'She’s riding a horse. The horse is brown.')
  await button(page, 'Next →').click()
  for (let i = 0; i < 4; i++) await button(page, 'Skip card').click()
  await button(page, 'Review my cards').click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  const rows = page.locator('.coach-report > .table > .entry')
  await expect(rows).toHaveCount(5)
  const report = await rows.allInnerTexts()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Backup' }).click()
  const file = await text(await save(page, 'Export this player'))
  const json = JSON.parse(file)
  expect(json.schemaVersion).toBe(2)
  const tails = Object.keys(json.profiles[0].records)
  expect(tails.filter((k) => k.startsWith('speak:'))).toHaveLength(1)
  expect(tails.some((k) => k.includes('coach') || k.startsWith('speak-text:'))).toBe(false) // settings never; no text was saved
  const recs = JSON.stringify(json.profiles[0].records)
  // matchedConceptIds are the rubric's own ids ("she is riding a horse"), never the words heard
  for (const bad of ['blob:', 'base64', 'data:audio', 'She’s riding', 'The horse is brown', 'Mây']) expect(recs).not.toContain(bad)

  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openBackup(page)
  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added: Mây')
  await expect(preview(page)).toContainText('1 speaking try')
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  await button(page, 'Back').click()
  await button(page, 'Mây').click()
  await button(page, 'For parents').click()
  const [, c, d] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(c) * Number(d)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Speaking report' }).click()
  await expect(rows).toHaveCount(5)
  expect(await rows.allInnerTexts()).toEqual(report)

  // The same file again is a copy (verify, D6): new round and try ids, the same everywhere, so its report is the same too.
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Backup' }).click()
  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added as a copy: Mây (copy)')
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  const [mine, copy] = await players(page)
  const keysOf = (pid: string) => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.startsWith(`hk1:v1:${p}:`)).map((k) => k.slice(`hk1:v1:${p}:`.length)), pid)
  const [a1, c1] = [await keysOf(mine.profileId), await keysOf(copy.profileId)]
  expect(c1.filter((k) => k.startsWith('speak:'))).toHaveLength(1)
  expect(c1.filter((k) => !k.startsWith('draft:') && a1.includes(k))).toEqual([]) // every round, review and try id is new
  await button(page, 'Child home').click()
  await button(page, 'Mây').click()
  await page.getByRole('dialog', { name: 'Mây' }).getByRole('button', { name: 'Switch player' }).click()
  await page.getByRole('button', { name: /Mây \(copy\)/ }).click()
  await button(page, 'For parents').click()
  const [, e, f] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(e) * Number(f)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Speaking report' }).click()
  await expect(page.getByText('Mây (copy) · Last 7 days')).toBeVisible()
  await expect(rows).toHaveCount(5)
  expect(await rows.allInnerTexts()).toEqual(report)
})

test('E11 (mt37-packs-4-7 4.2): a Mock Test 3 Speaking part, a Mock Test 3 English round and a Mock Test 4 Science draft go and come back; a second restore is a copy', async ({ page }) => {
  await newPlayer(page)
  await page.evaluate(async () => {
    const pid = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
    const session = await import('/src/session.ts' as string)
    const attempts = await import('/src/attempts.ts' as string)
    const check = await import('/src/content/check.ts' as string)
    const packs = await import('/src/content/packContent.ts' as string)
    const find = (id: string) => [...packs.packTests, ...packs.oralExams].find((c: { testId: string }) => c.testId === id)
    const T = Date.now() - 86_400_000
    const put = (k: string, data: unknown) => localStorage.setItem(`hk1:v1:${pid}:${k}`, JSON.stringify({ v: 1, rev: 1, data }))
    const oral = find('mock-test-3-oral')
    const od = session.createDraft(pid, oral, T)
    const log = Object.fromEntries(oral.cards.slice(0, 2).map((c: { id: string }, i: number) => [c.id, { level: ['own', 'help'][i], rater: 'parent' }]))
    const o = attempts.buildRecord({ ...od, practice: { ...od.practice, log } }, oral, T + 60_000)
    put(`attempt:${o.attemptId}`, o)
    const en = find('mock-test-3-english')
    const e = attempts.buildRecord({ ...session.createDraft(pid, en, T + 120_000), answers: check.keyAnswers(en) }, en, T + 180_000)
    put(`attempt:${e.attemptId}`, e)
    const sc = find('mock-test-4-science')
    const g = sc.groups[0]
    put('draft:mock-test-4-science', { ...session.createDraft(pid, sc, T + 240_000), answers: { [g.id]: check.keyAnswers(sc)[g.id] } })
  })
  await page.reload()
  const [{ profileId }] = await players(page)
  const records = await recordsOf(page, profileId)
  expect(records.map(([k]) => k.split(':')[0])).toEqual(['attempt', 'attempt', 'draft'])
  await openBackup(page)
  const file = await text(await save(page, 'Export all family data'))
  expect(file).not.toContain(':coach')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openBackup(page)
  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added: Mây')
  await expect(preview(page)).toContainText('2 results · 1 round in progress')
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  expect(await recordsOf(page, profileId)).toEqual(records)
  await button(page, 'Back').click()
  await button(page, 'Mây').click()
  await expect(page.getByRole('region', { name: 'Today' })).toContainText('Mock Test 4 · Science')
  await page.getByRole('button', { name: 'Practice Tests' }).click()
  await page.getByRole('button', { name: /Mock Test 4 · A Day on the Farm/ }).click()
  const m4 = page.getByRole('dialog', { name: 'Mock Test 4 · A Day on the Farm' })
  await expect(m4.locator('.pack-part').filter({ hasText: /^Science · / })).toContainText(/In progress/)
  await expect(m4.locator('.pack-part').filter({ hasText: /^Science · / })).toContainText(/[1-9]\d*\/30 answered/)
  await m4.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
  const m3 = page.getByRole('dialog', { name: 'Mock Test 3 · School Day' })
  await expect(m3.locator('.state')).toHaveText(['Finished', 'Not started', 'Finished'])
  await expect(m3.getByRole('status')).toHaveText('2 of 3 parts finished')
  await m3.getByRole('button', { name: 'Close' }).click()

  // The same file again on this device: "Mây (copy)", and Mây's records stay as they are.
  await openBackup(page)
  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added as a copy: Mây (copy)')
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  expect(await recordsOf(page, profileId)).toEqual(records)
  const copy = (await players(page))[1]
  expect(copy.displayName).toBe('Mây (copy)')
  const theirs = await recordsOf(page, copy.profileId)
  expect(theirs.map(([k]) => k.split(':')[0]).sort()).toEqual(['attempt', 'attempt', 'draft'])
  for (const [, d] of records) expect(JSON.stringify(theirs)).not.toContain(d.attemptId)
  expect(theirs.map(([, d]) => [d.testId, d.contentVersion]).sort()).toEqual(records.map(([, d]) => [d.testId, d.contentVersion]).sort())
})

test('a name with HTML shows as plain text in the preview', async ({ page }) => {
  await newPlayer(page, '<b>x</b>')
  await openBackup(page)
  const file = await text(await save(page, 'Export this player'))
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openBackup(page)
  await choose(page, 'backup.json', file)
  await expect(preview(page)).toContainText('Will be added: <b>x</b>')
  await expect(preview(page).locator('b b, li b > b')).toHaveCount(0)
  await expect(page.locator('main b', { hasText: /^x$/ })).toHaveCount(0)
})

test('2.2: a timed draft past its deadline is finished once at the deadline after restore', async ({ page }) => {
  await newPlayer(page)
  const start = Date.now() - 50 * 60_000
  await seed(page, [{ testId: 'mock-test-1', at: start, finished: false, mode: 'timed' }])
  await openBackup(page)
  const file = await text(await save(page, 'Export this player'))
  expect(JSON.parse(file).profiles[0].records['draft:mock-test-1'].deadlineAt).toBe(start + 40 * 60_000)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await openBackup(page)
  await choose(page, 'backup.json', file)
  await button(page, 'Restore backup').click()
  await button(page, 'Back').click()
  await button(page, 'Mây').click()
  await expect(page.getByRole('button', { name: 'Continue test' })).toHaveCount(0)
  await myResults(page)
  await expect(page.locator('.round')).toHaveCount(1)
  await expect(page.locator('.round')).toContainText('40 min · Time’s up')
  const submitted = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!).data.submittedAt))
  expect(submitted).toEqual([start + 40 * 60_000])
})

test('U08: when the browser can’t save, "Save a backup file" downloads the work held in the page', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('quota', 'QuotaExceededError')
    }
  })
  await page.goto('/')
  await newPlayer(page)
  await openDiscovery(page)
  await button(page, 'Start').click()
  for (const [name, spot] of [['Anna', 'board-girl'], ['Lucy', 'teacher'], ['Tom', 'hand-up-boy']]) {
    await button(page, name).click()
    await page.locator(`[data-spot="${spot}"]`).click()
  }
  const notice = page.locator('.notice', { hasText: 'This browser can’t save your work.' })
  await expect(notice).toBeVisible()
  const file = JSON.parse(await text(await save(page, 'Save a backup file')))
  expect(file.scope).toBe('family')
  expect(file.profiles[0].records['draft:discovery-garden'].answers.match).toEqual({ Anna: 'board-girl', Lucy: 'teacher', Tom: 'hand-up-boy' })
  await expect(notice).toBeVisible()
  await expect(page.getByText(/saved to this browser/i)).toHaveCount(0)
})

test('plain http without crypto.subtle (an iPad on `vite --host`): export and restore still work', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Crypto.prototype, 'subtle', { get: () => undefined }))
  await page.goto('/')
  expect(await page.evaluate(() => typeof crypto.subtle)).toBe('undefined')
  await newPlayer(page)
  await openBackup(page)
  const file = JSON.parse(await text(await save(page, 'Export this player')))
  expect(file.checksum).toMatch(/^[0-9a-f]{64}$/)
  await choose(page, 'backup.json', JSON.stringify(file))
  await expect(preview(page)).toContainText('Will be added as a copy: Mây (copy)')
})
