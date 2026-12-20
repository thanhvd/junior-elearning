// p6-coach-ui-games 1.1 (D06, C05, B04): the Coach area on the dev server with ?coach=1, Chromium and WebKit.
// Speech recognition is the FAKE test seam (src/speaking/testSeam.ts): window.__coachFakeAsr, labelled 'FAKE', answers per
// item; it claims the Base English model so the calibrated pilot cohorts apply (desktop-wasm only: the WebKit project is an
// iPad, tablet-wasm, where every automatic result must be "Needs a check"). The microphone is a synthetic stream (an
// oscillator in syllables, or silence) in both browsers; the real microphone, silence gate, rubrics, evaluator and policy run.
// Synthetic signals and fake recognition never stand in for a real child on a real device (task 10.1).
import { expect, test, type Page } from '@playwright/test'
import { newPlayer } from './helpers.ts'

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const status = (page: Page) => page.locator('.question .feedback')
const keys = (page: Page, part: string) => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)), part)
const desktop = (name: string) => name === 'chromium'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __replies: Record<string, string>; __silent: boolean; __mic: number; __coachFakeAsr: unknown }
    w.__replies = {}
    w.__silent = false
    w.__mic = 0
    w.__coachFakeAsr = { label: 'FAKE', reply: (id: string) => ({ rawText: w.__replies[id] ?? '', modelId: 'Xenova/whisper-base.en' }) }
    // On the prototype: WebKit ignores a getUserMedia set on the navigator.mediaDevices object once a tap calls it.
    MediaDevices.prototype.getUserMedia = () => {
      w.__mic++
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

/** New player → grown-up check → Local Speaking Coach → switch on → "Back to speaking →" → Speaking home. */
async function openCoach(page: Page) {
  await page.goto('/?coach=1')
  await newPlayer(page)
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Local Speaking Coach' }).click()
  await page.getByRole('switch', { name: 'Enable local speaking' }).click()
  await button(page, 'Back to speaking →').click()
  await expect(page.getByRole('heading', { name: 'Let’s talk, Mây!' })).toBeVisible()
}

/** Tap to speak, let the synthetic voice run, Done speaking: the feedback tag comes back. */
async function speak(page: Page, reply: string) {
  const id = (await page.locator('aside .option.active span').innerText()).trim()
  await page.evaluate(([i, r]) => ((window as unknown as { __replies: Record<string, string> }).__replies[i] = r), [id, reply])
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
  await expect(page.getByRole('heading', { name: 'Girl • horse' })).toBeVisible()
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

test.fixme('D07: Garden Quest stage 7 with the Coach, Speak Like a Scientist with AI, Resume (agent B: tasks 7.1, 7.3)', async () => {})
