// p6-inventory-compat D5: contract tests that later Phase 6 changes must keep green.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { applyRestore, checkBackup } from '../backup.ts'
import { lessons } from '../content/practice.ts'
import { fakeBackend } from '../fake-backend.ts'
import { questBlueprint } from '../quest.ts'
import { createStore } from '../storage.ts'
import { itemPolicy, MANUAL_DRAFT } from './contracts.ts'
import { MIB, pack } from './asr/modelManifest.ts'
import { coachEnabled, DEVICE_CLASSES, parsePolicy, policy, PolicyError } from './flag.ts'
import { InventoryError, speakingInventory } from './inventory.ts'
import raw from './policy.json'

const items = speakingInventory(lessons, questBlueprint)
const FIXTURE = 'e2e/fixtures/p6-baseline-backup.json'

describe('items and policies', () => {
  it('refuses a duplicate item id with a code and the item', () => {
    const twice = [...lessons, { ...lessons.find((l) => l.id === 'P6')!, id: 'P6-copy' }]
    expect(() => speakingInventory(twice, questBlueprint)).toThrow(InventoryError)
    expect(() => speakingInventory(twice, questBlueprint)).toThrow('duplicate-item: P6-01')
  })

  it('gives every item a policy: manual draft until a rubric is approved', () => {
    for (const it of items) expect(itemPolicy(it.itemId)).toEqual({ mode: 'manual', status: 'draft' })
    expect(itemPolicy('P2N-03', [{ itemId: 'P2N-03', mode: 'auto', status: 'draft' }])).toBe(MANUAL_DRAFT)
    expect(itemPolicy('P2N-03', [{ itemId: 'P2N-03', mode: 'auto', status: 'approved' }])).toEqual({ mode: 'auto', status: 'approved' })
    expect(Object.isFrozen(MANUAL_DRAFT)).toBe(true)
  })
})

describe('a backup from before Phase 6', () => {
  it('passes the backup check and restores every record, as before', async () => {
    const text = readFileSync(FIXTURE, 'utf8')
    const file = JSON.parse(text)
    expect(file).toMatchObject({ format: 'little-explorer-backup', schemaVersion: 1, scope: 'family', appVersion: '1.0.0-rc.1' })
    expect(file.profiles.map((p: { profile: { displayName: string } }) => p.profile.displayName)).toEqual(['Player A', 'Player B'])
    const r = await checkBackup(text, [])
    if ('error' in r) throw new Error(r.error)
    const counts = r.ok.players.map((p) => Object.keys(p.records).length)
    expect(counts).toEqual([7, 0])
    const testIds = Object.entries(r.ok.players[0].records).filter(([k]) => k.startsWith('attempt:')).map(([, x]) => (x as { testId: string }).testId).sort()
    expect(testIds).toEqual(['practice-PW01-r1', 'quest-s7', 'science-mini-test'])

    const b = fakeBackend()
    const s = createStore(b)
    expect(applyRestore(s, r.ok)).toBe('ok')
    expect(s.read<{ profileId: string }[]>('profiles')!.map((p) => p.profileId)).toEqual(file.profiles.map((p: { profile: { profileId: string } }) => p.profile.profileId))
    expect([...b.data.keys()].filter((k) => /:(attempt|draft|review):/.test(k))).toHaveLength(7)
    expect([...b.data.keys()].some((k) => /:speak|:coach/.test(k))).toBe(false)
  })
})

