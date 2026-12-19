// Runs after `vite build` (p5-device-offline D1). No dependencies.
// 1. Fails the build when a picture or MP3 the content uses is missing from dist/content, or dist/content has one it doesn't use.
// 2. Writes dist/asset-manifest.json: the build id and, for the app shell and every file under /content/, its path, size and SHA-256.
// 3. Puts the build id into dist/sw.js and dist/index.html (in place of __BUILD__), so a new build means a new service worker.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = 'dist'
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]))
const sha = (buf) => createHash('sha256').update(buf).digest('hex')
const url = (file) => '/' + relative(DIST, file).split('\\').join('/')

if (!readFileSync(join(DIST, 'sw.js'), 'utf8').includes('__BUILD__')) {
  console.error('build-offline: dist/ was already processed. Run `vite build` first.')
  process.exit(1)
}

// 1. Every /content/… path the app's source or content JSON names (tests and fixtures excluded).
const used = new Set()
for (const f of walk('src').filter((f) => /\.(json|tsx?)$/.test(f) && !/\.test\.ts$|fixtures/.test(f)))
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

// 2. Shell = what the app needs to open; content = pictures and MP3s, saved only when a grown-up taps "Save for offline use".
const SKIP = new Set(['/sw.js', '/asset-manifest.json', '/robots.txt'])
const entry = (file) => ({ url: url(file) === '/index.html' ? '/' : url(file), size: statSync(file).size, sha256: sha(readFileSync(file)) })
const files = walk(DIST).filter((f) => !SKIP.has(url(f)))
const content = files.filter((f) => url(f).startsWith('/content/')).map(entry)
const shell = files.filter((f) => !url(f).startsWith('/content/')).map(entry)
const byUrl = (a, b) => (a.url < b.url ? -1 : 1)
content.sort(byUrl)
shell.sort(byUrl)
// The id covers every file (index.html before the id is put in), so any change gives a new id.
const build = sha([...shell, ...content].map((e) => `${e.url} ${e.sha256}`).join('\n')).slice(0, 12)

// 3. Put the id in, then hash index.html again as it is now served.
for (const name of ['sw.js', 'index.html']) {
  const file = join(DIST, name)
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('__BUILD__', build))
}
Object.assign(shell.find((e) => e.url === '/'), entry(join(DIST, 'index.html')))
writeFileSync(join(DIST, 'asset-manifest.json'), JSON.stringify({ build, shell, content }, null, 1) + '\n')
const mb = (list) => (list.reduce((n, e) => n + e.size, 0) / 1048576).toFixed(1)
console.log(`build-offline: build ${build} · shell ${shell.length} files ${mb(shell)} MB · content ${content.length} files ${mb(content)} MB`)
