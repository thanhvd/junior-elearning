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
  await page.getByRole('heading', { name: `Hello, ${NAME}!` }).waitFor()
}
// App: Home → an area screen (p5-visual-shell).
const appArea = async (page, tile) => {
  await appLogin(page)
  await page.getByRole('button', { name: new RegExp(`^${tile}`) }).click()
  await page.waitForTimeout(200)
}
const appWords = async (page) => (await appArea(page, 'Learn'), await page.locator('.discovery-banner').filter({ hasText: 'Word Garden' }).click(), await page.waitForTimeout(200))
const appDiscovery = async (page) => {
  await appArea(page, 'Learn')
  await page.getByRole('button', { name: /^Discovery Garden/ }).click()
}
const protoGate = async (page) => {
  await tap(page, '[data-action="parent"]')
  await page.fill('#gateAnswer', '7')
  await page.press('#gateAnswer', 'Enter')
  await page.waitForTimeout(300)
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

const protoSpeak = async (p) => (await protoLogin(p), await tap(p, '[data-do="open:4"]'), await tap(p, '[data-do="round:0"]'))
const appSpeak = async (p) => (await appArea(p, 'Learn'), await p.locator('.practice-lesson').filter({ has: p.getByText('Animals', { exact: true }) }).click(), await p.locator('dialog .round').first().click())
const CARD_PROBE = [
  ['card', '.card', 'main > .card'],
  ['kicker', '.kicker', '.kicker'],
  ['bar', '.bar', '.card .bar'],
  ['listen', '[data-do="listen"]', '.listen', BUTTON],
  ['skip', '[data-do="skip"]', '.card-foot .flat, .card-foot .ghost', BUTTON],
]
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
    app: { steps: appDiscovery },
    probe: [
      ...BASE_PROBE,
      ['grid', '.grid', '.grid'],
      ['banner', '.banner', '.banner'],
      ['bar', '.bar', '.bar'],
      ['bar-fill', '.bar>div', '.bar>div'],
      ['lesson', '.lesson', '.lesson', BUTTON],
      ['action', '.banner .action', '.banner .action', BUTTON],
      ['history', '.title .flat', '.title .flat', BUTTON],
      ['avatar', '.title>.avatar', '.title>.avatar'],
      ['lesson-art', '.lesson>svg:first-child', '.lesson>.art'],
      ['profile', 'header .profile', 'header .profile', BUTTON],
    ],
  },
  'game-match': {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="stage:0"]')) },
    app: { steps: async (p) => (await appDiscovery(p), await p.getByRole('button', { name: 'Start', exact: true }).click()) },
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
    app: { steps: async (p) => (await appDiscovery(p), await p.getByRole('button', { name: /Spell the Word/ }).click()) },
    probe: [
      ['tile', '.tile.letter:enabled', '.tile.letter:enabled', BUTTON],
      ['slot', '.tile.void', '.tile.empty'],
    ],
  },
  'game-label': {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="stage:3"]')) },
    app: { steps: async (p) => (await appDiscovery(p), await p.getByRole('button', { name: /Label the Plant/ }).click()) },
    probe: [['slot', '.dot:enabled', '.spot:enabled', BUTTON]],
  },
  'tests-ready': {
    proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:0"]')) },
    app: { steps: async (p) => (await appArea(p, 'Practice Tests'), await p.getByRole('button', { name: /Mock Test 1/ }).click()) },
    probe: [
      ['dialog', 'dialog', 'dialog'],
      ['backdrop', 'dialog::backdrop', 'dialog::backdrop'],
      ['dialog-h2', 'dialog h2', 'dialog h2'],
      ['dialog-action', 'dialog .action', 'dialog .action', BUTTON],
      ['dialog-listen', 'dialog .listen', 'dialog .listen', BUTTON],
    ],
  },
  'tests-ready-mini': {
    proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:2"]')) },
    app: { steps: async (p) => (await appArea(p, 'Practice Tests'), await p.getByRole('button', { name: /Science Mini Test/ }).click()) },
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
        await appArea(p, 'Practice Tests')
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

// p5-visual-shell: header, players, Home, area screens
Object.assign(SCREENS, {
  'home-header': {
    proto: { n: 5, steps: protoLogin },
    app: { steps: appLogin },
    clip: { x: 0, y: 0, width: 1, height: 120 },
    probe: [
      ['header', 'header', 'header'],
      ['brand', '.brand', '.brand'],
      ['logo', '.brand svg', '.brand svg'],
      ['profile', 'header .profile', 'header .profile', BUTTON],
      ['parents', 'header .ghost', 'header .pill', BUTTON],
    ],
  },
  players: {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="switch"]')) },
    app: { steps: async (p) => (await appLogin(p), await p.reload(), await p.waitForTimeout(300)) },
    probe: [
      ['h2', '.login h2', '.login h2'],
      ['person', '.person', '.person', BUTTON],
      ['action', '.login .action', '.login .action', BUTTON],
      ['people', '.people', '.people'],
    ],
  },
  home: {
    proto: { n: 5, steps: protoLogin },
    app: { steps: appLogin },
    probe: [
      ['main', 'main', 'main'],
      ['today', '.today', '.today'],
      ['h1', '.today h1', '.today h1'],
      ['kicker', '.today .kicker', '.today .kicker'],
      ['next', '.next', '.next'],
      ['primary', '.next .primary', '.next .primary', BUTTON],
      ['tag', '.tag', '.tag'],
      ['garden', '.garden', '.garden-card'],
      ['garden-art', '.garden-art', '.garden-art'],
      ['stats', '.stats div', '.stats div'],
      ['quick-h2', '.quick h2', '.quick h2'],
      ['activity', '.activity', '.activity', BUTTON],
      ['activity-icon', '.activity>span:first-child', '.activity>span:first-child'],
    ],
  },
  'home-sample': {
    proto: { n: 5, steps: async (p) => (await protoLogin(p), await protoGate(p), await tap(p, '[data-action="sample"]'), await tap(p, '[data-action="home"]')) },
    app: {
      steps: async (p) => {
        await appDiscovery(p)
        await p.getByRole('button', { name: 'Start', exact: true }).click()
        await p.getByRole('button', { name: 'Home', exact: true }).click()
        await p.getByRole('button', { name: 'Little Explorer home' }).click()
      },
    },
    probe: [['next', '.next', '.next'], ['stats', '.stats div', '.stats div']],
  },
  tests: {
    proto: { n: 2, steps: protoLogin },
    app: { steps: (p) => appArea(p, 'Practice Tests') },
    probe: [
      ...BASE_PROBE,
      ['testbook', '.testbook', '.testbook', BUTTON],
      ['cover', '.testbook .cover', '.testbook .cover'],
      ['book-b', '.testbook .body b', '.testbook .body b'],
      ['get-ready', '.testbook .body>span:last-child', '.testbook .body>span:last-child'],
      ['history', '.title .flat', '.title .flat', BUTTON],
    ],
  },
  practice: {
    proto: { n: 3, steps: protoLogin },
    app: { steps: (p) => appArea(p, 'Learn') },
    probe: [
      ['h2', '.top h2', '.top h2'],
      ['kicker', '.top .kicker', '.top .kicker'],
      ['seeds', '.seeds', '.seeds'],
      ['past', '.pill.past', '.pill.past', BUTTON],
      ['tabs', '.tabs', '.tabs'],
      ['tab', '.tab[aria-pressed=false]', '.tab[aria-selected=false]', BUTTON],
      ['tab-on', '.tab[aria-pressed=true]', '.tab[aria-selected=true]', BUTTON],
      ['feature', '.feature', '.feature'],
      ['postcard', '.postcard', '.postcard'],
      ['chip', '.shortcuts .flat', '.shortcuts .flat', BUTTON],
      ['book', '.book', '.book', BUTTON],
      ['thumb', '.thumb', '.thumb'],
      ['shelf-h3', '.shelf h3', '.shelf h3'],
    ],
  },
  'practice-rounds': {
    proto: { n: 3, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="open:4"]')) },
    app: { steps: async (p) => (await appArea(p, 'Learn'), await p.locator('.practice-lesson').filter({ has: p.getByText('Animals', { exact: true }) }).click()) },
    probe: [['dialog', 'dialog', 'dialog'], ['row', 'dialog .round', 'dialog .round', BUTTON]],
  },
  'practice-speak': { proto: { n: 3, steps: protoSpeak }, app: { steps: appSpeak }, probe: CARD_PROBE },
  // P4R-05 (p6-inventory-compat): Play together, card 5 of 5, a spoken card without a picture.
  'practice-speak-p4r5': {
    proto: { n: 3, steps: async (p) => { await protoLogin(p); await tap(p, '[data-do="open:18"]'); for (let i = 0; i < 4; i++) await tap(p, '[data-do="skip"]') } },
    app: { steps: async (p) => { await appArea(p, 'Learn'); await p.locator('.practice-lesson').filter({ has: p.getByText('Play together', { exact: true }) }).click(); await p.waitForTimeout(300); for (let i = 0; i < 4; i++) await p.getByRole('button', { name: 'Skip', exact: true }).click() } },
    probe: CARD_PROBE,
  },
  'practice-speak-example': {
    proto: { n: 3, steps: async (p) => (await protoSpeak(p), await tap(p, '[data-do="reveal"]')) },
    app: { steps: async (p) => (await appSpeak(p), await p.getByRole('button', { name: 'Show an example', exact: true }).click()) },
    probe: [...CARD_PROBE, ['rate', '[data-do^="rate"]', '.levels .choice', BUTTON]],
  },
  'practice-closed': {
    proto: { n: 3, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="tab:1"]'), await tap(p, '[data-do="open:40"]'), await tap(p, '[data-do="round:0"]'), await tap(p, '[data-do="pick:0"]'), await tap(p, '[data-do="check"]')) },
    app: {
      steps: async (p) => {
        await appArea(p, 'Learn')
        await p.getByRole('tab', { name: 'English' }).click()
        await p.locator('.practice-lesson').filter({ has: p.getByText('Is or are?', { exact: true }) }).click()
        await p.locator('dialog .round').first().click()
        await p.getByRole('button', { name: 'is', exact: true }).click()
        await p.getByRole('button', { name: /^Check/ }).click()
      },
    },
    probe: CARD_PROBE,
  },
  'practice-english': {
    proto: { n: 3, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="tab:1"]')) },
    app: { steps: async (p) => (await appArea(p, 'Learn'), await p.getByRole('tab', { name: 'English' }).click()) },
    probe: [['feature', '.feature', '.feature']],
  },
  'practice-science': {
    proto: { n: 3, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="tab:2"]')) },
    app: { steps: async (p) => (await appArea(p, 'Learn'), await p.getByRole('tab', { name: 'Science' }).click()) },
    probe: [['feature', '.feature', '.feature']],
  },
  quest: {
    proto: { n: 4, steps: protoLogin },
    app: { steps: (p) => appArea(p, 'Garden Quest') },
    probe: [
      ['h2', '.top h2', '.top h2'],
      ['kicker', '.top .kicker', '.top .kicker'],
      ['results', '.resultsbtn', '.resultsbtn', BUTTON],
      ['landscard', '.landscard', '.landscard'],
      ['map', '.map', '.map'],
      ['pct', '.pct', '.pct'],
      ['node', '.node:not(.next)', '.node:not(.next)', BUTTON],
      ['node-next', '.node.next', '.node.next'],
      ['coin', '.node:not(.next) .coin', '.node:not(.next) .coin'],
      ['coin-next', '.node.next .coin', '.node.next .coin'],
      ['node-b', '.node:not(.next) b', '.node:not(.next) b'],
      ['now', '.now', '.now'],
      ['now-action', '.now .action', '.now .action', BUTTON],
      ['gardenrow', '.gardenrow>div', '.gardenrow>div'],
      ['queue', '.gardenStats .flat', '.gardenStats .flat', BUTTON],
    ],
  },
  'quest-guide': {
    proto: { n: 4, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="guide"]')) },
    app: { steps: async (p) => (await appArea(p, 'Garden Quest'), await p.getByRole('button', { name: 'How to play' }).click()) },
    probe: [['dialog', 'dialog', 'dialog'], ['dialog-action', 'dialog .action', 'dialog .action', BUTTON]],
  },
})

