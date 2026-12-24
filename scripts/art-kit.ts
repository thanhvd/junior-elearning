// Drawing kit shared by scripts/mock-art.ts (Mock Tests 3–7) and scripts/word-art.ts (Word Garden): the ink, paint,
// shape helpers, people and the T library of things. Pure string builders, no I/O, no dependency.
export type Pt = [number, number]
export interface Look {
  skin?: string; hair?: string; hairStyle?: 'short' | 'long' | 'bunches'; top?: 'tshirt' | 'shirt' | 'dress'; topColour?: string; bottom?: 'shorts' | 'trousers'; bottomColour?: string; shoes?: string; chair?: string
  /** Tall boots instead of shoes (a clothes fact), a hat or cap (clothes or colour fact), headphones (listening to music). */
  boots?: string; head?: 'hat' | 'cap' | 'phones'; headColour?: string
}

export const INK = '#2f3b4c'
export const PAINT: Record<string, string> = {
  purple: '#9a59da', yellow: '#f9d238', blue: '#368ee8', orange: '#fa902a', green: '#5dba5b', pink: '#f474ad', red: '#ed4c3d',
  brown: '#9b6a43', white: '#ffffff', grey: '#9aa5b1', black: '#333333',
}
export const NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
export const r1 = (n: number) => Math.round(n * 10) / 10
export const pts = (list: Pt[]) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')
export const stroke = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`
export const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 0, sw = 4) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}" ${stroke(sw)}/>`
export const circle = (x: number, y: number, r: number, fill: string, sw = 4) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${fill}" ${sw ? stroke(sw) : 'stroke="none"'}/>`
export const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, sw = 4, rot = 0) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}" ${sw ? stroke(sw) : 'stroke="none"'}${rot ? ` transform="rotate(${rot} ${r1(x)} ${r1(y)})"` : ''}/>`
export const path = (d: string, fill = 'none', sw = 4) => `<path d="${d}" fill="${fill}" ${stroke(sw)}/>`
export const poly = (list: Pt[], fill: string, sw = 4) => `<polygon points="${pts(list)}" fill="${fill}" ${stroke(sw)}/>`
export const line = (a: Pt, b: Pt, sw = 4, colour = INK) => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${colour}" stroke-width="${sw}" stroke-linecap="round"/>`
export const group = (x: number, y: number, s: number, body: string) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${s})">${body}</g>`

