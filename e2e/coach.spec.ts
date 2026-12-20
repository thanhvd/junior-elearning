// p6-coach-ui-games 1.1 (D06, C05, B04): the Coach area on the dev server with ?coach=1, Chromium and WebKit.
// Speech recognition is the FAKE test seam (src/speaking/testSeam.ts): window.__coachFakeAsr, labelled 'FAKE', answers per
// item; it claims the Base English model so the calibrated pilot cohorts apply (desktop-wasm only: the WebKit project is an
// iPad, tablet-wasm, where every automatic result must be "Needs a check"). The microphone is a synthetic stream (an
// oscillator in syllables, or silence) in both browsers; the real microphone, silence gate, rubrics, evaluator and policy run.
// Synthetic signals and fake recognition never stand in for a real child on a real device (task 10.1).
import { expect, test, type Page } from '@playwright/test'
import { goHome, newPlayer, openLearn, openQuest } from './helpers.ts'

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const status = (page: Page) => page.locator('.question .feedback')
const keys = (page: Page, part: string) => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)), part)
const desktop = (name: string) => name === 'chromium'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __replies: Record<string, string>; __silent: boolean; __mic: number; __coachFakeAsr: unknown; __micError?: string; __asrError?: string }
    w.__replies = {}
    w.__silent = false
    w.__mic = 0
    // __asrError: the recognition fails ('failed': model missing or cleared, 'out-of-memory'), as the real worker reports it.
    w.__coachFakeAsr = {
      label: 'FAKE',
      reply: (id: string) => {
        if (w.__asrError) throw Object.assign(new Error(w.__asrError), { code: w.__asrError })
        return { rawText: w.__replies[id] ?? '', modelId: 'Xenova/whisper-base.en' }
      },
    }
    // On the prototype: WebKit ignores a getUserMedia set on the navigator.mediaDevices object once a tap calls it.
    MediaDevices.prototype.getUserMedia = () => {
      w.__mic++
      if (w.__micError) return Promise.reject(new DOMException('Stubbed', w.__micError)) // NotAllowedError, NotFoundError, NotSupportedError
      const ctx = new AudioContext()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 220
      gain.gain.value = 0
      if (!w.__silent)
        for (let t = 0; t < 20; t += 1 / 3) {
          gain.gain.setValueAtTime(0, ctx.currentTime + t)
          gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + t + 0.15)
          gain.gain.linearRampToValueAtTime(0, ctx.currentTime + t + 0.3)
        }
      const dest = ctx.createMediaStreamDestination()
      osc.connect(gain).connect(dest)
      osc.start()
      return Promise.resolve(dest.stream)
    }
  })
})

/** New player → grown-up check → Local Speaking Coach → switch on (or left off) → "Back to speaking →" → Speaking home. */
async function openCoach(page: Page, on = true) {
  await page.goto('/?coach=1')
  await newPlayer(page)
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Local Speaking Coach' }).click()
  if (on) await page.getByRole('switch', { name: 'Enable local speaking' }).click()
  await button(page, 'Back to speaking →').click()
  await expect(page.getByRole('heading', { name: 'Let’s talk, Mây!' })).toBeVisible()
}

/** Tap to speak, let the synthetic voice run, Done speaking: the feedback tag comes back. */
async function speak(page: Page, reply: string) {
  const id = (await page.locator('aside .option.active span').innerText()).trim()
  // A Garden Quest card may be two items ("P2C-03+P2N-07"): each gets the reply.
  await page.evaluate(([i, r]) => i.split('+').forEach((x) => ((window as unknown as { __replies: Record<string, string> }).__replies[x] = r)), [id, reply])
  await button(page, 'Tap to speak').click()
  await expect(status(page)).toContainText('● Listening…')
  await expect(page.locator('.wave i')).toHaveCount(10)
  await page.waitForTimeout(2500) // long enough for a two-sentence answer (silenceGate: at most 5 words a second)
  await button(page, '✓ Done speaking').click()
  await expect(page.locator('.question .feedback .tag')).not.toHaveText(/Listening/, { timeout: 15_000 })
}

