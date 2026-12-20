// p6-verification-pilot 1.1 (D2, D3; PHASE-6 §11.2 D03, D05; §11.1 Privacy, 20 cards): the release checks of the Speaking
// Coach on the dev server with ?coach=1, Chromium and WebKit (an iPad: tablet-wasm, every automatic result "Needs a check").
// Counters set before any page script (on top of coach-helpers.ts' FAKE recognition and synthetic microphone): every microphone
// track handed out, every Worker made and ended, every object URL made and revoked. Every request is logged.
// The FAKE recognition never stands in for Whisper; the real-model part (Chromium, Tiny English from public/models) is skipped
// when the model pack is missing (npm run models). Synthetic signals never stand in for a real child on a real iPad (task 3.1).
import { readFileSync } from 'node:fs'
import { expect, test, type Page, type Request } from '@playwright/test'
import { button, desktop, gate, keys, openCoach, speak, status, stubCoach } from './coach-helpers.ts'
import { havePack, tiny } from './voice.ts'

/** A word no rubric has: it must never show up in storage, a backup or a request. */
const HEARD = 'quokka'
type W = { __tracks: MediaStreamTrack[]; __workers: number; __ended: number; __urls: Set<string> }

const count = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as W
    w.__tracks = []
    w.__workers = 0
    w.__ended = 0
    w.__urls = new Set()
    const gum = MediaDevices.prototype.getUserMedia // coach-helpers' synthetic microphone (its init script runs first)
    MediaDevices.prototype.getUserMedia = async function (c) {
      const s = await gum.call(this, c)
      w.__tracks.push(...s.getTracks())
      return s
    }
    const Real = window.Worker
    window.Worker = class extends Real {
      constructor(...a: ConstructorParameters<typeof Worker>) {
        super(...a)
        w.__workers++
      }
      terminate() {
        w.__ended++
        super.terminate()
      }
    }
    const make = URL.createObjectURL.bind(URL)
    const revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (o) => {
      const u = make(o)
      w.__urls.add(u)
      return u
    }
    URL.revokeObjectURL = (u) => (w.__urls.delete(u), revoke(u))
  })

const live = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as W
    return { tracks: w.__tracks.filter((t) => t.readyState === 'live').length, workers: w.__workers - w.__ended, made: w.__workers, urls: w.__urls.size }
  })
const heap = (page: Page) => page.evaluate(() => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null)

/** Every request with what it carries, and whether a try was being recorded or recognised then. */
function watch(page: Page) {
  const log: { url: string; method: string; body: string | null; busy: boolean }[] = []
  const state = { busy: false, log }
  page.on('request', (r: Request) => log.push({ url: r.url(), method: r.method(), body: r.postData(), busy: state.busy }))
  return state
}

async function checkNetwork(page: Page, net: ReturnType<typeof watch>, name: string) {
  const origin = new URL(page.url()).origin
  const pid = await page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId as string)
  const own = net.log.filter((r) => !/^(data|blob):/.test(r.url))
  expect(own.length).toBeGreaterThan(0)
  expect(own.filter((r) => new URL(r.url).origin !== origin).map((r) => r.url), 'every request same-origin').toEqual([])
  expect(own.filter((r) => r.method !== 'GET' && r.method !== 'HEAD').map((r) => `${r.method} ${r.url}`), 'GET only').toEqual([])
  expect(own.filter((r) => r.body).map((r) => r.url), 'no request body').toEqual([])
  for (const bad of [pid, name, encodeURIComponent(name), HEARD]) expect(own.filter((r) => r.url.includes(bad)).map((r) => r.url), `no URL with ${bad}`).toEqual([])
  expect(own.filter((r) => r.busy).map((r) => r.url), 'no request while recording or recognising').toEqual([])
}

async function checkStorage(page: Page) {
  const all = await page.evaluate(() => Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!] as const))
  expect(all.filter(([, v]) => v.length > 64 * 1024).map(([k]) => k), 'no value over 64 KB').toEqual([])
  const text = all.map(([k, v]) => `${k}=${v}`).join('\n')
  for (const bad of ['data:audio', 'blob:', 'base64', HEARD]) expect(text.toLowerCase()).not.toContain(bad)
  expect(all.filter(([k]) => k.includes(':speak-text:')), '"Save speaking text" is off: no text kept').toEqual([])
  const names = await page.evaluate(async () => (typeof caches === 'undefined' ? [] : caches.keys()))
  expect(names.filter((n) => !/^le-(shell-.+|content|model-.+|speaking-.+)$/.test(n)), 'only the app’s own caches').toEqual([])
}

