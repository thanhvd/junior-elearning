// p6-local-inference 8.1 (D1, D7; A07): Parent Hub · Local Speaking Coach on the dev server with ?coach=1, Chromium and WebKit.
// Off by default with Download disabled; on → Download (the real pack from public/models, served here by page.route so a file can
// be held back) → the meter moves → Ready (after the real warm-up); Cancel → Not downloaded, the next Download fetches only what
// is missing; Remove → Not downloaded with localStorage unchanged but `…:coach`. 390 / 320 px: nothing overflows, buttons ≥ 48 px,
// Tab shows the focus ring. Skips when the model pack is missing (run npm run models).
import { existsSync, readFileSync } from 'node:fs'
import { expect, test, type Page, type Route } from '@playwright/test'
import lock from '../speaking-models.lock.json' with { type: 'json' }
import { newPlayer } from './helpers.ts'
import { havePack, tiny } from './voice.ts'

const DECODER = `/models/${tiny.id}/${tiny.revision}/onnx/decoder_model_merged_quantized.onnx`
const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const block = (page: Page) => page.locator('.coach-setup .subtle')
const tag = (page: Page) => block(page).locator('.between .tag')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const local = (page: Page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])))

async function openCoach(page: Page) {
  await page.goto('/?coach=1')
  await newPlayer(page)
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await page.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Local Speaking Coach' }).click()
  await expect(page.getByRole('heading', { name: 'Local Speaking Coach' })).toBeVisible()
}

/** Serves /models/ from public/models; `hold` keeps one file back until released (or the request is aborted). */
function serveModels(page: Page) {
  const asked: string[] = []
  let release: (() => void) | null = null
  let holding: Promise<void> | null = null
  const state = {
    asked,
    hold() {
      holding = new Promise((r) => (release = r))
    },
    release: () => release?.(),
  }
  void page.route('**/models/**', async (route: Route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    asked.push(path)
    if (path === DECODER && holding) await holding
    const file = 'public' + path
    if (!existsSync(file)) return route.fulfill({ status: 404 })
    const type = path.endsWith('.wasm') ? 'application/wasm' : path.endsWith('.mjs') ? 'text/javascript' : path.endsWith('.json') ? 'application/json' : 'application/octet-stream'
    await route.fulfill({ status: 200, body: readFileSync(file), headers: { 'content-type': type } }).catch(() => {}) // aborted by Cancel
  })
  return state
}

test('the Coach is Off for a new player; Download is disabled until the switch is on; nothing under /models/ is fetched', async ({ page }) => {
  const models: string[] = []
  page.on('request', (r) => r.url().includes('/models/') && models.push(r.url()))
  await openCoach(page)
  const sw = page.getByRole('switch', { name: 'Enable local speaking' })
  await expect(sw).toHaveAttribute('aria-checked', 'false')
  await expect(button(page, 'Download model')).toBeDisabled()
  await expect(tag(page)).toHaveText('Not downloaded')
  for (const t of ['For parents', 'Base English', 'Tiny English', 'Candidate for everyday practice.', 'Candidate for lower-memory devices.', 'Offline model', 'Microphone check', 'The browser will ask for permission.', 'Save recordings', 'Off. Recordings will be temporary in-memory audio.', 'Pronunciation assessment', 'Requires a validated acoustic model.', 'Planned research'])
    await expect(page.locator('.coach-setup').getByText(t, { exact: true })).toBeVisible()
  await expect(page.getByText('Your voice is processed on this device. Recordings are not saved. No paid API is required.')).toBeVisible()
  await expect(page.locator('.coach-setup .model').filter({ hasText: 'Tiny English' })).toContainText('Download size: 67 MB')
  await expect(page.locator('.coach-setup .model').filter({ hasText: 'Base English' })).toContainText('Download size: 101 MB')
  await expect(page.locator('.coach-setup .model.active')).toContainText('Selected')
  expect(models).toEqual([])
  expect(Object.keys(await local(page)).filter((k) => k.endsWith(':coach'))).toEqual([])
})

test('download → meter → Ready; Cancel → Not downloaded and the next try fetches only what is missing; Remove → Not downloaded, localStorage kept', async ({ page }) => {
  test.skip(!havePack, 'no model pack in public/models (run npm run models)')
  test.setTimeout(180_000)
  const served = serveModels(page)
  await openCoach(page)
  await page.getByRole('switch', { name: 'Enable local speaking' }).click()
  await expect(page.getByRole('switch', { name: 'Enable local speaking' })).toHaveAttribute('aria-checked', 'true')
  await expect(button(page, 'Download model')).toBeEnabled()

  // First try: held at the decoder, then cancelled.
  served.hold()
  await button(page, 'Download model').click()
  await expect(tag(page)).toHaveText('Downloading…')
  const meter = block(page).getByRole('progressbar', { name: 'Download progress' })
  await expect.poll(async () => Number(await meter.getAttribute('aria-valuenow')), { timeout: 30_000 }).toBeGreaterThan(5)
  await expect(block(page).getByRole('status')).toHaveText(/^Downloading speaking model… \d+%$/)
  const partway = Number(await meter.getAttribute('aria-valuenow'))
  await button(page, 'Cancel').click()
  await expect(tag(page)).toHaveText('Not downloaded')
  await expect(button(page, 'Cancel')).toHaveCount(0)
  served.release()

  // Second try: only the files not yet saved, starting where it stopped.
  const before = served.asked.length
  await button(page, 'Download model').click()
  await expect.poll(async () => Number((await meter.getAttribute('aria-valuenow', { timeout: 1000 }).catch(() => null)) ?? 100)).toBeGreaterThanOrEqual(partway)
  await expect(tag(page)).toHaveText('Ready', { timeout: 150_000 })
  // What the second Download fetched (the warm-up's own reads come after the runtime's LICENSE, the last file of the pack).
  const after = served.asked.slice(before)
  const fetched = after.slice(0, after.indexOf(`/models/ort/${lock.runtime.version}/LICENSE`) + 1)
  const base = `/models/${tiny.id}/${tiny.revision}`
  expect(fetched).toEqual([DECODER, `${base}/README.md`, `${base}/LICENSE`, `${base}/LICENSE-whisper`, ...['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm', 'LICENSE'].map((f) => `/models/ort/${lock.runtime.version}/${f}`)])
  await expect(button(page, 'Download model')).toBeDisabled()
  expect(await page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('le-model-')).sort())).toEqual([`le-model-${tiny.id}@${tiny.revision}`, `le-model-ort-${lock.runtime.version}`])

  // Remove: only the pack goes; every localStorage key stays as it was.
  const kept = await local(page)
  expect(Object.keys(kept).filter((k) => k.endsWith(':coach'))).toHaveLength(1)
  await button(page, 'Remove offline model').click()
  await expect(tag(page)).toHaveText('Not downloaded')
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('le-model-')))).toEqual([])
  expect(await local(page)).toEqual(kept)
})

