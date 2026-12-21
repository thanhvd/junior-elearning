// node scripts/mock-art.ts [scene…]  (openspec change mt37-pack3, design D1)
// Draws the static SVG pictures of the new mock tests from content-authoring/mock-tests/scenes/*.json and the facts they
// show (facts.json). The scene file only says where things stand and how they look (hair, skin, decorative colours); what
// a person does or wears, what colour a thing is, how many there are and where they are comes from the facts, so the
// picture cannot drift from the key. A fact of a drawn entity that the drawing does not use stops the run.
// Writes public/content/mock-tests/v1/<file>, the hotspot `at` of every fact with a `spot` (centre of the entity's tap
// area, as ratios of the picture) and the asset-registry entry (sha256, facts, alt; status back to draft when the file
// changed). Output: no <text>, <title>, <desc> or <script>, no links, no ids. No dependency.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

type Pt = [number, number]
interface Fact { id: string; entity: string; attribute: string; value: unknown; frame?: string; spot?: { label: string; at: Pt; tag?: Pt } }
interface Asset { id: string; path: string; sha256: string; origin: string; licence: string; tool?: string; alt?: string; facts: string[]; status: string }
interface Look { skin?: string; hair?: string; hairStyle?: 'short' | 'long' | 'bunches'; top?: 'tshirt' | 'shirt' | 'dress'; topColour?: string; bottom?: 'shorts' | 'trousers'; bottomColour?: string; shoes?: string; chair?: string }
interface Item {
  kind: string
  entity?: string
  x?: number
  y?: number
  s?: number
  w?: number
  h?: number
  look?: Look
  /** Where a hand goes (writing on the board, drawing on the easel, writing on paper). */
  reach?: Pt
  /** person: on a chair or a floor cushion. */
  seat?: 'chair' | 'cushion'
  /** person with a position fact: the item it is next to. */
  next?: string
  id?: string
  /** thing: drawn in its colour (the example) instead of white. */
  example?: boolean
  /** chairs: where each one stands; under-chair: which of them. */
  at?: Pt[]
  chair?: number
  /** plant: box centre per slot entity. */
  boxes?: Record<string, Pt>
  /** Tap point (canvas px); default from the drawing. */
  hot?: Pt
  colour?: string
}
interface Scene { asset: string; file: string; size: Pt; alt: string; backdrop: 'classroom' | 'plain' | 'soil'; items: Item[] }

const DIR = 'content-authoring/mock-tests'
const INK = '#2f3b4c'
const PAINT: Record<string, string> = {
  purple: '#9a59da', yellow: '#f9d238', blue: '#368ee8', orange: '#fa902a', green: '#5dba5b', pink: '#f474ad', red: '#ed4c3d',
  brown: '#9b6a43', white: '#ffffff', grey: '#9aa5b1', black: '#333333',
}
const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
const r1 = (n: number) => Math.round(n * 10) / 10
const pts = (list: Pt[]) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')
const stroke = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, sw = 4) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}" ${stroke(sw)}/>`
const circle = (x: number, y: number, r: number, fill: string, sw = 4) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}" ${sw ? stroke(sw) : 'stroke="none"'}/>`
const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, sw = 4, rot = 0) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}" ${sw ? stroke(sw) : 'stroke="none"'}${rot ? ` transform="rotate(${rot} ${r1(x)} ${r1(y)})"` : ''}/>`
const path = (d: string, fill = 'none', sw = 4) => `<path d="${d}" fill="${fill}" ${stroke(sw)}/>`
const poly = (list: Pt[], fill: string, sw = 4) => `<polygon points="${pts(list)}" fill="${fill}" ${stroke(sw)}/>`
const line = (a: Pt, b: Pt, sw = 4, colour = INK) => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${colour}" stroke-width="${sw}" stroke-linecap="round"/>`
const group = (x: number, y: number, s: number, body: string) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})">${body}</g>`

