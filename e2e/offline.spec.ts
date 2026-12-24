// p5-device-offline: offline use on a production build (vite preview :4173, project "offline", Chromium only, D5).
// The service worker registers here; WebKit's Playwright support for service workers is limited, so iPad is manual (6.2).
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
import { goHome, newPlayer, openDiscovery, openLearn, openQuest, openTests } from './helpers.ts'
import { hasSay, havePack, itsRedPcm, tiny } from './voice.ts'

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const offlineRow = (page: Page) => page.locator('.device-row').filter({ has: page.getByText('Offline', { exact: true }) })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const check = (page: Page) => page.getByRole('dialog', { name: 'Check your work' })
const card = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(title) })
const loaded = (img: ReturnType<Page['locator']>) => expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
/** The app's one audio element (production has no window.__audio): caught on its first play(). */
const audio = (page: Page) => page.evaluate(() => {
  const a = (window as any).__el as HTMLAudioElement | undefined
  return a ? { paused: a.paused, time: a.currentTime, src: a.src } : null
})

test.beforeEach(async ({ page }, info) => {
  if (info.title.startsWith('plain http')) return // no service worker there
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as any).__el = this
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
})

async function openDeviceCheck(page: Page, section = 'Device check') {
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await nav(page).getByRole('button', { name: section }).click()
}

async function startMock1(page: Page, mode?: '40 min') {
  await openTests(page)
  await card(page, 'Mock Test 1').click()
  if (mode) await ready(page).getByRole('button', { name: mode }).click()
  await ready(page).getByRole('button', { name: 'Test my sound' }).click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await expect(page.getByRole('button', { name: 'All tasks' })).toBeVisible()
}

test('U07: Save for offline use → Ready offline; offline, a reload opens the app, the round, its picture and its recording from the saved place', async ({ page, context }) => {
  test.setTimeout(150_000)
  await newPlayer(page)
  await openDeviceCheck(page)
  await expect(offlineRow(page)).toContainText('Not ready offline')
  const build = await page.evaluate(async () => (await (await fetch('/asset-manifest.json')).json()).build)
  await expect(page.locator('.device-row').first()).toContainText(`Build ${build}`)
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(offlineRow(page)).toContainText(/Saving \d+ of \d+/)
  await expect(offlineRow(page)).toContainText('Ready offline', { timeout: 120_000 })
  await expect(page.getByText('Some files could not be saved. Try again later.')).toHaveCount(0)

  // A listening round: play a few seconds, pause (the place is saved), go Home.
  await page.getByRole('button', { name: 'Child home' }).click()
  await startMock1(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audio(page))?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(3)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  const saved = (await audio(page))!.time
  await page.getByRole('button', { name: 'Home', exact: true }).click()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  await openTests(page)
  await expect(card(page, 'Mock Test 1')).toContainText('Continue')
  await card(page, 'Mock Test 1').click()
  const picture = page.locator('img[src*="street"]').first()
  await expect.poll(() => picture.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audio(page))?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(0)
  expect((await audio(page))!.time).toBeGreaterThanOrEqual(saved - 1) // from the saved place, not from 0
  await expect.poll(async () => (await audio(page))!.time, { timeout: 15_000 }).toBeGreaterThan(saved + 1)
  const a = (await audio(page))!
  expect(a.paused).toBe(false)
  expect(a.src).toContain('/content/mock-test-1/task-1.mp3')
})

test('a file whose hash does not match is not saved: Some files could not be saved, and the log says offline-save', async ({ page, context }) => {
  test.setTimeout(150_000)
  await context.route('**/content/mock-test-1/task-2.mp3', (r) => r.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'not the recording' }))
  await openDeviceCheck(page)
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(page.getByText('Some files could not be saved. Try again later.')).toBeVisible({ timeout: 120_000 })
  await expect(offlineRow(page)).toContainText('Not ready offline')
  await expect(offlineRow(page)).toContainText('1 of')
  expect(await page.evaluate(() => caches.open('le-content').then((c) => c.match('/content/mock-test-1/task-2.mp3')))).toBeUndefined()
  const log = await page.evaluate(() => JSON.parse(localStorage.getItem('hk1:v1:log') ?? '[]'))
  expect(log).toContainEqual(expect.objectContaining({ code: 'offline-save', safe: '/content/mock-test-1/task-2.mp3' }))
})

