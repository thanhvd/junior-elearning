// node scripts/word-art.ts  (openspec change word-garden-science, design D7)
// Draws one self-made colour picture per Science word of the Word Garden into public/content/words/science/v1/w{nn}.svg,
// in the order of src/content/words/science.json (the registry says which word each file shows and what else it shows).
// Output: no <text>, <title>, <desc> or <script>, no links, no ids, no letters. No dependency.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import type { Pt } from './art-kit.ts'
import { INK, T, ballSvg, circle, ellipse, group, line, path, person, poly, r1, rect, star } from './art-kit.ts'

const W = 600
const H = 450
const OUT = 'public/content/words/science/v1'
const GREY = '#dfe4ea'
const GREEN = '#5dba5b'
const LEAF = '#6cc05e'

const bg = (sky = '#f4fafd') => `<rect width="${W}" height="${H}" rx="28" fill="${sky}"/>`
const grass = (y = 360) => `<rect y="${y}" width="${W}" height="${H - y}" fill="#bfe3a8"/><rect y="${y - 4}" width="${W}" height="8" fill="#93cd6f"/>`
const soil = (y: number) => `<rect y="${y}" width="${W}" height="${H - y}" fill="#a8774f"/><rect y="${y - 4}" width="${W}" height="8" fill="#7dbb5c"/>`
/** Sound lines: arcs opening to the right (dir 1) or left (dir -1) of (cx, cy). */
function waves(cx: number, cy: number, n: number, r0: number, dr: number, sw = 5, dir = 1, colour = INK) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const r = r0 + i * dr, a = (40 * Math.PI) / 180
    d += `M${r1(cx + dir * r * Math.cos(a))} ${r1(cy - r * Math.sin(a))} A${r1(r)} ${r1(r)} 0 0 ${dir > 0 ? 1 : 0} ${r1(cx + dir * r * Math.cos(a))} ${r1(cy + r * Math.sin(a))} `
  }
  return `<path d="${d.trim()}" fill="none" stroke="${colour}" stroke-width="${sw}" stroke-linecap="round"/>`
}
const arrow = (a: Pt, b: Pt, sw = 6, colour = '#368ee8') => {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), k = 18
  const p1: Pt = [b[0] - k * Math.cos(ang - 0.5), b[1] - k * Math.sin(ang - 0.5)], p2: Pt = [b[0] - k * Math.cos(ang + 0.5), b[1] - k * Math.sin(ang + 0.5)]
  return line(a, b, sw, colour) + `<polygon points="${r1(b[0])},${r1(b[1])} ${r1(p1[0])},${r1(p1[1])} ${r1(p2[0])},${r1(p2[1])}" fill="${colour}"/>`
}
const note = (x: number, y: number, c: string) => ellipse(x, y, 16, 12, c, 4, -20) + line([x + 14, y - 4], [x + 14, y - 62], 5) + path(`M${x + 14} ${y - 62} q20 8 22 30`, 'none', 5)
const drum = (x: number, y: number, w: number, h: number) =>
  rect(x, y + h * 0.15, w, h * 0.85, '#ed4c3d', 10) + path(Array.from({ length: 4 }, (_, i) => `M${r1(x + (i * w) / 4)} ${r1(y + h * 0.22)} L${r1(x + ((i + 0.5) * w) / 4)} ${r1(y + h * 0.92)} L${r1(x + ((i + 1) * w) / 4)} ${r1(y + h * 0.22)}`).join(' '), 'none', 3) + ellipse(x + w / 2, y + h * 0.15, w / 2, h * 0.14, '#fff6df')
  + line([x + w * 0.7, y - h * 0.3], [x + w * 0.55, y + h * 0.08], 6) + circle(x + w * 0.72, y - h * 0.32, 9, '#f9d238', 3)
const spoon = (x: number, y: number, s: number, fill = '#c9d1d9') => group(x, y, s,
  ellipse(0, 0, 46, 66, fill, 4, -30) + path('M28 50 Q48 140 92 230 Q104 250 88 256 Q74 262 66 240 Q34 150 14 60', fill, 4) + ellipse(-10, -16, 12, 26, '#ffffff', 0, -30))
