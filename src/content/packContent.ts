// The Mock Test 3–7 parts (mt37-packs-4-7, apply decision 1): one chunk, loaded by `loadPacks()` in index.ts when a part,
// its panel, Device check or a player with a part in progress needs it. The four original tests stay in the entry.
// mt37-release 1.4: the parts of the packs this build carries (vite.config.ts `mockPacks`): every pack on the dev server, in
// Vitest and in a VITE_MOCK_DRAFTS=1 build; only released packs in a deploy build. Order: packs.json, English then Science.
import { oralExams as orals, packTests as parts } from 'virtual:mock-pack-parts'
import type { Content, OralExam } from './types.ts'

/** The English and Science parts of every pack, newest version: scored like the original tests. */
export const packTests = parts as Content[]
/** The Speaking parts: rated by a grown-up, never scored. */
export const oralExams = orals as OralExam[]
/**
 * Every version still served (design D3). Fixing a part makes a v2 JSON with its pictures in a new folder: add it here after
 * the v1 it replaces and keep v1, so a draft started on v1 reopens on v1. Only v1 exists so far.
 */
export const versions: (Content | OralExam)[] = [...packTests, ...oralExams]