// The page's CSP (connect-src 'self') already refuses other origins; bypass it here to see what the worker itself does.
test.describe(() => {
  test.use({ bypassCSP: true })
  test('the service worker leaves other origins alone and answers the app’s own files', async ({ page, context }) => {
    await context.route('https://other.example/**', (r) => r.fulfill({ status: 200, body: 'hi', headers: { 'access-control-allow-origin': '*' } }))
    const [other] = await Promise.all([page.waitForResponse('https://other.example/x'), page.evaluate(() => fetch('https://other.example/x').then((r) => r.text()))])
    expect(other.fromServiceWorker()).toBe(false)
    const [own] = await Promise.all([page.waitForResponse('**/manifest.webmanifest'), page.evaluate(() => fetch('/manifest.webmanifest').then((r) => r.json()))])
    expect(own.fromServiceWorker()).toBe(true)
    // Not saved for offline use yet: nothing is fetched or stored before a grown-up taps.
    expect(await page.evaluate(() => caches.open('le-content').then((c) => c.keys()).then((k) => k.length))).toBe(0)
  })
})

test('an update never reloads a round in progress: a 40 min test keeps going and can be finished', async ({ page }) => {
  await newPlayer(page)
  await startMock1(page, '40 min')
  await page.evaluate(() => ((window as any).__marker = 1))
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
  await page.waitForTimeout(2000)
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
  await page.getByRole('button', { name: 'Alice', exact: true }).click()
  await page.locator('[data-spot="red-dress-girl"]').click()
  await page.getByRole('button', { name: 'All tasks' }).click()
  await check(page).getByRole('button', { name: 'Finish test' }).click()
  await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.locator('.score')).toBeVisible()
  expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
})

/** "Deploys" build B over the preview's dist-e2e/ (vite preview reads files on each request): only the build id changes. */
function deployB(): { build: string; restore: () => void } {
  const files = ['dist-e2e/sw.js', 'dist-e2e/index.html', 'dist-e2e/asset-manifest.json']
  const before = files.map((f) => readFileSync(f, 'utf8'))
  const a = JSON.parse(before[2]).build as string
  const build = [...a].reverse().join('') === a ? 'b' + a.slice(1) : [...a].reverse().join('')
  files.forEach((f, i) => writeFileSync(f, before[i].replaceAll(a, build)))
  return { build, restore: () => files.forEach((f, i) => writeFileSync(f, before[i])) }
}
const pageBuild = (page: Page) => page.evaluate(() => document.querySelector<HTMLMetaElement>('meta[name="app-build"]')!.content)
const shells = (page: Page) => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith('le-shell-')).sort())

test('update path, one tab: build A → deploy B → reload runs B with B’s worker in control (no waiting worker), online and offline', async ({ page, context }) => {
  test.setTimeout(120_000)
  const a = await pageBuild(page)
  const b = deployB()
  try {
    await page.reload()
    expect(await pageBuild(page)).toBe(b.build) // network first: the new page at once
    // The new worker must not wait for a tab that never closes (an iOS Home Screen app rarely does).
    await expect.poll(() => page.evaluate(async () => { const r = (await navigator.serviceWorker.getRegistration())!; return !r.installing && !r.waiting && !!navigator.serviceWorker.controller }), { timeout: 15_000 }).toBe(true)
    await expect.poll(() => shells(page), { timeout: 15_000 }).toEqual([`le-shell-${b.build}`])
    await newPlayer(page)
    await openDeviceCheck(page)
    await expect(offlineRow(page)).not.toContainText('A new version is ready')
    await expect(offlineRow(page)).toContainText('pictures and recordings to save') // the shell of B is saved; content waits for the tap
    // Offline: the saved shell is B's (its page and its JS), never A's page or a white screen.
    await context.setOffline(true)
    await page.reload()
    expect(await pageBuild(page)).toBe(b.build)
    await expect(page.getByRole('button', { name: 'Mây' })).toBeVisible()
    expect(a).not.toBe(b.build)
  } finally {
    b.restore()
    await context.setOffline(false)
  }
})