test('Speaking home: nav, the five prototype games, Talk to Me and All 27 speaking decks; nothing asks for the microphone', async ({ page }) => {
  await openCoach(page)
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(nav.getByRole('button')).toHaveText(['Speaking', 'Play', 'For parents', 'Setup'])
  await expect(nav.getByRole('button', { name: 'Speaking' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByText('Speaking garden')).toBeVisible()
  await expect(page.getByText('Practise a few cards. Speak, listen and try again.')).toBeVisible()
  await expect(button(page, '⚙ Speaking setup')).toBeVisible()
  await expect(page.getByText('Card 1 of 5 · Picture Detective')).toBeVisible()
  await expect(page.locator('.game b')).toHaveText(['Picture Detective', 'Colours & Numbers', 'Repeat After Me', 'Little Scientist', 'Speaking Challenge', 'Talk to Me'])
  await expect(button(page, 'All 27 speaking decks')).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0)
  // Setup goes through the grown-up check (L2).
  await nav.getByRole('button', { name: 'Setup' }).click()
  await expect(gate(page)).toBeVisible()
})

test('D06: a five-card Picture Detective round to Round finished, saved as speak: tries, a draft and one speaking round', async ({ page }, info) => {
  await openCoach(page)
  await button(page, 'Continue →').click()
  await expect(page.getByText('Card 1 of 5')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Illustration for the speaking question' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Say one or two sentences.' })).toBeVisible()
  await expect(page.getByText('When you are ready, tap the microphone.')).toBeVisible()
  await expect(page.locator('aside h3')).toHaveText('Your cards')
  await expect(page.locator('aside .option')).toHaveCount(5)
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0) // A01: not before the tap

  await speak(page, 'She’s riding a horse. The horse is brown.')
  if (desktop(info.project.name)) {
    await expect(status(page).locator('.tag')).toHaveText('★ Verified')
    await expect(page.locator('.heard')).toHaveText('“She’s riding a horse. The horse is brown.”')
    await expect(button(page, 'Next →')).toHaveClass(/primary/)
  } else {
    await expect(status(page).locator('.tag')).toHaveText('Needs a check') // tablet-wasm: no calibrated cohort
    await expect(button(page, 'Speak together')).toBeVisible()
  }
  await expect(button(page, '🔊 Hear myself')).toBeEnabled()
  await button(page, 'Next →').click()

  await expect(page.getByText('Card 2 of 5')).toBeVisible()
  await speak(page, 'banana')
  await expect(status(page).locator('.tag')).toHaveText('Needs a check')
  await button(page, 'Next →').click()

  await expect(page.getByText('Card 3 of 5')).toBeVisible()
  await button(page, 'Skip card').click()
  await expect(page.getByText('Card 4 of 5')).toBeVisible()
  await button(page, 'Skip card').click()

  // P6-05 is a manual card: a grown-up checks it.
  await expect(page.getByText('Card 5 of 5')).toBeVisible()
  await speak(page, 'There is a cat.')
  await expect(status(page).locator('.tag')).toHaveText('Parent check')
  await button(page, 'Next →').click()

  await expect(page.getByText('Round finished')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Well done, Mây! 🌱' })).toBeVisible()
  const v = desktop(info.project.name) ? 1 : 0
  await expect(page.locator('.stat strong')).toHaveText([String(v), '0', String(3 - v)])
  // §6.3: only answers the AI could conclude on count (Verified, Keep practising, Try again); Needs a check never does.
  await expect(page.getByText(`AI-verified answers: ${v ? '1 of 1 checked' : 'Not assessed'} · 2 skipped. Pronunciation: Not available in this version.`)).toBeVisible()
  expect(await keys(page, ':speak:')).toHaveLength(3)
  expect(await keys(page, ':draft:speak-')).toHaveLength(1)
  const round = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!)))
  expect(round).toHaveLength(1)
  expect(JSON.stringify(round[0])).toContain('"mode":"speaking"')
  // No audio, no words heard, no name in storage.
  const all = await page.evaluate(() => Object.values(localStorage).join('\n'))
  expect(all).not.toContain('riding a horse. The horse is brown')
  expect(all).not.toContain('banana')
  expect(all).not.toMatch(/blob:|data:audio/)

  await button(page, 'Home').click()
  await expect(page.getByRole('heading', { name: 'Let’s talk, Mây!' })).toBeVisible()
})