describe('feature flag', () => {
  it('is On in policy.json (1.1.0-rc.1); its cohorts are synthetic pilot cohorts on desktop WASM only (p6-coverage-evaluation 6.2)', () => {
    expect(raw).toMatchObject({ policyVersion: 'p6-policy-3' }) // enabled: the one line below (rollback: deploy/README.md "Release Phase 6")
    expect(raw.cohorts.length).toBeGreaterThan(0)
    expect(raw.cohorts.every((c) => c.level === 'pilot' && c.evidence === 'synthetic' && c.device === 'desktop-wasm')).toBe(true)
    expect(Object.keys(raw).sort()).toEqual(['cohorts', 'devicePolicy', 'enabled', 'policyVersion', 'rememberedPolicy'])
    expect(raw.rememberedPolicy).toBe(false) // "Answer remembered" waits for the owner (p6-history-parent-hub D4)
    expect(() => parsePolicy({ ...raw, rememberedPolicy: 'yes' })).toThrow('rememberedPolicy')
    expect(policy.enabled).toBe(true)
    expect(coachEnabled('')).toBe(true)
    expect(coachEnabled('?coach=0')).toBe(false) // dev server: the flag-Off app (rollback) for e2e/coach-flag.spec.ts
  })

  it('has a device policy v1 for every device class, with pinned models that fit the class', () => {
    expect(Object.keys(policy.devicePolicy).sort()).toEqual([...DEVICE_CLASSES].sort())
    for (const c of DEVICE_CLASSES) {
      const r = policy.devicePolicy[c]
      const p = pack(r.model)
      expect(p, `${c}: ${r.model} is in speaking-models.lock.json`).toBeDefined()
      expect(p!.bytes / MIB).toBeLessThanOrEqual(r.maxDownloadMiB)
      expect(r.warmTimeoutMs).toBe(15000)
      expect(r.backends.includes('webgpu')).toBe(c.endsWith('-webgpu'))
      expect(r.backends.at(-1)).toBe('wasm')
    }
    // Measured on the dev Mac only (synthetic voices): tablets and phones wait for the iPad bench (task 4.2).
    expect(policy.devicePolicy['tablet-wasm'].autoEligible).toBe(false)
    expect(policy.devicePolicy['phone-wasm'].autoEligible).toBe(false)
    // autoEligible is only the speed gate: a cohort is needed too, and none names a tablet or a phone.
    expect(policy.cohorts.filter((c) => !policy.devicePolicy[c.device as keyof typeof policy.devicePolicy].autoEligible)).toEqual([])
  })

  it('turns on with ?coach=1 only on the dev server', () => {
    expect(import.meta.env.DEV).toBe(true)
    expect(coachEnabled('?coach=1')).toBe(true)
    expect(coachEnabled('?coach=0')).toBe(false)
  })

  it('refuses a policy of the wrong shape, naming the field', () => {
    const bad = (x: unknown) => {
      try { parsePolicy(x) } catch (e) { return e instanceof PolicyError ? e.field : e }
      return null
    }
    expect(bad(null)).toBe('policy')
    expect(bad([])).toBe('policy')
    expect(bad({ ...raw, enabled: 'false' })).toBe('enabled')
    expect(bad({ ...raw, policyVersion: '' })).toBe('policyVersion')
    expect(bad({ ...raw, cohorts: {} })).toBe('cohorts')
    const cohort = { modelId: 'm', family: 'number', device: 'desktop-wasm', level: 'pilot', evidence: 'synthetic', allow: ['verified', 'partial'] }
    expect(bad({ ...raw, cohorts: [{ ...cohort, family: 'guess' }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, family: 'manual' }] })).toBe('cohorts[0]') // a manual item never gets a verdict
    expect(bad({ ...raw, cohorts: [{ ...cohort, device: 'ipad' }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, level: 'release' }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, evidence: 'child' }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, allow: [] }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, allow: ['verified', 'verified'] }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, allow: ['parent-required'] }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [{ ...cohort, rubricKind: 'number' }] })).toBe('cohorts[0]')
    expect(bad({ ...raw, cohorts: [cohort, { ...cohort, allow: ['verified'] }] })).toBe('cohorts[1]') // one entry per model + family + device
    expect(bad({ ...raw, extra: 1 })).toBe('extra')
    expect(bad({ ...raw, cohorts: [cohort, { ...cohort, device: 'desktop-webgpu' }] })).toBeNull()
    const dp = raw.devicePolicy
    const rule = dp['desktop-wasm']
    expect(bad({ ...raw, devicePolicy: undefined })).toBe('devicePolicy')
    expect(bad({ ...raw, devicePolicy: [] })).toBe('devicePolicy')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'phone-wasm': undefined } })).toBe('devicePolicy.phone-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'watch-wasm': rule } })).toBe('devicePolicy.watch-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, backends: [] } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, backends: ['wasm', 'wasm'] } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, backends: ['webnn'] } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, autoEligible: 'yes' } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, warmTimeoutMs: 0 } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, maxDownloadMiB: 300 } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, model: '' } } })).toBe('devicePolicy.desktop-wasm')
    expect(bad({ ...raw, devicePolicy: { ...dp, 'desktop-wasm': { ...rule, cohort: 'x' } } })).toBe('devicePolicy.desktop-wasm')
  })
})