test('update path, a round open in one tab: a new tab of build B takes over without reloading the round, which can still be finished', async ({ page, context }) => {
  test.setTimeout(120_000)
  await newPlayer(page)
  await startMock1(page, '40 min')
  await page.evaluate(() => ((window as any).__marker = 1))
  const b = deployB()
  try {
    const other = await context.newPage()
    await other.goto('/')
    expect(await pageBuild(other)).toBe(b.build)
    await expect.poll(() => shells(other), { timeout: 15_000 }).toEqual([`le-shell-${b.build}`])
    await other.close()
    await page.waitForTimeout(1000)
    expect(await page.evaluate(() => (window as any).__marker)).toBe(1) // never reloaded under the child
    await page.getByRole('button', { name: 'Alice', exact: true }).click()
    await page.locator('[data-spot="red-dress-girl"]').click()
    await page.getByRole('button', { name: 'All tasks' }).click()
    await check(page).getByRole('button', { name: 'Finish test' }).click()
    await check(page).getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.locator('.score')).toBeVisible()
    expect(await page.evaluate(() => (window as any).__marker)).toBe(1)
    await page.reload()
    expect(await pageBuild(page)).toBe(b.build)
  } finally {
    b.restore()
  }
})

// p6-local-inference 8.2 (D03, D4, D6): this build has VITE_COACH=1. After "Download model" the Coach works with no network: the
// worker chunk, the runtime and the model come from Cache Storage. A new build saves its own Coach chunk and keeps the model.
test.describe('Speaking Coach offline (real Tiny English)', () => {
  test.skip(!havePack || !hasSay, 'needs the model pack (npm run models) and macOS say for the voice fixture')
  /** The app's own asrClient chunk (the Coach imports it on demand), loaded in the page as the Coach would. */
  const recognise = (page: Page, pcm: number[]) => {
    const m = JSON.parse(readFileSync('dist-e2e/asset-manifest.json', 'utf8')) as { shell: { url: string }[] }
    const url = m.shell.map((e) => e.url).find((u) => /\/assets\/asrClient-[^/]+\.js$/.test(u))!
    return page.evaluate(async ({ url, pcm }) => {
      type Asr = { warm: (id: string) => Promise<string>; epoch: () => number; transcribe: (ctx: object, pcm: Float32Array) => Promise<{ rawText: string; usable: boolean }> }
      const asr = Object.values(await import(url)).find((v): v is Asr => typeof (v as Asr)?.transcribe === 'function')!
      await asr.warm('Xenova/whisper-tiny.en')
      return asr.transcribe({ requestId: 'e2e', profileId: 'e2e', roundId: 'e2e', itemId: 'e2e', stepId: 'e2e', attemptId: 'e2e', epoch: asr.epoch() }, new Float32Array(pcm))
    }, { url, pcm })
  }
  const saved = (page: Page) => page.evaluate(async () => (await caches.keys()).filter((k) => /^le-(model|speaking)-/.test(k)).sort())

  test('Download model → offline → reload → the fixture is recognised; a new build keeps the model and saves its own Coach chunk', async ({ page, context }) => {
    test.setTimeout(300_000)
    const a = await pageBuild(page)
    const pcm = [...itsRedPcm()]
    await newPlayer(page)
    await openDeviceCheck(page, 'Local Speaking Coach')
    await page.getByRole('switch', { name: 'Enable local speaking' }).click()
    await page.locator('.coach-setup .model').filter({ hasText: 'Tiny English' }).click()
    await page.getByRole('button', { name: 'Download model', exact: true }).click()
    await expect(page.locator('.coach-setup .subtle .between .tag')).toHaveText('Ready', { timeout: 180_000 })
    const model = [`le-model-${tiny.id}@${tiny.revision}`, `le-model-ort-${JSON.parse(readFileSync('speaking-models.lock.json', 'utf8')).runtime.version}`]
    expect(await saved(page)).toEqual([...model, `le-speaking-${a}`])

    await context.setOffline(true)
    await page.reload()
    expect((await recognise(page, pcm)).rawText.toLowerCase()).toContain('red')
    await context.setOffline(false)

    const b = deployB()
    try {
      await page.reload()
      expect(await pageBuild(page)).toBe(b.build)
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update())
      // B's worker saved B's Coach chunk before it took over and dropped A's; the model and the runtime stay.
      await expect.poll(() => saved(page), { timeout: 30_000 }).toEqual([...model, `le-speaking-${b.build}`])
      await context.setOffline(true)
      await page.reload()
      expect(await pageBuild(page)).toBe(b.build)
      const e = await recognise(page, pcm)
      expect(e).toMatchObject({ usable: true })
      expect(e.rawText.toLowerCase()).toContain('red')
    } finally {
      b.restore()
      await context.setOffline(false)
    }
  })
})