const cloth = (x: number, y: number, w: number, h: number, c: string) =>
  path(`M${x} ${y + 10} Q${x + w * 0.25} ${y - 12} ${x + w * 0.5} ${y + 8} Q${x + w * 0.75} ${y + 26} ${x + w} ${y} L${x + w - 10} ${y + h} Q${x + w * 0.5} ${y + h + 22} ${x + 8} ${y + h - 6} Z`, c)
const sheet = (x: number, y: number, w: number, h: number, c = '#ffffff') => poly([[x, y], [x + w - 46, y], [x + w, y + 46], [x + w, y + h], [x, y + h]], c) + poly([[x + w - 46, y], [x + w - 46, y + 46], [x + w, y + 46]], '#e6eaef', 3)
const hand = (x: number, y: number, rot: number, s = 1) => group(x, y, s, `<g transform="rotate(${rot})">${rect(-22, -26, 44, 52, '#f2c9a0', 18, 4)}${rect(-26, -14, 14, 30, '#f2c9a0', 7, 3.5)}</g>`)
const band = (x1: number, x2: number, y: number, thick: number, c = '#f9a826') => `<path d="M${x1} ${y} L${x2} ${y}" stroke="${INK}" stroke-width="${thick + 8}" stroke-linecap="round"/><path d="M${x1} ${y} L${x2} ${y}" stroke="${c}" stroke-width="${thick}" stroke-linecap="round"/>`
const sponge = (x: number, y: number, w: number, h: number) => rect(x, y, w, h, '#f9d238', 16) + [[0.2, 0.3], [0.5, 0.25], [0.78, 0.4], [0.3, 0.68], [0.62, 0.7], [0.85, 0.75]].map(([a, b]) => ellipse(x + w * a, y + h * b, 9, 7, '#e3b23c', 0)).join('')
const drop = (x: number, y: number, s = 1) => path(`M${x} ${y - 18 * s} Q${x + 13 * s} ${y} ${x} ${y + 8 * s} Q${x - 13 * s} ${y} ${x} ${y - 18 * s} Z`, '#56b4ef', 3)
const brick = (x: number, y: number, w: number, h: number) => rect(x, y, w, h, '#c8553d', 6) + line([x + w * 0.5, y], [x + w * 0.5, y + h * 0.5], 3) + line([x, y + h * 0.5], [x + w, y + h * 0.5], 3) + line([x + w * 0.25, y + h * 0.5], [x + w * 0.25, y + h], 3) + line([x + w * 0.75, y + h * 0.5], [x + w * 0.75, y + h], 3)
const box = (x: number, y: number, w: number, h: number) => rect(x, y, w, h, '#c98f5a', 6) + line([x, y + h * 0.3], [x + w, y + h * 0.3], 3) + line([x + w * 0.5, y], [x + w * 0.5, y + h * 0.3], 3)
const child = (x: number, y: number, s: number, extra: Partial<Parameters<typeof person>[0]> = {}) =>
  group(x, y, s, person({ pose: 'stand', arms: 'down', skin: '#f2c9a0', hair: '#5a3a22', hairStyle: 'short', top: 'tshirt', topColour: '#368ee8', bottom: 'shorts', bottomColour: '#2f5f8f', shoes: '#333333', ...extra }))