test('B04: silence is an Audio issue: "Let’s speak again.", no Next, Try again and Speak together', async ({ page }) => {
  await openCoach(page)
  await page.evaluate(() => ((window as unknown as { __silent: boolean }).__silent = true))
  await page.locator('.game').filter({ hasText: 'Colours & Numbers' }).click()
  await speak(page, 'It’s red.')
  await expect(status(page).locator('.tag')).toHaveText('Audio issue')
  await expect(status(page)).toContainText('Let’s speak again.')
  await expect(button(page, 'Next →')).toHaveCount(0)
  await expect(button(page, 'Try again')).toBeVisible()
  await expect(button(page, 'Speak together')).toBeVisible()
})

test('C05: example before Verified marks help, after Verified keeps it; Try again; Save & exit; Continue opens card 3 at Ready', async ({ page }, info) => {
  await openCoach(page)
  await page.locator('.game').filter({ hasText: 'Colours & Numbers' }).click()
  await expect(page.getByRole('img', { name: 'Colour swatch' })).toBeVisible()

  // Card 1: the example opened before a Verified answer: the next try is helped.
  await speak(page, 'banana')
  await button(page, 'Show an example').click()
  await expect(page.getByText('One example')).toBeVisible()
  await expect(button(page, '🔊 Listen to the example')).toBeVisible()
  await button(page, 'Try again').click()
  await speak(page, 'It’s red.')
  if (desktop(info.project.name)) await expect(status(page).locator('.tag')).toHaveText('★ Verified')
  await button(page, 'Next →').click()

  // Card 2: Try again, then Verified, then the example: the result stays.
  await speak(page, 'banana')
  await expect(status(page).locator('.tag')).toHaveText('Needs a check')
  await button(page, 'Try again').click()
  await speak(page, 'It’s blue.')
  const tag = desktop(info.project.name) ? '★ Verified' : 'Needs a check'
  await expect(status(page).locator('.tag')).toHaveText(tag)
  await button(page, 'Show an example').click()
  await expect(button(page, 'Hide example')).toBeVisible()
  await expect(status(page).locator('.tag')).toHaveText(tag)
  await button(page, 'Next →').click()

  // Card 3: Save & exit from Ready; the round is kept.
  await expect(page.getByText('Card 3 of 5')).toBeVisible()
  await button(page, 'Save & exit').click()
  await expect(page.getByText('Card 3 of 5 · Colours & Numbers')).toBeVisible()
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.includes(':draft:speak-'))!)!))
  const body = draft.value ?? draft.data ?? draft
  expect(body.position).toBe(2)
  expect(body.results['P2C-01'].hintBeforeAttempt).toBe(true)
  expect(body.results['P2C-02'].hintBeforeAttempt).toBe(!desktop(info.project.name)) // never Verified on an iPad: the example was help
  expect(body.results['P2C-02'].attemptIds).toHaveLength(2)

  await button(page, 'Continue →').click()
  await expect(page.getByText('Card 3 of 5')).toBeVisible()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  await expect(page.locator('aside .option.active span')).toHaveText('P2C-03')
})

