// p6-coverage-evaluation (carry-over of the p6-local-inference verify): the production build in dist/ — what the
// live site serves, flag On since 1.1.0-rc.1 with consent Off for every player — still works offline end to end, and nothing
// asks for the microphone before a tap. The "offline" project runs the VITE_COACH=1 copy (dist-e2e/); this one
// runs `vite build` as deployed, served by `vite preview` on :4175. Cheap on purpose: one walk.
import { expect, test, type Page } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { newPlayer, openLearn, openTests } from './helpers.ts'

const policy = JSON.parse(readFileSync('src/speaking/policy.json', 'utf8'))

const gate = (page: Page) => page.getByRole('dialog', { name: 'A quick grown-up check' })
const nav = (page: Page) => page.getByRole('navigation', { name: 'Parent Hub' })
const offlineRow = (page: Page) => page.locator('.device-row').filter({ has: page.getByText('Offline', { exact: true }) })
const ready = (page: Page) => page.getByRole('dialog', { name: 'Get ready' })
const loaded = (img: ReturnType<Page['locator']>) => expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0)

test('deploy build: Save for offline use → offline reload → a practice card with its picture and a test with its recording', async ({ page, context }) => {
  test.setTimeout(150_000)
  await page.addInitScript(() => {
    const w = window as unknown as { __mic: number }
    w.__mic = 0
    const gum = MediaDevices.prototype.getUserMedia
    MediaDevices.prototype.getUserMedia = function (c) {
      w.__mic++
      return gum.call(this, c)
    }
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
  // No pack released yet: Home says what PHASE-5 says (mt37-packs-4-7 decision 3); then it counts the released packs.
  const shown = (JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')) as { released: boolean }[]).filter((p) => p.released).length
  if (!shown) await expect(page.getByRole('button', { name: /Practice Tests/ })).toContainText('Two English tests and one Science test')
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  await expect(nav(page).getByRole('button', { name: 'Local Speaking Coach' })).toHaveCount(policy.enabled ? 1 : 0) // the flag of this build
  // Consent is Off for a new player (verify V1): Practice progress is the PHASE-3 screen, no AI line.
  await nav(page).getByRole('button', { name: 'Practice progress' }).click()
  await expect(page.getByText('Seen · 0/320')).toBeVisible()
  await expect(page.getByText(/Answer checked by AI/)).toHaveCount(0)
  await nav(page).getByRole('button', { name: 'Device check' }).click()
  await expect(page.locator('.device-section details')).toHaveCount(shown) // a draft pack's recordings never show here
  if (!shown) await expect(page.getByText('Play the start, middle and end of all four recordings below.')).toBeVisible()
  await page.getByRole('button', { name: 'Save for offline use' }).click()
  await expect(offlineRow(page)).toContainText('Ready offline', { timeout: 120_000 })

  await context.setOffline(true)
  try {
    await page.reload()
    await page.getByRole('button', { name: 'Mây' }).click()
    await openLearn(page)
    await page.getByRole('tab', { name: 'Speaking' }).click()
    await page.locator('.practice-lesson').filter({ has: page.getByText('Animals', { exact: true }) }).click()
    await page.locator('.round').filter({ hasText: 'Cards 1–6' }).click()
    await loaded(page.locator('main img[src*="/content/practice/"]').first())
    await expect(page.getByRole('button', { name: /^Speak with/ })).toHaveCount(0) // consent Off: no AI way in on a child screen

    await openTests(page)
    // Only packs the owner released show in the deploy build; a draft pack never does (mt37-pack3 verify).
    const released = (JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')) as { pack: string; released: boolean }[]).filter((p) => p.released)
    await expect(page.getByRole('heading', { name: 'New mock tests' })).toHaveCount(released.length ? 1 : 0)
    await expect(page.locator('[data-pack]')).toHaveCount(released.length)
    await page.getByRole('button', { name: /Mock Test 1/ }).click()
    await ready(page).getByRole('button', { name: 'Test my sound' }).click()
    await ready(page).getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
    await loaded(page.locator('img[src*="street"]').first())
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect.poll(() => page.evaluate(() => (window as any).__el?.currentTime ?? 0), { timeout: 15_000 }).toBeGreaterThan(0.5)
    expect(await page.evaluate(() => (window as any).__el.src)).toContain('/content/mock-test-1/task-1.mp3')
    expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0) // A01: Hub, Learn · Speaking, a test: no microphone
  } finally {
    await context.setOffline(false)
  }
})

// mt37-packs-4-7 4.1 (E12): every Mock Test 3–7 file is in the manifest's content group with its hash; after "Save for offline
// use", Mock Test 5 English opens offline with every picture and both tracks play to their end. The deploy build hides a draft
// pack, so its round is a saved draft opened from Today (the same Stage, files and service worker).
test('E12: Mock Test 5 English offline after Save for offline use: every picture loads, both tracks play to the end', async ({ page, context }) => {
  test.setTimeout(150_000)
  const manifest = JSON.parse(readFileSync('dist/asset-manifest.json', 'utf8')) as Record<'shell' | 'content', { url: string; sha256: string }[]>
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
  const files = walk('dist/content/mock-tests/v1')
  expect(files.length).toBeGreaterThan(0)
  const content = new Map(manifest.content.map((e) => [e.url, e.sha256]))
  for (const f of files) expect(content.get(f.slice('dist'.length)), f).toBe(createHash('sha256').update(readFileSync(f)).digest('hex'))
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