// p6-coverage-evaluation carry-over: a dedicated worker takes its CSP from its script's response. A Coach chunk served from
// Cache Storage carries the same header nginx sends with the network copy (deploy/nginx.conf, the one source), and it applies.
test('a saved Coach worker chunk carries the worker CSP of deploy/nginx.conf, and the worker runs under it', async ({ page }) => {
  const csp = /location \/assets\/speaking\/ \{[^}]*add_header Content-Security-Policy "([^"]+)"/.exec(readFileSync('deploy/nginx.conf', 'utf8'))![1]
  const got = await page.evaluate(async () => {
    const url = '/assets/speaking/e2e-csp.js'
    const cache = await caches.open('le-speaking-e2e')
    await cache.put(url, new Response("let r; try { eval('1'); r = 'eval ran' } catch { r = 'eval blocked' } postMessage(r)", { headers: { 'content-type': 'text/javascript' } }))
    try {
      const header = (await fetch(url)).headers.get('content-security-policy')
      const ran = await new Promise<string>((resolve) => {
        const w = new Worker(url)
        w.onmessage = (e) => (resolve(e.data), w.terminate())
        w.onerror = () => resolve('worker failed')
      })
      return { header, ran }
    } finally {
      await caches.delete('le-speaking-e2e')
    }
  })
  expect(got).toEqual({ header: csp, ran: 'eval blocked' })
})

test('a saved recording answers byte ranges the way Safari needs: 206, Content-Range, Content-Length; 416 past the end', async ({ page }) => {
  const url = '/content/sound-check.mp3'
  const size = await page.evaluate(async (url) => {
    const buf = await (await fetch(url, { cache: 'no-store' })).arrayBuffer()
    await (await caches.open('le-content')).put(url, new Response(buf, { headers: { 'content-type': 'audio/mpeg', 'x-sha256': 'x' } }))
    return buf.byteLength
  }, url)
  const ask = (range: string) =>
    page.evaluate(
      async ([url, range]) => {
        const r = await fetch(url, { headers: { range } })
        return { status: r.status, range: r.headers.get('content-range'), length: r.headers.get('content-length'), type: r.headers.get('content-type'), body: (await r.arrayBuffer()).byteLength }
      },
      [url, range],
    )
  expect(await ask('bytes=0-1')).toEqual({ status: 206, range: `bytes 0-1/${size}`, length: '2', type: 'audio/mpeg', body: 2 })
  expect(await ask('bytes=0-')).toEqual({ status: 206, range: `bytes 0-${size - 1}/${size}`, length: String(size), type: 'audio/mpeg', body: size })
  expect(await ask('bytes=100-')).toMatchObject({ status: 206, range: `bytes 100-${size - 1}/${size}`, body: size - 100 })
  expect(await ask('bytes=-10')).toMatchObject({ status: 206, range: `bytes ${size - 10}-${size - 1}/${size}`, body: 10 })
  expect(await ask(`bytes=10-${size + 50}`)).toMatchObject({ status: 206, range: `bytes 10-${size - 1}/${size}`, body: size - 10 })
  expect(await ask(`bytes=${size}-`)).toMatchObject({ status: 416, range: `bytes */${size}` })
  const whole = await page.evaluate(async (url) => (await fetch(url)).status, url)
  expect(whole).toBe(200)
})