/** A plant with roots in the soil; one part in colour (the rest pale) and an arrow at it. */
function plantPart(part: 'roots' | 'stem' | 'leaf' | 'flower') {
  const c = (p: string, on: string) => (p === part ? on : GREY)
  const cx = 300, g = 330
  const roots = `<path d="M${cx} ${g} L${cx} ${g + 70} M${cx} ${g + 14} Q${cx - 40} ${g + 40} ${cx - 70} ${g + 90} M${cx} ${g + 24} Q${cx + 50} ${g + 50} ${cx + 76} ${g + 96} M${cx} ${g + 50} Q${cx - 20} ${g + 80} ${cx - 34} ${g + 118} M${cx} ${g + 50} Q${cx + 18} ${g + 84} ${cx + 30} ${g + 120}" fill="none" stroke="${part === 'roots' ? '#7a4a2a' : '#c9b8a6'}" stroke-width="${part === 'roots' ? 9 : 6}" stroke-linecap="round"/>`
  const stem = rect(cx - 9, g - 210, 18, 210, c('stem', GREEN), 6, 4)
  const leaf = (y: number, dir: number, on: boolean) => ellipse(cx + dir * 62, y, 58, 24, on ? LEAF : GREY, 4, dir * -24) + path(`M${cx + dir * 10} ${y} Q${cx + dir * 62} ${y - 4} ${cx + dir * 108} ${y - 22}`, 'none', 3)
  const flower = [0, 1, 2, 3, 4, 5].map((i) => ellipse(cx + Math.cos((i * Math.PI) / 3) * 40, g - 240 + Math.sin((i * Math.PI) / 3) * 40, 32, 21, c('flower', '#f474ad'), 4, i * 60)).join('') + circle(cx, g - 240, 26, c('flower', '#f9d238'), 4)
  const at: Record<typeof part, [Pt, Pt]> = { roots: [[480, 440], [384, 418]], stem: [[470, 250], [322, 230]], leaf: [[100, 150], [200, 178]], flower: [[480, 100], [362, 104]] }
  return soil(g) + roots + stem + leaf(g - 90, 1, false) + leaf(g - 140, -1, part === 'leaf') + flower + arrow(...at[part], 8, '#ed4c3d')
}
const sparkle = (x: number, y: number, r: number) => poly(star(x, y, r, r * 0.35), '#ffffff', 3)