// p5-visual-screens: prototype result screens only exist after a full round, so these fill one (design D1).
// Each step that can't be tapped is logged and the shot is taken where it stopped.
const tryTap = (page, sel, why) =>
  page.click(sel, { timeout: 1500 }).then(
    () => page.waitForTimeout(150).then(() => true),
    () => (why && console.log(`  fill: stopped at ${why} (${sel})`), false),
  )
/** PHASE-1: every game to 15/15 with the first options, then Review → the check dialog. */
async function protoFillP1(page) {
  await protoLogin(page)
  await tryTap(page, '[data-do="stage:0"]', 'stage 1')
  for (let i = 0; i < 40; i++) {
    const done = (await page.locator('.bottom small').textContent({ timeout: 1500 }).catch(() => '')).startsWith('15/')
    if (done) return (await page.locator('dialog[open]').count()) || tryTap(page, '[data-do="next"]', 'Review')
    if (await page.locator('[data-do^="letter:"]:enabled').count()) {
      while (await page.locator('[data-do^="letter:"]:enabled').count()) await tryTap(page, '[data-do^="letter:"]:enabled')
    } else {
      const nq = await page.locator('[data-do^="question:"]').count()
      const q = nq ? Number((await page.locator('[data-do^="question:"].current').getAttribute('data-do')).split(':')[1]) : 0
      const reps = nq ? 1 : await page.locator('[data-do^="target:"]').count()
      for (let k = 0; k < reps; k++) {
        const j = nq ? q : k
        await tryTap(page, `[data-do="pick:${j}"]`)
        await tryTap(page, `[data-do="target:${j}"]`)
      }
    }
    if (!(await tryTap(page, '[data-do="next"]', `question ${i + 1}`))) return
  }
  console.log('  fill: PHASE-1 did not reach 15/15')
}
const protoResultP1 = async (page) => (await protoFillP1(page), await tryTap(page, 'dialog[open] [data-do="finish"]', 'Finish'))
/** PHASE-2 Science Mini Test: the first answer (or "a") on every question, then Review → the check dialog. */
async function protoFillMini(page) {
  await protoLogin(page)
  await tryTap(page, '[data-do="test:2"]', 'Mini Test')
  await tryTap(page, '[data-do="start"]', 'Start test')
  for (let i = 0; i < 45 && !(await page.locator('dialog[open]').count()); i++) {
    if (!(await tryTap(page, '[data-do="answer:0"]'))) await page.locator('input.field').fill('a').catch(() => {})
    if (!(await tryTap(page, '[data-do="next"]', `question ${i + 1}`))) return
  }
}
const protoResultMini = async (page) => {
  await protoFillMini(page)
  await tryTap(page, 'dialog[open] [data-do="confirm"]', 'Finish test')
  await tryTap(page, 'dialog[open] [data-do="finish"]', 'Finish')
}
/** App: results need no answers, so finish the round blank through Check your work. */
const appFinish = async (page, label = 'Finish test') => {
  await page.getByRole('button', { name: 'All tasks' }).click()
  await page.getByRole('dialog').getByRole('button', { name: label }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Finish', exact: true }).click()
  await page.getByRole('button', { name: 'My results' }).first().waitFor()
}
const appStartDiscovery = async (page) => (await appDiscovery(page), await page.getByRole('button', { name: 'Start', exact: true }).click())
const appStartMini = async (page) => {
  await appArea(page, 'Practice Tests')
  await page.getByRole('button', { name: /Science Mini Test/ }).click()
  await page.getByRole('button', { name: 'Start test' }).click()
}
const RESULT_PROBE = [
  ['card', '.card', '.card'],
  ['kicker', '.kicker', '.kicker'],
  ['h2', 'h2', 'h2'],
  ['summary', '.summary', '.summary'],
  ['score', '.score', '.score'],
  ['details', 'details', 'details'],
  ['summary-row', 'details summary', 'details summary'],
  ['history-btn', '.flat', '.flat', BUTTON],
  ['bottom', '.bottom', '.bottom'],
  ['action', '.bottom .action', '.bottom .action', BUTTON],
]
Object.assign(SCREENS, {
  'result-discovery': {
    proto: { n: 1, steps: protoResultP1 },
    app: { steps: async (p) => (await appStartDiscovery(p), await appFinish(p)) },
    probe: RESULT_PROBE,
  },
  history: {
    proto: { n: 1, steps: async (p) => (await protoResultP1(p), await tryTap(p, '[data-do="history"]', 'My results')) },
    app: { steps: async (p) => (await appStartDiscovery(p), await appFinish(p), await p.getByRole('button', { name: 'My results' }).first().click()) },
    probe: [['h2', 'h2', 'h2'], ['row', '.history', '.person.round', BUTTON], ['home', '.flat', '.card .flat', BUTTON]],
  },
  'check-discovery': {
    proto: { n: 1, steps: protoFillP1 },
    app: { steps: async (p) => (await appStartDiscovery(p), await p.getByRole('button', { name: 'All tasks' }).click()) },
    probe: [['dialog', 'dialog', 'dialog'], ['row', 'dialog .flat', 'dialog .person', BUTTON], ['finish', 'dialog .action', 'dialog .action', BUTTON]],
  },
  'test-check': {
    proto: { n: 2, steps: protoFillMini },
    app: { steps: async (p) => (await appStartMini(p), await p.getByRole('button', { name: 'All tasks' }).click()) },
    probe: [['dialog', 'dialog', 'dialog'], ['row', 'dialog .flat', 'dialog .person', BUTTON], ['finish', 'dialog .action', 'dialog .action', BUTTON]],
  },
  'result-mini': {
    proto: { n: 2, steps: protoResultMini },
    app: { steps: async (p) => (await appStartMini(p), await appFinish(p)) },
    probe: RESULT_PROBE,
  },
})

// p5-visual-screens 2.x: the stage frame and every game type
const appM1 = async (p) => {
  await appArea(p, 'Practice Tests')
  await p.getByRole('button', { name: /Mock Test 1/ }).click()
  await p.getByRole('button', { name: 'Test my sound' }).click()
  await p.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
}
const protoM1 = async (p) => {
  await protoLogin(p)
  for (const s of ['test:0', 'checksound', 'start']) await tap(p, `[data-do="${s}"]:enabled`)
}
const appQuestStage = (k) => async (p) => {
  await appArea(p, 'Garden Quest')
  await p.getByRole('button', { name: 'Start quest' }).click()
  await p.getByRole('button', { name: new RegExp(`^Stage ${k},`) }).click()
}
const protoQuestStage = (k) => async (p) => (await protoLogin(p), await tryTap(p, '[data-do="start:0"]', 'Start quest'), (await p.locator('[data-do^="stage:"]').count()) || (await tryTap(p, '[data-do="home"]', 'Map')), await tap(p, `[data-do="stage:${k - 1}"]`))
const STAGE_PROBE = [
  ['card', '.card', '.card'],
  ['kicker', '.kicker', '.kicker'],
  ['h2', 'h2', 'h2'],
  ['num', '.num:not(.current):not(.done)', '.num:not([aria-current]):not(.done)', BUTTON],
  ['num-current', '.num.current', '.num[aria-current="step"]'],
  ['bar', '.testtop .bar', '.testtop .bar'],
  ['timer', '.pilltime', '.clock'],
  ['home', '.testtop .flat', '.testtop .flat', BUTTON],
  ['bottom', '.bottom', '.bottom'],
  ['back', '.bottom .flat', '.bottom .flat', BUTTON],
  ['next', '.bottom .action', '.bottom .action', BUTTON],
]
const PROBLEM_PROBE = [
  ...STAGE_PROBE,
  ['problem', '.problem', '.problem'],
  ['figure', '.figure', '.figure'],
  ['answer', '.answerOpt:not(.current)', '.answerOpt:not([aria-pressed="true"])', BUTTON],
]
Object.assign(SCREENS, {
  'game-colour': {
    proto: { n: 1, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="stage:1"]')) },
    app: { steps: async (p) => (await appDiscovery(p), await p.getByRole('button', { name: /Listen and Colour/ }).click()) },
    probe: [
      ['work', '.work', '.work'],
      ['side', '.controls', '.side'],
      ['choice', '.choice:not(.current)', '.options .chip:not([aria-pressed="true"])', BUTTON],
      ['paint', '.choice .paint', '.options .swatch'],
      ['truck', '.dot.truck', '.spot.truck', BUTTON],
    ],
  },
  'test-mini': { proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:2"]'), await tap(p, '[data-do="start"]')) }, app: { steps: appStartMini }, probe: PROBLEM_PROBE },
  'test-m1-listening': {
    proto: { n: 2, steps: protoM1 },
    app: { steps: appM1 },
    probe: [
      ...STAGE_PROBE,
      ['audiobox', '.audiobox', '.audiobox'],
      ['side', '.controls', '.side'],
      ['dot', '.dot:enabled', '.spot:enabled', BUTTON],
      ['choice', '.choice:not(.current)', '.options .chip:not([aria-pressed="true"])', BUTTON],
    ],
  },
  'test-m1-reading': {
    proto: { n: 2, steps: async (p) => (await protoM1(p), await tap(p, '[data-do="review"]'), await tap(p, '[data-do="jump:2"]')) },
    app: {
      steps: async (p) => (await appM1(p), await p.getByRole('button', { name: 'All tasks' }).click(), await p.getByRole('dialog').getByRole('button', { name: /^3\./ }).click()),
    },
    probe: PROBLEM_PROBE,
  },
  'quest-stage': { proto: { n: 4, steps: protoQuestStage(2) }, app: { steps: appQuestStage(2) }, probe: PROBLEM_PROBE },
  'quest-listening': { proto: { n: 4, steps: protoQuestStage(1) }, app: { steps: appQuestStage(1) }, probe: STAGE_PROBE },
  'quest-tick': { proto: { n: 4, steps: protoQuestStage(3) }, app: { steps: appQuestStage(3) }, probe: PROBLEM_PROBE },
  'quest-yesno': { proto: { n: 4, steps: protoQuestStage(4) }, app: { steps: appQuestStage(4) }, probe: PROBLEM_PROBE },
})

const PROPS = [
  'transform', 'filter', 'boxShadow', 'backgroundColor', 'backgroundImage', 'color', 'opacity', 'outline',
  'transitionProperty', 'transitionDuration', 'borderRadius', 'borderTop', 'padding', 'minHeight', 'width', 'height',
  'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight', 'gap', 'backdropFilter', 'gridTemplateColumns',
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
      if (st === 'focus') {
        // Keyboard focus (mt37-pack3 5.7): focused by script with no click, so :focus-visible applies.
        if (!(await el.count())) { out[label][st] = null; continue }
        await el.focus()
        await page.waitForTimeout(250)
        out[label][st] = await readStyle(page, sel)
        await el.evaluate((e) => e.blur())
        continue
      }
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

Object.assign(SCREENS, {
  'practice-result': {
    proto: { n: 3, steps: async (p) => { await protoSpeak(p); for (let k = 0; k < 6; k++) { await tryTap(p, '[data-do="reveal"]', 'reveal'); await tryTap(p, '[data-do="rate:0"]', 'rate') } } },
    app: {
      steps: async (p) => {
        await appSpeak(p)
        for (let k = 0; k < 6; k++) await p.getByRole('button', { name: 'On my own', exact: true }).click()
        await p.getByRole('button', { name: /See my results/ }).click()
      },
    },
    probe: RESULT_PROBE,
  },
  // Word Garden (word-garden-science D8): no prototype of its own; each screen sits beside the PHASE-3 screen it is built from.
  'wg-banner': { proto: { n: 3, steps: protoLogin }, app: { steps: (p) => appArea(p, 'Learn') }, probe: [['banner', '.discovery-banner', '.discovery-banner', BUTTON]] },
  'wg-lessons': {
    proto: { n: 3, steps: protoLogin },
    app: { steps: async (p) => (await appWords(p)) },
    probe: [['h2', '.top h2', '.top h2'], ['book', '.book', '.word-lesson'], ['play', '.book', '.word-lesson .secondary', BUTTON]],
  },
  'wg-learn': {
    proto: { n: 3, steps: protoSpeak },
    app: { steps: async (p) => (await appWords(p), await p.getByRole('button', { name: 'Learn: Materials' }).click()) },
    probe: CARD_PROBE,
  },
  'wg-play-picture': {
    proto: { n: 3, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="tab:1"]'), await tap(p, '[data-do="open:40"]'), await tap(p, '[data-do="round:0"]')) },
    app: { steps: async (p) => (await appWords(p), await p.getByRole('button', { name: 'Play: Materials' }).click(), await p.locator('dialog .round').filter({ hasText: 'Listen and find' }).click()) },
    probe: [...CARD_PROBE, ['option', '.chip', '.picture-opt', BUTTON]],
  },
  'wg-results': {
    proto: { n: 3, steps: async (p) => { await protoSpeak(p); for (let k = 0; k < 6; k++) { await tryTap(p, '[data-do="reveal"]', 'reveal'); await tryTap(p, '[data-do="rate:0"]', 'rate') } } },
    app: {
      steps: async (p) => {
        await appWords(p)
        await p.getByRole('button', { name: 'Check: Recycling' }).click()
        for (let k = 0; k < 3; k++) await p.getByRole('button', { name: 'Skip', exact: true }).click()
        await p.getByRole('button', { name: /See my results/ }).click()
      },
    },
    probe: RESULT_PROBE,
  },
  'practice-progress': {
    proto: { n: 4, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="progress"]')) },
    app: { steps: async (p) => (await appArea(p, 'Learn'), await p.getByRole('button', { name: /^Progress/ }).first().click()) },
  },
})

Object.assign(SCREENS, {
  review: {
    proto: { n: 4, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="queue"]')) },
    app: { steps: async (p) => (await appArea(p, 'Garden Quest'), await p.getByRole('button', { name: /^My review list/ }).click()) },
  },
  'my-garden': {
    proto: { n: 4, steps: protoLogin },
    app: { steps: async (p) => (await appArea(p, 'Garden Quest'), await p.getByRole('button', { name: /See my garden/ }).click()) },
  },
  'quest-lab': { proto: { n: 4, steps: protoQuestStage(6) }, app: { steps: appQuestStage(6) }, probe: CARD_PROBE },
  'quest-speaking': { proto: { n: 4, steps: protoQuestStage(7) }, app: { steps: appQuestStage(7) }, probe: CARD_PROBE },
  'quest-seal': {
    proto: { n: 4, steps: async (p) => (await protoQuestStage(6)(p), await tryTap(p, '[data-do="review"]', 'All tasks'), await tryTap(p, '[data-do="confirm"]', 'Finish')) },
    app: { steps: async (p) => (await appQuestStage(6)(p), await p.getByRole('button', { name: 'Finish stage', exact: true }).click()) },
  },
})

// p5-visual-screens 6.x: grown-up check and Parent Hub
const appGate = async (p) => (await appLogin(p), await p.getByRole('button', { name: 'For parents' }).click())
const appHub = (section) => async (p) => {
  await appGate(p)
  const q = await p.getByText(/What is \d × \d\?/).innerText()
  const [, a, b] = q.match(/(\d) × (\d)/)
  await p.getByRole('dialog').getByRole('textbox').fill(String(a * b))
  await p.getByRole('button', { name: 'Open Parent Hub' }).click()
  if (section) await p.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: section }).click()
}
const protoHub = (section) => async (p) => (await protoLogin(p), await protoGate(p), section && (await p.getByRole('button', { name: new RegExp(section) }).first().click(), await p.waitForTimeout(300)))
const HUB_PROBE = [
  ['side', '.side', '.parent-shell > .side'],
  ['side-current', '.side button.current', '.side button[aria-current="page"]'],
  ['side-btn', '.side button:not(.current):not(.back)', '.side button:not([aria-current]):not(.child-home)', BUTTON],
  ['panel', '.panel', '.panel'],
]
Object.assign(SCREENS, {
  gate: {
    proto: { n: 5, steps: async (p) => (await protoLogin(p), await tap(p, '[data-action="parent"]')) },
    app: { steps: appGate },
    probe: [['field', '#gateAnswer', 'dialog input'], ['dialog-action', 'dialog .primary', 'dialog .action', BUTTON]],
  },
  'hub-overview': { proto: { n: 5, steps: protoHub() }, app: { steps: appHub() }, probe: HUB_PROBE },
  'hub-plan': { proto: { n: 5, steps: protoHub('Review plan') }, app: { steps: appHub('Review plan') }, probe: HUB_PROBE },
  'hub-results': { proto: { n: 5, steps: protoHub('Results') }, app: { steps: appHub('Results') }, probe: HUB_PROBE },
  'hub-settings': { proto: { n: 5, steps: protoHub('Settings') }, app: { steps: appHub('Settings') }, probe: HUB_PROBE },
  'hub-backup': {
    proto: { n: 5, steps: protoHub('Backup') },
    app: { steps: appHub('Backup') },
    probe: [...HUB_PROBE, ['warning', '.warning', '.warning'], ['drop', '.drop', '.drop'], ['export', '.panel .primary', '.panel .primary', BUTTON], ['export-2', '.panel .outline', '.panel .outline', BUTTON]],
  },
  'hub-device': {
    proto: { n: 5, steps: protoHub('Device check') },
    app: { steps: appHub('Device check') },
    probe: [...HUB_PROBE, ['row', '.device-row', '.device-row'], ['state', '.device-row .state', '.device-row .state'], ['sound', '.panel .primary', '.panel .primary', BUTTON], ['outline', '.panel .grid .outline', '.device-actions .outline', BUTTON], ['track', '.track', '.recording']],
  },
  report: { proto: { n: 4, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="progress"]')) }, app: { steps: appHub('Quest report') } },
})

// p6-local-inference 7.5: Parent Hub · Local Speaking Coach (S23–S26). The app needs the Coach on: a VITE_COACH=1 build,
//   VITE_COACH=1 npx vite build --outDir dist-e2e && node scripts/build-offline.mjs dist-e2e && npx vite preview --outDir dist-e2e --port 4174
//   APP_URL=http://localhost:4174 npm run compare -- p6-setup p6-setup-off p6-setup-tiny p6-setup-ready
// (or APP_URL=http://localhost:5173/?coach=1 on the dev server). "Ready" downloads the real pack from that server.
const protoSetup = (...steps) => async (p) => {
  await p.locator('#nav button', { hasText: 'Setup' }).click()
  for (const s of steps) await p.locator(s).first().click()
  await p.waitForTimeout(200)
}
// The app's first model follows the device policy (Tiny on a desktop without WebGPU), so each state picks its card.
const appSetup = ({ model = 'Base English', ready = false, off = false } = {}) => async (p) => {
  await appHub('Local Speaking Coach')(p)
  await p.getByRole('switch', { name: 'Enable local speaking' }).click()
  await p.locator('.coach-setup .model').filter({ hasText: model }).click()
  if (ready) {
    await p.getByRole('button', { name: 'Download model', exact: true }).click()
    await p.locator('.coach-setup .subtle .between .tag').filter({ hasText: /^Ready$/ }).waitFor({ timeout: 180_000 })
  }
  if (off) await p.getByRole('switch', { name: 'Enable local speaking' }).click() // S24: the prototype turns Maya's ready Coach off
  await p.locator('.coach-setup').evaluate((e) => e.scrollIntoView()) // Download scrolled the page; start at the top as the prototype
}
const SETUP_PROBE = [
  ['h1', 'main h1', '.coach-setup h1'],
  ['setting', '.setting', '.coach-setup .setting'],
  ['setting-p', '.setting p', '.coach-setup .setting p'],
  ['switch', '.switch', '.coach-setup .switch', BUTTON],
  ['switch-knob', '.switch i', '.coach-setup .switch i'],
  ['model', 'button.model:not(.active)', '.coach-setup .model:not(.active)', BUTTON],
  ['model-active', 'button.model.active', '.coach-setup .model.active'],
  ['model-name', 'button.model strong', '.coach-setup .model strong'],
  ['subtle', '.subtle', '.coach-setup .subtle'],
  ['tag', '.subtle .tag', '.coach-setup .subtle .tag'],
  ['download', '.subtle .primary', '.coach-setup .subtle .primary', BUTTON],
  ['remove', '.subtle .plain', '.coach-setup .subtle .plain', BUTTON],
  ['check-mic', '.setting .secondary', '.coach-setup .setting .secondary', BUTTON],
  ['statusline', '.statusline', '.coach-setup .statusline'],
  ['back', '.statusline + .primary', '.coach-setup .statusline ~ .primary', BUTTON],
]
const PROTO_TINY = 'button.model >> text=Tiny English'
Object.assign(SCREENS, {
  'p6-setup': { proto: { n: 6, steps: protoSetup() }, app: { steps: appSetup({ ready: true }) }, probe: SETUP_PROBE },
  'p6-setup-off': { proto: { n: 6, steps: protoSetup('.switch') }, app: { steps: appSetup({ ready: true, off: true }) }, probe: SETUP_PROBE },
  'p6-setup-tiny': { proto: { n: 6, steps: protoSetup(PROTO_TINY) }, app: { steps: appSetup({ model: 'Tiny English' }) }, probe: SETUP_PROBE },
  'p6-setup-ready': { proto: { n: 6, steps: protoSetup(PROTO_TINY, 'text=Simulate model download') }, app: { steps: appSetup({ model: 'Tiny English', ready: true }) }, probe: SETUP_PROBE },
})

// p6-coach-ui-games 3–5 (UI-D8): the real Coach (CoachCard, Speaking home, Round finished) beside the prototype. The app needs
// the Coach on and the FAKE recognition seam (src/speaking/testSeam.ts), so a scratch build on :4174:
//   VITE_COACH=1 VITE_COACH_FAKE=1 npx vite build --outDir <scratch> && node scripts/build-offline.mjs <scratch> && npx vite preview --outDir <scratch> --port 4174
//   APP_URL=http://localhost:4174 npm run compare -- p6-home-real p6-ready-real … [--probe]
// (or APP_URL=http://localhost:5173/?coach=1 on the dev server). Only the words of L6–L11 and the header (L1) may differ;
// the prompt is the bank's ("Girl • horse"), the prototype's is its own ("Say one or two sentences."). Never build dist/ this way.
const coachInit = (opts) => {
  const w = window
  w.__coachFakeAsr = { label: 'FAKE', delayMs: opts.delay ?? 400, reply: (id) => ({ rawText: opts.replies[id] ?? '', modelId: 'Xenova/whisper-base.en' }) }
  MediaDevices.prototype.getUserMedia = () => {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 220
    gain.gain.value = 0
    if (!opts.silent)
      for (let t = 0; t < 30; t += 1 / 3) {
        gain.gain.setValueAtTime(0, ctx.currentTime + t)
        gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + t + 0.15)
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + t + 0.3)
      }
    const dest = ctx.createMediaStreamDestination()
    osc.connect(gain).connect(dest)
    osc.start()
    return Promise.resolve(dest.stream)
  }
}
const REPLIES = {
  'P6-01': 'She’s riding a horse.', 'P6-02': 'It’s a robot. It’s got two arms.', 'P6-03': 'He’s listening to music.', 'P6-04': 'The child is swimming.', 'P6-05': 'There is a cat.',
}
const real = (replies = {}, extra = {}) => ({ replies: { ...REPLIES, ...replies }, ...extra })
const byText = (p, t) => p.getByRole('button', { name: t, exact: true }).first().click().then(() => p.waitForTimeout(250))
/** The app: the Coach turned on in Parent Hub (or left off), then "Back to speaking →": Speaking home. */
const appCoach = (on = true) => async (p) => {
  await appHub('Local Speaking Coach')(p)
  if (on) await p.getByRole('switch', { name: 'Enable local speaking' }).click()
  await byText(p, 'Back to speaking →')
}
const appSpeakOnce = async (p, hold = 0) => {
  await byText(p, 'Tap to speak')
  await p.waitForTimeout(2600)
  await byText(p, '✓ Done speaking')
  if (!hold) await p.locator('.question .feedback .tag').filter({ hasNotText: /Listening/ }).waitFor()
}
const appPlay = (...after) => async (p) => {
  await appCoach()(p)
  await byText(p, 'Continue →')
  for (const a of after) await a(p)
}
const protoP6 = (...steps) => async (p) => {
  for (const s of steps) typeof s === 'function' ? await s(p) : await byText(p, s)
  await p.waitForTimeout(250)
}
const protoSpeak6 = async (p) => (await byText(p, 'Tap to speak'), await byText(p, '✓ Done speaking'), await p.waitForTimeout(900))
const protoScenario = (label) => (p) => p.locator('.option', { hasText: label }).click()
const protoCard = (i) => (p) => p.locator('aside .option').nth(i).click()
const appCard = (i) => (p) => p.locator('aside .option').nth(i).click()
const COACH_PROBE = [
  ['nav', '.nav button:not(.active)', '.p6 .nav button:not(.active)', BUTTON],
  ['nav-active', '.nav button.active', '.p6 .nav button.active'],
  ['card', 'main .card', 'main.coach .card'],
  ['tag', '.tag', 'main.coach .tag'],
  ['primary', 'main .primary', 'main.coach .primary', BUTTON],
  ['secondary', 'main .secondary', 'main.coach .secondary', BUTTON],
  ['plain', 'main .plain', 'main.coach .plain', BUTTON],
  ['listen', '.listen', 'main.coach .listen', BUTTON],
  ['mic', '.mic', 'main.coach .mic', BUTTON],
  ['option', '.option:not(.active)', 'main.coach .option:not(.active)', BUTTON],
  ['option-active', '.option.active', 'main.coach .option.active'],
  ['game', '.game', 'main.coach .game', BUTTON],
  ['feedback', '.feedback', 'main.coach .feedback'],
  ['feedback-h3', '.feedback h3', 'main.coach .feedback h3'],
  ['heard', '.heard', 'main.coach .heard'],
  ['stat', '.stat', 'main.coach .stat'],
  ['meter', '.meter', 'main.coach .meter'],
  ['picture', '.picture', 'main.coach .picture'],
  ['question-h2', '.question h2', 'main.coach .question h2'],
]
const coach = (proto, app, init = real()) => ({ proto: { n: 6, steps: proto }, app: { steps: app, init: [coachInit, init] }, probe: COACH_PROBE })
const appTap = (p) => byText(p, 'Tap to speak').then(() => p.waitForTimeout(600))
Object.assign(SCREENS, {
  'p6-home-real': coach(protoP6('Speaking'), appCoach()),
  'p6-ready-real': coach(protoP6(), appPlay()),
  'p6-ready-together-real': coach(protoP6('Speak together'), appPlay((p) => byText(p, 'Speak together'))),
  'p6-ready-setup-real': coach(protoP6('Setup', (p) => p.locator('.switch').click(), 'Play'), async (p) => (await appCoach(false)(p), await byText(p, 'Continue →'))),
  'p6-recording-real': coach(protoP6('Tap to speak'), appPlay(appTap)),
  // Checking held: the prototype's 650 ms timer cleared, the app's FAKE reply waits 60 s.
  'p6-checking-real': coach(protoP6('Tap to speak', '✓ Done speaking', (p) => p.evaluate('clearTimeout(timer)')), appPlay((p) => appSpeakOnce(p, 1)), real({}, { delay: 60_000 })),
  'p6-verified-real': coach(protoP6(protoSpeak6), appPlay(appSpeakOnce)),
  'p6-verified-example-real': coach(protoP6(protoSpeak6, 'Show an example'), appPlay(appSpeakOnce, (p) => byText(p, 'Show an example'))),
  'p6-partial-real': coach(protoP6(protoScenario('Incomplete answer'), protoSpeak6), appPlay(appSpeakOnce), real({ 'P6-01': 'She riding a horse.' })),
  'p6-partial-example-real': coach(protoP6(protoScenario('Incomplete answer'), protoSpeak6, 'Show an example'), appPlay(appSpeakOnce, (p) => byText(p, 'Show an example')), real({ 'P6-01': 'She riding a horse.' })),
  'p6-uncertain-real': coach(protoP6(protoScenario('Unclear speech'), protoSpeak6), appPlay(appSpeakOnce), real({ 'P6-01': 'A horse.' })),
  'p6-technical-real': coach(protoP6(protoScenario('Microphone issue'), protoSpeak6), appPlay(appSpeakOnce), real({}, { silent: true })),
  'p6-parent-check-real': coach(protoP6(protoCard(4), protoSpeak6), appPlay(appCard(4), appSpeakOnce)),
  'p6-together-done-real': coach(protoP6('Speak together', 'I have spoken'), appPlay((p) => byText(p, 'Speak together'), (p) => byText(p, 'I have spoken'))),
  'p6-summary-real': coach(
    protoP6(...[0, 1, 2, 3, 4].flatMap(() => [protoSpeak6, 'Next →'])),
    appPlay(...[0, 1, 2, 3, 4].flatMap(() => [appSpeakOnce, (p) => byText(p, 'Next →')])),
  ),
})