test('plain http (no service worker, no Cache Storage, no crypto.subtle): the app and Device check work quietly, no console errors', async ({ page }) => {
  await page.addInitScript(() => {
    // What a browser hides outside a secure context.
    for (const [o, k] of [[Navigator.prototype, 'serviceWorker'], [Navigator.prototype, 'storage'], [Navigator.prototype, 'clipboard'], [Window.prototype, 'caches'], [window, 'caches'], [Crypto.prototype, 'subtle']] as const)
      delete (o as any)[k]
  })
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  expect(await page.evaluate(() => [typeof caches, 'serviceWorker' in navigator, !!crypto.subtle])).toEqual(['undefined', false, false])
  await newPlayer(page)
  await openDeviceCheck(page)
  await expect(offlineRow(page)).toContainText('This browser can’t work offline.')
  await expect(page.getByRole('button', { name: 'Save for offline use' })).toBeDisabled()
  await expect(page.locator('.device-row').filter({ hasText: 'Space' })).toContainText('The browser doesn’t say how much space is left.')
  await page.getByRole('button', { name: 'Keep data on this device' }).click()
  await expect(page.getByText('The browser may still clear data. Keep a backup file.')).toBeVisible()
  await page.getByRole('button', { name: 'Child home' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  expect(errors).toEqual([])
})

// p5-release-gate D1/D5: the build's Content-Security-Policy lets every main screen run, and blocks a script from elsewhere.
test('CSP: the main screens raise no policy violation; a script from another origin is blocked and reported', async ({ page }) => {
  test.setTimeout(120_000) // walks every screen
  await page.addInitScript(() => {
    ;(window as any).__csp = []
    document.addEventListener('securitypolicyviolation', (e) => (window as any).__csp.push(`${e.effectiveDirective} ${e.blockedURI}`))
  })
  const policyLogs: string[] = []
  page.on('console', (m) => /Content.Security.Policy/i.test(m.text()) && policyLogs.push(m.text()))
  await page.reload()
  const violations = () => page.evaluate(() => (window as any).__csp as string[])
  expect(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')).toContain("script-src 'self'")

  await newPlayer(page)
  await expect(page.locator('svg').first()).toBeVisible() // the inline SVG art is drawn
  await startMock1(page)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audio(page))?.time ?? 0, { timeout: 15_000 }).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect.poll(() => page.locator('img[src*="street"]').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Home', exact: true }).click()
  await openDeviceCheck(page)
  await nav(page).getByRole('button', { name: 'Backup' }).click()
  await expect(page.getByRole('button', { name: 'Export all family data' })).toBeVisible()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export all family data' }).click()])
  expect(download.suggestedFilename()).toMatch(/^little-explorer-family-/)
  await page.locator('input[type="file"]').setInputFiles((await download.path())!) // restore preview, then Cancel
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await nav(page).getByRole('button', { name: 'Device check' }).click()
  await expect(page.getByRole('heading', { name: 'Is this device ready?' })).toBeVisible()
  await page.getByRole('button', { name: 'Play a test sound' }).click()
  await expect.poll(async () => (await audio(page))?.src ?? '').toContain('sound-check')
  await nav(page).getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Extra large', exact: true }).click()
  await page.getByRole('button', { name: 'Reduce motion', exact: true }).click()
  await page.getByRole('button', { name: 'Child home' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  expect(await violations()).toEqual([])

  // p5-release-gate verify: every other screen and game type under the policy (verify found none blocked).
  await openDiscovery(page)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  for (const game of ['Listen and Colour', 'Spell the Word', 'Label the Plant']) {
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await page.getByRole('button', { name: new RegExp(game) }).click()
    await expect.poll(() => page.locator('main img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  }
  await openLearn(page)
  await page.getByRole('tab', { name: 'Speaking' }).click()
  await page.locator('.practice-lesson').filter({ has: page.getByText('Animals', { exact: true }) }).click()
  await page.locator('.round').filter({ hasText: 'Cards 1–6' }).click()
  await page.getByRole('button', { name: 'Listen to the question' }).click() // device read-aloud
  await openTests(page)
  await card(page, 'Mock Test 2').click()
  await ready(page).getByRole('button', { name: 'Test my sound' }).click()
  await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect.poll(async () => (await audio(page))?.src ?? '').toContain('track-07') // Mock 2 Task 1 = Track 07
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'All tasks' }).click()
  await expect(check(page)).toBeVisible() // Check your work
  await page.keyboard.press('Escape')
  await openQuest(page)
  await page.getByRole('button', { name: 'Start quest' }).click()
  await expect(page.locator('.node')).toHaveCount(7)
  for (let k = 0; k < 7; k++) {
    await page.locator('.node').nth(k).click()
    await expect(page.locator('main .kicker').first()).toContainText('Garden Quest 1 · ')
    await goHome(page)
    await openQuest(page)
  }
  await page.getByRole('button', { name: /^My review list/ }).click()
  await expect(page.getByRole('heading', { name: 'My review list' })).toBeVisible()
  await goHome(page)
  await page.getByRole('button', { name: 'See my garden', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'My garden' })).toBeVisible()
  await goHome(page)
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, x, y] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(x) * Number(y)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  for (const section of ['Overview', 'Results', 'Practice progress', 'Quest report', 'Review plan', 'About']) {
    await nav(page).getByRole('button', { name: section }).click()
    await expect(page.locator('main h2').first()).toBeVisible()
  }
  await page.getByRole('button', { name: 'Child home' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  expect(await violations()).toEqual([])
  expect(policyLogs).toEqual([])

  await routeExternal(page)
  await page.evaluate(() => {
    const s = document.createElement('script')
    s.src = 'https://example.com/x.js'
    document.head.append(s)
  })
  await expect.poll(violations).toContainEqual(expect.stringMatching(/^script-src(-elem)? https:\/\/example\.com\/x\.js/))
  expect(await page.evaluate(() => (window as any).__ran)).toBeUndefined()
})
/** If the policy ever let the script through, it would run and set window.__ran (never fetched from the internet). */
const routeExternal = (page: Page) => page.context().route('https://example.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: 'window.__ran = 1' }))

// mt37-packs-4-7 4.1 (E12): every Mock Test 3–7 file is in the manifest's content group with its hash; after "Save for offline
// use", Mock Test 5 English opens offline with every picture and both tracks play to their end. Runs on this project's
// VITE_MOCK_DRAFTS=1 build (dist-e2e): the deploy build carries no unreleased pack (mt37-release 1.4, offline-prod.spec.ts).
// Its round is a saved draft opened from Today (the same Stage, files and service worker).
test('E12: Mock Test 5 English offline after Save for offline use: every picture loads, both tracks play to the end', async ({ page, context }) => {
  test.setTimeout(150_000)
  const manifest = JSON.parse(readFileSync('dist-e2e/asset-manifest.json', 'utf8')) as Record<'shell' | 'content', { url: string; sha256: string }[]>
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
  const files = walk('dist-e2e/content/mock-tests/v1')
  expect(files.length).toBeGreaterThan(0)
  const content = new Map(manifest.content.map((e) => [e.url, e.sha256]))
  for (const f of files) expect(content.get(f.slice('dist-e2e'.length)), f).toBe(createHash('sha256').update(readFileSync(f)).digest('hex'))
  expect(manifest.shell.some((e) => e.url.startsWith('/content/'))).toBe(false) // never pre-cached with the app
  const m5 = readFileSync('src/content/mock-tests/mock-test-5-english.json', 'utf8')
  const used = [...new Set(m5.match(/\/content\/[^"]+\.(svg|png|jpg|webp|mp3)/g))]
  expect(used.filter((u) => u.endsWith('.mp3')).sort()).toEqual(['/content/mock-tests/v1/m5/listen-1.mp3', '/content/mock-tests/v1/m5/listen-2.mp3', '/content/sound-check.mp3'])

  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as any).__el = this
      return play.call(this)
    }
  })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await newPlayer(page)
  await page.evaluate((first) => {
    const pid = JSON.parse(localStorage.getItem('hk1:v1:profiles')!).data[0].profileId
    const now = Date.now()
    const data = { mode: 'untimed', attemptId: 'e12-m5-en', profileId: pid, testId: 'mock-test-5-english', contentVersion: 'm5-en-v1', status: 'in-progress', startedAt: now, updatedAt: now, stageId: first, question: 0, answers: {} }
    localStorage.setItem(`hk1:v1:${pid}:draft:mock-test-5-english`, JSON.stringify({ v: 1, rev: 1, data }))
  }, JSON.parse(m5).groups[0].id)
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await nav(page).getByRole('button', { name: 'Device check' }).click()
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(offlineRow(page)).toContainText('Ready offline', { timeout: 120_000 })

  await context.setOffline(true)
  try {
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await expect(page.getByRole('region', { name: 'Today' })).toContainText('Mock Test 5 · English')
    // Every picture and track of the part comes from this device.
    const got = await page.evaluate(async (urls) => Promise.all(urls.map(async (u) => [u, (await fetch(u)).ok, (await (await fetch(u)).blob()).size] as const)), used)
    for (const [u, ok, size] of got) expect([u, ok, size > 0]).toEqual([u, true, true])
    await page.getByRole('region', { name: 'Today' }).getByRole('button', { name: /^Continue/ }).first().click()
    const toEnd = async (track: string) => {
      await page.getByRole('button', { name: 'Play', exact: true }).click()
      await expect.poll(() => page.evaluate(() => (window as any).__el?.currentTime ?? 0), { timeout: 15_000 }).toBeGreaterThan(0.5)
      expect(await page.evaluate(() => (window as any).__el.src)).toContain(track)
      await page.evaluate(() => ((window as any).__el.currentTime = (window as any).__el.duration - 1.5)) // shortened: the last 1.5 s
      await expect.poll(() => page.evaluate(() => (window as any).__el.ended), { timeout: 15_000 }).toBe(true)
    }
    await expect(page.getByRole('heading', { name: 'Listen and draw lines. There is one example.' })).toBeVisible()
    await loaded(page.locator('main img[src*="/m5/scene-1"]').first())
    await toEnd('/content/mock-tests/v1/m5/listen-1.mp3')
    for (let k = 0; k < 10 && !(await page.getByRole('heading', { name: 'Listen and colour. There is one example.' }).isVisible()); k++)
      await page.getByRole('button', { name: /^(Next|Next task)$/ }).click()
    await loaded(page.locator('main img[src*="/m5/scene-2"]').first())
    await toEnd('/content/mock-tests/v1/m5/listen-2.mp3')
  } finally {
    await context.setOffline(false)
  }
})