/** Handwriting-like loops (no letters): rows of small joined curls. */
function scribble(x: number, y: number, w: number, rows: number, gap: number, colour: string, sw = 4) {
  let d = ''
  for (let r = 0; r < rows; r++) {
    const yy = y + r * gap
    const len = r === rows - 1 ? w * 0.6 : w
    d += `M${r1(x)} ${r1(yy)}`
    for (let cx = x; cx < x + len - 14; cx += 16) d += ` c4 -14 10 -14 8 0 c-2 8 6 8 8 0`
  }
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`
}

// ---------- People (front view; local coordinates: feet at 0,0, up is negative) ----------

interface PersonOpts extends Look { pose: 'stand' | 'sit' | 'cushion' | 'jump'; arms: 'down' | 'clap' | 'up' | 'book' | 'reach'; reach?: Pt; tool?: 'chalk' | 'crayon' | 'pencil'; eyesDown?: boolean }

function arm(sh: Pt, el: Pt, hand: Pt, skin: string, sleeve: string, long: boolean) {
  const d = `M${sh[0]} ${sh[1]} Q${el[0]} ${el[1]} ${hand[0]} ${hand[1]}`
  const sl = long ? d : `M${sh[0]} ${sh[1]} L${r1(sh[0] + (el[0] - sh[0]) * 0.7)} ${r1(sh[1] + (el[1] - sh[1]) * 0.7)}`
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>`
    + `<path d="${sl}" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round"/><path d="${sl}" fill="none" stroke="${sleeve}" stroke-width="18" stroke-linecap="round"/>`
    + circle(hand[0], hand[1], 9, skin, 3.5)
}