test('turning the switch off saves Off and disables Download; another model shows its own pack state', async ({ page }) => {
  await openCoach(page)
  const sw = page.getByRole('switch', { name: 'Enable local speaking' })
  await sw.click()
  const key = Object.keys(await local(page)).find((k) => k.endsWith(':coach'))!
  expect(JSON.parse((await local(page))[key]!).data).toMatchObject({ enabled: true, modelId: tiny.id, saveText: false })
  await page.locator('.coach-setup .model').filter({ hasText: 'Base English' }).click()
  await expect(page.locator('.coach-setup .model.active')).toContainText('Base English')
  await expect(page.locator('.coach-setup .subtle')).toContainText('Download size: 101 MB.')
  await sw.click()
  await expect(sw).toHaveAttribute('aria-checked', 'false')
  await expect(button(page, 'Download model')).toBeDisabled()
  expect(JSON.parse((await local(page))[key]!).data).toMatchObject({ enabled: false, modelId: 'Xenova/whisper-base.en', consentAt: null })
})

test('Check microphone: allowed → "Microphone works." after about 2 s, the track stopped; refused → the grown-up message', async ({ page, browserName }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __stopped: number; __deny: boolean; __tracks: MediaStreamTrack[] }
    w.__stopped = 0
    w.__tracks = []
    // On the prototype: on the app page WebKit hands out a fresh navigator.mediaDevices, which loses an own property.
    MediaDevices.prototype.getUserMedia = async () => {
      if (w.__deny) throw new DOMException('denied', 'NotAllowedError')
      const ctx = new AudioContext()
      const osc = ctx.createOscillator()
      const dest = ctx.createMediaStreamDestination()
      osc.connect(dest)
      osc.start()
      const stream = dest.stream
      // Held here: WebKit may drop an unreferenced track's wrapper, and the wrapped stop() with it.
      w.__tracks.push(...stream.getTracks())
      for (const t of stream.getTracks()) {
        const stop = t.stop.bind(t)
        t.stop = () => (w.__stopped++, stop())
      }
      return stream
    }
  })
  test.skip(browserName === 'webkit' && !(await page.evaluate(() => typeof MediaRecorder !== 'undefined')), 'no MediaRecorder')
  await openCoach(page)
  await button(page, 'Check microphone').click()
  await expect(page.locator('.statusline')).toHaveText('Listening…')
  await expect(page.locator('.statusline')).toHaveText('Microphone works.', { timeout: 6000 })
  expect(await page.evaluate(() => (window as unknown as { __stopped: number }).__stopped)).toBeGreaterThan(0)
  expect(await page.evaluate(() => (window as unknown as { __tracks: MediaStreamTrack[] }).__tracks.map((t) => t.readyState))).toEqual(['ended'])
  await page.evaluate(() => ((window as unknown as { __deny: boolean }).__deny = true))
  await button(page, 'Check microphone').click()
  await expect(page.locator('.statusline')).toHaveText('Microphone is off. Ask a grown-up to allow the microphone.')
})

for (const width of [390, 320]) {
  test(`${width} px: nothing overflows, every button is at least 48 px, Tab shows the focus ring`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await openCoach(page)
    const box = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, win: innerWidth }))
    expect(box.doc).toBeLessThanOrEqual(box.win)
    const small = await page.locator('.coach-setup button').evaluateAll((list) => list.filter((b) => b.getBoundingClientRect().height < 35 || (b.getBoundingClientRect().height < 48 && !b.classList.contains('switch'))).map((b) => b.textContent))
    expect(small).toEqual([])
    // The switch looks 35 px high, as in the design; its touch area is 49 px (::after).
    const hit = await page.getByRole('switch', { name: 'Enable local speaking' }).evaluate((b) => {
      const r = b.getBoundingClientRect()
      return [document.elementFromPoint(r.x + r.width / 2, r.top - 6) === b, document.elementFromPoint(r.x + r.width / 2, r.bottom + 6) === b]
    })
    expect(hit).toEqual([true, true])
    const over = await page.locator('.coach-setup *').evaluateAll((list) => list.filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => e.className || e.tagName))
    expect(over).toEqual([])
    await page.getByRole('switch', { name: 'Enable local speaking' }).focus()
    await page.keyboard.press('Tab')
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement!); return [s.outlineStyle, s.outlineWidth, s.outlineColor] })
    expect(ring).toEqual(['solid', '3px', 'rgb(52, 115, 209)'])
  })
}
