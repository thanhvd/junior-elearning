// p6-inventory-compat verify: P4R-05 moved the practice content from practice-1 to practice-2. A family's practice-1
// records (a 4-card Play together round, a Play together round in progress, PW01, a Garden Quest stage and its open
// quest) come back from a backup and still show, count and resume as they did: nothing disappears or is mis-mapped.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { goHome, myResults, openLearn, openQuest } from './helpers.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const preview = (page: Page) => page.getByRole('region', { name: 'Backup preview' })
const lesson = (page: Page, title: string) => page.locator('.practice-lesson').filter({ has: page.getByText(title, { exact: true }) })

const OLD = 'p4r-practice-1'
const DRAFT = 'p4r-draft-practice-1'
const card = (id: string, prompt: string, answer: string, outcome: string) => ({ id, kind: 'oral', prompt, answer, outcome, ...(outcome !== 'skipped' && { rater: 'parent' }), example: false })

/** The P6 baseline family backup plus a Play together round (4 cards, practice-1) and that round in progress again. */
function family(pid: string, base: Record<string, unknown>) {
  const T = 1797716528000
  const old = {
    attemptId: OLD, profileId: pid, testId: 'practice-P4R-r1', contentVersion: 'practice-1', startedAt: T, submittedAt: T + 60_000, mode: 'practice', reason: 'finished',
    answers: {}, score: { correct: 0, wrong: 0, blank: 0, total: 0, sections: {} }, title: 'Play together', groups: [], lessonId: 'P4R', round: 1, cardRange: [1, 4],
    cards: [
      card('P4R-01', 'Food shop: Offer a friend a banana or a pear. Take turns saying Yes, please. or No, thank you.', 'Yes, please. / No, thank you.', 'own'),
      card('P4R-02', 'Mime a hobby: Your friend guesses your action.', 'You’re swimming!', 'help'),
      card('P4R-03', 'My day: Say one thing you do in the morning and one thing you do in the evening.', 'I go to school in the morning. I watch television in the evening.', 'practice'),
      card('P4R-04', 'Make your own questions. Change the food, action, animal or object. Practise both yes and no answers.', 'What’s this? / What are these?', 'skipped'),
    ],
  }
  const draft = {
    attemptId: DRAFT, profileId: pid, testId: 'practice-P4R-r1', contentVersion: 'practice-1', status: 'in-progress', startedAt: T + 120_000, updatedAt: T + 180_000,
    parentAttemptId: OLD, stageId: '', question: 0, answers: {},
    practice: { card: 3, rater: 'parent', log: { 'P4R-01': { level: 'own', rater: 'parent' }, 'P4R-02': { level: 'own', rater: 'parent' }, 'P4R-03': { level: 'help', rater: 'parent' } } },
  }
  return { ...base, [`attempt:${OLD}`]: old, [`draft:practice-P4R-r1`]: draft }
}