// p6-coach-every-card 3.2: the Coach card inside a Practice round (English EV1) and inside the Mock Test 3 Speaking part, beside
// the prototype's Play card: the same P6 card as Garden Quest stage 7 (A4). Same scratch build on :4174 as the -real screens.
// Differs by L1–L23, the bank's prompt and card list, and in the exam no "Show an example" (D7).
const appHome = async (p, tile) => {
  await p.getByRole('button', { name: 'Little Explorer home' }).click()
  await p.getByRole('button', { name: new RegExp(`^${tile}`) }).click()
  await p.waitForTimeout(250)
}
const appInRound = (...after) => async (p) => {
  await appCoach()(p)
  await appHome(p, 'Learn')
  await p.getByRole('tab', { name: 'English' }).click()
  await p.locator('.practice-lesson').filter({ has: p.getByText('Actions and body parts', { exact: true }) }).click()
  await p.locator('dialog .round').first().click()
  await p.locator('.stage-coach').waitFor()
  for (const a of after) await a(p)
}
const appInExam = (...after) => async (p) => {
  await appCoach()(p)
  await appHome(p, 'Practice Tests')
  await p.getByRole('button', { name: /Mock Test 3 · School Day/ }).click()
  await p.getByRole('dialog').locator('.pack-part').filter({ hasText: /^Speaking · / }).getByRole('button', { name: /^Start/ }).click()
  await byText(p, 'I have spoken')
  await byText(p, 'Next →')
  await byText(p, 'On my own')
  await p.locator('.stage-coach').waitFor()
  for (const a of after) await a(p)
}
const IN_CARD_PROBE = COACH_PROBE.filter(([n]) => !['nav', 'nav-active', 'game', 'stat'].includes(n)).map(([n, proto, app, ...r]) => [n, proto, app.replace('main.coach', '.stage-coach'), ...r])
const inCard = (proto, app) => ({ ...coach(proto, app), probe: IN_CARD_PROBE })
Object.assign(SCREENS, {
  'p6-in-round-real': inCard(protoP6(), appInRound()),
  'p6-in-round-check-real': inCard(protoP6(protoCard(4), protoSpeak6), appInRound(appSpeakOnce)),
  'p6-in-exam-real': inCard(protoP6(protoCard(4), protoSpeak6), appInExam(appSpeakOnce)),
})

