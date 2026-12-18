// One-off: pulls the cropped Phase 2 pictures and the sound-check clip out of the
// Phase 2 prototype and copies the two original Mock Test 1 tracks. Output is committed; docs/ is not.
// Mock Test 2 and Science reuse the Phase 1 classroom, lorries, plant and tracks (not copied again).
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, statSync } from 'node:fs'

const html = readFileSync('docs/PHASE-2.html', 'utf8')
const media = (key) => {
  const m = html.match(new RegExp(`"${key}": "data:[a-z]+/[a-z0-9+.-]+;base64,([A-Za-z0-9+/=]+)"`))
  if (!m) throw new Error(`"${key}" not found in docs/PHASE-2.html`)
  return Buffer.from(m[1], 'base64')
}
const range = (prefix, from, n) => Array.from({ length: n }, (_, i) => `${prefix}${from + i}`)

/** target file -> prototype media key */
const pictures = {}
const add = (dir, files, keys) => files.forEach((f, i) => (pictures[`${dir}/${f}`] = keys[i]))
const numbered = (name, n, ext) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}.${ext}`)

add('mock-test-1', ['street.jpg', 'objects.jpg', 'beach.jpg'], ['a1', 'a2', 'a26'])
add('mock-test-1', numbered('r1', 8, 'png'), range('a', 3, 8))
add('mock-test-1', numbered('r2', 5, 'png'), range('a', 12, 5))
add('mock-test-1', numbered('r3', 4, 'png'), range('a', 17, 4)) // M1.R3.05 reuses r1-5.png (a7)
add('mock-test-1', numbered('r4', 5, 'png'), range('a', 21, 5))
add('mock-test-2', numbered('r1', 8, 'jpg'), range('pick', 0, 8))
add('mock-test-2', numbered('r2', 5, 'jpg'), range('spell', 0, 5))
add('mock-test-2', numbered('r3', 5, 'jpg'), range('tick', 0, 5))
add('mock-test-2', numbered('r4', 5, 'jpg'), range('gap', 0, 5))
add('mock-test-2', ['r5-clues.jpg', 'farm.jpg'], ['pair', 'farm'])
const science = 'fish rock cat tree lion television chair bird water-bottle car phone can t-shirt cup socks plastic-bag bent twisted'
add('science-mini-test', science.split(' ').map((n) => `${n}.jpg`), 'b10 b7 b5 b2 b1 b47 b3 b48 b9 b49 b23 b50 b51 b38 b52 b53 b54 b55'.split(' '))

const out = 'public/content'
const counts = {}
for (const [file, key] of Object.entries(pictures)) {
  const bytes = media(key)
  const dir = file.split('/')[0]
  mkdirSync(`${out}/${dir}`, { recursive: true })
  writeFileSync(`${out}/${file}`, bytes)
  counts[dir] = (counts[dir] ?? 0) + 1
  const { width, height } = size(bytes)
  console.log(`${file}  ${key}  ${width}x${height}  ${bytes.length} bytes`)
}
console.log('pictures:', counts, Object.keys(pictures).length)

const tracks = { 'Task 1_Mock test 1.mp3': 'task-1.mp3', 'Task 2 _Mock test 1.mp3': 'task-2.mp3' }
for (const [from, to] of Object.entries(tracks)) {
  copyFileSync(`docs/mock-test-1/${from}`, `${out}/mock-test-1/${to}`)
  console.log(`mock-test-1/${to}  ${statSync(`${out}/mock-test-1/${to}`).size} bytes (original ${statSync(`docs/mock-test-1/${from}`).size})`)
}
writeFileSync(`${out}/sound-check.mp3`, media('test'))
console.log(`sound-check.mp3  ${statSync(`${out}/sound-check.mp3`).size} bytes`)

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
