import dg from './discovery-garden.json'
import m1 from './mock-test-1.json'
import m2 from './mock-test-2.json'
import sci from './science-mini-test.json'
import packList from './mock-tests/packs.json'
import m3e from './mock-tests/mock-test-3-english.json'
import m3s from './mock-tests/mock-test-3-science.json'
import m3o from './mock-tests/mock-test-3-oral.json'
import m4e from './mock-tests/mock-test-4-english.json'
import m4s from './mock-tests/mock-test-4-science.json'
import m4o from './mock-tests/mock-test-4-oral.json'
import m5e from './mock-tests/mock-test-5-english.json'
import m5s from './mock-tests/mock-test-5-science.json'
import m5o from './mock-tests/mock-test-5-oral.json'
import m6e from './mock-tests/mock-test-6-english.json'
import m6s from './mock-tests/mock-test-6-science.json'
import m6o from './mock-tests/mock-test-6-oral.json'
import m7e from './mock-tests/mock-test-7-english.json'
import m7s from './mock-tests/mock-test-7-science.json'
import m7o from './mock-tests/mock-test-7-oral.json'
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
/** The English and Science parts of every pack: scored like the original tests. */
export const packTests: Content[] = [m3e, m3s, m4e, m4s, m5e, m5s, m6e, m6s, m7e, m7s] as Content[]
/** The Speaking parts: rated by a grown-up, never scored. */
export const oralExams: OralExam[] = [m3o, m4o, m5o, m6o, m7o] as OralExam[]
/** Every scored test: the four originals (unchanged) and the pack parts. */
export const allTests: Content[] = [...tests, ...packTests]
/** The pack a part belongs to, if any. */
export const packOf = (testId: string) => packs.find((p) => p.english === testId || p.science === testId || p.oral === testId)
