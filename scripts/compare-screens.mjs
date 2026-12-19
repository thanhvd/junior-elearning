// Dev only: puts a prototype screen (docs/PHASE-N.html, kept out of git) beside the same app screen.
//   npm run compare -- [name…] [--mobile] [--probe]
// Writes test-results/visual/<name>.png (1280×900) and <name>-m.png (390×844), each "prototype | app".
// --probe also writes <name>.json: computed styles of paired selectors at rest, on hover and while pressed.
// The app is APP_URL if set, else the dev server on :5173 if it runs, else a Vite started here (and stopped at the end).
// `playwright test` empties test-results/, so copy shots you want to keep.
// Later changes add screens to SCREENS.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

if (!existsSync('docs')) {
  console.log('docs/ not found, skipped')
  process.exit(0)
}

const proto = (n) => pathToFileURL(`docs/PHASE-${n}.html`).href
const NAME = 'Mai'

// Prototype: log in by typing a name, then tap data-do buttons. App: same, by role.
const protoLogin = async (page) => {
  await page.fill('#name', NAME)
  await page.press('#name', 'Enter')
  await page.waitForTimeout(300)
}
const appLogin = async (page) => {
  await page.getByLabel('What’s your name?').fill(NAME)
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await page.getByRole('heading', { name: `Hi, ${NAME}!` }).waitFor()
}
const tap = (page, sel) => page.click(sel).then(() => page.waitForTimeout(300))

/** probe rows: [label, prototype selector, app selector, states] (states default ['rest']) */
const BASE_PROBE = [
  ['h2', 'h2', 'h2'],
  ['kicker', '.kicker', '.kicker'],
  ['brand', '.brand', '.brand'],
  ['logo', '.brand>svg', '.brand svg'],
  ['header', 'header', 'header'],
  ['main', 'main', 'main'],
  ['card', '.card', '.card'],
]
const BUTTON = ['rest', 'hover', 'active']