const solve = async (page: Page) => {
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
}
const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true }).click()
const hub = (page: Page, name: string) => page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name, exact: true }).click()

/** After a card: no microphone track live, at most one worker, no object URL left. */
async function clean(page: Page, where: string) {
  await expect.poll(() => live(page).then((l) => l.tracks), { message: `${where}: microphone tracks` }).toBe(0)
  const l = await live(page)
  expect(l.workers, `${where}: workers`).toBeLessThanOrEqual(1)
  expect(l.urls, `${where}: object URLs not revoked`).toBe(0)
}

test.beforeEach(async ({ page }) => {
  await stubCoach(page)
  await count(page)
})

test('D2, D3, D05: 20 cards in a row with the Coach switched off and on at card 12; nothing leaks, nothing leaves the page, the report and backup carry no audio or words', async ({ page }, info) => {
  test.setTimeout(300_000)
  const net = watch(page)
  await openCoach(page)
  const start = await heap(page)
  const rounds = ['Picture Detective', 'Colours & Numbers', 'Repeat After Me', 'Little Scientist']
  let spoken = 0
  for (const [r, title] of rounds.entries()) {
    await page.locator('.game').filter({ hasText: title }).click()
    for (let k = 1; k <= 5; k++) {
      const n = r * 5 + k
      await expect(page.getByText(`Card ${k} of 5`)).toBeVisible()
      if (n === 12) {
        // A grown-up switches the Coach off while the child is speaking (§7.4): the microphone stops, the 11 cards stay.
        await button(page, 'Tap to speak').click()
        await expect(status(page)).toContainText('● Listening…')
        expect((await live(page)).tracks).toBe(1)
        const before = { tries: await keys(page, ':speak:'), rounds: await keys(page, ':attempt:') }
        expect(before.tries).toHaveLength(spoken)
        expect(before.rounds).toHaveLength(2)
        await nav(page, 'Setup')
        await solve(page)
        const sw = page.getByRole('switch', { name: 'Enable local speaking' })
        await sw.click()
        await expect(sw).toHaveAttribute('aria-checked', 'false')
        await expect.poll(() => live(page).then((l) => l.tracks)).toBe(0)
        expect((await live(page)).workers).toBe(0)
        expect(await keys(page, ':speak:')).toEqual(before.tries)
        expect(await keys(page, ':attempt:')).toEqual(before.rounds)
        await sw.click()
        await button(page, 'Back to speaking →').click()
        await expect(page.getByText(`Card 2 of 5 · ${title}`)).toBeVisible()
        await button(page, 'Continue →').click()
        await expect(page.getByText('Card 2 of 5')).toBeVisible()
      }
      net.busy = true
      await speak(page, `It is a ${HEARD}.`)
      net.busy = false
      spoken++
      await expect(button(page, '🔊 Hear myself')).toBeEnabled()
      expect((await live(page)).urls, `card ${n}: the latest try can be replayed`).toBe(1)
      await button(page, 'Next →').click()
      await clean(page, `after card ${n}`)
    }
    await expect(page.getByText('Round finished')).toBeVisible()
    await button(page, 'Home').click()
  }
  expect(await keys(page, ':speak:')).toHaveLength(20)
  expect(await keys(page, ':attempt:')).toHaveLength(4)
  const end = await heap(page)
  if (start !== null && end !== null) {
    const mib = (end - start) / 2 ** 20
    info.annotations.push({ type: 'heap', description: `JS heap after 20 cards: ${mib.toFixed(1)} MiB more than at card 1 (limit 64 MiB)` })
    expect(mib).toBeLessThan(64)
  }

  // The Speaking report, then a family backup.
  await nav(page, 'For parents')
  await solve(page)
  await expect(page.getByRole('heading', { name: 'Speaking report' })).toBeVisible()
  await expect(page.locator('.coach-report > .table > .entry').first()).toBeVisible()
  await expect(page.locator('.coach-report')).not.toContainText(HEARD)
  await hub(page, 'Backup')
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export all family data').click()])
  const file = readFileSync((await download.path())!, 'utf8')
  const json = JSON.parse(file)
  expect(json.schemaVersion).toBe(2)
  expect(Object.keys(json.profiles[0].records).filter((k) => k.startsWith('speak:'))).toHaveLength(20)
  for (const bad of ['blob:', 'base64', 'data:audio', HEARD, ':coach']) expect(file.toLowerCase()).not.toContain(bad)
  await expect.poll(() => live(page).then((l) => l.urls), { message: 'the backup file’s URL is revoked' }).toBe(0)

  await checkStorage(page)
  await checkNetwork(page, net, 'Mây')
  const l = await live(page)
  expect(l.made, desktop(info.project.name) ? 'FAKE recognition: no worker' : 'no worker').toBe(0)
  expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(21) // one per try, the one cut off at card 12 included
})