// p6-history-parent-hub 3.4 (inventory R01–R16, S19–S21): Parent Hub · Speaking report beside the prototype's "For parents"
// screen, before a round, after a simulated round, and after "With help". The app plays the same steps in the real Coach
// (FAKE recognition, same scratch build on :4174 as the -real screens), then its "For parents" goes through the grown-up
// check (L2) to the report inside the Hub panel (L1). Only L1, L12, L13, L17 and the additions of design D3 may differ.
const appGateSolve = async (p) => {
  const [, a, b] = (await p.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)
  await p.getByRole('dialog').getByRole('textbox').fill(String(a * b))
  await p.getByRole('button', { name: 'Open Parent Hub' }).click()
  await p.locator('.coach-report').waitFor()
}
const appReport = (...steps) => async (p) => {
  await appPlay(...steps)(p)
  await byText(p, 'For parents')
  await appGateSolve(p)
}
const REPORT_PROBE = [
  ['tag', '.card > .between .tag', '.coach-report > .between .tag'],
  ['h1', 'main h1', '.coach-report h1'],
  ['sub', '.card > .between p', '.coach-report > .between p'],
  ['settings', '.card > .between .secondary', '.coach-report > .between .secondary', BUTTON],
  ['stat', '.stat', '.coach-report .stat'],
  ['stat-n', '.stat strong', '.coach-report .stat strong'],
  ['line', '.stats + .subtle', '.coach-report .stats + .subtle'],
  ['h3', '.table h3', '.coach-report .table h3'],
  ['entry', '.table .entry', '.coach-report > .table > .entry'],
  ['entry-small', '.entry .small', '.coach-report article.entry .small'],
  ['badge', '.badge', '.coach-report .badge'],
  ['level', '.entry .plain', '.coach-report .entry .plain', BUTTON],
  ['empty', '.table .subtle', '.coach-report > .table > .subtle'],
  ['privacy', '.table + .subtle', '.coach-report > .table + .subtle'],
  ['clear', '.card > .secondary', '.coach-report > .secondary', BUTTON],
]
const report = (proto, app, init = real()) => ({ proto: { n: 6, steps: protoP6(...proto) }, app: { steps: app, init: [coachInit, init] }, probe: REPORT_PROBE })
const ROUND3 = [protoSpeak6, 'Show an example', 'Next →', protoScenario('Incomplete answer'), protoSpeak6, 'Next →', 'Skip card']
Object.assign(SCREENS, {
  'p6-report-empty': report(['For parents'], appReport()),
  'p6-report': report([...ROUND3, 'For parents'], appReport(appSpeakOnce, (p) => byText(p, 'Show an example'), (p) => byText(p, 'Next →'), appSpeakOnce, (p) => byText(p, 'Next →'), (p) => byText(p, 'Skip card')), real({ 'P6-02': 'It a robot.' })),
  'p6-report-marked': report([protoSpeak6, 'Next →', 'For parents', (p) => p.getByRole('button', { name: 'With help' }).first().click()], async (p) => {
    await appReport(appSpeakOnce, (p) => byText(p, 'Next →'))(p)
    await p.getByRole('button', { name: 'With help' }).first().click()
    await p.waitForTimeout(250)
  }),
})