const SCREENS = {
  welcome: {
    proto: { n: 1, steps: async () => {} },
    app: { steps: async () => {} },
    probe: [
      ...BASE_PROBE,
      ['action', 'button.action', 'button.action', BUTTON],
      ['entry', '.entry', '.entry'],
      ['pick', '.pick', '.pick', BUTTON],
      ['pick-on', '.pick[aria-pressed=true]', '.pick[aria-pressed=true]'],
      ['square', 'header .square', 'header .square', BUTTON],
      ['notice', '.notice', '.notice'],
    ],
  },
  discovery: {
    proto: { n: 1, steps: protoLogin },
    app: { steps: appLogin },
    probe: [
      ...BASE_PROBE,
      ['grid', '.grid', '.grid'],
      ['banner', '.banner', '.banner'],
      ['bar', '.bar', '.bar'],
      ['bar-fill', '.bar>div', '.bar>div'],
      ['lesson', '.lesson', '.lesson', BUTTON],
      ['action', '.banner .action', '.banner .action', BUTTON],
      ['history', '.title .flat', '.title .push-end', BUTTON],
      ['profile', 'header .profile', 'header .profile', BUTTON],
    ],
  },
  'game-match': {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="stage:0"]')) },
    app: { steps: async (p) => (await appLogin(p), await p.getByRole('button', { name: 'Start', exact: true }).click()) },
    probe: [
      ...BASE_PROBE,
      ['num', '.num:not(.current):not(.done)', '.num:not([aria-current]):not(.done)', BUTTON],
      ['num-current', '.num.current', '.num[aria-current="step"]'],
      ['choice', '.choice:not(.current):not(:disabled)', '.chip:not([aria-pressed="true"]):not(:disabled)', BUTTON],
      ['choice-current', '.choice.current', '.chip[aria-pressed="true"]'],
      ['listen', '.listen', '.listen', BUTTON],
      ['dot', '.dot:enabled', '.spot:enabled', BUTTON],
      ['dot-example', '.dot:disabled', '.mark'],
      ['next', '.bottom .action', '.action', BUTTON],
      ['pill', 'header .pill', 'header .pill', BUTTON],
      ['disabled', 'button:disabled', 'button:disabled', ['rest', 'hover']],
    ],
  },
  'game-spell': {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="stage:2"]')) },
    app: { steps: async (p) => (await appLogin(p), await p.getByRole('button', { name: /Spell the Word/ }).click()) },
    probe: [
      ['tile', '.tile.letter:enabled', '.tile.letter:enabled', BUTTON],
      ['slot', '.tile.void', '.tile.empty'],
    ],
  },
  'game-label': {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="stage:3"]')) },
    app: { steps: async (p) => (await appLogin(p), await p.getByRole('button', { name: /Label the Plant/ }).click()) },
    probe: [['slot', '.dot:enabled', '.spot:enabled', BUTTON]],
  },
  'tests-ready': {
    proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:0"]')) },
    app: { steps: async (p) => (await appLogin(p), await p.getByRole('button', { name: /Mock Test 1/ }).click()) },
    probe: [
      ['dialog', 'dialog', 'dialog'],
      ['backdrop', 'dialog::backdrop', 'dialog::backdrop'],
      ['dialog-h2', 'dialog h2', 'dialog h2'],
      ['dialog-action', 'dialog .action', 'dialog .action', BUTTON],
      ['dialog-listen', 'dialog .listen', 'dialog .listen', BUTTON],
    ],
  },
  'check-work': {
    proto: {
      n: 2,
      steps: async (p) => {
        await protoLogin(p)
        for (const s of ['test:0', 'checksound', 'start', 'review']) await tap(p, `[data-do="${s}"]:enabled`)
      },
    },
    app: {
      steps: async (p) => {
        await appLogin(p)
        await p.getByRole('button', { name: /Mock Test 1/ }).click()
        await p.getByRole('button', { name: 'Test my sound' }).click()
        await p.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
        await p.getByRole('button', { name: 'All tasks' }).click()
      },
    },
    probe: [
      ['dialog', 'dialog', 'dialog'],
      ['backdrop', 'dialog::backdrop', 'dialog::backdrop'],
      ['row', 'dialog .flat', 'dialog .person', BUTTON],
      ['finish', 'dialog .action', 'dialog .action', BUTTON],
    ],
  },
}

const PROPS = [
  'transform', 'filter', 'boxShadow', 'backgroundColor', 'backgroundImage', 'color', 'opacity', 'outline',
  'transitionProperty', 'transitionDuration', 'borderRadius', 'borderTop', 'padding', 'minHeight', 'width', 'height',
  'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'gap', 'backdropFilter',
]

async function readStyle(page, sel) {
  const [css, pseudo] = sel.split('::')
  return page.evaluate(
    ({ css, pseudo, props }) => {
      const el = [...document.querySelectorAll(css)].find((e) => e.getClientRects().length) ?? document.querySelector(css)
      if (!el) return null
      const s = getComputedStyle(el, pseudo ? `::${pseudo}` : null)
      return Object.fromEntries(props.map((p) => [p, s[p]]))
    },
    { css, pseudo, props: PROPS },
  )
}

async function probe(page, rows) {
  const out = {}
  for (const [label, sel, states = ['rest']] of rows) {
    out[label] = { selector: sel }
    for (const st of states) {
      await page.mouse.move(1, 1)
      await page.waitForTimeout(200)
      const el = page.locator(sel.split('::')[0]).filter({ visible: true }).first()
      if (st !== 'rest') {
        if (!(await el.count())) { out[label][st] = null; continue }
        await el.scrollIntoViewIfNeeded().catch(() => {})
        const box = await el.boundingBox()
        if (!box) { out[label][st] = null; continue }
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        if (st === 'active') await page.mouse.down()
        await page.waitForTimeout(250) // let the .15s transition finish
      }
      out[label][st] = await readStyle(page, sel)
      if (st === 'active') {
        await page.mouse.move(1, 1) // release off the button: no click
        await page.mouse.up()
      }
    }
  }
  await page.mouse.move(1, 1)
  return out
}