test.describe('real Tiny English (Chromium)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium' || !havePack, 'needs Chromium and the model pack (npm run models)')
  // No FAKE recognition here: the real worker, pipeline and model run. The synthetic microphone stays.
  test.beforeEach(({ page }) => page.addInitScript(() => delete (window as unknown as { __coachFakeAsr?: unknown }).__coachFakeAsr))

  test('D2, D05: download → real cards → switch model → remove the model mid-way: one worker at most, none after, cards go on spoken together, the data stays; nothing leaves the origin', async ({ page }) => {
    test.setTimeout(300_000)
    const net = watch(page)
    await openCoach(page)
    // Setup: download the Tiny English pack from this origin (the real warm-up runs in the app's one worker).
    await nav(page, 'Setup')
    await solve(page)
    await page.locator('.coach-setup .model').filter({ hasText: 'Tiny English' }).click()
    await button(page, 'Download model').click()
    await expect(page.locator('.coach-setup .subtle .between .tag')).toHaveText('Ready', { timeout: 180_000 })
    expect((await live(page)).workers).toBe(1)
    expect(await page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('le-model-')).sort())).toEqual([`le-model-${tiny.id}@${tiny.revision}`, expect.stringMatching(/^le-model-ort-/)])
    await button(page, 'Back to speaking →').click()

    await page.locator('.game').filter({ hasText: 'Colours & Numbers' }).click()
    for (let k = 1; k <= 3; k++) {
      net.busy = true
      await speak(page, '')
      net.busy = false
      if (await button(page, 'Next →').count()) await button(page, 'Next →').click()
      else await button(page, 'Skip card').click()
      await clean(page, `real card ${k}`)
    }
    expect((await live(page)).made).toBe(1) // the same worker for the warm-up and every try
    const kept = await keys(page, ':speak:')

    // Another model (not downloaded): the pipeline goes at once; the card is spoken together.
    await nav(page, 'Setup')
    await solve(page)
    await page.locator('.coach-setup .model').filter({ hasText: 'Base English' }).click()
    expect((await live(page)).workers).toBe(0)
    await button(page, 'Back to speaking →').click()
    await button(page, 'Continue →').click()
    await expect(page.getByText('Card 4 of 5')).toBeVisible()
    await expect(button(page, 'Tap to speak')).toHaveCount(0)
    await expect(button(page, 'I have spoken')).toBeVisible() // the card is spoken together

    // Back to Tiny English, then Remove offline model (the cache gone mid-round): no hang, Speak together, the tries stay.
    await nav(page, 'Setup')
    await solve(page)
    await page.locator('.coach-setup .model').filter({ hasText: 'Tiny English' }).click()
    await button(page, 'Remove offline model').click()
    await expect(page.locator('.coach-setup .subtle .between .tag')).toHaveText('Not downloaded')
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('le-model-')))).toEqual([])
    expect((await live(page)).workers).toBe(0)
    await button(page, 'Back to speaking →').click()
    await button(page, 'Continue →').click()
    await expect(page.getByText('Card 4 of 5')).toBeVisible()
    await expect(button(page, 'Tap to speak')).toHaveCount(0)
    await button(page, 'I have spoken').click()
    await button(page, 'Next →').click()
    await expect(page.getByText('Card 5 of 5')).toBeVisible()
    await clean(page, 'after the model was removed')
    expect(await keys(page, ':speak:')).toEqual(expect.arrayContaining(kept))

    await checkStorage(page)
    await checkNetwork(page, net, 'Mây')
    expect(net.log.some((r) => r.url.includes(`/models/${tiny.id}/`))).toBe(true) // the pack came from this origin
  })
})
