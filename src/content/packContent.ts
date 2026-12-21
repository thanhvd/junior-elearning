// The Mock Test 3–7 parts (mt37-packs-4-7, apply decision 1): one chunk, loaded by `loadPacks()` in index.ts when a part,
// its panel, Device check or a player with a part in progress needs it. The four original tests stay in the entry.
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

/** The English and Science parts of every pack, newest version: scored like the original tests. */
export const packTests = [m3e, m3s, m4e, m4s, m5e, m5s, m6e, m6s, m7e, m7s] as Content[]
/** The Speaking parts: rated by a grown-up, never scored. */
export const oralExams = [m3o, m4o, m5o, m6o, m7o] as OralExam[]
/**
 * Every version still served (design D3). Fixing a part makes a v2 JSON with its pictures in a new folder: add it here after
 * the v1 it replaces and keep v1, so a draft started on v1 reopens on v1. Only v1 exists so far.
 */
export const versions: (Content | OralExam)[] = [...packTests, ...oralExams]