function person(o: PersonOpts): string {
  const skin = o.skin ?? '#f5cba7'
  const top = o.top ?? 'tshirt'
  const topC = o.topColour ?? '#6fb1e3'
  const botC = o.bottomColour ?? '#4b6584'
  const shoe = o.shoes ?? '#4a4a58'
  const lift = o.pose === 'jump' ? -46 : 0 // the whole body is off the ground
  const drop = o.pose === 'sit' ? 38 : o.pose === 'cushion' ? 70 : 0 // upper body lower when sitting
  const U = lift + drop // shift of the upper body
  const out: string[] = []
  out.push(ellipse(0, 0, o.pose === 'cushion' ? 70 : 46, 8, '#00000022', 0))
  if (o.pose === 'jump') out.push(path('M-30 -8 l-12 -10 M0 -6 v-14 M30 -8 l12 -10', 'none', 3))
  // Legs
  if (o.pose === 'cushion') {
    out.push(ellipse(0, -36, 58, 22, o.bottom === 'trousers' ? botC : skin))
    if (o.bottom === 'shorts') out.push(path('M-46 -44 Q0 -66 46 -44 L40 -30 Q0 -44 -40 -30 Z', botC))
    out.push(ellipse(-50, -24, 16, 9, shoe), ellipse(50, -24, 16, 9, shoe))
  } else {
    const knee = o.pose === 'sit' ? -62 : -100 + lift
    const foot = lift
    const legC = o.bottom === 'trousers' && top !== 'dress' ? botC : skin
    if (o.pose === 'jump') {
      const d = `M-14 ${knee} L-30 ${foot - 46} L-16 ${foot - 10} M14 ${knee} L30 ${foot - 46} L16 ${foot - 10}`
      out.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${legC}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`)
    }
    else out.push(rect(-24, knee, 18, foot - knee - 6, legC, 6, 3.5), rect(6, knee, 18, foot - knee - 6, legC, 6, 3.5))
    out.push(ellipse(-15, foot - 6, 17, 9, shoe), ellipse(15, foot - 6, 17, 9, shoe))
    if (o.pose === 'sit') out.push(rect(-31, -84, 28, 30, top === 'dress' ? topC : botC, 10, 3.5), rect(3, -84, 28, 30, top === 'dress' ? topC : botC, 10, 3.5))
    else if (top !== 'dress' && o.bottom !== 'trousers') out.push(path(`M-31 ${-112 + lift} L31 ${-112 + lift} L32 ${-78 + lift} L3 ${-78 + lift} L0 ${-92 + lift} L-3 ${-78 + lift} L-32 ${-78 + lift} Z`, botC, 3.5))
    else if (top !== 'dress') out.push(rect(-30, -114 + lift, 60, 18, botC, 4, 3.5))
  }
  // Long hair goes behind the head and shoulders
  if (o.hairStyle === 'long') out.push(path(`M-44 ${-226 + U} C-50 ${-282 + U} 50 ${-282 + U} 44 ${-226 + U} L48 ${-174 + U} Q0 ${-164 + U} -48 ${-174 + U} Z`, o.hair ?? '#5a3a22', 3.5))
  // Body
  const t = (y: number) => y + U
  if (top === 'dress') out.push(path(`M-30 ${t(-188)} Q0 ${t(-196)} 30 ${t(-188)} L58 ${t(-72)} Q0 ${t(-60)} -58 ${t(-72)} Z`, topC), path(`M-34 ${t(-132)} Q0 ${t(-124)} 34 ${t(-132)}`, 'none', 3))
  else out.push(path(`M-35 ${t(-188)} Q0 ${t(-196)} 35 ${t(-188)} L38 ${t(-104)} Q0 ${t(-98)} -38 ${t(-104)} Z`, topC))
  if (top === 'shirt') {
    out.push(poly([[-17, t(-194)], [0, t(-176)], [-3, t(-196)]], '#ffffff', 3), poly([[17, t(-194)], [0, t(-176)], [3, t(-196)]], '#ffffff', 3))
    out.push(line([0, t(-176)], [0, t(-104)], 3), ...[-160, -140, -120].map((y) => circle(7, t(y), 4, '#ffffff', 2.5)), rect(-28, t(-170), 16, 14, topC, 2, 2.5))
  }
  // Arms
  const sl: Pt = [-34, t(-180)]
  const sr: Pt = [34, t(-180)]
  const long = top === 'shirt'
  const sleeve = topC
  const down = (s: Pt, k: number): [Pt, Pt] => [[s[0] + k * 10, s[1] + 40], [s[0] + k * 14, s[1] + 76]]
  let L: [Pt, Pt] = down(sl, -1)
  let R: [Pt, Pt] = down(sr, 1)
  if (o.arms === 'clap') { L = [[-58, t(-150)], [-7, t(-168)]]; R = [[58, t(-150)], [7, t(-168)]] }
  if (o.arms === 'up') { L = [[-58, t(-224)], [-68, t(-268)]]; R = [[58, t(-224)], [68, t(-268)]] }
  if (o.arms === 'book') { L = [[-52, t(-140)], [-34, t(-140)]]; R = [[52, t(-140)], [34, t(-140)]] }
  if (o.arms === 'reach' && o.reach) {
    const hand = o.reach
    const side = hand[0] < 0 ? sl : sr
    const el: Pt = [(side[0] + hand[0]) / 2 + (hand[0] < 0 ? -6 : 6), Math.max(side[1], hand[1]) + 18]
    if (hand[0] < 0) L = [el, hand]
    else R = [el, hand]
  }
  out.push(arm(sl, L[0], L[1], skin, sleeve, long), arm(sr, R[0], R[1], skin, sleeve, long))
  if (o.arms === 'clap') out.push(path(`M-14 ${t(-196)} l-6 -10 M0 ${t(-200)} v-12 M14 ${t(-196)} l6 -10 M-26 ${t(-178)} l-10 -4 M26 ${t(-178)} l10 -4`, 'none', 3))
  if (o.arms === 'book') {
    out.push(poly([[-52, t(-178)], [0, t(-168)], [0, t(-112)], [-52, t(-122)]], '#3f7fbf', 3.5), poly([[52, t(-178)], [0, t(-168)], [0, t(-112)], [52, t(-122)]], '#3f7fbf', 3.5))
    out.push(poly([[-46, t(-174)], [0, t(-164)], [0, t(-116)], [-46, t(-126)]], '#ffffff', 3), poly([[46, t(-174)], [0, t(-164)], [0, t(-116)], [46, t(-126)]], '#ffffff', 3))
    out.push(path(`M-38 ${t(-158)} L-8 ${t(-152)} M-38 ${t(-146)} L-8 ${t(-140)} M-38 ${t(-134)} L-8 ${t(-128)} M8 ${t(-152)} L38 ${t(-158)} M8 ${t(-140)} L38 ${t(-146)} M8 ${t(-128)} L38 ${t(-134)}`, 'none', 2.5))
    out.push(circle(-34, t(-138), 9, skin, 3.5), circle(34, t(-138), 9, skin, 3.5))
  }
  if (o.arms === 'reach' && o.reach && o.tool) {
    const [hx, hy] = o.reach
    const c = o.tool === 'chalk' ? '#ffffff' : o.tool === 'crayon' ? '#ed4c3d' : '#f9d238'
    out.push(`<g transform="rotate(${hx < 0 ? -40 : 40} ${hx} ${hy})">${rect(hx - 5, hy - 26, 10, 30, c, 3, 3)}${o.tool === 'chalk' ? '' : poly([[hx - 5, hy - 26], [hx + 5, hy - 26], [hx, hy - 38]], o.tool === 'pencil' ? '#f3d9b1' : c, 3)}</g>`)
    out.push(circle(hx, hy, 9, skin, 3.5))
  }
  // Head
  const hy = t(-228)
  out.push(rect(-8, t(-204), 16, 18, skin, 0, 3), circle(-38, hy + 2, 7, skin, 3.5), circle(38, hy + 2, 7, skin, 3.5), circle(0, hy, 38, skin, 4))
  const hair = o.hair ?? '#5a3a22'
  out.push(path(`M-39 ${hy + 4} C-46 ${hy - 40} -22 ${hy - 46} 0 ${hy - 46} C22 ${hy - 46} 46 ${hy - 40} 39 ${hy + 4} C34 ${hy - 14} 22 ${hy - 24} 4 ${hy - 22} C-10 ${hy - 22} -30 ${hy - 18} -39 ${hy + 4} Z`, hair, 3.5))
  if (o.hairStyle === 'bunches') out.push(circle(-46, hy - 8, 14, hair, 3.5), circle(46, hy - 8, 14, hair, 3.5))
  if (o.eyesDown) out.push(path(`M-19 ${hy + 4} q6 5 12 0 M7 ${hy + 4} q6 5 12 0`, 'none', 3.5))
  else out.push(circle(-13, hy + 2, 4.5, INK, 0), circle(13, hy + 2, 4.5, INK, 0))
  out.push(circle(-23, hy + 14, 6, '#f29c9c88', 0), circle(23, hy + 14, 6, '#f29c9c88', 0), path(`M-11 ${hy + 18} Q0 ${hy + 27} 11 ${hy + 18}`, 'none', 3))
  return out.join('')
}

// ---------- Props (absolute coordinates) ----------

const chairSvg = (x: number, y: number, s: number, c: string) => group(x, y, s,
  rect(-62, -176, 124, 104, c, 10) + rect(-54, -60, 9, 60, c, 3, 3.5) + rect(45, -60, 9, 60, c, 3, 3.5) + rect(-66, -74, 132, 16, c, 5))
const tableSvg = (x: number, y: number, w: number, h: number) =>
  poly([[x + 20, y - h - 32], [x + w - 20, y - h - 32], [x + w, y - h], [x, y - h]], '#e7b985') + rect(x, y - h, w, 20, '#c98f5a', 3) + rect(x + 16, y - h + 20, 18, h - 20, '#c98f5a', 3) + rect(x + w - 34, y - h + 20, 18, h - 20, '#c98f5a', 3)
function bagSvg(x: number, y: number, s: number, fill: string) {
  return group(x, y, s, rect(-50, -120, 100, 120, fill, 22) + path('M-24 -120 Q-24 -150 0 -150 Q24 -150 24 -120', 'none', 6) + path('M-50 -88 Q0 -64 50 -88', 'none', 4) + rect(-30, -56, 60, 40, fill, 10, 3.5) + rect(-7, -84, 14, 16, '#ffffff', 3, 3))
}
const bookSvg = (x: number, y: number, w: number, h: number, c: string) => rect(x, y, w, h, c, 4) + rect(x + w - 10, y + 4, 8, h - 8, '#ffffff', 2, 2.5) + line([x + 12, y + 4], [x + 12, y + h - 4], 3) + rect(x + 22, y + h * 0.25, w * 0.5, h * 0.18, '#ffffff99', 3, 2.5)
function pencilSvg(x: number, y: number, len: number, h: number, fill: string) {
  return rect(x + h * 1.6, y, len - h * 2.8, h, fill, 2) + line([x + h * 1.6, y + h / 2], [x + len - h * 1.2, y + h / 2], 2.5)
    + poly([[x + h * 1.6, y], [x, y + h / 2], [x + h * 1.6, y + h]], fill === '#ffffff' ? '#ffffff' : '#f3d9b1') + poly([[x + h * 0.5, y + h * 0.34], [x, y + h / 2], [x + h * 0.5, y + h * 0.66]], INK, 2)
    + rect(x + len - h * 1.2, y, h * 0.5, h, fill === '#ffffff' ? '#ffffff' : '#c9ced6', 1, 3) + rect(x + len - h * 0.7, y, h * 0.7, h, fill === '#ffffff' ? '#ffffff' : '#f474ad', 6, 3)
}
const rulerSvg = (x: number, y: number, w: number, h: number, fill: string) => rect(x, y, w, h, fill, 3) + Array.from({ length: Math.floor(h / 22) }, (_, i) => line([x, y + 14 + i * 22], [x + (i % 2 ? 14 : 24), y + 14 + i * 22], 3)).join('')
const rubberSvg = (x: number, y: number, w: number, h: number, fill: string) => rect(x, y, w, h, fill, 12) + line([x + w * 0.42, y + 2], [x + w * 0.42, y + h - 2], 3) + line([x + w * 0.58, y + 2], [x + w * 0.58, y + h - 2], 3)
const ballSvg = (x: number, y: number, r: number, c: string) => circle(x, y, r, c) + path(`M${x - r} ${y} Q${x} ${y - r * 0.6} ${x + r} ${y} M${x} ${y - r} Q${x + r * 0.5} ${y} ${x} ${y + r}`, 'none', 3)
function windowSvg(x: number, y: number, w: number, h: number) {
  return rect(x, y, w, h, '#ffffff', 6, 5) + rect(x + 12, y + 12, w - 24, h - 24, '#bfe3f7', 2, 3) + line([x + w / 2, y + 12], [x + w / 2, y + h - 12], 6, '#ffffff') + line([x + 12, y + h / 2], [x + w - 12, y + h / 2], 6, '#ffffff')
    + ellipse(x + w * 0.3, y + h * 0.28, 26, 12, '#ffffff', 0) + ellipse(x + w * 0.38, y + h * 0.24, 18, 12, '#ffffff', 0)
}
const clockSvg = (x: number, y: number, r: number) => circle(x, y, r, '#ffffff', 5) + line([x, y], [x, y - r * 0.6], 4) + line([x, y], [x + r * 0.45, y + r * 0.1], 4) + circle(x, y, 3, INK, 0)
function boardSvg(x: number, y: number, w: number, h: number) {
  return rect(x, y, w, h, '#9b6a43', 8, 4) + rect(x + 14, y + 14, w - 28, h - 28, '#2f6b4f', 4, 3) + scribble(x + 34, y + 52, w - 80, 3, 42, '#f4f7f2', 4) + rect(x + 20, y + h - 6, w - 40, 12, '#9b6a43', 3, 3)
}
function easelSvg(x: number, y: number, w: number, h: number) {
  const legs = path(`M${x + w * 0.2} ${y} L${x + w * 0.5} ${y - h} L${x + w * 0.8} ${y} M${x + w * 0.5} ${y - h} L${x + w * 0.5} ${y - 4}`, 'none', 8).replace(`stroke="${INK}"`, 'stroke="#9b6a43"')
  const cx = x, cy = y - h * 0.92, cw = w, ch = h * 0.62
  const painting = rect(cx, cy, cw, ch, '#ffffff', 4) + rect(cx + 8, cy + 8, cw - 16, ch * 0.55, '#bfe3f7', 0, 0) + rect(cx + 8, cy + ch * 0.62, cw - 16, ch * 0.38 - 8, '#9fd88f', 0, 0)
    + circle(cx + cw * 0.28, cy + ch * 0.27, ch * 0.12, '#f9d238', 3) + path(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; const r = ch * 0.17; return `M${r1(cx + cw * 0.28 + Math.cos(a) * r)} ${r1(cy + ch * 0.27 + Math.sin(a) * r)} l${r1(Math.cos(a) * 10)} ${r1(Math.sin(a) * 10)}` }).join(' '), 'none', 3).replace(`stroke="${INK}"`, 'stroke="#f2a900"')
    + line([cx + cw * 0.68, cy + ch * 0.9], [cx + cw * 0.68, cy + ch * 0.46], 5, '#3f8f3a') + [0, 1, 2, 3, 4].map((i) => circle(cx + cw * 0.68 + Math.cos((i * 2 * Math.PI) / 5) * 13, cy + ch * 0.38 + Math.sin((i * 2 * Math.PI) / 5) * 13, 10, '#ed4c3d', 2.5)).join('') + circle(cx + cw * 0.68, cy + ch * 0.38, 7, '#f9d238', 2.5)
  return legs + rect(x + w * 0.1, y - h * 0.28, w * 0.8, 10, '#9b6a43', 3, 3) + painting
}
function plantSvg(cx: number, ground: number) {
  const g = '#4f9d45'
  const roots = path(`M${cx} ${ground} L${cx} ${ground + 70} M${cx} ${ground + 20} Q${cx - 40} ${ground + 50} ${cx - 70} ${ground + 110} M${cx} ${ground + 30} Q${cx + 50} ${ground + 60} ${cx + 80} ${ground + 120} M${cx} ${ground + 60} Q${cx - 20} ${ground + 100} ${cx - 30} ${ground + 150} M${cx} ${ground + 70} Q${cx + 16} ${ground + 110} ${cx + 30} ${ground + 160} M${cx - 40} ${ground + 70} l-30 10 M${cx + 50} ${ground + 76} l30 6`, 'none', 7).replace(`stroke="${INK}"`, 'stroke="#f4ead2"')
  const stem = rect(cx - 9, ground - 340, 18, 340, g, 6, 4)
  const leaf = (x: number, y: number, dir: number) => ellipse(x + dir * 62, y, 64, 26, '#6cc05e', 4, dir * -24) + path(`M${x + dir * 10} ${y} Q${x + dir * 62} ${y - 4} ${x + dir * 112} ${y - 24}`, 'none', 3)
  const flower = [0, 1, 2, 3, 4, 5].map((i) => ellipse(cx + Math.cos((i * Math.PI) / 3) * 46, ground - 380 + Math.sin((i * Math.PI) / 3) * 46, 36, 24, '#f474ad', 4, i * 60)).join('') + circle(cx, ground - 380, 30, '#f9d238', 4)
  return roots + stem + leaf(cx + 9, ground - 150, 1) + leaf(cx - 9, ground - 230, -1) + leaf(cx + 9, ground - 290, 1) + flower
}

// ---------- Scenes ----------

function backdrop(kind: Scene['backdrop'], [w, h]: Pt) {
  if (kind === 'classroom') return `<rect width="${w}" height="${h}" fill="#e7c597"/><rect width="${w}" height="${Math.round(h * 0.6)}" fill="#fbf1dc"/><rect y="${Math.round(h * 0.6) - 10}" width="${w}" height="14" fill="#d9b382"/>` + Array.from({ length: 6 }, (_, i) => line([0, h * 0.6 + 50 + i * 60], [w, h * 0.6 + 50 + i * 60], 2, '#d6ae7c')).join('')
  if (kind === 'soil') return `<rect width="${w}" height="${h}" fill="#f3fbff"/><rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#8a5a3a"/><rect y="${h * 0.62 - 8}" width="${w}" height="14" fill="#7dbb5c"/>`
  return `<rect width="${w}" height="${h}" fill="#fffaf0"/><rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="#f1e4cc"/>`
}

const facts: Fact[] = JSON.parse(readFileSync(`${DIR}/facts.json`, 'utf8')).facts
const of = (entity: string) => facts.filter((f) => f.entity === entity)
const valueOf = (entity: string, attr: string) => of(entity).find((f) => f.attribute === attr)?.value as string | undefined

/** One scene → SVG text, the tap point per entity and every fact id it shows. */
function draw(sc: Scene): { svg: string; hot: Map<string, Pt>; shown: string[] } {
  const hot = new Map<string, Pt>()
  const shown = new Set<string>()
  const body: string[] = [backdrop(sc.backdrop, sc.size)]
  const used = (entity: string, ...attrs: string[]) => {
    const fs = of(entity)
    if (!fs.length) throw new Error(`${sc.asset}: no facts for ${entity}`)
    for (const f of fs) {
      if (!attrs.includes(f.attribute)) throw new Error(`${sc.asset}: fact ${f.id} (${f.attribute}) is not drawn by a ${entity} item`)
      shown.add(f.id)
    }
  }
  for (const it of sc.items) {
    const { x = 0, y = 0, s = 1 } = it
    switch (it.kind) {
      case 'window': body.push(windowSvg(x, y, it.w!, it.h!)); break
      case 'clock': body.push(clockSvg(x, y, it.w!)); break
      case 'board': body.push(boardSvg(x, y, it.w!, it.h!)); break
      case 'easel': body.push(easelSvg(x, y, it.w!, it.h!)); break
      case 'table': body.push(tableSvg(x, y, it.w!, it.h!)); break
      case 'chair': body.push(chairSvg(x, y, s, it.colour ?? '#4aa3df')); break
      case 'cushion': body.push(ellipse(x, y - 50 * s, 92 * s, 58 * s, it.colour ?? '#ef8a80')); break
      case 'person': {
        const e = it.entity!
        const action = valueOf(e, 'action')
        const pose = valueOf(e, 'pose')
        const colour = of(e).find((f) => f.attribute === 'colour')
        const look: Look = { ...it.look }
        if (valueOf(e, 'clothes')) look.top = valueOf(e, 'clothes') as Look['top']
        if (colour) {
          const garment = /\bdress\b/.test(colour.frame ?? '') ? 'dress' : /\bshirt\b/.test(colour.frame ?? '') ? 'shirt' : null
          if (!garment || !PAINT[String(colour.value)]) throw new Error(`${sc.asset}: cannot draw colour fact ${colour.id}`)
          look.top = garment
          look.topColour = PAINT[String(colour.value)]
        }
        const sitting = pose === 'sitting' || it.seat !== undefined || action === 'reading a book'
        const o: PersonOpts = { ...look, pose: action === 'jumping' ? 'jump' : sitting ? (it.seat === 'cushion' ? 'cushion' : 'sit') : 'stand', arms: 'down' }
        if (pose === 'standing' && o.pose !== 'stand') throw new Error(`${sc.asset}: ${e} must stand`)
        if (pose === 'sitting' && !sitting) throw new Error(`${sc.asset}: ${e} must sit`)
        const local = (p: Pt): Pt => [(p[0] - x) / s, (p[1] - y) / s]
        if (action === 'writing') Object.assign(o, { arms: 'reach', reach: local(it.reach!), tool: it.reach![1] < y - 200 * s ? 'chalk' : 'pencil', eyesDown: it.reach![1] >= y - 200 * s })
        else if (action === 'drawing') Object.assign(o, { arms: 'reach', reach: local(it.reach!), tool: 'crayon' })
        else if (action === 'reading a book') Object.assign(o, { arms: 'book', eyesDown: true })
        else if (action === 'clapping') o.arms = 'clap'
        else if (action === 'jumping') o.arms = 'up'
        else if (action) throw new Error(`${sc.asset}: no drawing for action "${action}" (${e})`)
        if (valueOf(e, 'position')) {
          const near = sc.items.find((x2) => x2.id === it.next)
          if (valueOf(e, 'position') !== `next to the ${near?.kind}` || Math.abs((near!.x! + (near!.w ?? 0) / 2) - x) > 320) throw new Error(`${sc.asset}: ${e} is not ${valueOf(e, 'position')}`)
        }
        if (o.pose === 'sit') body.push(chairSvg(x, y, s, look.chair ?? '#4aa3df'))
        if (o.pose === 'cushion') body.push(ellipse(x, y - 50 * s, 92 * s, 58 * s, look.chair ?? '#ef8a80'))
        body.push(group(x, y, s, person(o)))
        used(e, 'name', 'action', 'pose', 'clothes', 'position', 'colour')
        hot.set(e, it.hot ?? [x, y - (o.pose === 'jump' ? 60 : 22) * s])
        break
      }
      case 'thing': {
        // L2: a thing to colour. White unless it is the example, which shows its colour.
        const e = it.entity!
        const thing = valueOf(e, 'thing')
        const fill = it.example ? PAINT[valueOf(e, 'colour')!] : '#ffffff'
        if (!fill) throw new Error(`${sc.asset}: ${e} colour`)
        const w = it.w ?? 100, h = it.h ?? 100
        if (thing === 'pencil') body.push(pencilSvg(x, y, w, h, fill))
        else if (thing === 'rubber') body.push(rubberSvg(x, y, w, h, fill))
        else if (thing === 'ruler') body.push(rulerSvg(x, y, w, h, fill))
        else if (thing === 'book') body.push(bookSvg(x, y, w, h, fill))
        else if (thing === 'bag') body.push(bagSvg(x + w / 2, y + h, w / 100, fill))
        else if (thing === 'chair') body.push(chairSvg(x + w / 2, y + h, w / 112, fill))
        else throw new Error(`${sc.asset}: no drawing for thing "${thing}"`)
        used(e, 'thing', 'colour')
        hot.set(e, it.hot ?? [x + w / 2, y + h / 2])
        break
      }
      case 'shape': {
        const v = valueOf(it.entity!, 'shape')
        if (v !== 'rectangle') throw new Error(`${sc.asset}: no drawing for shape "${v}"`)
        body.push(rect(x - it.w! / 2, y - it.h! / 2, it.w!, it.h!, it.colour ?? '#7fc4e8', 10, 7))
        used(it.entity!, 'shape')
        break
      }
      case 'ball-chair': {
        const v = valueOf(it.entity!, 'position')
        body.push(chairSvg(x, y, s, it.colour ?? '#9b6a43'))
        if (v === 'under') body.push(ballSvg(x, y - 28 * s, 25 * s, '#fa902a'))
        else if (v === 'on') body.push(ballSvg(x, y - 100 * s, 25 * s, '#fa902a'))
        else throw new Error(`${sc.asset}: no drawing for position "${v}"`)
        used(it.entity!, 'position')
        break
      }
      case 'books': {
        const n = NUMBER[valueOf(it.entity!, 'count')!]
        const cs = ['#ed4c3d', '#368ee8', '#5dba5b', '#f9d238', '#9a59da']
        if (!n) throw new Error(`${sc.asset}: count`)
        body.push(rect(x - 20, y, n * (it.w! + 30) + 10, 18, '#c98f5a', 3))
        for (let i = 0; i < n; i++) body.push(bookSvg(x + i * (it.w! + 30), y - it.h!, it.w!, it.h!, cs[i]))
        used(it.entity!, 'count')
        break
      }
      case 'chairs': {
        const n = NUMBER[valueOf(it.entity!, 'count')!]
        if (it.at!.length !== n) throw new Error(`${sc.asset}: ${n} chairs in the fact, ${it.at!.length} in the scene`)
        // Drawn by the items that stand on them (a person sitting) or here.
        for (const [cx, cy] of it.at!) if (!sc.items.some((p) => p.kind === 'person' && p.x === cx && p.y === cy && p.seat === 'chair')) body.push(chairSvg(cx, cy, s, it.colour ?? '#4aa3df'))
        used(it.entity!, 'count')
        break
      }
      case 'on-table': {
        const v = valueOf(it.entity!, 'thing on')
        if (v !== 'book') throw new Error(`${sc.asset}: no drawing for "${v}" on the table`)
        body.push(bookSvg(x, y, it.w!, it.h!, it.colour ?? '#9a59da'))
        used(it.entity!, 'thing on')
        break
      }
      case 'under-chair': {
        const v = valueOf(it.entity!, 'thing')
        const chairs = sc.items.find((c) => c.kind === 'chairs')!
        const [cx, cy] = chairs.at![it.chair!]
        if (v !== 'bag') throw new Error(`${sc.asset}: no drawing for "${v}" under a chair`)
        body.push(bagSvg(cx, cy - 2, 0.37 * (chairs.s ?? 1), it.colour ?? '#4fb3a9'))
        used(it.entity!, 'thing')
        break
      }
      case 'paper': body.push(poly([[x, y], [x + it.w!, y], [x + it.w! + 8, y + it.h!], [x - 8, y + it.h!]], '#ffffff', 3) + scribble(x + 6, y + 8, it.w! - 16, 2, 10, '#5b6b7d', 2)); break
      case 'plant': {
        body.push(plantSvg(x, y))
        const parts = Object.keys(it.boxes!).map((e) => valueOf(e, 'part'))
        if ([...parts].sort().join() !== 'flower,leaf,roots,stem') throw new Error(`${sc.asset}: the plant needs flower, leaf, roots and stem boxes, has ${parts}`)
        const anchor: Record<string, Pt> = { flower: [x - 40, y - 400], leaf: [x + 90, y - 160], stem: [x, y - 60], roots: [x + 40, y + 70] }
        for (const [e, [bx, by]] of Object.entries(it.boxes!)) {
          const a = anchor[valueOf(e, 'part')!]
          body.push(line(a, [bx + (bx < x ? 90 : -90), by], 4), circle(a[0], a[1], 7, INK, 0), rect(bx - 90, by - 30, 180, 60, '#ffffff', 14, 4))
          used(e, 'part')
          hot.set(e, [bx, by])
        }
        break
      }
      default: throw new Error(`${sc.asset}: unknown item kind ${it.kind}`)
    }
  }
  const [w, h] = sc.size
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body.join('')}</svg>\n`
  if (/<\s*(text|title|desc|script)\b|href\s*=|\sid\s*=/i.test(svg)) throw new Error(`${sc.asset}: forbidden element or attribute`)
  if (svg.length > 40_000) throw new Error(`${sc.asset}: ${svg.length} bytes, over 40 KB`)
  return { svg, hot, shown: [...shown] }
}

// ---------- Run ----------

const only = process.argv.slice(2)
const regFile = `${DIR}/asset-registry.json`
const reg = JSON.parse(readFileSync(regFile, 'utf8')) as { assets: Asset[] }
const factFile = JSON.parse(readFileSync(`${DIR}/facts.json`, 'utf8')) as { facts: Fact[] }
const scenes = readdirSync(`${DIR}/scenes`).filter((f) => f.endsWith('.json') && (!only.length || only.some((o) => f.startsWith(o)))).sort()
for (const f of scenes) {
  const sc = JSON.parse(readFileSync(`${DIR}/scenes/${f}`, 'utf8')) as Scene
  const { svg, hot, shown } = draw(sc)
  const out = `public/content/mock-tests/v1/${sc.file}`
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, svg)
  for (const fact of factFile.facts) {
    const p = hot.get(fact.entity)
    if (fact.spot && p) fact.spot.at = [Math.round((p[0] / sc.size[0]) * 1000) / 1000, Math.round((p[1] / sc.size[1]) * 1000) / 1000]
  }
  const sha = createHash('sha256').update(svg).digest('hex')
  const old = reg.assets.find((a) => a.id === sc.asset)
  const entry: Asset = {
    id: sc.asset, path: `/content/mock-tests/v1/${sc.file}`, sha256: sha, origin: 'self-made', licence: 'Own work for Little Explorer (drawn from facts by scripts/mock-art.ts)',
    tool: 'scripts/mock-art.ts', alt: sc.alt, facts: shown.sort(), status: old && old.sha256 === sha ? old.status : 'draft',
  }
  if (old) Object.assign(old, entry)
  else reg.assets.push(entry)
  console.log(`${out}: ${svg.length} bytes, ${shown.length} facts`)
}
writeFileSync(`${DIR}/facts.json`, `${JSON.stringify(factFile, null, 2)}\n`)
writeFileSync(regFile, `${JSON.stringify(reg, null, 2)}\n`)
