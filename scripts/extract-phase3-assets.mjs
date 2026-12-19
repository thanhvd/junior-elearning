// One-off: pulls the Phase 3 card pictures out of the Phase 3 prototype. Output is committed; docs/ is not.
// File names come from the first prototype card that shows the picture (pw01-02.jpg, ev1-01.png, s1d-01.png),
// never from the word. Byte-equal pictures are written once; a picture already in public/content keeps its old path.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'

const html = readFileSync('docs/PHASE-3.html', 'utf8')
const media = {}
for (const m of html.matchAll(/"([a-z]+\d+)": "data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)"/g))
  media[m[1]] = { ext: m[2] === 'jpeg' ? 'jpg' : 'png', bytes: Buffer.from(m[3], 'base64') }

/** The decks array literal, read by counting brackets (the line also holds `,story=…`). */
const start = html.indexOf('const decks=') + 'const decks='.length
let depth = 0, end = start
for (; ; end++) {
  const ch = html[end]
  if (ch === '"') { for (end++; html[end] !== '"'; end++) if (html[end] === '\\') end++ }
  else if (ch === '[' || ch === '{') depth++
  else if ((ch === ']' || ch === '}') && --depth === 0) break
}
const decks = JSON.parse(html.slice(start, end + 1))

// Not used by any bank card: b15 (the U1D picture shows the answer "water"). b24, b28 are only lesson covers (named below).
const skip = new Set(['b15'])
// Decks that borrow pictures from other decks name them last, so a picture is named after its own exercise.
const borrowers = ['P4', 'P4R', 'P5B', 'EA', 'EU']
const names = {}
for (const d of [...decks].sort((a, b) => borrowers.includes(a.code) - borrowers.includes(b.code)))
  for (const q of d.qs) {
    const pics = [].concat(q.pic || [])
    pics.forEach((k, i) => { if (k && !skip.has(k)) names[k] ??= q.id.toLowerCase() + (new Set(pics).size > 1 ? `-${i + 1}` : '') })
  }

// Lesson covers (decks[].cover, p5-visual-shell D10): a cover no card uses is named after its lesson.
for (const d of decks) if (d.cover && !names[d.cover] && !skip.has(d.cover)) names[d.cover] = `${d.code.toLowerCase()}-cover`
/** Decks of the prototype that are not lessons of the app. */
const notInApp = new Set(['EM'])

const hash = (b) => createHash('sha1').update(b).digest('hex')
const existing = {}
for (const f of readdirSync('public/content', { recursive: true })) {
  const p = `public/content/${f}`
  if (statSync(p).isFile() && !p.includes('/practice/')) existing[hash(readFileSync(p))] = `/content/${f}`
}

const out = 'public/content/practice'
mkdirSync(out, { recursive: true })
const firstOf = {}
const fileOf = {} // media key → its file
let internal = 0, old = 0, unused = 0, written = 0, bytes = 0
for (const [key, { ext, bytes: b }] of Object.entries(media)) {
  const h = hash(b)
  if (firstOf[h]) { internal++; fileOf[key] = firstOf[h]; console.log(`${key}  = ${firstOf[h]}`); continue }
  if (existing[h]) { old++; firstOf[h] = fileOf[key] = existing[h]; console.log(`${key}  = ${existing[h]} (already in public/content)`); continue }
  if (!names[key]) { unused++; console.log(`${key}  not used by a card, skipped`); continue }
  const file = `/content/practice/${names[key]}.${ext}`
  firstOf[h] = fileOf[key] = file
  writeFileSync(`public${file}`, b)
  written++
  bytes += b.length
  const { width, height } = size(b)
  console.log(`${key}  ${file}  ${width}x${height}  ${b.length} bytes`)
}
const covers = Object.fromEntries(decks.filter((d) => d.cover && !notInApp.has(d.code)).map((d) => [d.code, fileOf[d.cover]]))
writeFileSync('src/content/practice/covers.json', JSON.stringify(covers, null, 2) + '\n')
console.log(`covers ${Object.keys(covers).length} → src/content/practice/covers.json`)
console.log(`keys ${Object.keys(media).length}, byte-equal inside the prototype ${internal}, already in public/content ${old}, unused ${unused}, written ${written} (${(bytes / 1e6).toFixed(1)} MB)`)

function size(b) {
  if (b[0] === 0x89) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) } // PNG IHDR
  for (let i = 2; i < b.length; ) { // JPEG: walk segments to the SOF marker
    const marker = b[i + 1], len = b.readUInt16BE(i + 2)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) }
    i += 2 + len
  }
  throw new Error('Unknown image format')
}
