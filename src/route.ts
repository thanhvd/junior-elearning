// Page addresses (url-routing D2): every screen has a hash address, so a reload keeps the place and a link opens it.
// Pure: no DOM, no store. Addresses hold content ids or random record ids only, never a name or profileId.
import type { Lesson } from './content/types.ts'
import type { Section } from './screens/ParentHub.tsx'

/** 'garden' is Home (app-shell); 'discovery', 'tests', 'practice' and 'quest' are the area screens it opens. */
export type Screen = 'welcome' | 'players' | 'garden' | 'discovery' | 'words' | 'tests' | 'stage' | 'results' | 'history' | 'practice' | 'play' | 'progress' | 'quest' | 'review' | 'my-garden' | 'report' | 'pack-results'
  | 'overview' | 'plan' | 'backup' | 'device' | 'settings' | 'about' | 'coach-setup' | 'coach' | 'coach-preview' | 'speaking-report'
export const SECTION: Record<Section, Screen> = {
  Overview: 'overview', Results: 'history', 'Practice progress': 'progress', 'Local Speaking Coach': 'coach-setup', 'Speaking report': 'speaking-report', 'Quest report': 'report', 'Review plan': 'plan', Backup: 'backup', 'Device check': 'device', Settings: 'settings', About: 'about',
}
type Area = Lesson['area']
const AREAS: Area[] = ['speaking', 'english', 'science']
/** Child screens whose address is their own name. */
const PLAIN = ['players', 'welcome', 'discovery', 'words', 'tests', 'quest', 'review', 'my-garden', 'history', 'coach'] as const
export type Plain = (typeof PLAIN)[number]

export type Route =
  | { to: 'home' }
  | { to: 'screen'; screen: Plain | 'progress' }
  | { to: 'learn'; area: Area }
  | { to: 'pack'; pack: string; results: boolean }
  | { to: 'play'; testId: string }
  | { to: 'result'; attemptId: string; hub: boolean }
  | { to: 'parent'; section: Section }
  | { to: 'unknown' }

/** Where the app is now: the screen and the few values that pick what it shows. */
export interface Place {
  screen: Screen
  area: Area
  pack: string | null
  testId: string
  attemptId?: string
  inHub: boolean
  /** The Hub section open now, if any. */
  section?: Section
}

const slug = (s: Section) => s.toLowerCase().replace(/ /g, '-')

export function toHash(p: Place): string {
  if (p.inHub && p.screen === 'results' && p.attemptId) return `#/parent/results/${p.attemptId}`
  if (p.section) return `#/parent/${slug(p.section)}`
  switch (p.screen) {
    case 'garden': return '#/home'
    case 'practice': return `#/learn/${p.area}`
    case 'progress': return '#/learn/progress'
    case 'tests': return p.pack ? `#/tests/${p.pack}` : '#/tests'
    case 'pack-results': return p.pack ? `#/tests/${p.pack}/results` : '#/tests'
    case 'stage':
    case 'play': return `#/play/${p.testId}`
    case 'results': return p.attemptId ? `#/results/${p.attemptId}` : '#/history'
    case 'coach-preview': return '#/parent/local-speaking-coach'
    default: return `#/${p.screen}`
  }
}

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (!parts.every((x) => /^[\w-]+$/.test(x))) return { to: 'unknown' }
  const [a, b, c] = parts
  const n = parts.length
  if (!n || (n === 1 && a === 'home')) return { to: 'home' }
  if (n === 1 && (PLAIN as readonly string[]).includes(a)) return { to: 'screen', screen: a as Plain }
  if (a === 'learn' && n === 2) return b === 'progress' ? { to: 'screen', screen: 'progress' } : AREAS.includes(b as Area) ? { to: 'learn', area: b as Area } : { to: 'unknown' }
  if (a === 'tests' && (n === 2 || (n === 3 && c === 'results'))) return { to: 'pack', pack: b, results: n === 3 }
  if (a === 'play' && n === 2) return { to: 'play', testId: b }
  if (a === 'results' && n === 2) return { to: 'result', attemptId: b, hub: false }
  if (a === 'parent' && n === 3 && b === 'results') return { to: 'result', attemptId: c, hub: true }
  const section = a === 'parent' && n === 2 ? (Object.keys(SECTION) as Section[]).find((s) => slug(s) === b) : undefined
  return section ? { to: 'parent', section } : { to: 'unknown' }
}
