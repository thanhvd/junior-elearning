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
import type { Look, PersonOpts, Pt } from './art-kit.ts'
import { INK, NUMBER, PAINT, T, bagSvg, ballSvg, boardSvg, bookSvg, chairSvg, circle, clockSvg, easelSvg, ellipse, group, line, path, pencilSvg, person, plantSvg, poly, r1, rect, rubberSvg, rulerSvg, scribble, tableSvg, windowSvg } from './art-kit.ts'

interface Fact { id: string; entity: string; attribute: string; value: unknown; frame?: string; spot?: { label: string; at: Pt; tag?: Pt } }
interface Asset { id: string; path: string; sha256: string; origin: string; licence: string; tool?: string; alt?: string; facts: string[]; status: string }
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
  /** person: on a chair or a floor cushion; on a sofa or bench drawn as its own prop. */
  seat?: 'chair' | 'cushion' | 'sofa'
  /** prop / fact: what to draw from the T library (a fact `thing` or `shape` overrides it). */
  thing?: string
  /** fact with a position: the id of the item it is on, under, in or next to. */
  rel?: string
  /** plant: petal colour and leaf layout (packs 4–7; pack 3 keeps the defaults). */
  petal?: string
  leaves?: [number, number][]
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
interface Scene { asset: string; file: string; size: Pt; alt: string; backdrop: 'classroom' | 'plain' | 'soil' | 'farm' | 'park' | 'room'; items: Item[] }

const DIR = 'content-authoring/mock-tests'

// ---------- Scenes ----------

function backdrop(kind: Scene['backdrop'], [w, h]: Pt) {
  if (kind === 'classroom') return `<rect width="${w}" height="${h}" fill="#e7c597"/><rect width="${w}" height="${Math.round(h * 0.6)}" fill="#fbf1dc"/><rect y="${Math.round(h * 0.6) - 10}" width="${w}" height="14" fill="#d9b382"/>` + Array.from({ length: 6 }, (_, i) => line([0, h * 0.6 + 50 + i * 60], [w, h * 0.6 + 50 + i * 60], 2, '#d6ae7c')).join('')
  if (kind === 'soil') return `<rect width="${w}" height="${h}" fill="#f3fbff"/><rect y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="#8a5a3a"/><rect y="${h * 0.62 - 8}" width="${w}" height="14" fill="#7dbb5c"/>`
  if (kind === 'farm' || kind === 'park') return `<rect width="${w}" height="${h}" fill="#dff1fb"/><rect y="${Math.round(h * 0.5)}" width="${w}" height="${Math.round(h * 0.5)}" fill="${kind === 'farm' ? '#a9d77f' : '#9fd88f'}"/><rect y="${Math.round(h * 0.5) - 6}" width="${w}" height="10" fill="#86c062"/>`
  if (kind === 'room') return `<rect width="${w}" height="${h}" fill="#e7c597"/><rect width="${w}" height="${Math.round(h * 0.62)}" fill="#f3ead8"/><rect y="${Math.round(h * 0.62) - 10}" width="${w}" height="14" fill="#c98f5a"/>` + Array.from({ length: 5 }, (_, i) => line([0, h * 0.62 + 40 + i * 50], [w, h * 0.62 + 40 + i * 50], 2, '#d6ae7c')).join('')
  return `<rect width="${w}" height="${h}" fill="#fffaf0"/><rect y="${h * 0.8}" width="${w}" height="${h * 0.2}" fill="#f1e4cc"/>`
}

/** A person asleep in bed (action "sleeping"): head on the pillow with closed eyes, a blanket over the body. (x, y) = bottom centre. */
function sleeper(x: number, y: number, s: number, look: Look) {
  const W = 320 * s, H = 170 * s, bx = x - W / 2, by = y - H
  const skin = look.skin ?? '#f5cba7', hair = look.hair ?? '#5a3a22'
  const hx = bx + W * 0.22, hy = by + H * 0.36, r = 30 * s
  return rect(bx, by, W * 0.07, H, '#c98f5a', 6) + rect(bx + W * 0.93, by + H * 0.4, W * 0.07, H * 0.6, '#c98f5a', 6) + rect(bx + W * 0.04, by + H * 0.56, W * 0.92, H * 0.26, '#ffffff', 6)
    + rect(bx + W * 0.09, by + H * 0.36, W * 0.26, H * 0.26, '#ffffff', 14)
    + (look.hairStyle === 'long' || look.hairStyle === 'bunches' ? ellipse(hx - r * 0.15, hy + r * 0.3, r * 1.45, r * 0.9, hair) : '') + circle(hx, hy, r, skin)
    + path(`M${r1(hx - r)} ${r1(hy + 2)} C${r1(hx - r * 1.2)} ${r1(hy - r * 1.1)} ${r1(hx + r * 1.2)} ${r1(hy - r * 1.1)} ${r1(hx + r)} ${r1(hy + 2)} C${r1(hx + r * 0.6)} ${r1(hy - r * 0.5)} ${r1(hx - r * 0.6)} ${r1(hy - r * 0.5)} ${r1(hx - r)} ${r1(hy + 2)} Z`, hair, 3.5)
    + path(`M${r1(hx - 16 * s)} ${r1(hy + 4 * s)} q${r1(6 * s)} ${r1(5 * s)} ${r1(12 * s)} 0 M${r1(hx + 4 * s)} ${r1(hy + 4 * s)} q${r1(6 * s)} ${r1(5 * s)} ${r1(12 * s)} 0`, 'none', 3.5)
    + path(`M${r1(bx + W * 0.3)} ${r1(by + H * 0.78)} L${r1(bx + W * 0.3)} ${r1(by + H * 0.5)} Q${r1(bx + W * 0.36)} ${r1(by + H * 0.36)} ${r1(bx + W * 0.5)} ${r1(by + H * 0.38)} Q${r1(bx + W * 0.7)} ${r1(by + H * 0.3)} ${r1(bx + W * 0.92)} ${r1(by + H * 0.44)} L${r1(bx + W * 0.94)} ${r1(by + H * 0.78)} Z`, look.topColour ?? '#6fb1e3')
}

