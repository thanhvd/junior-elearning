// Golden regression (mt37-compiler D6, plan C11): the original tests and Garden Quest mixed-v1 must not change when new
// mock packs are added. A failing hash names the file; update a hash only with an owner-approved content change.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildQuest, questBanks, questBlueprint } from '../quest.ts'

const onDisk = (src: string) => existsSync(`public${src}`)
/** JSON with object keys sorted at every level: the same data always gives the same text. */
const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}`
  : JSON.stringify(v)
const sha = (v: unknown) => createHash('sha256').update(canonical(v)).digest('hex')

const FILES: Record<string, string> = {
  'discovery-garden.json': '580ddf4702b2b843a75e5d6eabda5a1da344ea327c66edd35ce5a72449a81fdd',
  'mock-test-1.json': '6b8abf88631741a4cdc8cbff47945869e4f52d2f67fc499295da651d1ed617b3',
  'mock-test-2.json': '4ff613ff1b7c694dacdcf529a3ee65ad0ba9977262dabb92dc75639d4bf22d24',
  'science-mini-test.json': 'b03c14567d88ad21f47f64489f8cb1b07cd5eeab93b4b9bb1d9c7b49907d8f50',
  'quest.json': '5751c27f61fdd23badf37b8092aa4b0342a625016d63c4206af1a3ef201819e6',
}
const QUESTS: Record<number, string> = {
  1: 'cef28a156b23f4c6dd2ecb5138fbb9220c75685a2203c3f18e47f97f6e51eebe',
  2: '1a5ed7c22f9ab9d0fcd66c933609f03b4bfcad43f780eabbc32e762f5af1991e',
  3: '23d4ce23d4902e2c515ceeefa4deaa0367fa9e9706ddcb058de29371cc13f42f',
}

describe('golden: original tests and Garden Quest mixed-v1 (C11)', () => {
  for (const [file, hash] of Object.entries(FILES))
    it(`${file} is unchanged`, () => {
      expect(sha(JSON.parse(readFileSync(`src/content/${file}`, 'utf8'))), `src/content/${file} changed`).toBe(hash)
    })

  for (const [seed, hash] of Object.entries(QUESTS))
    it(`quest 1 with seed ${seed} gives the same snapshot`, () => {
      const snap = buildQuest({ blueprint: questBlueprint, banks: questBanks, questNo: 1, seed: Number(seed), seen: new Map(), fileExists: onDisk })
      expect(sha(snap), `Garden Quest snapshot for seed ${seed} changed`).toBe(hash)
    })

  it('the quest banks hold only the three original tests', () => {
    expect(questBanks.tests.map((t) => t.testId)).toEqual(['mock-test-1', 'mock-test-2', 'science-mini-test'])
    expect(questBlueprint.blueprintId).toBe('mixed-v1')
  })
})