test('practice-1 records restore, show, count and resume after the practice-2 bump', async ({ page }) => {
  await page.goto('/?coach=0') // the Phase 3 progress lines of the flag-Off app (flag On adds "Answer checked by AI")
  const file = JSON.parse(readFileSync('e2e/fixtures/p6-baseline-backup.json', 'utf8'))
  const a = file.profiles[0]
  a.records = family(a.profile.profileId, a.records)
  // The app's own checksum (dev server), so the file is as an older app would have written it.
  file.checksum = await page.evaluate(async (f) => (await import('/src/backup.ts' as string)).checksum(f), { ...file, checksum: undefined })

  // Restore on a new device
  await button(page, 'For parents').click()
  const [, x, y] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(x) * Number(y)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Backup' }).click()
  await page.locator('input[type="file"]').setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await expect(preview(page)).toContainText('Will be added: Player A')
  await expect(preview(page)).toContainText('Player A4 results · 1 round in progress · 0 reviews')
  await button(page, 'Restore backup').click()
  await expect(page.getByRole('status')).toHaveText('Restored. Choose the player to keep going.')
  const keys = await page.evaluate((pid) => Object.keys(localStorage).filter((k) => k.startsWith(`hk1:v1:${pid}:`)).length, a.profile.profileId)
  expect(keys).toBe(Object.keys(a.records).length)
  await button(page, 'Back').click()
  await button(page, 'Player A').click()

  // Learn: Play together has 5 cards now; the old round counts as done and the old draft opens at its own card
  await openLearn(page)
  await expect(lesson(page, 'Play together')).toContainText('5 cards · 1/1 rounds done')
  await expect(lesson(page, 'Play together')).toContainText('3 of 5 cards done')
  await expect(lesson(page, 'Animals')).toContainText('19 cards · 1/3 rounds done')

  // Practice progress: practice-1 cards are seen and rated by their ids, out of the new totals
  await button(page, 'Progress').click()
  const speaking = page.locator('.progress-area').filter({ has: page.getByRole('heading', { name: 'Speaking' }) })
  await expect(speaking.locator('li')).toHaveText(['Seen · 8/320', 'First try · Not assessed', 'Corrected · 0', 'On my own · Parent · 1/3', 'On my own · Self · 2/4'])
  await expect(page.locator('.progress-row span')).toHaveText([
    /^PW01-02 · .* · Animals/, /^PW01-03 · .* · Animals/, /^P4R-02 · .* · Play together/, /^P4R-03 · .* · Play together/,
    /^PW01-05 · .* · Animals/, /^PW01-06 · .* · Animals/, /^P4R-04 · .* · Play together/,
  ])

  // Home: Today offers the old draft, by its round and cards done
  await goHome(page)
  await expect(page.getByRole('region', { name: 'Today' }).or(page.locator('.today'))).toContainText('Play together · Cards 1–5')
  await expect(page.getByText('3/5 done')).toBeVisible()

  // My results: every old record is listed; the old round keeps its 4 cards, its range and its round number
  await myResults(page)
  const rows = page.locator('.history-card .round')
  await expect(rows).toHaveText([
    /^Play together · Cards 1–4 · Round 1.*1 on my own · 1 with help · 1 needs practice · 1 skipped$/s,
    /^Garden Quest 1 · Speaking.*1\/9 rated/s,
    /^Science Mini Test · Round 1.*0\/30/s,
    /^Animals · Cards 1–6 · Round 1.*2 on my own · 1 with help · 1 needs practice · 1 not assessed · 1 skipped$/s,
  ])
  await rows.first().click()
  await expect(page.locator('.results-card .kicker')).toContainText('Play together · Cards 1–4 · Round 1')
  await expect(page.getByText('On my own 1/3 rated')).toBeVisible()
  await page.getByText('Review the cards').click()
  await expect(page.locator('.results-card .answer')).toHaveCount(4)
  await expect(page.locator('.results-card .answer').last()).toContainText('4. Make your own questions.')

  // The old draft resumes at card 4 and now ends with P4R-05 (no picture); the new round is practice-2, Cards 1–5
  await openLearn(page)
  await lesson(page, 'Play together').click()
  await expect(page.locator('main .card .bar')).toBeVisible()
  await expect(page.locator('main')).toContainText('Make your own questions.')
  await button(page, 'On my own').click()
  await expect(page.locator('main')).toContainText('Ask a new question about an animal.')
  await expect(page.locator('main > .card img')).toHaveCount(0)
  await button(page, 'With help').click()
  await button(page, 'See my results').click()
  await expect(page.locator('.results-card .kicker')).toContainText('Play together · Cards 1–5 · Round 2')
  await expect(page.getByText('On my own 3/5 rated')).toBeVisible()
  const saved = await page.evaluate((pid) => Object.keys(localStorage).filter((k) => k.startsWith(`hk1:v1:${pid}:attempt:`)).map((k) => JSON.parse(localStorage.getItem(k)!).data), a.profile.profileId)
  const fresh = saved.find((r: { attemptId: string }) => r.attemptId === DRAFT)
  expect(fresh).toMatchObject({ contentVersion: 'practice-2', cardRange: [1, 5], parentAttemptId: OLD, lessonId: 'P4R', round: 1 })
  expect(fresh.cards.map((c: { id: string; outcome: string }) => `${c.id}:${c.outcome}`)).toEqual(['P4R-01:own', 'P4R-02:own', 'P4R-03:help', 'P4R-04:own', 'P4R-05:help'])
  // Submitted records never change
  expect(saved.find((r: { attemptId: string }) => r.attemptId === OLD)).toEqual(a.records[`attempt:${OLD}`])
  for (const [k, r] of Object.entries(a.records)) if (k.startsWith('attempt:')) expect(saved).toContainEqual(r)

  // Garden Quest: the quest built under practice-1 still opens; Speaking stays finished, stage 1 opens
  await openQuest(page)
  await expect(page.locator('.node').filter({ hasText: 'Speaking' })).toContainText('Finished')
  await expect(page.getByText('This stage can’t open right now.')).toHaveCount(0)
  await expect(page.getByText('Some of this quest can’t open right now.')).toHaveCount(0)
  await page.locator('.node').filter({ hasText: 'Listening' }).click()
  await expect(page.getByText('Garden Quest 1 · Listening · Task 1', { exact: false })).toBeVisible()
  await expect(page.getByText('Listen and draw lines. There is one example.')).toBeVisible()
})