type Box = { x: number; y: number; w: number; h: number }
/** Does box a stand in that relation to box b? ponytail: rough geometry for flat front-view pictures, checked by eye too. */
function relation(rel: string, a: Box, b: Box): boolean {
  const cx = a.x + a.w / 2, inX = cx > b.x && cx < b.x + b.w
  if (rel === 'on') return inX && Math.abs(a.y + a.h - b.y) <= b.h * 0.3
  if (rel === 'under') return inX && a.y >= b.y + b.h * 0.3 && a.y + a.h <= b.y + b.h + 12
  if (rel === 'in') return inX && a.y + a.h > b.y + b.h * 0.3 && a.y + a.h <= b.y + b.h + 4
  if (rel === 'next to') { const gap = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w)); return gap >= -4 && gap < Math.max(a.w, b.w) * 0.6 && a.y < b.y + b.h && a.y + a.h > b.y }
  return false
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
        const clothes = valueOf(e, 'clothes')?.replace(/^an? /, '')
        if (clothes === 'boots') look.boots = look.boots ?? '#3f7f4f'
        else if (clothes === 'hat' || clothes === 'cap') look.head = clothes
        else if (clothes === 'T-shirt') look.top = 'tshirt'
        else if (clothes === 'shorts' || clothes === 'trousers') look.bottom = clothes
        else if (clothes) look.top = clothes as Look['top']
        if (colour) {
          const fr = colour.frame ?? ''
          const garment = /\bdress\b/.test(fr) ? 'dress' : /\bT-shirt\b/.test(fr) ? 'tshirt' : /\bshirt\b/.test(fr) ? 'shirt' : /\b(hat|cap|shorts|trousers)\b/.exec(fr)?.[1] ?? null
          if (!garment || !PAINT[String(colour.value)]) throw new Error(`${sc.asset}: cannot draw colour fact ${colour.id}`)
          if (garment === 'hat' || garment === 'cap') Object.assign(look, { head: garment, headColour: PAINT[String(colour.value)] })
          else if (garment === 'shorts' || garment === 'trousers') Object.assign(look, { bottom: garment, bottomColour: PAINT[String(colour.value)] })
          else Object.assign(look, { top: garment, topColour: PAINT[String(colour.value)] })
        }
        if (action === 'sleeping') {
          if (pose) throw new Error(`${sc.asset}: ${e} sleeps lying down`)
          body.push(sleeper(x, y, s, look))
          used(e, 'name', 'action', 'colour')
          hot.set(e, it.hot ?? [x + 40 * s, y - 80 * s])
          break
        }
        if (action === 'listening to music') look.head = 'phones'
        const reading = action === 'reading a book' || action === 'reading a story'
        const sitting = pose === 'sitting' || it.seat !== undefined || reading
        const MOVE: Record<string, PersonOpts['pose']> = { jumping: 'jump', running: 'run', 'kicking a ball': 'kick' }
        const o: PersonOpts = { ...look, pose: MOVE[action ?? ''] ?? (sitting ? (it.seat === 'cushion' ? 'cushion' : 'sit') : 'stand'), arms: 'down' }
        const ARM: Record<string, PersonOpts['arms']> = { running: 'run', 'kicking a ball': 'kick', 'catching a ball': 'catch', 'throwing a ball': 'throw', 'cutting paper': 'cut', 'making a puppet': 'puppet' }
        if (pose === 'standing' && o.pose !== 'stand') throw new Error(`${sc.asset}: ${e} must stand`)
        if (pose === 'sitting' && !sitting) throw new Error(`${sc.asset}: ${e} must sit`)
        const local = (p: Pt): Pt => [(p[0] - x) / s, (p[1] - y) / s]
        if (action === 'writing') Object.assign(o, { arms: 'reach', reach: local(it.reach!), tool: it.reach![1] < y - 200 * s ? 'chalk' : 'pencil', eyesDown: it.reach![1] >= y - 200 * s })
        else if (action === 'drawing' || action === 'drawing a picture') Object.assign(o, { arms: 'reach', reach: local(it.reach!), tool: 'crayon' })
        else if (reading) Object.assign(o, { arms: 'book', eyesDown: true })
        else if (action === 'clapping') o.arms = 'clap'
        else if (action === 'jumping') o.arms = 'up'
        else if (action && ARM[action]) o.arms = ARM[action]
        else if (action?.startsWith('feeding the ')) o.arms = 'feed'
        else if (action && action !== 'listening to music') throw new Error(`${sc.asset}: no drawing for action "${action}" (${e})`)
        if (valueOf(e, 'position')) {
          const near = sc.items.find((x2) => x2.id === it.next)
          if (valueOf(e, 'position') !== `next to the ${near?.kind === 'prop' ? near.thing : near?.kind}` || Math.abs((near!.x! + (near!.w ?? 0) / 2) - x) > 320) throw new Error(`${sc.asset}: ${e} is not ${valueOf(e, 'position')}`)
        }
        if (o.pose === 'sit' && it.seat !== 'sofa') body.push(chairSvg(x, y, s, look.chair ?? '#4aa3df'))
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
        else if (T[thing ?? '']) body.push(T[thing!](x, y, w, h, fill))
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
      case 'prop': {
        // Scenery and landmarks (a person is next to it): no fact, never an answer.
        if (!T[it.thing ?? '']) throw new Error(`${sc.asset}: no drawing for prop "${it.thing}"`)
        body.push(T[it.thing!](x, y, it.w!, it.h!, it.colour ?? '#ffffff'))
        break
      }
      case 'fact': {
        // R3, R7 and C3: one entity drawn from its facts — what it is, its shape, colour, how many, where, how big, bent or twisted.
        const e = it.entity!
        const v = (a: string) => valueOf(e, a)
        const what = v('thing') ?? it.thing
        const kind = v('shape') ?? (v('state') ? `${what}-${v('state')}` : v('room') ? `room-${v('room')}` : what)
        if (!kind || !T[kind]) throw new Error(`${sc.asset}: no drawing for "${kind}" (${e})`)
        if (v('colour') && !PAINT[v('colour')!]) throw new Error(`${sc.asset}: ${e} colour ${v('colour')}`)
        const fill = v('colour') ? PAINT[v('colour')!] : it.colour ?? '#ffffff'
        const w = it.w!, h = it.h!
        const at: Pt[] = v('count') ? it.at! : [[x, y]]
        if (v('count') && at.length !== NUMBER[v('count')!]) throw new Error(`${sc.asset}: ${v('count')} in the fact, ${at.length} drawn (${e})`)
        const other = it.rel ? sc.items.find((o2) => o2.id === it.rel) : undefined
        if (v('position') && (!other || !relation(v('position')!, { x, y, w, h }, { x: other.x!, y: other.y!, w: other.w!, h: other.h! }))) throw new Error(`${sc.asset}: ${e} is not ${v('position')} ${it.rel}`)
        if (v('size') && (!other || (v('size') === 'big') !== w * h > other.w! * other.h! * 1.5 || (v('size') === 'small' && w * h * 1.5 > other.w! * other.h!))) throw new Error(`${sc.asset}: ${e} is not ${v('size')} next to ${it.rel}`)
        for (const [ax, ay] of at) body.push(T[kind](ax, ay, w, h, fill))
        used(e, 'thing', 'shape', 'state', 'room', 'colour', 'count', 'position', 'size')
        hot.set(e, [x + w / 2, y + h / 2])
        break
      }
      case 'paper': body.push(poly([[x, y], [x + it.w!, y], [x + it.w! + 8, y + it.h!], [x - 8, y + it.h!]], '#ffffff', 3) + scribble(x + 6, y + 8, it.w! - 16, 2, 10, '#5b6b7d', 2)); break
      case 'plant': {
        body.push(plantSvg(x, y, it.petal, it.leaves))
        const lf = (it.leaves ?? [[1, -150]])[0]
        const parts = Object.keys(it.boxes!).map((e) => valueOf(e, 'part'))
        if ([...parts].sort().join() !== 'flower,leaf,roots,stem') throw new Error(`${sc.asset}: the plant needs flower, leaf, roots and stem boxes, has ${parts}`)
        const anchor: Record<string, Pt> = { flower: [x - 40, y - 400], leaf: [x + lf[0] * 90, y + lf[1] - 10], stem: [x, y - 60], roots: [x + 40, y + 70] }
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
