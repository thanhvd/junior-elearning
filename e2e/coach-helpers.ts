// Shared by the Speaking Coach specs (coach.spec, speaking-history.spec): FAKE recognition (src/speaking/testSeam.ts) and a
// synthetic microphone, then the way into the Coach through Parent Hub. See coach.spec.ts for what they stand in for.
import { expect, type Page } from '@playwright/test'
import { newPlayer } from './helpers.ts'

export const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
export const status = (page: Page) => page.locator('.question .feedback')
export const keys = (page: Page, part: string) => page.evaluate((p) => Object.keys(localStorage).filter((k) => k.includes(p)), part)
export const desktop = (name: string) => name === 'chromium'

/** The FAKE recognition and the synthetic microphone, before any page script. */
export const stubCoach = (page: Page) =>
  page.addInitScript(() => {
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

/** New player → grown-up check → Local Speaking Coach → switch on (or left off) → "Back to speaking →" → Speaking home. */
export async function openCoach(page: Page, on = true, name = 'Mây') {
  await page.goto('/?coach=1')
  await newPlayer(page, name)
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Local Speaking Coach' }).click()
  if (on) await page.getByRole('switch', { name: 'Enable local speaking' }).click()
  await button(page, 'Back to speaking →').click()
  await expect(page.getByRole('heading', { name: `Let’s talk, ${name}!` })).toBeVisible()
}

/** Tap to speak, let the synthetic voice run, Done speaking: the feedback tag comes back. */
export async function speak(page: Page, reply: string) {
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
