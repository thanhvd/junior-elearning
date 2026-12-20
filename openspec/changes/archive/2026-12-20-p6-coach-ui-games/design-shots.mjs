// Regenerates design-shots/ from docs/PHASE-6.html (local only). Run from the repo root: node openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-shots.mjs
import { chromium } from '@playwright/test'
import { existsSync, mkdirSync } from 'node:fs'
const ROOT = process.cwd()
if (!existsSync(ROOT + '/docs/PHASE-6.html')) { console.log('docs/PHASE-6.html not found, skipped'); process.exit(0) }
const OUT = ROOT + '/openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-shots/'
const URL = 'file://' + ROOT + '/docs/PHASE-6.html'
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
const log = []
async function fresh(w = 1280, h = 900, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...extra })
  const page = await ctx.newPage()
  await page.goto(URL)
  await page.waitForTimeout(200)
  return page
}
let n = 0
async function shot(page, name, full = true) {
  n++
  const file = String(n).padStart(2, '0') + '-' + name + '.png'
  await page.screenshot({ path: OUT + file, fullPage: full, animations: 'disabled' })
  const txt = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 600)
  log.push(file + ' :: ' + txt)
}
const btn = (page, name) => page.getByRole('button', { name, exact: true })
const nav = async (page, label) => { await page.locator('#nav button', { hasText: label }).click(); await page.waitForTimeout(100) }
const card = async (page, id) => { await page.locator('aside .option', { hasText: id }).click(); await page.waitForTimeout(100) }
const scen = async (page, label) => { await page.locator('aside .option', { hasText: label }).click(); await page.waitForTimeout(50) }

