import dg from './discovery-garden.json'
import m1 from './mock-test-1.json'
import m2 from './mock-test-2.json'
import sci from './science-mini-test.json'
import packList from 'virtual:mock-packs' // packs.json; a deploy build leaves out unreleased packs (mt37-release 1.4)
import type { Content, OralExam } from './types.ts'

// Shape is checked by content.test.ts, which runs before every build.
export const discoveryGarden = dg as Content
export const mockTest1 = m1 as Content
export const mockTest2 = m2 as Content
export const scienceMiniTest = sci as Content
export const tests: Content[] = [discoveryGarden, mockTest1, mockTest2, scienceMiniTest]

/** A Mock Test 3–7 pack (mt37-pack3 D3): three separate parts, a decorative cover (`gameArt` index), shown once released. */
export interface Pack {
  pack: string
  n: number
  title: string
  english: string
  science: string
  oral: string
  art: number
  released: boolean
}
export const packs = packList as Pack[]
/**
 * The packs the catalogue and My results show (mt37-pack3 verify): `released` is set only at the owner's `mt37-release`
 * sign-off, and compile.test.ts fails while a released pack has a draft fact, picture or track. A draft pack shows on the
 * dev server and in a `VITE_MOCK_DRAFTS=1` build only, never in the deploy build.
 */
export const shownPacks = packs.filter((p) => p.released || import.meta.env.DEV || import.meta.env.VITE_MOCK_DRAFTS === '1')
/** Pack parts: empty until `loadPacks()` (decision 1); then the parts of every pack, newest version, filled in place. */
export const packTests: Content[] = []
/** The Speaking parts: rated by a grown-up, never scored. Empty until `loadPacks()`. */
export const oralExams: OralExam[] = []
/** Every scored test: the four originals (unchanged), then the pack parts once loaded. */
export const allTests: Content[] = [...tests]
const versions: (Content | OralExam)[] = []
let loading: Promise<void> | undefined
export const packsLoaded = () => packTests.length > 0
/** Loads the pack parts once (one chunk); a failed load (offline before "Save for offline use") can be tried again. */
export function loadPacks(): Promise<void> {
  return (loading ??= import('./packContent.ts').then(
    (m) => {
      packTests.push(...m.packTests)
      oralExams.push(...m.oralExams)
      allTests.push(...m.packTests)
      versions.push(...m.versions)
    },
    (e: unknown) => {
      loading = undefined
      throw e
    },
  ))
}
/** Pure (design D3): a test at the given version, or its newest when none is given; undefined when that version is gone. */
export function versionOf<T extends { testId: string; contentVersion: string }>(list: T[], testId: string, version?: string): T | undefined {
  const all = list.filter((c) => c.testId === testId)
  return version === undefined ? all.at(-1) : all.find((c) => c.contentVersion === version)
}
/** A loaded pack part at a version (a draft's own), or its newest. */
export const packContent = (testId: string, version?: string) => versionOf(versions, testId, version)
/** The pack a part belongs to, if any. */
export const packOf = (testId: string) => packs.find((p) => p.english === testId || p.science === testId || p.oral === testId)
/** "Mock Test 4 · Science": a part's title from the registry alone (the content may not be loaded yet). */
export const partTitle = (testId: string) => {
  const p = packOf(testId)!
  return `Mock Test ${p.n} · ${p.english === testId ? 'English' : p.science === testId ? 'Science' : 'Speaking'}`
}
