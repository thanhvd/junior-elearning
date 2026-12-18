// One-off: pulls the 4 cropped pictures out of the Phase 1 prototype and copies
// the two original Mock Test 2 tracks. Output is committed; docs/ is not.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs'

const out = 'public/content/discovery-garden'
mkdirSync(out, { recursive: true })

const html = readFileSync('docs/PHASE-1.html', 'utf8')
const files = { classroom: 'classroom.jpg', trucks: 'trucks.jpg', goat: 'goat.jpg', plant: 'plant.png' }

// The prototype draws match lines on an 800x500 SVG over the classroom picture.
const PROTOTYPE_RATIO = 800 / 500

for (const [name, file] of Object.entries(files)) {
  const m = html.match(new RegExp(`${name}:'data:image/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)'`))
  if (!m) throw new Error(`Picture "${name}" not found in docs/PHASE-1.html`)
  const bytes = Buffer.from(m[1], 'base64')
  writeFileSync(`${out}/${file}`, bytes)
  const { width, height } = size(bytes)
  const warn = name === 'classroom' && Math.abs(width / height - PROTOTYPE_RATIO) > 0.01
    ? `  WARNING: ratio ${(width / height).toFixed(3)} differs from prototype frame ${PROTOTYPE_RATIO}`
    : ''
  console.log(`${file}  ${width}x${height}  ${bytes.length} bytes${warn}`)
}

copyFileSync('docs/mock-test-2/Track 07 - Test 2, Listening Part 1.mp3', `${out}/track-07.mp3`)
copyFileSync('docs/mock-test-2/Track 10 - Test 2, Listening Part 4.mp3', `${out}/track-10.mp3`)
console.log('track-07.mp3, track-10.mp3 copied')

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