// --- Desktop
let page = await fresh()
await shot(page, 'play-ready-ai-P6-01')
await nav(page, 'Speaking'); await shot(page, 'home')
await nav(page, 'Setup'); await shot(page, 'setup-enabled-base-ready')
await btn(page, 'Check microphone').click(); await shot(page, 'setup-check-microphone-msg')
await nav(page, 'For parents'); await shot(page, 'parent-report-empty')
await nav(page, 'Play')
// For each card: ready, recording, checking, each feedback
const cards = ['P6-01', 'P2C-01', 'P5M-02', 'PC1-04', 'PC3-04']
const scenarios = [['good', 'Correct answer'], ['partial', 'Incomplete answer'], ['wrong', 'Clear mismatch'], ['unclear', 'Unclear speech'], ['silent', 'Microphone issue']]
for (const id of cards) {
  await card(page, id)
  await shot(page, `play-ready-${id}`)
  for (const [s, label] of scenarios) {
    await scen(page, label)
    await page.getByRole('button', { name: /Tap to speak/ }).click()
    if (id === 'P6-01' && s === 'good') await shot(page, `play-recording-${id}`)
    await page.getByRole('button', { name: /Done speaking/ }).click()
    if (id === 'P6-01' && s === 'good') await shot(page, `play-checking-${id}`)
    await page.waitForTimeout(900)
    await shot(page, `play-feedback-${id}-${s}`)
    if (id === 'P6-01' && s === 'partial') {
      await btn(page, 'Show an example').click(); await shot(page, `play-feedback-${id}-partial-example-shown`)
      await btn(page, '🔊 Listen to the example').click(); await shot(page, `play-feedback-${id}-listen-example-msg`)
      await btn(page, 'Hide example').click()
      await btn(page, '🔊 Hear myself').click(); await shot(page, `play-feedback-${id}-hear-myself-msg`)
    }
    if (id === 'P6-01' && s === 'good') { await btn(page, 'Show an example').click(); await shot(page, `play-feedback-${id}-verified-example-shown`); await btn(page, 'Hide example').click() }
    await btn(page, 'Try again').click()
  }
}
// Manual (speak together) states
await card(page, 'P2C-01')
await btn(page, 'Speak together').click(); await shot(page, 'play-ready-speak-together')
await btn(page, 'I have spoken').click(); await shot(page, 'play-feedback-speak-together-parent-required')
await btn(page, 'Try again').click(); await btn(page, 'Use AI coach').click()
// Listen to the question msg
await btn(page, '🔊 Listen to the question').click(); await shot(page, 'play-ready-listen-question-msg')
// Uncertain -> Speak together button path
await scen(page, 'Unclear speech'); await page.getByRole('button', { name: /Tap to speak/ }).click(); await page.getByRole('button', { name: /Done speaking/ }).click(); await page.waitForTimeout(900)
await btn(page, 'Speak together').click(); await shot(page, 'play-ready-speak-together-from-uncertain')
await btn(page, 'Use AI coach').click()
// Disabled options during checking + skip disabled during recording
await scen(page, 'Correct answer'); await page.getByRole('button', { name: /Tap to speak/ }).click(); await shot(page, 'play-recording-skip-disabled', false)
await page.getByRole('button', { name: /Done speaking/ }).click(); await shot(page, 'play-checking-options-disabled', false)
await page.waitForTimeout(900)
// Run a full round to summary: card index currently P2C-01 (i=1). Go to first card and do 5 cards
await card(page, 'P6-01')
const outcomes = ['Correct answer', 'Correct answer', 'Incomplete answer', 'Unclear speech']
for (const o of outcomes) {
  await scen(page, o); await page.getByRole('button', { name: /Tap to speak/ }).click(); await page.getByRole('button', { name: /Done speaking/ }).click(); await page.waitForTimeout(900)
  await page.getByRole('button', { name: 'Next →' }).click()
}
await shot(page, 'play-card5-before-skip')
await btn(page, 'Skip card').click(); await page.waitForTimeout(100)
await shot(page, 'summary-round-finished')
await btn(page, 'Review my cards').click(); await shot(page, 'parent-report-with-rows')
await page.getByRole('button', { name: 'With help' }).first().click(); await shot(page, 'parent-report-parent-marked')
// Save & exit from feedback
await nav(page, 'Play'); await scen(page, 'Correct answer'); await page.getByRole('button', { name: /Tap to speak/ }).click(); await page.getByRole('button', { name: /Done speaking/ }).click(); await page.waitForTimeout(900)
await btn(page, 'Save & exit').click(); await shot(page, 'home-after-save-exit-continue-card2')
// Setup: disable AI
await nav(page, 'Setup'); await page.getByRole('switch').click(); await shot(page, 'setup-disabled')
await nav(page, 'Play'); await shot(page, 'play-ready-ai-disabled-open-setup')
await nav(page, 'Setup'); await page.getByRole('switch').click()
await page.locator('button.model', { hasText: 'Tiny English' }).click(); await shot(page, 'setup-tiny-selected-not-downloaded')
await nav(page, 'Play'); await shot(page, 'play-ready-model-not-ready')
await nav(page, 'Setup'); await btn(page, 'Simulate model download').click(); await shot(page, 'setup-tiny-ready')
await btn(page, 'Remove demo model').click(); await shot(page, 'setup-removed-not-downloaded')
await btn(page, 'Simulate model download').click()
// Profile switch Alex
await page.selectOption('#profile', 'Alex'); await shot(page, 'setup-alex')
await nav(page, 'For parents'); await shot(page, 'parent-report-alex-empty')
await page.selectOption('#profile', 'Maya'); await nav(page, 'For parents'); await btn(page, 'Clear demo results').click(); await shot(page, 'parent-report-cleared')
// Hover + focus states
await nav(page, 'Play')
await page.getByRole('button', { name: /Tap to speak/ }).hover(); await shot(page, 'state-hover-tap-to-speak', false)
await page.mouse.move(0, 0)
await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await shot(page, 'state-focus-visible-nav', false)
await page.locator('aside .option').first().hover(); await page.mouse.down(); await shot(page, 'state-pressed-option', false); await page.mouse.up()
await page.context().close()

// --- Mobile 390 and tablet 820 and 320
for (const [w, h, tag] of [[390, 844, 'm390'], [820, 1180, 't820'], [320, 640, 'm320']]) {
  page = await fresh(w, h)
  await shot(page, `${tag}-play-ready`)
  await page.getByRole('button', { name: /Tap to speak/ }).click(); await shot(page, `${tag}-play-recording`)
  await page.getByRole('button', { name: /Done speaking/ }).click(); await page.waitForTimeout(900); await shot(page, `${tag}-play-feedback-verified`)
  await nav(page, 'Speaking'); await shot(page, `${tag}-home`)
  await nav(page, 'Setup'); await shot(page, `${tag}-setup`)
  await nav(page, 'For parents'); await shot(page, `${tag}-parent`)
  await page.context().close()
}
// Reduced motion recording
page = await fresh(1280, 900, { reducedMotion: 'reduce' })
await page.getByRole('button', { name: /Tap to speak/ }).click(); await shot(page, 'reduced-motion-recording', false)
await page.context().close()
await browser.close()
const fs = await import('node:fs')
fs.writeFileSync(OUT + 'index.txt', log.join('\n') + '\n')
console.log(log.length, 'shots')