// p6-coach-ui-games 6, 9.1 (UI-D1, UI-D8): the Coach preview, docs/PHASE-6.html rebuilt word for word, must match it 1:1
// (system font aside). The family is Maya and Alex, as the prototype's "Demo player" list; the preview opens from Parent Hub ·
// Local Speaking Coach (Coach on: dev server with ?coach=1, or a VITE_COACH=1 build). The same steps then run on both sides.
const appPreview = async (p) => {
  await p.evaluate(() => {
    const mk = (n, a) => ({ v: 1, rev: 1, data: { profileId: crypto.randomUUID(), displayName: n, normalizedName: n.toLowerCase(), avatarId: a, createdAt: Date.now(), version: 1 } })
    localStorage.setItem('hk1:v1:profiles', JSON.stringify({ v: 1, rev: 1, data: [mk('Maya', 'rabbit').data, mk('Alex', 'fox').data] }))
  })
  await p.reload()
  await p.getByRole('button', { name: /Maya/ }).first().click()
  await p.getByRole('button', { name: 'For parents' }).first().click()
  const [, a, b] = (await p.getByText(/What is \d × \d\?/).innerText()).match(/(\d) × (\d)/)
  await p.getByRole('dialog').getByRole('textbox').fill(String(a * b))
  await p.getByRole('button', { name: 'Open Parent Hub' }).click()
  await p.getByRole('navigation', { name: 'Parent Hub' }).getByRole('button', { name: 'Local Speaking Coach' }).click()
  await byText(p, 'Open coach preview')
  await p.locator('.p6.coach-preview').waitFor()
}
const PREVIEW_PROBE = [
  ['header', 'header', '.coach-preview header'],
  ['brand', '.brand', '.coach-preview .brand'],
  ['leaf', '.leaf', '.coach-preview .leaf'],
  ['profile', '.profile', '.coach-preview .profile'],
  ['select', '.profile select', '.coach-preview .profile select'],
  ['avatar', '.avatar', '.coach-preview .avatar'],
  ['notice', '.notice', '.coach-preview .notice'],
  ['main', 'main', '.coach-preview main'],
  ['footer', 'footer', '.coach-preview footer'],
  ...COACH_PROBE.map(([l, pr, , st]) => [l, pr, `.coach-preview ${pr}`, st]),
]
/** Holds Checking on screen: the 650 ms simulated check never fires (both sides set it with window.setTimeout). */
const hold650 = (p) => p.evaluate(() => {
  const st = window.setTimeout
  window.setTimeout = (f, ms, ...a) => (ms === 650 ? 0 : st(f, ms, ...a))
})
const preview = (...steps) => ({ proto: { n: 6, steps: protoP6(...steps) }, app: { steps: async (p) => (await appPreview(p), await protoP6(...steps)(p)) }, probe: PREVIEW_PROBE })
Object.assign(SCREENS, {
  'p6-home': preview('Speaking'),
  'p6-ready': preview(),
  'p6-ready-together': preview('Speak together'),
  'p6-ready-setup': preview('Setup', (p) => p.locator('.switch').click(), 'Play'),
  'p6-recording': preview('Tap to speak'),
  'p6-checking': preview(hold650, 'Tap to speak', '✓ Done speaking'),
  'p6-verified': preview(protoSpeak6),
  'p6-verified-example': preview(protoSpeak6, 'Show an example'),
  'p6-partial': preview(protoScenario('Incomplete answer'), protoSpeak6),
  'p6-partial-example': preview(protoScenario('Incomplete answer'), protoSpeak6, 'Show an example'),
  'p6-retry': preview(protoScenario('Clear mismatch'), protoSpeak6),
  'p6-uncertain': preview(protoScenario('Unclear speech'), protoSpeak6),
  'p6-technical': preview(protoScenario('Microphone issue'), protoSpeak6),
  'p6-parent-check': preview(protoCard(4), protoSpeak6),
  'p6-together-done': preview('Speak together', 'I have spoken'),
  'p6-summary': preview(...[0, 1, 2, 3, 4].flatMap(() => [protoSpeak6, 'Next →'])),
  'p6-preview-report-empty': preview('For parents'),
  'p6-preview-report': preview(protoSpeak6, 'Show an example', 'Next →', protoScenario('Incomplete answer'), protoSpeak6, 'Next →', 'Skip card', 'For parents'),
  'p6-preview-report-marked': preview(protoSpeak6, 'Next →', 'For parents', (p) => p.getByRole('button', { name: 'With help' }).first().click()),
  'p6-preview-setup': preview('Setup'),
  'p6-preview-setup-tiny': preview('Setup', (p) => p.locator('button.model', { hasText: 'Tiny English' }).click()),
  'p6-preview-alex': preview((p) => p.locator('#profile, select[aria-label="Demo player"]').first().selectOption('Alex'), 'Setup'),
})