test('D07: Garden Quest stage 7 with the Coach card by card; the stage, its score and "Rated by Parent" stay as they were', async ({ page }) => {
  await openCoach(page)
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  // Card 1 (About me): the P6 Coach card inside the stage, nine cards in its list; spoken together (P1-01 is together only).
  const coachCard = page.locator('.stage-coach')
  await expect(coachCard.getByText('Card 1 of 9')).toBeVisible()
  await expect(coachCard.locator('aside .option')).toHaveCount(9)
  if (await button(page, 'Speak together').isVisible()) await button(page, 'Speak together').click()
  await button(page, 'I have spoken').click()
  await expect(status(page).locator('.tag')).toHaveText('Parent check')
  await button(page, 'Next →').click()
  // The grown-up still rates the card; the Coach is one tap away.
  await expect(page.getByRole('group', { name: 'How did it go?' })).toBeVisible()
  await expect(button(page, 'Speak with Little Explorer')).toBeVisible()
  await button(page, 'On my own').click()
  // Card 2 (count and name the colour): two items, one spoken turn each, one result for the card.
  await expect(coachCard.getByText('Card 2 of 9')).toBeVisible()
  await speak(page, 'It’s red.')
  await button(page, 'Next →').click()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  await speak(page, 'Three.')
  await button(page, 'Next →').click()
  await button(page, 'With help').click()
  // Card 3: Save & exit; back on the map, the stage opens on card 3 at Ready (Resume).
  await expect(coachCard.getByText('Card 3 of 9')).toBeVisible()
  await button(page, 'Save & exit').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  await expect(coachCard.getByText('Card 3 of 9')).toBeVisible()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  // "Finish stage" (Phase 4) stays on the Coach card: the same question; Go back keeps the stage open.
  await coachCard.getByRole('button', { name: 'Finish stage', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Finish stage?' })).toContainText('7 not done. They will be skipped.')
  await button(page, 'Go back').click()
  await expect(coachCard.getByText('Card 3 of 9')).toBeVisible()
  for (let k = 3; k <= 9; k++) await button(page, 'Skip card').click()
  await button(page, 'See my results').click()
  await expect(page.getByText('On my own 1/2 rated')).toBeVisible()
  const stage = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))
  expect(stage).toHaveLength(1)
  expect(stage[0].mode).toBe('quest')
  expect(stage[0].cards.map((c: { outcome: string }) => c.outcome)).toEqual(['own', 'help', ...Array(7).fill('skipped')])
  expect(stage[0].cards.slice(0, 2).map((c: { rater?: string }) => c.rater)).toEqual(['parent', 'parent'])
  expect(stage[0].cards[0].ai).toMatchObject({ verdict: 'parent-required', mode: 'parent' })
  expect(stage[0].cards[1].ai.attemptIds).toHaveLength(2)
  expect(['verified', 'partial', 'retry', 'uncertain']).toContain(stage[0].cards[1].ai.verdict)
  expect(stage[0].cards[2].ai).toBeUndefined()
  expect(await keys(page, ':speak:')).toHaveLength(3)
})

test('D07: Speak Like a Scientist with AI from Learn: the same PC items, saved once as a speaking round; Resume from Today', async ({ page }) => {
  await openCoach(page)
  await openLearn(page)
  await page.locator('.practice-lesson').filter({ has: page.getByText('Living things', { exact: true }) }).click()
  const dialog = page.getByRole('dialog', { name: 'Living things' })
  await expect(dialog.getByRole('group', { name: 'How to speak' }).getByRole('button')).toHaveText(['Speak with AI', 'Speak together'])
  await expect(dialog.getByRole('button', { name: 'Speak with AI' })).toHaveAttribute('aria-pressed', 'true')
  await dialog.locator('.round').first().click()
  await expect(page.locator('aside .option span').first()).toHaveText('PC1-01')
  await expect(page.getByText('Card 1 of 5')).toBeVisible()
  await speak(page, 'A plant needs light and water.')
  await button(page, 'Next →').click()
  await expect(page.getByText('Card 2 of 5')).toBeVisible()
  await button(page, 'Save & exit').click()
  await expect(page.getByText('Card 2 of 5 · Living things')).toBeVisible()
  // Today on Home: "Continue speaking" opens that round at card 2, Ready.
  await goHome(page)
  await expect(page.locator('.next h3')).toHaveText('Living things')
  await expect(page.locator('.next small')).toHaveText('Card 2 of 5')
  await button(page, 'Continue speaking').click()
  await expect(page.getByText('Card 2 of 5')).toBeVisible()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
  for (let k = 2; k <= 5; k++) await button(page, 'Skip card').click()
  await expect(page.getByText('Round finished')).toBeVisible()
  const rounds = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(':attempt:')).map((k) => JSON.parse(localStorage.getItem(k)!).data))
  expect(rounds.map((r: { testId: string; mode: string }) => [r.testId, r.mode])).toEqual([['speak-practice-PC1-r1', 'speaking']])
  // "Speak together" is the Phase 3 round, unchanged.
  await openLearn(page)
  await page.locator('.practice-lesson').filter({ has: page.getByText('Living things', { exact: true }) }).click()
  await dialog.getByRole('button', { name: 'Speak together' }).click()
  await dialog.locator('.round').first().click()
  await expect(button(page, 'On my own')).toBeVisible()
  await expect(page.locator('.stage-coach, main.coach')).toHaveCount(0)
})

