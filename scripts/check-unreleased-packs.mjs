// mt37-release 1.4 (release-check): a deploy build carries no Mock Test 3–7 pack the owner has not released. Fails on any
// file under /content/mock-tests/v1/mN/, or any text naming that path or a testId `mock-test-N-…`, of a `released: false` pack
// anywhere in dist/ (scripts, JSON, asset-manifest.json, sw.js, index.html). dist/models (third-party model files) is skipped.
//   node scripts/check-unreleased-packs.mjs [dist]
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = process.argv[2] ?? 'dist'
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]))
const held = JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')).filter((p) => !p.released)
const files = walk(DIST).filter((f) => !relative(DIST, f).startsWith('models'))
const bad = []
for (const f of files) {
  const url = '/' + relative(DIST, f).split('\\').join('/')
  const text = readFileSync(f, 'latin1')
  for (const p of held)
    for (const m of [`/content/mock-tests/v1/${p.pack}/`, `mock-test-${p.n}-`])
      if (url.includes(m)) bad.push(`${url} (a file of ${p.pack})`)
      else if (text.includes(m)) bad.push(`${url} names ${m}`)
}
if (bad.length) {
  console.error(`FAIL  ${DIST}/ carries a pack that is not released:\n  ${[...new Set(bad)].join('\n  ')}`)
  process.exit(1)
}
console.log(`PASS  ${DIST}/ (${files.length} files outside models/) has no file, path or testId of the packs not released: ${held.map((p) => p.pack).join(', ') || 'none'}`)