/** Handwriting-like loops (no letters): rows of small joined curls. */
export function scribble(x: number, y: number, w: number, rows: number, gap: number, colour: string, sw = 4) {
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

export interface PersonOpts extends Look {
  pose: 'stand' | 'sit' | 'cushion' | 'jump' | 'run' | 'kick'
  arms: 'down' | 'clap' | 'up' | 'book' | 'reach' | 'feed' | 'catch' | 'throw' | 'cut' | 'puppet' | 'run' | 'kick'
  reach?: Pt; tool?: 'chalk' | 'crayon' | 'pencil'; eyesDown?: boolean
}

export function arm(sh: Pt, el: Pt, hand: Pt, skin: string, sleeve: string, long: boolean) {
  const d = `M${sh[0]} ${sh[1]} Q${el[0]} ${el[1]} ${hand[0]} ${hand[1]}`
  const sl = long ? d : `M${sh[0]} ${sh[1]} L${r1(sh[0] + (el[0] - sh[0]) * 0.7)} ${r1(sh[1] + (el[1] - sh[1]) * 0.7)}`
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${skin}" stroke-width="14" stroke-linecap="round"/>`
    + `<path d="${sl}" fill="none" stroke="${INK}" stroke-width="25" stroke-linecap="round"/><path d="${sl}" fill="none" stroke="${sleeve}" stroke-width="18" stroke-linecap="round"/>`
    + circle(hand[0], hand[1], 9, skin, 3.5)
}

export function person(o: PersonOpts): string {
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
    else if (o.pose === 'run' || o.pose === 'kick') {
      // run: the left foot on the ground, the right one kicked up behind; kick: standing on the left leg, the right leg out
      // to the side at the ball.
      const d = o.pose === 'run' ? 'M-14 -100 L-26 -52 L-34 -10 M14 -100 L40 -64 L58 -84' : 'M-14 -100 L-16 -54 L-16 -10 M14 -100 L52 -70 L84 -50'
      out.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${legC}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>`)
      out.push(ellipse(o.pose === 'run' ? -38 : -16, -6, 17, 9, shoe), o.pose === 'run' ? ellipse(64, -88, 16, 9, shoe, 4, -30) : ellipse(92, -46, 17, 9, shoe, 4, 30))
    }
    else out.push(rect(-24, knee, 18, foot - knee - 6, legC, 6, 3.5), rect(6, knee, 18, foot - knee - 6, legC, 6, 3.5))
    if (o.pose !== 'run' && o.pose !== 'kick') out.push(ellipse(-15, foot - 6, 17, 9, shoe), ellipse(15, foot - 6, 17, 9, shoe))
    if (o.boots && o.pose === 'stand') out.push(path('M-27 -60 L-5 -60 L-4 -10 Q-4 2 -16 2 L-34 2 Q-38 -4 -30 -10 Z', o.boots, 3.5), path('M27 -60 L5 -60 L4 -10 Q4 2 16 2 L34 2 Q38 -4 30 -10 Z', o.boots, 3.5), line([-27, -48], [-5, -48], 3), line([27, -48], [5, -48], 3))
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
  const ARMS: Partial<Record<PersonOpts['arms'], [Pt, Pt, Pt, Pt]>> = {
    feed: [[-52, t(-142)], [-32, t(-128)], [58, t(-150)], [74, t(-120)]],
    catch: [[-52, t(-146)], [-28, t(-158)], [52, t(-146)], [28, t(-158)]],
    throw: [[-56, t(-150)], [-66, t(-118)], [64, t(-222)], [60, t(-266)]],
    run: [[-54, t(-150)], [-42, t(-126)], [54, t(-158)], [64, t(-196)]],
    kick: [[-62, t(-170)], [-88, t(-160)], [62, t(-170)], [86, t(-180)]],
    cut: [[-52, t(-140)], [-36, t(-152)], [52, t(-140)], [30, t(-152)]],
    puppet: [[-44, t(-140)], [-48, t(-104)], [64, t(-202)], [60, t(-236)]],
  }
  const set = ARMS[o.arms]
  if (set) { L = [set[0], set[1]]; R = [set[2], set[3]] }
  out.push(arm(sl, L[0], L[1], skin, sleeve, long), arm(sr, R[0], R[1], skin, sleeve, long))
  const motion = (pts2: [Pt, Pt][]) => path(pts2.map(([a, b]) => `M${r1(a[0])} ${r1(a[1])} L${r1(b[0])} ${r1(b[1])}`).join(' '), 'none', 3.5)
  if (o.arms === 'feed') {
    out.push(path(`M-62 ${t(-134)} Q-32 ${t(-100)} -2 ${t(-134)} Z`, '#c98f5a', 3.5), circle(-32, t(-130), 9, skin, 3.5))
    out.push(...[[78, -98], [90, -76], [72, -64], [86, -44], [76, -26]].map(([gx, gy]) => circle(gx, t(gy), 3.5, '#e3b23c', 2)))
  }
  if (o.arms === 'catch') out.push(motion([[[-104, t(-236)], [-64, t(-196)]], [[-92, t(-260)], [-52, t(-220)]], [[-118, t(-206)], [-78, t(-176)]]]), ballSvg(0, t(-166), 24, '#fa902a'), circle(-28, t(-158), 9, skin, 3.5), circle(28, t(-158), 9, skin, 3.5))
  if (o.arms === 'throw') out.push(path(`M66 ${t(-276)} Q84 ${t(-318)} 102 ${t(-322)}`, 'none', 3).replace('/>', ' stroke-dasharray="6 8"/>'), ballSvg(124, t(-326), 22, '#fa902a'), motion([[[96, t(-346)], [110, t(-352)]], [[92, t(-322)], [100, t(-326)]]]))
  if (o.arms === 'run') out.push(motion([[[-90, t(-180)], [-130, t(-180)]], [[-86, t(-140)], [-136, t(-140)]], [[-80, t(-100)], [-120, t(-100)]]]))
  if (o.arms === 'kick') out.push(ballSvg(122, -40, 24, '#fa902a'), motion([[[154, -56], [186, -56]], [[156, -38], [196, -38]], [[154, -20], [186, -20]]]))
  if (o.arms === 'cut') {
    out.push(poly([[-90, t(-180)], [-38, t(-176)], [-40, t(-126)], [-92, t(-130)]], '#ffffff', 3), path(`M-40 ${t(-152)} L-58 ${t(-150)}`, 'none', 2.5))
    out.push(path(`M-6 ${t(-158)} L30 ${t(-150)} M-6 ${t(-146)} L30 ${t(-154)}`, 'none', 3.5), circle(36, t(-142), 7, '#ed4c3d', 3), circle(36, t(-162), 7, '#ed4c3d', 3), circle(-36, t(-152), 9, skin, 3.5))
    out.push(poly([[-70, t(-110)], [-58, t(-112)], [-60, t(-78)], [-72, t(-80)]], '#ffffff', 2.5))
  }
  if (o.arms === 'puppet') out.push(path(`M42 ${t(-196)} L40 ${t(-252)} Q60 ${t(-290)} 80 ${t(-252)} L78 ${t(-196)} Z`, '#9a59da', 3.5), circle(52, t(-258), 6, '#ffffff', 2.5), circle(68, t(-258), 6, '#ffffff', 2.5), circle(53, t(-257), 2.5, INK, 0), circle(67, t(-257), 2.5, INK, 0), path(`M50 ${t(-240)} Q60 ${t(-232)} 70 ${t(-240)}`, '#ed4c3d', 3), path(`M60 ${t(-286)} l-8 -12 M64 ${t(-286)} l6 -14`, 'none', 3))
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
  const hc = o.headColour ?? '#ffffff'
  if (o.head === 'hat') out.push(ellipse(0, hy - 26, 70, 13, hc), path(`M-36 ${hy - 28} Q-38 ${hy - 76} 0 ${hy - 76} Q38 ${hy - 76} 36 ${hy - 28} Z`, hc), path(`M-35 ${hy - 40} Q0 ${hy - 34} 35 ${hy - 40}`, 'none', 3))
  if (o.head === 'cap') out.push(path(`M-38 ${hy - 14} Q-40 ${hy - 54} 0 ${hy - 54} Q40 ${hy - 54} 38 ${hy - 14} Z`, hc), path(`M-8 ${hy - 16} Q40 ${hy - 26} 74 ${hy - 10} Q40 ${hy - 2} -8 ${hy - 10} Z`, hc), circle(0, hy - 54, 5, hc, 3))
  if (o.head === 'phones') {
    out.push(path(`M-42 ${hy} Q-44 ${hy - 58} 0 ${hy - 58} Q44 ${hy - 58} 42 ${hy}`, 'none', 7), rect(-54, hy - 14, 18, 30, '#ed4c3d', 7, 3.5), rect(36, hy - 14, 18, 30, '#ed4c3d', 7, 3.5))
    out.push(path(`M70 ${hy - 40} v-34 l22 -6 v30 M62 ${hy - 40} a8 6 0 1 0 8 0 M84 ${hy - 46} a8 6 0 1 0 8 0`, INK, 3), path(`M-74 ${hy - 30} v-30 l-4 -2 M-82 ${hy - 30} a8 6 0 1 0 8 0`, INK, 3))
  }
  if (o.eyesDown) out.push(path(`M-19 ${hy + 4} q6 5 12 0 M7 ${hy + 4} q6 5 12 0`, 'none', 3.5))
  else out.push(circle(-13, hy + 2, 4.5, INK, 0), circle(13, hy + 2, 4.5, INK, 0))
  out.push(circle(-23, hy + 14, 6, '#f29c9c88', 0), circle(23, hy + 14, 6, '#f29c9c88', 0), path(`M-11 ${hy + 18} Q0 ${hy + 27} 11 ${hy + 18}`, 'none', 3))
  return out.join('')
}

// ---------- Props (absolute coordinates) ----------

export const chairSvg = (x: number, y: number, s: number, c: string) => group(x, y, s,
  rect(-62, -176, 124, 104, c, 10) + rect(-54, -60, 9, 60, c, 3, 3.5) + rect(45, -60, 9, 60, c, 3, 3.5) + rect(-66, -74, 132, 16, c, 5))
export const tableSvg = (x: number, y: number, w: number, h: number) =>
  poly([[x + 20, y - h - 32], [x + w - 20, y - h - 32], [x + w, y - h], [x, y - h]], '#e7b985') + rect(x, y - h, w, 20, '#c98f5a', 3) + rect(x + 16, y - h + 20, 18, h - 20, '#c98f5a', 3) + rect(x + w - 34, y - h + 20, 18, h - 20, '#c98f5a', 3)
export function bagSvg(x: number, y: number, s: number, fill: string) {
  return group(x, y, s, rect(-50, -120, 100, 120, fill, 22) + path('M-24 -120 Q-24 -150 0 -150 Q24 -150 24 -120', 'none', 6) + path('M-50 -88 Q0 -64 50 -88', 'none', 4) + rect(-30, -56, 60, 40, fill, 10, 3.5) + rect(-7, -84, 14, 16, '#ffffff', 3, 3))
}
export const bookSvg = (x: number, y: number, w: number, h: number, c: string) => rect(x, y, w, h, c, 4) + rect(x + w - 10, y + 4, 8, h - 8, '#ffffff', 2, 2.5) + line([x + 12, y + 4], [x + 12, y + h - 4], 3) + rect(x + 22, y + h * 0.25, w * 0.5, h * 0.18, '#ffffff99', 3, 2.5)
export function pencilSvg(x: number, y: number, len: number, h: number, fill: string) {
  return rect(x + h * 1.6, y, len - h * 2.8, h, fill, 2) + line([x + h * 1.6, y + h / 2], [x + len - h * 1.2, y + h / 2], 2.5)
    + poly([[x + h * 1.6, y], [x, y + h / 2], [x + h * 1.6, y + h]], fill === '#ffffff' ? '#ffffff' : '#f3d9b1') + poly([[x + h * 0.5, y + h * 0.34], [x, y + h / 2], [x + h * 0.5, y + h * 0.66]], INK, 2)
    + rect(x + len - h * 1.2, y, h * 0.5, h, fill === '#ffffff' ? '#ffffff' : '#c9ced6', 1, 3) + rect(x + len - h * 0.7, y, h * 0.7, h, fill === '#ffffff' ? '#ffffff' : '#f474ad', 6, 3)
}
export const rulerSvg = (x: number, y: number, w: number, h: number, fill: string) => rect(x, y, w, h, fill, 3) + Array.from({ length: Math.floor(h / 22) }, (_, i) => line([x, y + 14 + i * 22], [x + (i % 2 ? 14 : 24), y + 14 + i * 22], 3)).join('')
export const rubberSvg = (x: number, y: number, w: number, h: number, fill: string) => rect(x, y, w, h, fill, 12) + line([x + w * 0.42, y + 2], [x + w * 0.42, y + h - 2], 3) + line([x + w * 0.58, y + 2], [x + w * 0.58, y + h - 2], 3)
export const ballSvg = (x: number, y: number, r: number, c: string) => circle(x, y, r, c) + path(`M${x - r} ${y} Q${x} ${y - r * 0.6} ${x + r} ${y} M${x} ${y - r} Q${x + r * 0.5} ${y} ${x} ${y + r}`, 'none', 3)
export function windowSvg(x: number, y: number, w: number, h: number) {
  return rect(x, y, w, h, '#ffffff', 6, 5) + rect(x + 12, y + 12, w - 24, h - 24, '#bfe3f7', 2, 3) + line([x + w / 2, y + 12], [x + w / 2, y + h - 12], 6, '#ffffff') + line([x + 12, y + h / 2], [x + w - 12, y + h / 2], 6, '#ffffff')
    + ellipse(x + w * 0.3, y + h * 0.28, 26, 12, '#ffffff', 0) + ellipse(x + w * 0.38, y + h * 0.24, 18, 12, '#ffffff', 0)
}
export const clockSvg = (x: number, y: number, r: number) => circle(x, y, r, '#ffffff', 5) + line([x, y], [x, y - r * 0.6], 4) + line([x, y], [x + r * 0.45, y + r * 0.1], 4) + circle(x, y, 3, INK, 0)
export function boardSvg(x: number, y: number, w: number, h: number) {
  return rect(x, y, w, h, '#9b6a43', 8, 4) + rect(x + 14, y + 14, w - 28, h - 28, '#2f6b4f', 4, 3) + scribble(x + 34, y + 52, w - 80, 3, 42, '#f4f7f2', 4) + rect(x + 20, y + h - 6, w - 40, 12, '#9b6a43', 3, 3)
}
export function easelSvg(x: number, y: number, w: number, h: number) {
  const legs = path(`M${x + w * 0.2} ${y} L${x + w * 0.5} ${y - h} L${x + w * 0.8} ${y} M${x + w * 0.5} ${y - h} L${x + w * 0.5} ${y - 4}`, 'none', 8).replace(`stroke="${INK}"`, 'stroke="#9b6a43"')
  const cx = x, cy = y - h * 0.92, cw = w, ch = h * 0.62
  const painting = rect(cx, cy, cw, ch, '#ffffff', 4) + rect(cx + 8, cy + 8, cw - 16, ch * 0.55, '#bfe3f7', 0, 0) + rect(cx + 8, cy + ch * 0.62, cw - 16, ch * 0.38 - 8, '#9fd88f', 0, 0)
    + circle(cx + cw * 0.28, cy + ch * 0.27, ch * 0.12, '#f9d238', 3) + path(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; const r = ch * 0.17; return `M${r1(cx + cw * 0.28 + Math.cos(a) * r)} ${r1(cy + ch * 0.27 + Math.sin(a) * r)} l${r1(Math.cos(a) * 10)} ${r1(Math.sin(a) * 10)}` }).join(' '), 'none', 3).replace(`stroke="${INK}"`, 'stroke="#f2a900"')
    + line([cx + cw * 0.68, cy + ch * 0.9], [cx + cw * 0.68, cy + ch * 0.46], 5, '#3f8f3a') + [0, 1, 2, 3, 4].map((i) => circle(cx + cw * 0.68 + Math.cos((i * 2 * Math.PI) / 5) * 13, cy + ch * 0.38 + Math.sin((i * 2 * Math.PI) / 5) * 13, 10, '#ed4c3d', 2.5)).join('') + circle(cx + cw * 0.68, cy + ch * 0.38, 7, '#f9d238', 2.5)
  return legs + rect(x + w * 0.1, y - h * 0.28, w * 0.8, 10, '#9b6a43', 3, 3) + painting
}
export function plantSvg(cx: number, ground: number, petal = '#f474ad', leaves: [number, number][] = [[1, -150], [-1, -230], [1, -290]]) {
  const g = '#4f9d45'
  const roots = path(`M${cx} ${ground} L${cx} ${ground + 70} M${cx} ${ground + 20} Q${cx - 40} ${ground + 50} ${cx - 70} ${ground + 110} M${cx} ${ground + 30} Q${cx + 50} ${ground + 60} ${cx + 80} ${ground + 120} M${cx} ${ground + 60} Q${cx - 20} ${ground + 100} ${cx - 30} ${ground + 150} M${cx} ${ground + 70} Q${cx + 16} ${ground + 110} ${cx + 30} ${ground + 160} M${cx - 40} ${ground + 70} l-30 10 M${cx + 50} ${ground + 76} l30 6`, 'none', 7).replace(`stroke="${INK}"`, 'stroke="#f4ead2"')
  const stem = rect(cx - 9, ground - 340, 18, 340, g, 6, 4)
  const leaf = (x: number, y: number, dir: number) => ellipse(x + dir * 62, y, 64, 26, '#6cc05e', 4, dir * -24) + path(`M${x + dir * 10} ${y} Q${x + dir * 62} ${y - 4} ${x + dir * 112} ${y - 24}`, 'none', 3)
  const flower = [0, 1, 2, 3, 4, 5].map((i) => ellipse(cx + Math.cos((i * Math.PI) / 3) * 46, ground - 380 + Math.sin((i * Math.PI) / 3) * 46, 36, 24, petal, 4, i * 60)).join('') + circle(cx, ground - 380, 30, '#f9d238', 4)
  return roots + stem + leaves.map(([dir, ly]) => leaf(cx + dir * 9, ground + ly, dir)).join('') + flower
}

// ---------- Things for packs 4–7 (mt37-packs-4-7): each draws in its box (x, y top left, w, h) with c as its main colour ----------

export type Draw = (x: number, y: number, w: number, h: number, c: string) => string
export const legsOf = (x: number, y: number, w: number, h: number, n: number[], c: string) => n.map((k) => rect(x + w * k, y, w * 0.09, h, c, 4, 3.5)).join('')
export const eye = (x: number, y: number, r = 5) => circle(x, y, r, INK, 0)
export function star(cx: number, cy: number, R: number, r: number): Pt[] { return Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r : R; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q] as Pt }) }
export const T: Record<string, Draw> = {
  box: (x, y, w, h, c) => rect(x, y + h * 0.18, w, h * 0.82, c, 4) + poly([[x, y + h * 0.18], [x + w * 0.14, y], [x + w * 1.0 - w * 0.14, y], [x + w, y + h * 0.18]], c) + line([x + w * 0.5, y + h * 0.18], [x + w * 0.5, y + h * 0.5], 4),
  hat: (x, y, w, h, c) => ellipse(x + w / 2, y + h * 0.78, w / 2, h * 0.2, c) + path(`M${r1(x + w * 0.2)} ${r1(y + h * 0.78)} Q${r1(x + w * 0.2)} ${r1(y)} ${r1(x + w / 2)} ${r1(y)} Q${r1(x + w * 0.8)} ${r1(y)} ${r1(x + w * 0.8)} ${r1(y + h * 0.78)} Z`, c) + path(`M${r1(x + w * 0.2)} ${r1(y + h * 0.6)} Q${r1(x + w / 2)} ${r1(y + h * 0.68)} ${r1(x + w * 0.8)} ${r1(y + h * 0.6)}`, 'none', 4),
  cap: (x, y, w, h, c) => path(`M${r1(x + w * 0.05)} ${r1(y + h * 0.8)} Q${r1(x)} ${r1(y)} ${r1(x + w * 0.45)} ${r1(y)} Q${r1(x + w * 0.85)} ${r1(y)} ${r1(x + w * 0.82)} ${r1(y + h * 0.8)} Z`, c) + path(`M${r1(x + w * 0.6)} ${r1(y + h * 0.66)} Q${r1(x + w)} ${r1(y + h * 0.62)} ${r1(x + w)} ${r1(y + h)} Q${r1(x + w * 0.7)} ${r1(y + h * 0.96)} ${r1(x + w * 0.5)} ${r1(y + h * 0.84)} Z`, c) + circle(x + w * 0.45, y + 4, 6, c, 3),
  boots: (x, y, w, h, c) => [0, 0.52].map((k) => path(`M${r1(x + w * k + w * 0.06)} ${r1(y)} h${r1(w * 0.26)} v${r1(h * 0.72)} q0 ${r1(h * 0.06)} ${r1(w * 0.1)} ${r1(h * 0.08)} q${r1(w * 0.06)} 0 ${r1(w * 0.06)} ${r1(h * 0.1)} v${r1(h * 0.1)} h${r1(-w * 0.44)} Z`, c) + line([x + w * k + w * 0.06, y + h * 0.18], [x + w * k + w * 0.32, y + h * 0.18], 3)).join(''),
  shoes: (x, y, w, h, c) => [0, 0.52].map((k) => path(`M${r1(x + w * k)} ${r1(y + h)} v${r1(-h * 0.5)} q0 ${r1(-h * 0.3)} ${r1(w * 0.18)} ${r1(-h * 0.3)} q${r1(w * 0.08)} ${r1(h * 0.3)} ${r1(w * 0.28)} ${r1(h * 0.4)} v${r1(h * 0.4)} Z`, c) + line([x + w * k + w * 0.18, y + h * 0.36], [x + w * k + w * 0.28, y + h * 0.6], 3)).join(''),
  socks: (x, y, w, h, c) => [0, 0.5].map((k) => path(`M${r1(x + w * k + w * 0.08)} ${r1(y)} h${r1(w * 0.24)} v${r1(h * 0.62)} q${r1(w * 0.14)} ${r1(h * 0.04)} ${r1(w * 0.14)} ${r1(h * 0.2)} q0 ${r1(h * 0.18)} ${r1(-w * 0.2)} ${r1(h * 0.16)} q${r1(-w * 0.18)} 0 ${r1(-w * 0.18)} ${r1(-h * 0.2)} Z`, c) + line([x + w * k + w * 0.08, y + h * 0.12], [x + w * k + w * 0.32, y + h * 0.12], 3)).join(''),
  shirt: (x, y, w, h, c) => path(`M${r1(x + w * 0.32)} ${r1(y)} L${r1(x)} ${r1(y + h * 0.16)} L${r1(x + w * 0.08)} ${r1(y + h * 0.74)} L${r1(x + w * 0.22)} ${r1(y + h * 0.72)} L${r1(x + w * 0.22)} ${r1(y + h)} L${r1(x + w * 0.78)} ${r1(y + h)} L${r1(x + w * 0.78)} ${r1(y + h * 0.72)} L${r1(x + w * 0.92)} ${r1(y + h * 0.74)} L${r1(x + w)} ${r1(y + h * 0.16)} L${r1(x + w * 0.68)} ${r1(y)} Z`, c)
    + poly([[x + w * 0.32, y], [x + w * 0.5, y + h * 0.16], [x + w * 0.4, y + h * 0.2]], c, 3) + poly([[x + w * 0.68, y], [x + w * 0.5, y + h * 0.16], [x + w * 0.6, y + h * 0.2]], c, 3) + line([x + w * 0.5, y + h * 0.16], [x + w * 0.5, y + h], 3) + [0.36, 0.56, 0.76].map((k) => circle(x + w * 0.55, y + h * k, 4, c, 2.5)).join(''),
  tshirt: (x, y, w, h, c) => path(`M${r1(x + w * 0.34)} ${r1(y)} Q${r1(x + w * 0.5)} ${r1(y + h * 0.14)} ${r1(x + w * 0.66)} ${r1(y)} L${r1(x + w)} ${r1(y + h * 0.16)} L${r1(x + w * 0.9)} ${r1(y + h * 0.4)} L${r1(x + w * 0.78)} ${r1(y + h * 0.34)} L${r1(x + w * 0.78)} ${r1(y + h)} L${r1(x + w * 0.22)} ${r1(y + h)} L${r1(x + w * 0.22)} ${r1(y + h * 0.34)} L${r1(x + w * 0.1)} ${r1(y + h * 0.4)} L${r1(x)} ${r1(y + h * 0.16)} Z`, c),
  shorts: (x, y, w, h, c) => path(`M${r1(x + w * 0.06)} ${r1(y)} H${r1(x + w * 0.94)} L${r1(x + w)} ${r1(y + h)} H${r1(x + w * 0.56)} L${r1(x + w * 0.5)} ${r1(y + h * 0.36)} L${r1(x + w * 0.44)} ${r1(y + h)} H${r1(x)} Z`, c) + line([x + w * 0.06, y + h * 0.16], [x + w * 0.94, y + h * 0.16], 3),
  ball: (x, y, w, _h, c) => ballSvg(x + w / 2, y + w / 2, w / 2, c),
  tractor: (x, y, w, h, c) => rect(x + w * 0.08, y + h * 0.4, w * 0.62, h * 0.3, c, 8) + rect(x + w * 0.5, y, w * 0.3, h * 0.5, c, 6) + rect(x + w * 0.55, y + h * 0.06, w * 0.2, h * 0.24, '#bfe3f7', 4, 3)
    + rect(x + w * 0.16, y + h * 0.18, w * 0.06, h * 0.24, '#5b6b7d', 3, 3) + circle(x + w * 0.66, y + h * 0.7, h * 0.3, '#4a4a58', 5) + circle(x + w * 0.66, y + h * 0.7, h * 0.12, '#c9ced6', 4) + circle(x + w * 0.2, y + h * 0.82, h * 0.18, '#4a4a58', 5) + circle(x + w * 0.2, y + h * 0.82, h * 0.07, '#c9ced6', 3),
  hen: (x, y, w, h, c) => ellipse(x + w * 0.5, y + h * 0.58, w * 0.4, h * 0.3, c) + path(`M${r1(x + w * 0.12)} ${r1(y + h * 0.5)} l${r1(-w * 0.1)} ${r1(-h * 0.24)} l${r1(w * 0.22)} ${r1(h * 0.1)} Z`, c, 3) + circle(x + w * 0.78, y + h * 0.3, w * 0.16, c)
    + path(`M${r1(x + w * 0.72)} ${r1(y + h * 0.16)} q${r1(w * 0.04)} ${r1(-h * 0.14)} ${r1(w * 0.08)} 0 q${r1(w * 0.04)} ${r1(-h * 0.14)} ${r1(w * 0.08)} 0 Z`, '#ed4c3d', 3) + poly([[x + w * 0.92, y + h * 0.28], [x + w * 1.04, y + h * 0.33], [x + w * 0.92, y + h * 0.38]], '#f9a826', 3) + eye(x + w * 0.8, y + h * 0.28, 3.5)
    + line([x + w * 0.42, y + h * 0.86], [x + w * 0.42, y + h], 4) + line([x + w * 0.58, y + h * 0.86], [x + w * 0.58, y + h], 4),
  goat: (x, y, w, h, c) => legsOf(x, y + h * 0.6, w, h * 0.4, [0.14, 0.28, 0.56, 0.68], c) + ellipse(x + w * 0.44, y + h * 0.5, w * 0.36, h * 0.2, c) + path(`M${r1(x + w * 0.74)} ${r1(y + h * 0.46)} L${r1(x + w * 0.8)} ${r1(y + h * 0.16)} L${r1(x + w * 0.98)} ${r1(y + h * 0.36)} L${r1(x + w * 0.88)} ${r1(y + h * 0.5)} Z`, c)
    + path(`M${r1(x + w * 0.82)} ${r1(y + h * 0.18)} q${r1(-w * 0.1)} ${r1(-h * 0.16)} ${r1(-w * 0.16)} ${r1(-h * 0.04)} M${r1(x + w * 0.86)} ${r1(y + h * 0.2)} q${r1(-w * 0.02)} ${r1(-h * 0.2)} ${r1(-w * 0.1)} ${r1(-h * 0.14)}`, 'none', 5) + path(`M${r1(x + w * 0.9)} ${r1(y + h * 0.48)} l${r1(-w * 0.02)} ${r1(h * 0.12)} l${r1(w * 0.05)} ${r1(-h * 0.06)}`, '#ffffff', 3) + eye(x + w * 0.86, y + h * 0.28, 4) + path(`M${r1(x + w * 0.08)} ${r1(y + h * 0.44)} l${r1(-w * 0.06)} ${r1(-h * 0.08)}`, 'none', 4),
  horse: (x, y, w, h, c) => legsOf(x, y + h * 0.56, w, h * 0.44, [0.16, 0.3, 0.6, 0.72], c) + ellipse(x + w * 0.46, y + h * 0.48, w * 0.38, h * 0.18, c) + path(`M${r1(x + w * 0.72)} ${r1(y + h * 0.44)} L${r1(x + w * 0.78)} ${r1(y + h * 0.06)} L${r1(x + w * 0.9)} ${r1(y + h * 0.06)} L${r1(x + w)} ${r1(y + h * 0.26)} L${r1(x + w * 0.94)} ${r1(y + h * 0.32)} L${r1(x + w * 0.86)} ${r1(y + h * 0.26)} L${r1(x + w * 0.84)} ${r1(y + h * 0.48)} Z`, c)
    + path(`M${r1(x + w * 0.78)} ${r1(y + h * 0.06)} Q${r1(x + w * 0.66)} ${r1(y + h * 0.2)} ${r1(x + w * 0.7)} ${r1(y + h * 0.42)}`, 'none', 9).replace(`stroke="${INK}"`, 'stroke="#5a3a22"') + path(`M${r1(x + w * 0.08)} ${r1(y + h * 0.42)} q${r1(-w * 0.08)} ${r1(h * 0.1)} ${r1(-w * 0.04)} ${r1(h * 0.34)}`, 'none', 9).replace(`stroke="${INK}"`, 'stroke="#5a3a22"') + eye(x + w * 0.86, y + h * 0.14, 4) + poly([[x + w * 0.8, y + h * 0.06], [x + w * 0.82, y - h * 0.04], [x + w * 0.86, y + h * 0.06]], c, 3),
  cow: (x, y, w, h, c) => legsOf(x, y + h * 0.6, w, h * 0.4, [0.16, 0.3, 0.6, 0.72], '#ffffff') + rect(x + w * 0.08, y + h * 0.3, w * 0.7, h * 0.36, '#ffffff', 22) + ellipse(x + w * 0.3, y + h * 0.42, w * 0.1, h * 0.08, c, 0) + ellipse(x + w * 0.56, y + h * 0.54, w * 0.08, h * 0.08, c, 0)
    + rect(x + w * 0.74, y + h * 0.18, w * 0.22, h * 0.3, '#ffffff', 16) + ellipse(x + w * 0.85, y + h * 0.44, w * 0.12, h * 0.07, '#f4b6c2', 3) + path(`M${r1(x + w * 0.76)} ${r1(y + h * 0.2)} l${r1(-w * 0.04)} ${r1(-h * 0.1)} M${r1(x + w * 0.94)} ${r1(y + h * 0.2)} l${r1(w * 0.04)} ${r1(-h * 0.1)}`, 'none', 5) + eye(x + w * 0.8, y + h * 0.3, 4) + eye(x + w * 0.9, y + h * 0.3, 4),
  sheep: (x, y, w, h, c) => legsOf(x, y + h * 0.62, w, h * 0.38, [0.22, 0.34, 0.56, 0.68], INK) + [0.2, 0.36, 0.52, 0.68, 0.28, 0.44, 0.6].map((k, i) => circle(x + w * k, y + h * (i < 4 ? 0.4 : 0.58), h * 0.16, c, 3.5)).join('') + ellipse(x + w * 0.84, y + h * 0.42, w * 0.1, h * 0.14, '#4a4a58') + eye(x + w * 0.86, y + h * 0.38, 3),
  donkey: (x, y, w, h, c) => T.horse(x, y + h * 0.1, w, h * 0.9, c) + poly([[x + w * 0.8, y + h * 0.18], [x + w * 0.78, y - h * 0.08], [x + w * 0.86, y + h * 0.16]], c, 3) + poly([[x + w * 0.86, y + h * 0.18], [x + w * 0.9, y - h * 0.06], [x + w * 0.92, y + h * 0.18]], c, 3),
  dog: (x, y, w, h, c) => legsOf(x, y + h * 0.56, w, h * 0.44, [0.2, 0.32, 0.58, 0.7], c) + ellipse(x + w * 0.46, y + h * 0.5, w * 0.34, h * 0.2, c) + circle(x + w * 0.8, y + h * 0.3, h * 0.22, c) + ellipse(x + w * 0.7, y + h * 0.34, w * 0.06, h * 0.16, '#5a3a22', 3, 20) + eye(x + w * 0.84, y + h * 0.26, 4) + circle(x + w * 0.96, y + h * 0.34, 5, INK, 0) + path(`M${r1(x + w * 0.12)} ${r1(y + h * 0.44)} q${r1(-w * 0.1)} ${r1(-h * 0.1)} ${r1(-w * 0.06)} ${r1(-h * 0.3)}`, 'none', 6),
  cat: (x, y, w, h, c) => ellipse(x + w * 0.42, y + h * 0.66, w * 0.3, h * 0.26, c) + circle(x + w * 0.7, y + h * 0.36, h * 0.22, c) + poly([[x + w * 0.58, y + h * 0.26], [x + w * 0.6, y + h * 0.04], [x + w * 0.68, y + h * 0.18]], c, 3.5) + poly([[x + w * 0.74, y + h * 0.18], [x + w * 0.82, y + h * 0.04], [x + w * 0.84, y + h * 0.26]], c, 3.5)
    + eye(x + w * 0.65, y + h * 0.34, 4) + eye(x + w * 0.77, y + h * 0.34, 4) + path(`M${r1(x + w * 0.71)} ${r1(y + h * 0.42)} l-4 4 M${r1(x + w * 0.71)} ${r1(y + h * 0.42)} l4 4 M${r1(x + w * 0.6)} ${r1(y + h * 0.42)} l-14 -2 M${r1(x + w * 0.82)} ${r1(y + h * 0.42)} l14 -2`, 'none', 2.5) + path(`M${r1(x + w * 0.14)} ${r1(y + h * 0.7)} q${r1(-w * 0.14)} ${r1(-h * 0.1)} ${r1(-w * 0.06)} ${r1(-h * 0.44)}`, 'none', 8),
  lamp: (x, y, w, h, c) => rect(x + w * 0.46, y + h * 0.36, w * 0.08, h * 0.56, '#9aa5b1', 3, 3.5) + ellipse(x + w / 2, y + h * 0.95, w * 0.3, h * 0.05, '#9aa5b1') + poly([[x + w * 0.22, y], [x + w * 0.78, y], [x + w, y + h * 0.38], [x, y + h * 0.38]], c),
  rug: (x, y, w, h, c) => path(Array.from({ length: Math.floor(w / 22) }, (_, i) => `M${r1(x + 12 + i * 22)} ${r1(y)} v-10 M${r1(x + 12 + i * 22)} ${r1(y + h)} v10`).join(' '), 'none', 3) + rect(x, y, w, h, c, 14) + rect(x + 16, y + 12, w - 32, h - 24, 'none', 10, 3),
  sofa: (x, y, w, h, c) => rect(x + w * 0.06, y, w * 0.88, h * 0.56, c, 16) + rect(x, y + h * 0.3, w * 0.14, h * 0.56, c, 12) + rect(x + w * 0.86, y + h * 0.3, w * 0.14, h * 0.56, c, 12) + rect(x + w * 0.12, y + h * 0.5, w * 0.76, h * 0.36, c, 8) + line([x + w * 0.5, y + h * 0.52], [x + w * 0.5, y + h * 0.84], 3) + legsOf(x, y + h * 0.86, w, h * 0.14, [0.06, 0.85], '#9b6a43'),
  bed: (x, y, w, h, c) => rect(x, y, w * 0.08, h, '#c98f5a', 6) + rect(x + w * 0.92, y + h * 0.3, w * 0.08, h * 0.7, '#c98f5a', 6) + rect(x + w * 0.04, y + h * 0.42, w * 0.92, h * 0.34, c, 8) + rect(x + w * 0.1, y + h * 0.26, w * 0.24, h * 0.2, '#ffffff', 12),
  window: (x, y, w, h) => windowSvg(x, y, w, h),
  clock: (x, y, w) => clockSvg(x + w / 2, y + w / 2, w / 2),
  chair: (x, y, w, h, c) => chairSvg(x + w / 2, y + h, w / 132, c),
  table: (x, y, w, h) => tableSvg(x, y + h, w, h),
  bag: (x, y, w, h, c) => bagSvg(x + w / 2, y + h, w / 100, c),
  book: (x, y, w, h, c) => bookSvg(x, y, w, h, c),
  tree: (x, y, w, h, c) => rect(x + w * 0.42, y + h * 0.5, w * 0.16, h * 0.5, '#9b6a43', 4) + circle(x + w * 0.5, y + h * 0.3, w * 0.3, c) + circle(x + w * 0.28, y + h * 0.42, w * 0.22, c) + circle(x + w * 0.72, y + h * 0.42, w * 0.22, c),
  fence: (x, y, w, h) => rect(x, y + h * 0.3, w, h * 0.12, '#e7c08c', 2, 3) + rect(x, y + h * 0.62, w, h * 0.12, '#e7c08c', 2, 3) + Array.from({ length: Math.floor(w / 60) + 1 }, (_, i) => poly([[x + i * 60, y + h], [x + i * 60, y + 10], [x + i * 60 + 12, y], [x + i * 60 + 24, y + 10], [x + i * 60 + 24, y + h]], '#f1d3a5', 3)).join(''),
  sun: (x, y, w) => circle(x + w / 2, y + w / 2, w * 0.3, '#f9d238', 4) + path(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M${r1(x + w / 2 + Math.cos(a) * w * 0.38)} ${r1(y + w / 2 + Math.sin(a) * w * 0.38)} L${r1(x + w / 2 + Math.cos(a) * w * 0.5)} ${r1(y + w / 2 + Math.sin(a) * w * 0.5)}` }).join(' '), 'none', 4).replace(`stroke="${INK}"`, 'stroke="#f2a900"'),
  tent: (x, y, w, h, c) => poly([[x, y + h], [x + w / 2, y], [x + w, y + h]], c) + poly([[x + w * 0.36, y + h], [x + w / 2, y + h * 0.42], [x + w * 0.64, y + h]], '#4a4a58', 3) + line([x + w / 2, y], [x + w / 2, y - h * 0.08], 4),
  puppet: (x, y, w, h, c) => path(`M${r1(x + w * 0.2)} ${r1(y + h)} L${r1(x + w * 0.16)} ${r1(y + h * 0.3)} Q${r1(x + w / 2)} ${r1(y - h * 0.1)} ${r1(x + w * 0.84)} ${r1(y + h * 0.3)} L${r1(x + w * 0.8)} ${r1(y + h)} Z`, c) + circle(x + w * 0.38, y + h * 0.3, w * 0.09, '#ffffff', 3) + circle(x + w * 0.62, y + h * 0.3, w * 0.09, '#ffffff', 3) + eye(x + w * 0.38, y + h * 0.31, 3.5) + eye(x + w * 0.62, y + h * 0.31, 3.5) + path(`M${r1(x + w * 0.34)} ${r1(y + h * 0.5)} Q${r1(x + w / 2)} ${r1(y + h * 0.62)} ${r1(x + w * 0.66)} ${r1(y + h * 0.5)}`, '#ed4c3d', 3) + path(`M${r1(x + w / 2)} ${r1(y + h * 0.04)} l-10 -16 M${r1(x + w / 2)} ${r1(y + h * 0.04)} l10 -18`, 'none', 4),
  // A wax crayon: blunt tip in the body colour, a paper wrapper with two bands, a flat end (no wood, no rubber: not a pencil).
  crayon: (x, y, w, h, c) => poly([[x, y + h * 0.42], [x + w * 0.16, y + h * 0.08], [x + w * 0.2, y + h * 0.08], [x + w * 0.2, y + h * 0.92], [x + w * 0.16, y + h * 0.92], [x, y + h * 0.58]], c, 3) + rect(x + w * 0.2, y, w * 0.8, h, c, Math.round(h * 0.3), 3) + rect(x + w * 0.34, y, w * 0.52, h, '#ffffff', 2, 3) + rect(x + w * 0.42, y, w * 0.08, h, c, 0, 0) + rect(x + w * 0.7, y, w * 0.08, h, c, 0, 0),
  square: (x, y, w, h, c) => rect(x, y, Math.min(w, h), Math.min(w, h), c, 3, 5),
  rectangle: (x, y, w, h, c) => rect(x, y + h * 0.2, w, h * 0.6, c, 3, 5),
  triangle: (x, y, w, h, c) => poly([[x, y + h], [x + w / 2, y], [x + w, y + h]], c, 5),
  diamond: (x, y, w, h, c) => poly([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]], c, 5),
  star: (x, y, w, h, c) => poly(star(x + w / 2, y + h * 0.54, Math.min(w, h) / 2, Math.min(w, h) / 4.4), c, 5),
  tv: (x, y, w, h) => rect(x, y, w, h * 0.82, '#4a4a58', 8) + rect(x + w * 0.06, y + h * 0.07, w * 0.88, h * 0.66, '#9fd3f2', 4, 3) + circle(x + w * 0.3, y + h * 0.36, h * 0.12, '#f9d238', 3) + path(`M${r1(x + w * 0.06)} ${r1(y + h * 0.62)} Q${r1(x + w * 0.5)} ${r1(y + h * 0.4)} ${r1(x + w * 0.94)} ${r1(y + h * 0.6)}`, '#7dbb5c', 3) + rect(x + w * 0.4, y + h * 0.82, w * 0.2, h * 0.18, '#4a4a58', 3),
  teddy: (x, y, w, h, c) => circle(x + w * 0.24, y + h * 0.12, w * 0.12, c) + circle(x + w * 0.76, y + h * 0.12, w * 0.12, c) + ellipse(x + w / 2, y + h * 0.7, w * 0.36, h * 0.3, c) + circle(x + w / 2, y + h * 0.3, w * 0.3, c) + ellipse(x + w / 2, y + h * 0.38, w * 0.12, h * 0.07, '#f3d9b1', 3) + eye(x + w * 0.38, y + h * 0.26, 5) + eye(x + w * 0.62, y + h * 0.26, 5) + circle(x + w * 0.5, y + h * 0.36, 4, INK, 0)
    + ellipse(x + w * 0.16, y + h * 0.6, w * 0.1, h * 0.14, c, 4) + ellipse(x + w * 0.84, y + h * 0.6, w * 0.1, h * 0.14, c, 4) + ellipse(x + w * 0.3, y + h * 0.94, w * 0.14, h * 0.07, c) + ellipse(x + w * 0.7, y + h * 0.94, w * 0.14, h * 0.07, c),
  bird: (x, y, w, h, c) => ellipse(x + w * 0.46, y + h * 0.6, w * 0.32, h * 0.26, c) + circle(x + w * 0.76, y + h * 0.36, h * 0.2, c) + poly([[x + w * 0.9, y + h * 0.32], [x + w * 1.04, y + h * 0.38], [x + w * 0.9, y + h * 0.44]], '#f9a826', 3) + eye(x + w * 0.8, y + h * 0.33, 3.5) + path(`M${r1(x + w * 0.3)} ${r1(y + h * 0.5)} q${r1(w * 0.16)} ${r1(-h * 0.3)} ${r1(w * 0.3)} 0`, c, 3.5),
  'room-living room': (x, y, w, h) => windowSvg(x + w * 0.06, y, w * 0.22, h * 0.34) + T.tv(x + w * 0.66, y + h * 0.3, w * 0.28, h * 0.26, '') + rect(x + w * 0.68, y + h * 0.56, w * 0.24, h * 0.3, '#c98f5a', 6) + T.lamp(x, y + h * 0.36, w * 0.13, h * 0.5, '#f9d238') + T.sofa(x + w * 0.14, y + h * 0.46, w * 0.46, h * 0.4, '#5dba5b') + T.rug(x + w * 0.18, y + h * 0.9, w * 0.5, h * 0.08, '#f474ad'),
  // Science variant pictures (mt37-packs-4-7): the same booklet fact, a new picture.
  fish: (x, y, w, h, c) => poly([[x + w * 0.04, y + h * 0.2], [x + w * 0.24, y + h * 0.5], [x + w * 0.04, y + h * 0.8]], c) + ellipse(x + w * 0.58, y + h * 0.5, w * 0.38, h * 0.32, c) + eye(x + w * 0.8, y + h * 0.44, 6) + path(`M${r1(x + w * 0.66)} ${r1(y + h * 0.26)} q${r1(w * 0.06)} ${r1(h * 0.24)} 0 ${r1(h * 0.48)} M${r1(x + w * 0.5)} ${r1(y + h * 0.2)} q${r1(-w * 0.06)} ${r1(-h * 0.14)} ${r1(-w * 0.16)} ${r1(-h * 0.04)}`, 'none', 3.5) + path(`M${r1(x + w * 0.9)} ${r1(y + h * 0.58)} q${r1(-w * 0.04)} ${r1(h * 0.04)} ${r1(-w * 0.08)} 0`, 'none', 3),
  rock: (x, y, w, h, c) => path(`M${r1(x + w * 0.06)} ${r1(y + h)} L${r1(x)} ${r1(y + h * 0.6)} L${r1(x + w * 0.2)} ${r1(y + h * 0.2)} L${r1(x + w * 0.52)} ${r1(y)} L${r1(x + w * 0.84)} ${r1(y + h * 0.14)} L${r1(x + w)} ${r1(y + h * 0.56)} L${r1(x + w * 0.94)} ${r1(y + h)} Z`, c) + path(`M${r1(x + w * 0.2)} ${r1(y + h * 0.2)} L${r1(x + w * 0.4)} ${r1(y + h * 0.5)} L${r1(x + w * 0.36)} ${r1(y + h)} M${r1(x + w * 0.4)} ${r1(y + h * 0.5)} L${r1(x + w * 0.84)} ${r1(y + h * 0.14)} M${r1(x + w * 0.62)} ${r1(y + h * 0.36)} L${r1(x + w * 0.7)} ${r1(y + h)}`, 'none', 3),
  lion: (x, y, w, h, c) => legsOf(x, y + h * 0.58, w, h * 0.42, [0.18, 0.3, 0.56, 0.68], c) + ellipse(x + w * 0.44, y + h * 0.52, w * 0.34, h * 0.18, c) + circle(x + w * 0.76, y + h * 0.36, h * 0.3, '#c9822f') + circle(x + w * 0.78, y + h * 0.38, h * 0.18, c) + eye(x + w * 0.74, y + h * 0.34, 4) + eye(x + w * 0.84, y + h * 0.34, 4) + circle(x + w * 0.79, y + h * 0.44, 5, INK, 0)
    + path(`M${r1(x + w * 0.1)} ${r1(y + h * 0.48)} q${r1(-w * 0.08)} ${r1(h * 0.1)} ${r1(-w * 0.06)} ${r1(h * 0.3)}`, 'none', 5) + circle(x + w * 0.04, y + h * 0.8, 8, '#c9822f', 3),
  can: (x, y, w, h, c) => rect(x, y + h * 0.06, w, h * 0.88, c, 6) + ellipse(x + w / 2, y + h * 0.07, w / 2, h * 0.06, '#e6eaef') + ellipse(x + w / 2, y + h * 0.07, w * 0.14, h * 0.025, '#9aa5b1', 3) + line([x + w * 0.2, y + h * 0.16], [x + w * 0.2, y + h * 0.86], 6, '#ffffffaa') + line([x, y + h * 0.2], [x + w, y + h * 0.2], 3) + line([x, y + h * 0.82], [x + w, y + h * 0.82], 3),
  cup: (x, y, w, h) => path(`M${r1(x)} ${r1(y)} L${r1(x + w * 0.12)} ${r1(y + h)} L${r1(x + w * 0.88)} ${r1(y + h)} L${r1(x + w)} ${r1(y)} Z`, '#dff4fb') + path(`M${r1(x + w * 0.06)} ${r1(y + h * 0.4)} L${r1(x + w * 0.12)} ${r1(y + h)} L${r1(x + w * 0.88)} ${r1(y + h)} L${r1(x + w * 0.94)} ${r1(y + h * 0.4)} Z`, '#9fd3f2', 0) + line([x + w * 0.2, y + h * 0.1], [x + w * 0.26, y + h * 0.86], 7, '#ffffff') + line([x + w * 0.34, y + h * 0.1], [x + w * 0.36, y + h * 0.4], 4, '#ffffff') + ellipse(x + w / 2, y, w / 2, h * 0.05, 'none', 4),
  plasticbag: (x, y, w, h, c) => path(`M${r1(x + w * 0.1)} ${r1(y + h * 0.3)} L${r1(x + w * 0.04)} ${r1(y + h)} L${r1(x + w * 0.96)} ${r1(y + h)} L${r1(x + w * 0.9)} ${r1(y + h * 0.3)} L${r1(x + w * 0.74)} ${r1(y + h * 0.3)} L${r1(x + w * 0.74)} ${r1(y)} L${r1(x + w * 0.62)} ${r1(y)} L${r1(x + w * 0.62)} ${r1(y + h * 0.3)} L${r1(x + w * 0.38)} ${r1(y + h * 0.3)} L${r1(x + w * 0.38)} ${r1(y)} L${r1(x + w * 0.26)} ${r1(y)} L${r1(x + w * 0.26)} ${r1(y + h * 0.3)} Z`, c)
    + path(`M${r1(x + w * 0.3)} ${r1(y + h * 0.5)} l${r1(w * 0.1)} ${r1(h * 0.3)} M${r1(x + w * 0.6)} ${r1(y + h * 0.44)} l${r1(w * 0.12)} ${r1(h * 0.24)}`, 'none', 2.5),
  glassbottle: (x, y, w, h) => path(`M${r1(x + w * 0.4)} ${r1(y + h * 0.04)} L${r1(x + w * 0.4)} ${r1(y + h * 0.3)} Q${r1(x)} ${r1(y + h * 0.38)} ${r1(x + w * 0.04)} ${r1(y + h * 0.5)} L${r1(x + w * 0.04)} ${r1(y + h)} L${r1(x + w * 0.96)} ${r1(y + h)} L${r1(x + w * 0.96)} ${r1(y + h * 0.5)} Q${r1(x + w)} ${r1(y + h * 0.38)} ${r1(x + w * 0.6)} ${r1(y + h * 0.3)} L${r1(x + w * 0.6)} ${r1(y + h * 0.04)} Z`, '#cdeee0')
    + rect(x + w * 0.36, y, w * 0.28, h * 0.08, '#c98f5a', 3, 3.5) + line([x + w * 0.2, y + h * 0.52], [x + w * 0.2, y + h * 0.92], 8, '#ffffff') + line([x + w * 0.32, y + h * 0.52], [x + w * 0.32, y + h * 0.66], 5, '#ffffff') + line([x + w * 0.04, y + h * 0.94], [x + w * 0.96, y + h * 0.94], 6),
  plasticbottle: (x, y, w, h, c) => rect(x + w * 0.34, y, w * 0.32, h * 0.1, c, 3, 3.5) + line([x + w * 0.38, y + h * 0.05], [x + w * 0.62, y + h * 0.05], 2.5) + path(`M${r1(x + w * 0.36)} ${r1(y + h * 0.1)} L${r1(x + w * 0.36)} ${r1(y + h * 0.16)} Q${r1(x + w * 0.06)} ${r1(y + h * 0.22)} ${r1(x + w * 0.08)} ${r1(y + h * 0.34)} L${r1(x + w * 0.08)} ${r1(y + h)} L${r1(x + w * 0.92)} ${r1(y + h)} L${r1(x + w * 0.92)} ${r1(y + h * 0.34)} Q${r1(x + w * 0.94)} ${r1(y + h * 0.22)} ${r1(x + w * 0.64)} ${r1(y + h * 0.16)} L${r1(x + w * 0.64)} ${r1(y + h * 0.1)} Z`, '#eaf6fd')
    + [0.4, 0.5, 0.82, 0.9].map((k) => path(`M${r1(x + w * 0.08)} ${r1(y + h * k)} q${r1(w * 0.42)} ${r1(h * 0.04)} ${r1(w * 0.84)} 0`, 'none', 3)).join('') + rect(x + w * 0.08, y + h * 0.56, w * 0.84, h * 0.2, c, 0, 3.5),
  newspaper: (x, y, w, h) => poly([[x, y + h * 0.06], [x + w * 0.5, y], [x + w * 0.5, y + h * 0.94], [x, y + h]], '#f4f1e8') + poly([[x + w * 0.5, y], [x + w, y + h * 0.06], [x + w, y + h], [x + w * 0.5, y + h * 0.94]], '#f4f1e8')
    + rect(x + w * 0.06, y + h * 0.1, w * 0.38, h * 0.12, '#5b6b7d', 0, 0) + rect(x + w * 0.56, y + h * 0.12, w * 0.36, h * 0.24, '#bcc6cf', 0, 3) + scribble(x + w * 0.06, y + h * 0.32, w * 0.36, 5, h * 0.12, '#5b6b7d', 2.5) + scribble(x + w * 0.56, y + h * 0.48, w * 0.36, 4, h * 0.12, '#5b6b7d', 2.5),
  woodchair: (x, y, w, h) => chairSvg(x + w / 2, y + h, w / 132, '#c98f5a') + path(`M${r1(x + w * 0.12)} ${r1(y + h * 0.1)} q${r1(w * 0.3)} ${r1(h * 0.04)} ${r1(w * 0.76)} 0 M${r1(x + w * 0.12)} ${r1(y + h * 0.26)} q${r1(w * 0.3)} ${r1(-h * 0.04)} ${r1(w * 0.76)} 0 M${r1(x + w * 0.12)} ${r1(y + h * 0.4)} q${r1(w * 0.36)} ${r1(h * 0.03)} ${r1(w * 0.76)} 0`, 'none', 2.5).replace(`stroke="${INK}"`, 'stroke="#8a5a3a"'),
  // C3: what a bend or a twist leaves (S U3F p15: make a straw curve, turn a towel at both ends; S U3E p14: bend a ruler gently).
  'straw-bent': (x, y, w, h, c) => path(`M${r1(x + w * 0.1)} ${r1(y + h)} L${r1(x + w * 0.1)} ${r1(y + h * 0.42)} Q${r1(x + w * 0.1)} ${r1(y + h * 0.1)} ${r1(x + w * 0.42)} ${r1(y + h * 0.1)} L${r1(x + w)} ${r1(y + h * 0.1)}`, 'none', 34) + path(`M${r1(x + w * 0.1)} ${r1(y + h)} L${r1(x + w * 0.1)} ${r1(y + h * 0.42)} Q${r1(x + w * 0.1)} ${r1(y + h * 0.1)} ${r1(x + w * 0.42)} ${r1(y + h * 0.1)} L${r1(x + w)} ${r1(y + h * 0.1)}`, 'none', 26).replace(`stroke="${INK}"`, `stroke="${c}"`)
    + path(`M${r1(x + w * 0.1)} ${r1(y + h)} L${r1(x + w * 0.1)} ${r1(y + h * 0.42)} Q${r1(x + w * 0.1)} ${r1(y + h * 0.1)} ${r1(x + w * 0.42)} ${r1(y + h * 0.1)} L${r1(x + w)} ${r1(y + h * 0.1)}`, 'none', 8).replace(`stroke="${INK}"`, 'stroke="#ffffff"').replace('/>', ' stroke-dasharray="18 22"/>'),
  'ruler-bent': (x, y, w, h, c) => path(`M${r1(x)} ${r1(y + h * 0.9)} Q${r1(x + w / 2)} ${r1(y - h * 0.3)} ${r1(x + w)} ${r1(y + h * 0.9)}`, 'none', 46) + path(`M${r1(x)} ${r1(y + h * 0.9)} Q${r1(x + w / 2)} ${r1(y - h * 0.3)} ${r1(x + w)} ${r1(y + h * 0.9)}`, 'none', 38).replace(`stroke="${INK}"`, `stroke="${c}"`)
    + path(`M${r1(x)} ${r1(y + h * 0.9)} Q${r1(x + w / 2)} ${r1(y - h * 0.3)} ${r1(x + w)} ${r1(y + h * 0.9)}`, 'none', 12).replace('stroke-width="12" stroke-linejoin="round" stroke-linecap="round"', 'stroke-width="30" stroke-linejoin="round" stroke-linecap="butt" stroke-dasharray="3 18"'),
  'paper-twisted': (x, y, w, h, c) => { const n = 4, tab = w * 0.08, sw = (w - 2 * tab) / n, m = y + h / 2; let s = rect(x, y, tab + 4, h, c, 4) + rect(x + w - tab - 4, y, tab + 4, h, c, 4); for (let i = 0; i < n; i++) { const a = x + tab + i * sw, top: Pt[] = [], bot: Pt[] = []; for (let k = 0; k <= 12; k++) { const px = a + (sw * k) / 12, d = (h / 2) * Math.sin((Math.PI * k) / 12); top.push([px, m - d]); bot.unshift([px, m + d]) } s += poly([...top, ...bot], i % 2 ? '#e3b23c' : c) } return s },
  'pipe-bent': (x, y, w, h, c) => { const d = `M${r1(x)} ${r1(y + h)} L${r1(x + w / 2)} ${r1(y + h * 0.08)} L${r1(x + w)} ${r1(y + h)}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="20" stroke-dasharray="2 7" stroke-linejoin="round"/>` },
  'rope-twisted': (x, y, w, h, c) => {
    // Two strands wound round each other: each half turn, the other strand comes to the front.
    const n = 6, m = y + h / 2, amp = h * 0.28, strand = (sign: number, j: number) => { const p: string[] = []; for (let k = 0; k <= 10; k++) { const t = (j + k / 10) / n; p.push(`${r1(x + w * t)} ${r1(m + sign * amp * Math.sin(Math.PI * n * t))}`) } return `M${p.join(' L')}` }
    const seg = (d: string, col: string) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="22" stroke-linecap="round"/>`
    const other = '#c98f5a'
    let back = '', front = ''
    for (let j = 0; j < n; j++) { const [fa, fb] = j % 2 ? [-1, 1] : [1, -1]; back += seg(strand(fb, j), j % 2 ? c : other); front += seg(strand(fa, j), j % 2 ? other : c) }
    return back + front
  },
  'wire-bent': (x, y, w, h, c) => { const d = `M${r1(x)} ${r1(y)} L${r1(x)} ${r1(y + h * 0.62)} Q${r1(x)} ${r1(y + h)} ${r1(x + w * 0.3)} ${r1(y + h)} L${r1(x + w * 0.7)} ${r1(y + h)} Q${r1(x + w)} ${r1(y + h)} ${r1(x + w)} ${r1(y + h * 0.62)} L${r1(x + w)} ${r1(y)}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round"/>` },
  'cloth-twisted': (x, y, w, h, c) => `<g transform="rotate(-24 ${r1(x + w / 2)} ${r1(y + h / 2)})">${T['towel-twisted'](x, y, w, h, c)}</g>`,
  'T-shirt': (x, y, w, h, c) => T.tshirt(x, y, w, h, c),
  'towel-twisted': (x, y, w, h, c) => { const n = 6; const sw = w / n; let s = ''; for (let i = 0; i < n; i++) { const x0 = x + i * sw; s += path(`M${r1(x0)} ${r1(y + h * 0.2)} Q${r1(x0 + sw * 0.5)} ${r1(y - h * 0.05)} ${r1(x0 + sw)} ${r1(y + h * 0.2)} L${r1(x0 + sw * 0.6)} ${r1(y + h * 0.8)} Q${r1(x0 + sw * 0.1)} ${r1(y + h * 1.05)} ${r1(x0 - sw * 0.4)} ${r1(y + h * 0.8)} Z`, c, 3.5) } return rect(x - w * 0.14, y + h * 0.05, w * 0.14, h * 0.9, c, 6) + s + rect(x + w * 0.94, y + h * 0.05, w * 0.14, h * 0.9, c, 6) },
}