test('7.1–7.3: with the Coach switched off for the player, Learn, Today and the quest stage show no AI way in', async ({ page }) => {
  await openCoach(page, false)
  await goHome(page)
  await expect(button(page, 'Continue speaking')).toHaveCount(0)
  await openLearn(page)
  await page.locator('.practice-lesson').filter({ has: page.getByText('Describe the Picture', { exact: true }) }).click()
  await expect(page.getByRole('group', { name: 'How to speak' })).toHaveCount(0)
  await expect(button(page, 'On my own')).toBeVisible()
  await openQuest(page)
  await button(page, 'Start quest').click()
  await page.locator('.node').filter({ hasText: 'Speaking' }).click()
  await expect(page.getByRole('group', { name: 'How did it go?' })).toBeVisible()
  await expect(page.locator('.stage-coach')).toHaveCount(0)
  await expect(button(page, 'Speak with Little Explorer')).toHaveCount(0)
})

test('Today: "Review speaking" when cards ask for more practice; it plays them again', async ({ page }) => {
  await openCoach(page)
  await page.locator('.game').filter({ hasText: 'Colours & Numbers' }).click()
  await speak(page, 'banana')
  await expect(status(page).locator('.tag')).toHaveText('Needs a check')
  await button(page, 'Save & exit').click()
  await goHome(page)
  await expect(page.getByRole('button', { name: /Review speaking/ }).first()).toBeVisible()
  await page.getByRole('button', { name: /Review speaking/ }).first().click()
  await expect(page.getByText('Card 1 of 1')).toBeVisible()
  await expect(page.locator('aside .option span')).toHaveText(['P2C-01'])
})

// 8.1 (A5, PHASE-6 §3.4): every reason the Coach can't listen has its English words and a way on; never counted as wrong.
for (const [name, micError, words] of [
  ['microphone permission refused', 'NotAllowedError', ['Microphone is off.', 'Ask a grown-up to allow the microphone.']],
  ['no microphone', 'NotFoundError', ['Microphone is off.', 'Ask a grown-up to allow the microphone.']],
  ['browser without recording', 'NotSupportedError', ['Speaking coach is not available in this browser.']],
] as const)
  test(`8.1 ${name}: ${words[0]}`, async ({ page }) => {
    await openCoach(page)
    await page.evaluate((e) => ((window as unknown as { __micError: string }).__micError = e), micError)
    await button(page, 'Continue →').click()
    await button(page, 'Tap to speak').click()
    for (const w of words) await expect(status(page)).toContainText(w)
    await expect(button(page, 'Try again')).toHaveCount(micError === 'NotSupportedError' ? 0 : 1)
    await expect(button(page, 'Save & exit')).toBeEnabled()
    await button(page, 'Speak together').click()
    await expect(button(page, 'I have spoken')).toBeVisible()
    expect(await keys(page, ':speak:')).toHaveLength(0)
  })
