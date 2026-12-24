// p6-coverage-evaluation (carry-over of the p6-local-inference verify): the production build in dist/ — what the
// live site serves, flag On since 1.1.0-rc.1 with consent Off for every player — still works offline end to end, and nothing
// asks for the microphone before a tap. The "offline" project runs the VITE_COACH=1 copy (dist-e2e/); this one
// runs `vite build` as deployed, served by `vite preview` on :4175. Cheap on purpose: one walk.
import { expect, type Page } from '@playwright/test'
import { test } from './helpers.ts'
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

// mt37-release 1.4: a deploy build carries only the packs the owner released (vite.config.ts `mockPacks`, build-offline.mjs);
// release-check fails on a file, path or testId of the others (scripts/check-unreleased-packs.mjs). A device that holds rounds
// of a pack this build lacks (a pack held back after a release) still opens Home, Practice Tests, My results, the round and the
// Parent Hub; the round's main button goes back to My results instead of Try again (4.1), and its records stay as they were.
// E12 (Mock Test 5 offline) runs on the VITE_MOCK_DRAFTS=1 build of the "offline" project (offline.spec.ts).
test('deploy build: no pack that is not released; rounds of a held pack still open and stay on the device', async ({ page }) => {
  const packs = JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')) as { pack: string; n: number; english: string; science: string; oral: string; released: boolean }[]
  const held = packs.filter((p) => !p.released)
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]))
  const manifest = JSON.parse(readFileSync('dist/asset-manifest.json', 'utf8')) as Record<'shell' | 'content', { url: string; sha256: string }[]>
  const urls = [...manifest.shell, ...manifest.content].map((e) => e.url)
  const scripts = walk('dist/assets').filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n')
  for (const p of held) {
    expect(urls.filter((u) => u.startsWith(`/content/mock-tests/v1/${p.pack}/`)), p.pack).toEqual([])
    expect([p.english, p.science, p.oral].filter((id) => scripts.includes(id)), p.pack).toEqual([])
  }
  for (const p of packs.filter((x) => x.released)) expect(scripts.includes(p.english), p.pack).toBe(true)
  for (const e of manifest.content) expect(createHash('sha256').update(readFileSync(join('dist', e.url))).digest('hex'), e.url).toBe(e.sha256)
  // The fixture holds Mock Test 3 rounds (made on a VITE_MOCK_DRAFTS=1 build); once m3 is released they become rounds of the
  // first pack still held (mt37-release verify), so this path stays tested until every pack is out.
  const h = held[0]
  if (!h) return
  const M = `Mock Test ${h.n}`

  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const saved = JSON.parse(readFileSync('e2e/fixtures/mt37-held-pack.json', 'utf8').replaceAll('mock-test-3-', `mock-test-${h.n}-`).replaceAll('Mock Test 3', M).replaceAll('"m3-', `"${h.pack}-`)) as Record<string, string>
  await page.goto('/')
  await page.evaluate((ls) => Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v)), saved)
  await page.reload()
  await page.getByRole('button', { name: 'Mây' }).click()
  await expect(page.getByRole('heading', { name: 'Hello, Mây!' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Today' })).not.toContainText(M)
  await openTests(page)
  await expect(page.locator('[data-pack]')).toHaveCount(packs.length - held.length)
  await expect(page.getByRole('button', { name: new RegExp(M) })).toHaveCount(0)
  await page.getByRole('button', { name: 'My results' }).click()
  await page.locator('.person.round').filter({ hasText: `${M} · Science` }).click()
  await expect(page.locator('.score')).toHaveText('0/30')
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0)
  await page.getByRole('button', { name: 'My results' }).last().click()
  await expect(page.locator('.person.round').filter({ hasText: `${M} · Science` })).toBeVisible()
  await page.getByRole('button', { name: 'For parents' }).click()
  const [, a, b] = (await gate(page).getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)!
  await gate(page).getByRole('textbox').fill(String(Number(a) * Number(b)))
  await gate(page).getByRole('button', { name: 'Open Parent Hub' }).click()
  for (const s of ['Overview', 'Results', 'Review plan', 'Practice progress', 'Device check']) {
    await nav(page).getByRole('button', { name: s }).click()
    await expect(page.locator('main h2').first()).toBeVisible()
  }
  await expect(page.locator('.device-section details')).toHaveCount(packs.length - held.length)
  await expect(page.getByText('Something went wrong.')).toHaveCount(0)
  expect(errors).toEqual([])
  const now = await page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), Object.keys(saved))
  expect(now).toEqual(Object.values(saved)) // never removed or rewritten
})
