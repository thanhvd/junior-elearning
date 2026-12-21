// npm run mock-tests [-- --check | --dry-run | --strict | --pack m3]  (openspec change mt37-compiler, design D1)
// Compiles content-authoring/mock-tests/{blueprints,facts,asset-registry}.json into src/content/mock-tests/*.json and the
// reports in content-authoring/mock-tests/out/. Same inputs → same bytes.
//   (no flag)  write the packs that compile with approved facts (or the one named by --pack) and every report
//   --check    write nothing; exit 1 when a committed file differs from what would be written
//   --dry-run  write nothing; print the skeleton: every cell of every pack and what it still needs
//   --strict   refuse draft facts and pictures (for freezing a pack; with --pack mN, that pack only: mt37-release verify)
// The compiler imports the JSON banks through Vite's module runner, so plain `node` runs this file.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { runnerImport } from 'vite'
import { mockPacks } from '../vite.config.ts'

type Compiler = typeof import('../src/content/mock-tests/compile.ts')
const args = process.argv.slice(2)
const flag = (f: string) => args.includes(f)
const pack = args[args.indexOf('--pack') + 1] && args.includes('--pack') ? args[args.indexOf('--pack') + 1] : undefined

const { module: m } = await runnerImport<Compiler>('/src/content/mock-tests/compile.ts', { configFile: false, logLevel: 'silent', root: process.cwd(), plugins: [mockPacks()] }) // mockPacks: the pack registry is a virtual module (mt37-release 1.4)
const dir = 'content-authoring/mock-tests'
const read = (f: string) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))
const io = {
  exists: (src: string) => existsSync(`public${src}`),
  read: (src: string) => (existsSync(`public${src}`) ? readFileSync(`public${src}`) : null),
}
const generated = (f: string) => /^mock-test-\d+-(english|science|oral)\.json$/.test(f)
const committed = readdirSync(m.OUT_DIR).filter(generated).map((f) => `m${f.split('-')[2]}`)
const listening = {
  tracks: existsSync(`${dir}/listening/tracks.json`) ? read('listening/tracks.json') : [],
  scripts: readdirSync(`${dir}/listening`).filter((f) => /^m\d+-l[12]\.json$/.test(f)).map((f) => read(`listening/${f}`)),
}
const run = m.runAll(read('blueprints.json'), { facts: read('facts.json').facts, assets: read('asset-registry.json').assets }, io,
  { strict: flag('--strict'), pack, committed: [...new Set(committed)], listening })

if (flag('--dry-run')) {
  console.log(m.skeleton(run.packs))
  if (run.errors.length) console.log(`\nproblems:\n  ${run.errors.join('\n  ')}`)
  process.exit(0)
}
if (run.errors.length) {
  console.error(`mock-tests: nothing written\n  ${run.errors.join('\n  ')}`)
  process.exit(1)
}
const stale = readdirSync(m.OUT_DIR).filter((f) => generated(f) && !(`${m.OUT_DIR}/${f}` in run.files)).map((f) => `${m.OUT_DIR}/${f}`)
if (flag('--check')) {
  const diff = Object.entries(run.files).filter(([f, text]) => !existsSync(f) || readFileSync(f, 'utf8') !== text).map(([f]) => f)
  if (diff.length || stale.length) {
    console.error(`mock-tests --check: run \`npm run mock-tests\`; out of date:\n  ${[...diff, ...stale].join('\n  ')}`)
    process.exit(1)
  }
  console.log(`mock-tests --check: ${Object.keys(run.files).length} files up to date (packs: ${run.written.join(', ') || 'none'})`)
  process.exit(0)
}
for (const f of stale) rmSync(f)
for (const [f, text] of Object.entries(run.files)) {
  mkdirSync(dirname(f), { recursive: true })
  if (!existsSync(f) || readFileSync(f, 'utf8') !== text) writeFileSync(f, text)
}
console.log(`mock-tests: packs written: ${run.written.join(', ') || 'none'}; ${Object.keys(run.files).length} files`)