for (const [name, asrError, words] of [
  ['model missing, failed or cleared', 'failed', ['Speaking coach is getting ready.', 'You can speak together while we get it ready.']],
  ['not enough memory', 'out-of-memory', ['This device needs a lighter model.']],
] as const)
  test(`8.1 ${name}: ${words[0]}`, async ({ page }) => {
    await openCoach(page)
    await page.evaluate((e) => ((window as unknown as { __asrError: string }).__asrError = e), asrError)
    await button(page, 'Continue →').click()
    await button(page, 'Tap to speak').click()
    await page.waitForTimeout(1500)
    await button(page, '✓ Done speaking').click()
    for (const w of words) await expect(status(page)).toContainText(w)
    await button(page, 'Speak together').click()
    await expect(button(page, 'I have spoken')).toBeVisible()
    expect(await keys(page, ':speak:')).toHaveLength(0)
  })

test('8.1 no local English voice: a status line, and the question stays on screen as words (D04)', async ({ page }) => {
  await page.addInitScript(() => (SpeechSynthesis.prototype.getVoices = () => [])) // on the prototype: WebKit ignores it on the object
  await openCoach(page)
  await button(page, 'Continue →').click()
  await button(page, '🔊 Listen to the question').click()
  await expect(page.locator('.statusline')).toHaveText('Local English voice is unavailable on this device.')
  await expect(page.getByRole('heading', { name: 'Say one or two sentences.' })).toBeVisible()
  await expect(button(page, 'Tap to speak')).toBeEnabled()
})

// 9.3 (D01, D02): phone, small phone and tablet; Chromium and WebKit.
const fits = async (page: Page, where: string) => {
  const box = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: innerWidth }))
  expect(box.doc, `${where}: no sideways scroll`).toBeLessThanOrEqual(box.win)
  const small = await page.locator('main.coach button:visible, header .coach-nav button:visible, .coach-preview button:visible').evaluateAll((list) =>
    list.map((b) => [b.textContent!.trim(), { width: (b as HTMLElement).offsetWidth, height: (b as HTMLElement).offsetHeight }] as const).filter(([, r]) => r.height < 48 || r.width < 48).map(([t, r]) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`))
  expect(small, `${where}: buttons under 48 px`).toEqual([])
}
for (const [w, h] of [[390, 844], [320, 640], [820, 1180]])
  test(`9.3 ${w}×${h}: home, every card state and the summary fit, buttons ≥ 48 px, Tab shows the focus ring, status is read`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openCoach(page)
    await fits(page, 'home')
    await button(page, 'Continue →').click()
    await fits(page, 'ready')
    // Keyboard: Tab reaches the card's buttons, each with the 3 px focus ring.
    await page.locator('.question h2').click()
    for (let k = 0; k < 3; k++) {
      await page.keyboard.press('Tab')
      const ring = await page.evaluate(() => { const e = document.activeElement as HTMLElement; return e.tagName === 'BUTTON' ? getComputedStyle(e).outlineWidth : 'not a button' })
      expect(ring).toBe('3px')
    }
    await page.evaluate(() => ((window as unknown as { __replies: Record<string, string> }).__replies['P6-01'] = 'She’s riding a horse.'))
    await button(page, 'Tap to speak').click()
    await expect(page.locator('.question [role="status"]')).toContainText('● Listening…')
    await fits(page, 'listening')
    await page.waitForTimeout(2000)
    await button(page, '✓ Done speaking').click()
    await expect(page.locator('.question [role="status"] .tag')).not.toHaveText(/Listening/, { timeout: 15_000 })
    await button(page, 'Show an example').click()
    await fits(page, 'feedback')
    for (let k = 0; k < 5; k++) await button(page, k ? 'Skip card' : 'Next →').click()
    await expect(page.getByText('Round finished')).toBeVisible()
    await fits(page, 'summary')
  })

test('9.3 reduced motion (the device, or the app’s Motion setting): the wave and the spinner stand still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openCoach(page)
  await button(page, 'Continue →').click()
  await button(page, 'Tap to speak').click()
  await expect(page.locator('.wave i').first()).toHaveCSS('animation-name', 'none')
  await button(page, 'Cancel').click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('main.coach')).toBeVisible()
  await page.evaluate(() => (document.documentElement.dataset.motion = 'reduce'))
  await button(page, 'Tap to speak').click()
  await expect(page.locator('.wave i').first()).toHaveCSS('animation-name', 'none')
})
