// Runs after `vite build` (p5-device-offline D1). No dependencies.
// 1. Fails the build when a picture or MP3 the content uses is missing from dist/content, or dist/content has one it doesn't use.
// 2. Writes dist/asset-manifest.json: the build id and, for the app shell, every file under /content/ and every file under
//    /models/ (group `speaking`, p6-model-spike D8: never in the shell, so the service worker never pre-caches ≈ 150 MiB),
//    with the Coach worker chunk /assets/speaking/** (p6-local-inference D2: saved with the model, not with the app),
//    its path, size and SHA-256. Fails when dist/models is not exactly speaking-models.lock.json.
// 3. Puts the build id into dist/sw.js and dist/index.html (in place of __BUILD__), so a new build means a new service worker,
//    and the Coach worker's CSP of deploy/nginx.conf into dist/sw.js (__WORKER_CSP__): a saved worker gets the same header.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = process.argv[2] ?? 'dist' // e2e builds its VITE_COACH=1 copy into dist-e2e
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]))
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const url = (file) => '/' + relative(DIST, file).split('\\').join('/')

if (!readFileSync(join(DIST, 'sw.js'), 'utf8').includes('__BUILD__')) {
  console.error('build-offline: dist/ was already processed. Run `vite build` first.')
  process.exit(1)
}

// 0. Mock Test 3–7 packs this build left out (mt37-release 1.4: a deploy build carries only released packs, vite.config.ts
// `mockPacks`): a pack whose English testId is in no built script. Its pictures and MP3s leave dist/ and its JSON names nothing.
const scripts = walk(join(DIST, 'assets')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n')
const out = JSON.parse(readFileSync('src/content/mock-tests/packs.json', 'utf8')).filter((p) => !scripts.includes(p.english))
for (const p of out) rmSync(join(DIST, 'content/mock-tests/v1', p.pack), { recursive: true, force: true })
if (existsSync(join(DIST, 'content/mock-tests/v1')) && !walk(join(DIST, 'content/mock-tests')).length) rmSync(join(DIST, 'content/mock-tests'), { recursive: true })
const skipped = new Set(out.flatMap((p) => [p.english, p.science, p.oral].map((id) => join('src/content/mock-tests', `${id}.json`))))
if (out.length) console.log(`build-offline: packs not in this build: ${out.map((p) => p.pack).join(', ')}`)

// 1. Every /content/… path the app's source or content JSON names (tests, fixtures and packs left out excluded).
const used = new Set()
for (const f of walk('src').filter((f) => /\.(json|tsx?)$/.test(f) && !/\.test\.ts$|fixtures/.test(f) && !skipped.has(f)))
  for (const [m] of readFileSync(f, 'utf8').matchAll(/\/content\/[\w./-]+\.(?:jpe?g|png|webp|svg|gif|mp3)/g)) used.add(m)
const missing = [...used].filter((u) => !existsSync(join(DIST, u))).sort()
if (missing.length) {
  console.error(`build-offline: missing from ${DIST}/content:\n  ${missing.join('\n  ')}`)
  process.exit(1)
}

// 1b. And the other way round (privacy, p5-release-gate): dist/content holds only files the content uses.
const unused = walk(join(DIST, 'content')).map(url).filter((u) => !used.has(u)).sort()
if (unused.length) {
  console.error(`build-offline: in ${DIST}/content but not used by the content (remove from public/content):\n  ${unused.join('\n  ')}`)
  process.exit(1)
}

// 2. Shell = what the app needs to open; content = pictures and MP3s, saved only when a grown-up taps "Save for offline use";
// speaking = the Speaking Coach model pack (/models/) and its worker chunk (/assets/speaking/), fetched only when a grown-up
// downloads the model (p6-local-inference).
const SKIP = new Set(['/sw.js', '/asset-manifest.json', '/robots.txt'])
const entry = (file) => ({ url: url(file) === '/index.html' ? '/' : url(file), size: statSync(file).size, sha256: sha(readFileSync(file)) })
const files = walk(DIST).filter((f) => !SKIP.has(url(f)))
const group = (f) => (url(f).startsWith('/content/') ? 'content' : /^\/(models|assets\/speaking)\//.test(url(f)) ? 'speaking' : 'shell')
const byUrl = (a, b) => (a.url < b.url ? -1 : 1)
const [shell, content, speaking] = ['shell', 'content', 'speaking'].map((g) => files.filter((f) => group(f) === g).map(entry).sort(byUrl))

// 2b. dist/models = the lock, file for file, hash for hash (scripts/fetch-models.mjs filled public/models from it).
const lock = JSON.parse(readFileSync('speaking-models.lock.json', 'utf8'))
const locked = new Map([
  ...lock.models.flatMap((m) => m.files.map((f) => [`/models/${m.id}/${m.revision}/${f.path}`, f.sha256])),
  ...lock.runtime.files.map((f) => [`/models/ort/${lock.runtime.version}/${f.path}`, f.sha256]),
])
const models = speaking.filter((e) => e.url.startsWith('/models/'))
const off = [
  ...[...locked.keys()].filter((u) => !models.some((e) => e.url === u)).map((u) => `missing ${u}`),
  ...models.filter((e) => locked.get(e.url) !== e.sha256).map((e) => (locked.has(e.url) ? `wrong SHA-256 ${e.url}` : `not in the lock ${e.url}`)),
]
if (off.length) {
  console.error(`build-offline: ${DIST}/models differs from speaking-models.lock.json (run npm run models):\n  ${off.join('\n  ')}`)
  process.exit(1)
}
// The id covers every file (index.html before the id is put in), so any change gives a new id.
const build = sha([...shell, ...content, ...speaking].map((e) => `${e.url} ${e.sha256}`).join('\n')).slice(0, 12)

// 3. Put the id in, then hash index.html again as it is now served.
const workerCsp = /location \/assets\/speaking\/ \{[^}]*add_header Content-Security-Policy "([^"]+)"/.exec(readFileSync('deploy/nginx.conf', 'utf8'))?.[1]
if (!workerCsp) {
  console.error('build-offline: deploy/nginx.conf has no Content-Security-Policy for /assets/speaking/')
  process.exit(1)
}
for (const name of ['sw.js', 'index.html']) {
  const file = join(DIST, name)
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('__BUILD__', build).replaceAll("'__WORKER_CSP__'", JSON.stringify(workerCsp)))
}
Object.assign(shell.find((e) => e.url === '/'), entry(join(DIST, 'index.html')))
writeFileSync(join(DIST, 'asset-manifest.json'), JSON.stringify({ build, shell, content, speaking }, null, 1) + '\n')
const mb = (list) => (list.reduce((n, e) => n + e.size, 0) / 1048576).toFixed(1)
console.log(`build-offline: build ${build} · shell ${shell.length} files ${mb(shell)} MB · content ${content.length} files ${mb(content)} MB · speaking ${speaking.length} files ${mb(speaking)} MB`)