const D: Record<string, () => string> = {
  // Living things
  'U1A-living': () => bg() + grass() + T.tree(40, 90, 280, 280, LEAF) + T.bird(160, 120, 110, 80, '#f9a826') + rect(420, 300, 12, 62, GREEN, 4, 3) + [0, 1, 2, 3, 4].map((i) => ellipse(426 + Math.cos((i * 2 * Math.PI) / 5) * 26, 284 + Math.sin((i * 2 * Math.PI) / 5) * 26, 20, 13, '#f474ad', 3.5, i * 72)).join('') + circle(426, 284, 15, '#f9d238', 3.5),
  'U1A-non-living': () => bg() + grass(380) + T.rock(40, 260, 170, 120, '#9aa5b1') + T.chair(240, 150, 150, 230, '#368ee8') + T.cup(440, 250, 110, 130, ''),
  'U1A-animal': () => bg('#e3f4fd') + T.fish(130, 120, 340, 210, '#fa902a') + circle(500, 110, 14, '#ffffff', 3) + circle(530, 70, 9, '#ffffff', 3),
  'U1A-plant': () => bg() + grass() + T.tree(150, 40, 300, 330, LEAF),
  'U1A-grow': () => bg() + grass() + group(110, 360, 0.28, plantKid()) + group(300, 360, 0.5, plantKid()) + group(490, 360, 0.75, plantKid()) + arrow([150, 400], [460, 400], 6),
  // Plant parts and what plants need
  'U1C-roots': () => bg() + plantPart('roots'),
  'U1C-stem': () => bg() + plantPart('stem'),
  'U1C-leaf': () => bg() + plantPart('leaf'),
  'U1C-flower': () => bg() + plantPart('flower'),
  'U1D-light': () => bg('#e3f4fd') + T.sun(150, 75, 300, 300, ''),
  'U1D-water': () => bg() + group(90, 120, 1, path('M0 60 L180 60 L170 220 L10 220 Z', '#5dba5b') + path('M180 90 L300 20 L312 36 L190 120', '#5dba5b') + path('M20 60 Q90 -20 160 60', 'none', 8) + ellipse(306, 28, 16, 22, '#5dba5b', 4, -60)) + [[440, 190], [470, 250], [430, 300], [490, 330], [455, 380]].map(([x, y]) => drop(x, y, 1.3)).join(''),
  // Sound
  'U2A-sound': () => bg() + note(170, 300, '#9a59da') + note(300, 200, '#368ee8') + note(430, 290, '#ed4c3d') + waves(300, 330, 3, 40, 26, 4, 1, '#9aa5b1') + waves(300, 330, 3, 40, 26, 4, -1, '#9aa5b1'),
  'U2A-sound-source': () => bg() + drum(160, 200, 200, 170) + waves(380, 270, 3, 40, 34, 6),
  'U2A-hear': () => bg() + path('M330 90 C470 70 500 230 420 290 C390 312 400 360 350 370 C310 378 300 340 316 320', '#f2c9a0', 6) + path('M360 160 C420 150 430 220 390 240 C370 250 380 280 360 290', 'none', 5) + waves(250, 230, 3, 30, 34, 6, 1, '#368ee8'),
  'U2A-loud': () => bg() + grass(400) + child(150, 400, 1, { reach: [-44, -228], arms: 'reach', eyesDown: true }) + rect(380, 200, 110, 200, '#4a5568', 14) + circle(435, 260, 34, '#9aa5b1') + circle(435, 350, 26, '#9aa5b1') + waves(380, 290, 3, 60, 40, 10, -1, '#ed4c3d'),
  'U2A-quiet': () => bg() + grass(400) + child(300, 400, 1.15, { reach: [6, -208], arms: 'reach' }) + waves(340, 180, 1, 30, 0, 3, 1, '#9aa5b1'),
  'U2A-near': () => bg() + grass(380) + T.tree(300, 60, 230, 320, LEAF) + child(250, 380, 0.95),
  'U2A-far-away': () => bg() + grass(250) + poly([[180, 450], [420, 450], [312, 252], [288, 252]], '#e8d8b8', 0) + T.tree(288, 200, 30, 50, LEAF) + child(130, 440, 0.75),
  // Materials
  'U3A-wood': () => bg() + poly([[150, 170], [210, 110], [470, 110], [410, 170]], '#e0a96d') + poly([[410, 170], [470, 110], [470, 290], [410, 350]], '#b07a46') + rect(150, 170, 260, 180, '#c98f5a', 0) + path('M170 210 q80 -14 220 0 M170 260 q100 16 220 0 M170 310 q80 -12 220 0', 'none', 3).replace(`stroke="${INK}"`, 'stroke="#8a5a32"'),
  'U3A-plastic': () => bg() + T.plasticbottle(220, 50, 160, 360, '#7cc6f2'),
  'U3A-metal': () => bg() + spoon(240, 130, 1.1),
  'U3A-paper': () => bg() + sheet(170, 60, 260, 330),
  'U3A-glass': () => bg() + T.cup(200, 90, 200, 280, ''),
  'U3A-fabric': () => bg() + cloth(120, 110, 360, 230, '#f474ad') + [[0.25, 0.35], [0.5, 0.5], [0.75, 0.35], [0.35, 0.75], [0.65, 0.75]].map(([a, b]) => circle(120 + 360 * a, 110 + 230 * b, 14, '#ffffff', 3)).join(''),
  'U3A-rubber': () => bg() + ballSvg(300, 230, 130, '#ed4c3d'),
  'U3A-stone': () => bg() + grass(380) + T.rock(110, 200, 240, 180, '#9aa5b1') + T.rock(330, 290, 150, 90, '#b8c0c8') + T.rock(470, 330, 80, 50, '#8a949e'),
  // Properties
  'U3C-hard': () => bg() + T.rock(150, 200, 300, 200, '#9aa5b1') + hand(300, 140, 180, 1.8) + arrow([300, 30], [300, 80], 7),
  'U3C-soft': () => bg() + [[220, 260, 80], [310, 220, 90], [390, 270, 80], [300, 300, 90]].map(([x, y, r]) => circle(x, y, r, '#ffffff', 4)).join('') + circle(300, 300, 70, '#ffffff', 0) + path('M250 232 q50 34 100 0', 'none', 4) + hand(300, 170, 180, 1.8),
  'U3C-rough': () => bg() + rect(140, 90, 320, 280, '#c9a56a', 10) + Array.from({ length: 13 }, (_, i) => line([140 + 12 + i * 23.5, 92], [140 + 12 + i * 23.5, 368], 4, '#8a6a3a') + line([142, 102 + i * 21], [458, 102 + i * 21], 4, '#8a6a3a')).join(''),
  'U3C-smooth': () => bg() + path('M110 150 Q220 90 330 150 T520 140 L500 320 Q400 370 300 320 T100 330 Z', '#9a59da') + path('M150 190 Q260 150 360 200 T480 190', 'none', 4).replace(`stroke="${INK}"`, 'stroke="#c9a3f0"') + path('M150 260 Q260 230 360 270 T480 260', 'none', 4).replace(`stroke="${INK}"`, 'stroke="#c9a3f0"'),
  'U3C-shiny': () => bg('#2f3b4c') + spoon(240, 130, 1.1, '#dfe6ee') + sparkle(200, 110, 30) + sparkle(380, 90, 22) + sparkle(400, 330, 26) + sparkle(160, 300, 18),
  'U3C-dull': () => bg() + poly([[150, 110], [430, 90], [450, 360], [170, 380]], '#d9c9a8') + path('M200 160 L260 230 L230 310 M330 140 L300 220 L380 290', 'none', 3).replace(`stroke="${INK}"`, 'stroke="#b8a682"'),
  // More properties
  'U3D-flexible': () => bg() + `<path d="M120 300 Q300 40 480 300" fill="none" stroke="${INK}" stroke-width="38" stroke-linecap="round"/><path d="M120 300 Q300 40 480 300" fill="none" stroke="#5dba5b" stroke-width="28" stroke-linecap="round"/>` + hand(120, 330, 0) + hand(480, 330, 0),
  'U3D-rigid': () => bg() + brick(150, 170, 300, 130) + hand(150, 330, 0, 1.4) + hand(450, 330, 0, 1.4) + arrow([150, 110], [150, 150], 6) + arrow([450, 110], [450, 150], 6) + arrow([300, 400], [300, 320], 6),
  'U3D-strong': () => bg() + rect(60, 40, 480, 26, '#9b6a43', 6) + `<path d="M300 66 L300 250" stroke="${INK}" stroke-width="20"/><path d="M300 66 L300 250" stroke="#e0b870" stroke-width="12"/>` + box(190, 250, 220, 160) + rect(250, 300, 100, 70, '#4a5568', 8) + circle(300, 300, 14, 'none', 6),
  'U3D-weak': () => bg() + poly([[100, 120], [290, 110], [270, 170], [300, 230], [260, 290], [290, 360], [110, 370]], '#ffffff') + poly([[340, 110], [500, 120], [490, 370], [330, 360], [300, 290], [340, 230], [310, 170]], '#ffffff') + arrow([240, 240], [180, 240], 5) + arrow([360, 240], [420, 240], 5),
  'U3D-transparent': () => bg() + ballSvg(300, 250, 70, '#ed4c3d') + `<rect x="160" y="80" width="280" height="300" rx="10" fill="#bfe6f8" fill-opacity="0.35" stroke="${INK}" stroke-width="5"/>` + line([190, 110], [230, 180], 8, '#ffffff') + line([200, 200], [220, 236], 8, '#ffffff'),
  'U3D-waterproof': () => bg('#dbe7f0') + path('M120 220 Q300 30 480 220 Q450 196 420 220 Q390 196 360 220 Q330 196 300 220 Q270 196 240 220 Q210 196 180 220 Q150 196 120 220 Z', '#ed4c3d') + `<path d="M300 220 L300 380 Q300 410 270 404" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>` + [[100, 90], [170, 60], [440, 70], [510, 110], [80, 170], [520, 180], [60, 280], [540, 300]].map(([x, y]) => drop(x, y)).join(''),
  'U3D-absorbent': () => bg() + ellipse(300, 370, 230, 36, '#9fd3f2', 4) + sponge(180, 220, 240, 130) + drop(260, 200) + drop(330, 180) + arrow([300, 160], [300, 210], 5),
  // Changing shapes
  'U3F-bend': () => bg() + T['straw-bent'](170, 100, 260, 260, '#f474ad'),
  'U3F-twist': () => bg() + T['towel-twisted'](110, 190, 380, 90, '#368ee8') + hand(90, 235, -90) + hand(510, 235, 90),
  'U3F-stretch': () => bg() + band(150, 450, 225, 20) + hand(120, 225, -90) + hand(480, 225, 90) + arrow([110, 300], [40, 300], 6) + arrow([490, 300], [560, 300], 6),
  'U3F-compress': () => bg() + sponge(220, 170, 160, 110) + hand(190, 225, -90) + hand(410, 225, 90) + arrow([60, 330], [150, 330], 6) + arrow([540, 330], [450, 330], 6),
  'U3F-elastic': () => bg() + line([300, 60], [300, 390], 3, '#c9d1d9') + band(50, 250, 200, 16) + arrow([80, 260], [40, 260], 5) + arrow([220, 260], [260, 260], 5) + band(410, 490, 200, 16) + arrow([370, 260], [410, 260], 5) + arrow([530, 260], [490, 260], 5),
  // Rubbish
  'U3G-litter': () => bg() + grass(330) + rect(360, 170, 140, 190, '#5a6b7c', 10) + rect(350, 160, 160, 26, '#4a5568', 8) + T.can(160, 330, 50, 80, '#ed4c3d') + circle(270, 380, 26, '#ffffff') + path('M60 400 q20 -40 50 -10 q20 -30 40 0', '#f9d238', 4),
  'U3G-reuse': () => bg() + T.plasticbottle(70, 90, 140, 300, '#7cc6f2') + arrow([240, 260], [330, 260], 8) + rect(370, 250, 160, 140, '#7cc6f2', 12) + rect(380, 256, 140, 30, '#a8774f', 6) + group(450, 260, 0.35, plantKid()),
  'U3G-recycle': () => bg() + rect(170, 140, 260, 260, GREEN, 18) + rect(150, 110, 300, 40, '#4f9d45', 10) + recycleArrows(300, 275, 80),
}