// mt37-pack3 5.7, 6.1, 6.2 (design D6): Mock Test 3 has no prototype, so each screen sits beside the nearest PHASE-2/3/4 screen;
// the cards, dialogs and buttons must match it at rest, hover, pressed and keyboard focus. Layout differences are new content.
const KEYS = [...BUTTON, 'focus']
const appPanel = async (p) => (await appArea(p, 'Practice Tests'), await p.getByRole('button', { name: /Mock Test 3 · School Day/ }).click())
const appPart = (part) => async (p) => (await appPanel(p), await p.getByRole('dialog').getByRole('button', { name: new RegExp(`^(Get ready|Start): ${part}`) }).click())
const appM3 = async (p) => {
  await appPart('English')(p)
  await p.getByRole('button', { name: 'Test my sound' }).click()
  await p.getByRole('button', { name: 'Start test' }).click({ timeout: 20_000 })
}
const appOralRated = async (p) => (await appPart('Speaking')(p), await p.getByRole('button', { name: 'On my own', exact: true }).click(), await p.getByRole('button', { name: 'Back', exact: true }).click())
const appOralDone = async (p) => {
  await appPart('Speaking')(p)
  for (let k = 0; k < 9; k++) await p.getByRole('button', { name: 'On my own', exact: true }).click()
  await p.getByRole('button', { name: /^Finish speaking/ }).click()
}
const DIALOG_PROBE = [
  ['dialog', 'dialog', 'dialog'],
  ['backdrop', 'dialog::backdrop', 'dialog::backdrop'],
  ['dialog-h2', 'dialog h2', 'dialog h2'],
  ['dialog-close', 'dialog .square', 'dialog .square', KEYS],
  ['dialog-action', 'dialog .action', 'dialog .action', KEYS],
]
Object.assign(SCREENS, {
  'mt37-tests': {
    proto: { n: 2, steps: protoLogin },
    app: { steps: (p) => appArea(p, 'Practice Tests'), scroll: '.pack-shelf' },
    probe: [
      ...BASE_PROBE,
      ['testbook', '.testbook', '.pack-shelf .testbook', KEYS],
      ['cover', '.testbook .cover', '.pack-shelf .testbook .cover'],
      ['book-kicker', '.testbook .kicker', '.pack-shelf .testbook .kicker'],
      ['book-b', '.testbook .body b', '.pack-shelf .testbook .body b'],
      ['book-small', '.testbook small', '.pack-shelf .testbook small'],
      ['get-ready', '.testbook .body>span:last-child', '.pack-shelf .testbook .body>span:last-child'],
      ['grid', '.testgrid', '.pack-shelf .testgrid'],
    ],
  },
  'mt37-pack': {
    proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:0"]')) },
    app: { steps: appPanel },
    probe: [...DIALOG_PROBE, ['dialog-flat', 'dialog .ghost, dialog .flat', 'dialog .ghost, dialog .flat', KEYS]],
  },
  'mt37-english-ready': { proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:0"]')) }, app: { steps: appPart('English') }, probe: [...DIALOG_PROBE, ['dialog-listen', 'dialog .listen', 'dialog .listen', KEYS]] },
  'mt37-science-ready': { proto: { n: 2, steps: async (p) => (await protoLogin(p), await tap(p, '[data-do="test:2"]')) }, app: { steps: appPart('Science') }, probe: DIALOG_PROBE },
  'mt37-stage-l1': {
    proto: { n: 2, steps: protoM1 },
    app: { steps: appM3 },
    probe: [...STAGE_PROBE, ['audiobox', '.audiobox', '.audiobox'], ['side', '.controls', '.side'], ['dot', '.dot:enabled', '.spot:enabled', KEYS]],
  },
  'mt37-stage-r7': {
    proto: { n: 2, steps: async (p) => (await protoM1(p), await tap(p, '[data-do="review"]'), await tap(p, '[data-do="jump:2"]')) },
    app: { steps: async (p) => (await appM3(p), await p.getByRole('button', { name: 'All tasks' }).click(), await p.getByRole('dialog').getByRole('button', { name: /^9\./ }).click()) },
    probe: PROBLEM_PROBE,
  },
  'mt37-oral': { proto: { n: 4, steps: protoQuestStage(7) }, app: { steps: appPart('Speaking') }, probe: [...CARD_PROBE, ['level', '[data-do^="rate:"]', '.levels .chip', KEYS], ['grown-ups', '.say .ghost', '.say .ghost', KEYS]] },
  'mt37-oral-rated': {
    proto: { n: 4, steps: async (p) => (await protoQuestStage(7)(p), await tryTap(p, '[data-do^="rate:"]', 'rate')) },
    app: { steps: appOralRated },
    probe: [...CARD_PROBE, ['level-on', '.choice.current', '.levels .chip[aria-pressed="true"]']],
  },
  'mt37-results': { proto: { n: 2, steps: protoResultMini }, app: { steps: async (p) => (await appM3(p), await appFinish(p)) }, probe: RESULT_PROBE },
  'mt37-oral-results': {
    proto: { n: 3, steps: async (p) => { await protoSpeak(p); for (let k = 0; k < 6; k++) { await tryTap(p, '[data-do="reveal"]', 'reveal'); await tryTap(p, '[data-do="rate:0"]', 'rate') } } },
    app: { steps: appOralDone },
    probe: RESULT_PROBE,
  },
  'mt37-pack-results': {
    proto: { n: 2, steps: protoResultMini },
    app: {
      steps: async (p) => {
        await appPart('Science')(p)
        await p.getByRole('button', { name: 'Start test' }).click()
        await appFinish(p)
        await p.getByRole('button', { name: /^Back to Mock Test 3/ }).click()
        await p.getByRole('button', { name: 'See pack results' }).click()
      },
    },
    probe: [['card', '.card', '.card'], ['h2', 'h2', 'h2'], ['action', '.bottom .action', '.results-foot .action', KEYS], ['ghost', '.ghost', '.pack-part .ghost', KEYS], ['flat', '.flat', '.pack-part .flat', KEYS]],
  },
})
// mt37-packs-4-7: the shelf with every pack card (five on the dev server), scrolled to the last one.
SCREENS['mt37-tests-all'] = { ...SCREENS['mt37-tests'], app: { ...SCREENS['mt37-tests'].app, scroll: '.pack-shelf .testbook:last-child' } }
// mt37-packs-4-7 D6: Device check with the Mock Test 3–7 groups, Mock Test 6 open, beside PHASE-5 hub-device; a pack's
// recording blocks must be the original blocks (.track in the prototype).
SCREENS['mt37-device'] = {
  proto: SCREENS['hub-device'].proto,
  app: {
    steps: async (p) => {
      await appHub('Device check')(p)
      await p.getByText('Mock Test 6 · Play and Sports', { exact: true }).click()
      await p.getByRole('group', { name: 'Mock Test 6 · Task 2', exact: true }).locator('img').waitFor()
    },
    scroll: '.device-section details[open]',
  },
  probe: [...SCREENS['hub-device'].probe, ['track-pack', '.track', '.device-section details .recording'], ['pack-btn', '.track button', '.device-section details .recording .outline', KEYS]],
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
        if (sc[side].init) await page.addInitScript(...sc[side].init)
        await page.goto(side === 'proto' ? proto(sc.proto.n) : app.url)
        await page.evaluate(() => localStorage.clear())
        await page.reload()
        await page.waitForTimeout(300)
        await sc[side].steps(page)
        await page.waitForTimeout(400)
        if (sc[side].scroll) await page.locator(sc[side].scroll).first().scrollIntoViewIfNeeded()
        shots.push(await page.screenshot(sc.clip ? { clip: { ...sc.clip, width } } : {}))
        if (doProbe && !suffix) report[side] = await probe(page, (sc.probe ?? []).map(([l, p, a, s]) => [l, side === 'proto' ? p : a, s]))
        await ctx.close()
      }
      const h = sc.clip?.height ?? height
      const page = await browser.newPage({ viewport: { width: width * 2 + 30, height: h + 40 } })
      const img = (b) => `<img src="data:image/png;base64,${b.toString('base64')}" width="${width}" height="${h}">`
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
      for (const [label] of sc.probe ?? []) {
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