async function appUrl() {
  const ok = (u) => fetch(u).then((r) => r.ok, () => false)
  if (process.env.APP_URL) return { url: process.env.APP_URL, stop: () => {} }
  if (await ok('http://localhost:5173/')) return { url: 'http://localhost:5173/', stop: () => {} }
  const vite = spawn('npx', ['vite', '--port', '5179', '--strictPort'], { stdio: 'ignore' })
  for (let i = 0; i < 60 && !(await ok('http://localhost:5179/')); i++) await new Promise((r) => setTimeout(r, 500))
  return { url: 'http://localhost:5179/', stop: () => vite.kill() }
}

const args = process.argv.slice(2)
const names = args.filter((a) => !a.startsWith('--'))
const wanted = names.length ? names : Object.keys(SCREENS)
const unknown = wanted.filter((n) => !SCREENS[n])
if (unknown.length) {
  console.error(`Unknown screen: ${unknown.join(', ')}. Known: ${Object.keys(SCREENS).join(', ')}`)
  process.exit(1)
}
const doProbe = args.includes('--probe')
const sizes = args.includes('--mobile') ? [['-m', 390, 844]] : [['', 1280, 900], ['-m', 390, 844]]

mkdirSync('test-results/visual', { recursive: true })
const app = await appUrl()
const browser = await chromium.launch()
try {
  for (const name of wanted) {
    const sc = SCREENS[name]
    const report = {}
    for (const [suffix, width, height] of sizes) {
      const shots = []
      for (const side of ['proto', 'app']) {
        const ctx = await browser.newContext({ viewport: { width, height } })
        const page = await ctx.newPage()
        await page.goto(side === 'proto' ? proto(sc.proto.n) : app.url)
        await page.evaluate(() => localStorage.clear())
        await page.reload()
        await page.waitForTimeout(300)
        await sc[side].steps(page)
        await page.waitForTimeout(400)
        if (sc[side].scroll) await page.locator(sc[side].scroll).first().scrollIntoViewIfNeeded()
        shots.push(await page.screenshot())
        if (doProbe && !suffix) report[side] = await probe(page, sc.probe.map(([l, p, a, s]) => [l, side === 'proto' ? p : a, s]))
        await ctx.close()
      }
      const page = await browser.newPage({ viewport: { width: width * 2 + 30, height: height + 40 } })
      const img = (b) => `<img src="data:image/png;base64,${b.toString('base64')}" width="${width}" height="${height}">`
      await page.setContent(
        `<body style="margin:0;display:flex;gap:30px;font:700 16px system-ui;background:#333;color:#fff">` +
          `<div>Prototype<br>${img(shots[0])}</div><div>App<br>${img(shots[1])}</div></body>`,
      )
      await page.screenshot({ path: `test-results/visual/${name}${suffix}.png` })
      await page.close()
      console.log(`test-results/visual/${name}${suffix}.png`)
    }
    if (doProbe) {
      // Side by side per label and state, with "≠" where the values differ.
      const diff = {}
      for (const [label] of sc.probe) {
        for (const st of Object.keys(report.proto?.[label] ?? {})) {
          if (st === 'selector') continue
          const a = report.proto[label][st], b = report.app?.[label]?.[st]
          if (!a || !b) continue
          for (const k of PROPS) if (a[k] !== b[k]) (diff[`${label}.${st}`] ??= {})[k] = [a[k], b[k]]
        }
      }
      report.diff = diff
      writeFileSync(`test-results/visual/${name}.json`, JSON.stringify(report, null, 2))
      console.log(`test-results/visual/${name}.json (${Object.keys(diff).length} rows differ)`)
    }
  }
} finally {
  await browser.close()
  app.stop()
}