/** A small potted-less plant (stem, two leaves, flower), feet at 0. */
function plantKid() {
  return rect(-12, -300, 24, 300, GREEN, 8, 5) + ellipse(60, -150, 70, 28, LEAF, 5, -24) + ellipse(-60, -210, 70, 28, LEAF, 5, 24) + [0, 1, 2, 3, 4, 5].map((i) => ellipse(Math.cos((i * Math.PI) / 3) * 48, -330 + Math.sin((i * Math.PI) / 3) * 48, 38, 25, '#f474ad', 5, i * 60)).join('') + circle(0, -330, 30, '#f9d238', 5)
}
/** Three chasing arrows round a circle (the recycling sign, drawn as shapes). */
function recycleArrows(cx: number, cy: number, r: number) {
  return [0, 1, 2].map((i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3 + 0.25, b = a + 1.5
    const P = (t: number): Pt => [cx + r * Math.cos(t), cy + r * Math.sin(t)]
    const [x0, y0] = P(a), [x1, y1] = P(b), tip = P(b + 0.32), side = (k: number): Pt => [x1 + Math.cos(b) * k, y1 + Math.sin(b) * k]
    return `<path d="M${r1(x0)} ${r1(y0)} A${r} ${r} 0 0 1 ${r1(x1)} ${r1(y1)}" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>`
      + poly([side(-24), side(24), tip], '#ffffff', 0)
  }).join('')
}

const reg = JSON.parse(readFileSync('src/content/words/science.json', 'utf8')) as { words: { id: string; image: string }[] }
mkdirSync(OUT, { recursive: true })
for (const w of reg.words) {
  const draw = D[w.id]
  if (!draw) throw new Error(`no drawing for ${w.id}`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${draw()}</svg>\n`
  if (/<(text|title|desc|script)\b/.test(svg)) throw new Error(`${w.id}: forbidden element`)
  writeFileSync(`public${w.image}`, svg)
}
console.log(`${reg.words.length} pictures → ${OUT}`)
