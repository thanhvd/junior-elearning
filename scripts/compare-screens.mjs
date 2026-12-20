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
