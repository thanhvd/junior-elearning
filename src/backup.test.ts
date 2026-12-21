import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { applyRestore, canonical, checkBackup, checksum, copyName, ERRORS, exportBackup, MAX_BYTES, sha256, type BackupFile, type Plan } from './backup.ts'
import { fakeBackend } from './fake-backend.ts'
import { NAME_MAX, type Profile } from './profiles.ts'
import { createStore, PREFIX } from './storage.ts'
import { buildRecord } from './attempts.ts'
import { keyAnswers } from './content/check.ts'
import { oralExams, packTests } from './content/packContent.ts'
import type { Content, OralExam } from './content/types.ts'
import { createDraft } from './session.ts'

const T0 = Date.UTC(2026, 11, 19, 4)
const profile = (profileId: string, displayName: string): Profile => ({ profileId, displayName, normalizedName: displayName.toLowerCase(), avatarId: 'fox', createdAt: T0, version: 1 })
const attempt = (profileId: string, attemptId: string, extra: object = {}) => ({
  attemptId, profileId, testId: 'mock-test-1', contentVersion: 'm1-v1', startedAt: T0, submittedAt: T0 + 60_000, mode: 'untimed',
  answers: {}, score: { correct: 3, total: 48, wrong: 1, blank: 44, sections: {} }, groups: [], ...extra,
})
const draft = (profileId: string, attemptId: string, testId = 'mock-test-2') => ({
  attemptId, profileId, testId, contentVersion: 'm2-v1', status: 'in-progress', startedAt: T0, updatedAt: T0, stageId: 'M2.L1', question: 0, answers: { 'M2.L1': { Anna: 'teacher' } },
})
const review = (profileId: string, reviewId: string) => ({ schemaVersion: 1, reviewId, profileId, sourceAttemptId: 'att-may-1', sourceStage: 1, questNo: 1, itemId: 'M1-L1-01', kind: 'item', group: 'try-again', previous: 'wrong', answer: 'x', outcome: 'help', at: T0 })

const MAY = 'may-000001'
const NANG = 'nang-00001'
/** Mây with two rounds, a draft and a review; Nắng with one round. */
function family() {
  const b = fakeBackend()
  const s = createStore(b)
  s.write('profiles', [profile(MAY, 'Mây'), profile(NANG, 'Nắng')])
  s.write(`${MAY}:attempt:att-may-1`, attempt(MAY, 'att-may-1'))
  s.write(`${MAY}:attempt:att-may-2`, attempt(MAY, 'att-may-2', { parentAttemptId: 'att-may-1' }))
  s.write(`${MAY}:draft:mock-test-2`, draft(MAY, 'drf-may-1'))
  s.write(`${MAY}:review:rev-may-1`, review(MAY, 'rev-may-1'))
  s.write(`${NANG}:attempt:att-nang-1`, attempt(NANG, 'att-nang-1'))
  s.write('settings', { text: 'large' })
  b.data.set(PREFIX + `quarantine:${MAY}:draft:x:1`, '{broken')
  return { b, s }
}
/** Re-signs an edited file, as if a well-formed backup carried this content. */
const sign = async (f: Omit<BackupFile, 'checksum'> & { checksum?: string }) => JSON.stringify({ ...f, checksum: await checksum(f) })
const ok = async (text: string, existing: Profile[] = []) => {
  const r = await checkBackup(text, existing)
  if ('error' in r) throw new Error(r.error)
  return r.ok
}

describe('export', () => {
  it('canonical JSON sorts object keys, keeps array order', async () => {
    expect(canonical({ b: 1, a: { d: 1, c: 2 } })).toBe('{"a":{"c":2,"d":1},"b":1}')
    expect(canonical([3, { y: undefined, x: [2, 1] }])).toBe('[3,{"x":[2,1]}]')
    expect(await checksum({ b: 1, a: { d: 1, c: 2 } })).toBe(await checksum({ a: { c: 2, d: 1 }, b: 1 }))
    expect(await checksum({ a: 1 })).toMatch(/^[0-9a-f]{64}$/)
  })

  it('one player: only Mây, every record of hers, nothing of Nắng', async () => {
    const { s } = family()
    const f = await exportBackup(s, 'player', [MAY], T0)
    expect(f).toMatchObject({ format: 'little-explorer-backup', schemaVersion: 2, appVersion: __APP_VERSION__, exportedAt: '2026-12-19T04:00:00.000Z', scope: 'player' })
    expect(f.profiles.map((p) => p.profile.displayName)).toEqual(['Mây'])
    expect(Object.keys(f.profiles[0].records)).toEqual(['attempt:att-may-1', 'attempt:att-may-2', 'draft:mock-test-2', 'review:rev-may-1'])
    expect(f.profiles[0].records['attempt:att-may-1']).toEqual(attempt(MAY, 'att-may-1'))
    const text = JSON.stringify(f)
    expect(text).not.toContain(NANG)
    for (const bad of ['settings', 'quarantine', '"progress"', ':progress', 'data:', 'base64']) expect(text).not.toContain(bad)
    expect(f.checksum).toBe(await checksum(f))
  })

  it('a player with the Speaking Coach on: the `:coach` key is never in the file (p6-local-inference D6)', async () => {
    const { s } = family()
    s.write(`${MAY}:coach`, { enabled: true, modelId: 'Xenova/whisper-tiny.en', saveText: false, consentAt: '2026-12-20T01:00:00.000Z' })
    const f = await exportBackup(s, 'family', [MAY, NANG], T0)
    expect(Object.keys(f.profiles[0].records)).toEqual(['attempt:att-may-1', 'attempt:att-may-2', 'draft:mock-test-2', 'review:rev-may-1'])
    expect(JSON.stringify(f)).not.toContain('coach')
  })

  it('family with two players of the same name: two ids, each record under its own (B02)', async () => {
    const { s } = family()
    s.write('profiles', [profile(MAY, 'Mây'), profile(NANG, 'Mây')])
    const f = await exportBackup(s, 'family', [MAY, NANG], T0)
    expect(f.profiles.map((p) => p.profile.profileId)).toEqual([MAY, NANG])
    expect(Object.keys(f.profiles[1].records)).toEqual(['attempt:att-nang-1'])
    for (const p of f.profiles) for (const r of Object.values(p.records)) expect((r as { profileId: string }).profileId).toBe(p.profile.profileId)
  })

  it('exports work held only in this page when the browser cannot save', async () => {
    const { b, s } = family()
    b.fail = true
    expect(s.write(`${MAY}:draft:discovery-garden`, draft(MAY, 'drf-may-2', 'discovery-garden'))).toBe('failed')
    expect(s.status().ephemeral).toBe(true)
    const f = await exportBackup(s, 'family', [MAY, NANG], T0)
    expect(f.profiles[0].records['draft:discovery-garden']).toMatchObject({ attemptId: 'drf-may-2' })
  })
})

describe('check', () => {
  it('a fresh export is fine, and every player will be added', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'family', [MAY, NANG], T0)))
    expect(plan.players.map((p) => [p.profile.displayName, p.copyOf])).toEqual([['Mây', undefined], ['Nắng', undefined]])
    expect(plan).toMatchObject({ scope: 'family', exportedAt: '2026-12-19T04:00:00.000Z', appVersion: __APP_VERSION__ })
  })

  it('a player already on this device becomes a copy with new player, round and review ids, linked as before (D6)', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)), [profile(MAY, 'Mây')])
    const p = plan.players[0]
    expect(p.copyOf).toBe(MAY)
    expect(p.profile.profileId).not.toBe(MAY)
    expect(p.profile.displayName).toBe('Mây (copy)')
    for (const r of Object.values(p.records) as { profileId: string }[]) expect(r.profileId).toBe(p.profile.profileId)
    const recs = p.records as Record<string, { attemptId?: string; parentAttemptId?: string; reviewId?: string; sourceAttemptId?: string }>
    expect(JSON.stringify(recs)).not.toMatch(/att-may|drf-may|rev-may/)
    const [one, two] = Object.keys(recs).filter((k) => k.startsWith('attempt:')).map((k) => recs[k]).sort((a) => (a.parentAttemptId ? 1 : -1))
    expect(two.parentAttemptId).toBe(one.attemptId)
    for (const [k, r] of Object.entries(recs)) if (!k.startsWith('draft:')) expect(k.split(':')[1]).toBe(r.attemptId ?? r.reviewId)
    expect(Object.values(recs).find((r) => r.reviewId)!.sourceAttemptId).toBe(one.attemptId)
    expect(Object.keys(recs)).toContain('draft:mock-test-2') // keys named by test stay
    // Saved under that id with no player in the list (an unreadable list): a copy too
    expect((await checkBackup(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)), [], (id) => id === MAY)) as { ok: Plan }).toMatchObject({ ok: { players: [{ copyOf: MAY }] } })
  })

  it('a long name is shortened so the copy fits', () => {
    const long = 'A'.repeat(NAME_MAX)
    expect(copyName(long)).toBe('A'.repeat(NAME_MAX - 7) + ' (copy)')
    expect(copyName(long).length).toBe(NAME_MAX)
  })

  it('refuses every broken file with one fixed message', async () => {
    const { s } = family()
    const good = await exportBackup(s, 'family', [MAY, NANG], T0)
    const { checksum: _, ...base } = structuredClone(good)
    const edit = (fn: (f: typeof base) => void) => {
      const f = structuredClone(base)
      fn(f)
      return sign(f)
    }
    const cases: [string, string][] = [
      [JSON.stringify(good).slice(0, 200), ERRORS.notBackup],
      [JSON.stringify({ ...good, format: 'other' }), ERRORS.notBackup],
      [await edit((f) => void ((f as { schemaVersion: number }).schemaVersion = 3)), ERRORS.newer],
      [JSON.stringify({ ...good, profiles: [{ ...good.profiles[0], records: { ...good.profiles[0].records, 'attempt:att-may-1': attempt(MAY, 'att-may-1', { score: { correct: 48, total: 48 } }) } }, good.profiles[1]] }), ERRORS.damaged],
      [await edit((f) => void (f.profiles[1].profile.profileId = MAY)), ERRORS.twice],
      [await edit((f) => void (f.profiles[0].records['attempt:att-may-1'] = attempt(NANG, 'att-may-1'))), ERRORS.damaged],
      [await edit((f) => void (f.profiles[1].records['attempt:att-nang-1'] = attempt(NANG, 'att-nang-1', { sourceAttemptId: 'att-may-1' }))), ERRORS.damaged],
      [await edit((f) => void (f.profiles[0].records['attempt:../x'] = attempt(MAY, '../x'))), ERRORS.damaged],
      [await edit((f) => void (f.profiles[0].profile.avatarId = 'dragon' as 'fox')), ERRORS.damaged],
      [await edit((f) => void (f.scope = 'player')), ERRORS.damaged],
      ['x'.repeat(MAX_BYTES + 1), ERRORS.big],
    ]
    for (const [text, error] of cases) expect(await checkBackup(text, [])).toEqual({ error })
    const twenty = Array.from({ length: 19 }, (_, i) => profile(`other-${i}-xx`, `P${i}`))
    expect(await checkBackup(JSON.stringify(good), twenty)).toEqual({ error: ERRORS.tooMany })
  })

  it('a name with HTML stays plain text', async () => {
    const { s } = family()
    s.write('profiles', [profile(MAY, '<b>x</b>')])
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)))
    expect(plan.players[0].profile.displayName).toBe('<b>x</b>')
  })

  it('a big family file stays small and checks in under a second', async () => {
    const b = fakeBackend()
    const s = createStore(b)
    const ids = ['big-player-1', 'big-player-2']
    s.write('profiles', ids.map((id, i) => profile(id, `Player ${i}`)))
    for (const pid of ids) {
      const rows = Array.from({ length: 30 }, (_, i) => ({ id: `M1-${i}`, status: 'correct', answer: 'teacher', key: 'teacher' }))
      for (let i = 0; i < 30; i++) s.write(`${pid}:attempt:test-${i}`, attempt(pid, `test-${i}`, { groups: [{ id: 'g', title: 'Task', subject: 'english', rows }] }))
      for (let i = 0; i < 60; i++) s.write(`${pid}:attempt:prac-${i}`, attempt(pid, `prac-${i}`, { mode: 'practice', cards: Array.from({ length: 10 }, (_, k) => ({ id: `E1-0${k}`, outcome: 'first-try' })) }))
      for (let i = 0; i < 10; i++) s.write(`${pid}:attempt:quest-${i}`, attempt(pid, `quest-${i}`, { mode: 'quest', quest: { questId: `q-${i}`, stage: 1, questNo: i + 1 } }))
      for (let i = 0; i < 100; i++) s.write(`${pid}:review:rev-${i}`, review(pid, `rev-${i}`))
    }
    const text = JSON.stringify(await exportBackup(s, 'family', ids, T0))
    console.log(`backup of 2 players × (30 tests, 60 practice, 10 quest stages, 100 reviews): ${new TextEncoder().encode(text).length} bytes`)
    expect(text.length).toBeLessThan(MAX_BYTES)
    const start = performance.now()
    expect(await checkBackup(text, [])).toHaveProperty('ok')
    expect(performance.now() - start).toBeLessThan(1000)
  })
})

describe('restore', () => {
  /** Every key under one player, as the device holds it. */
  const under = (b: ReturnType<typeof fakeBackend>, pid: string) => [...b.data.entries()].filter(([k]) => k.startsWith(PREFIX + pid + ':')).sort()

  it('into an empty browser: every key and value as it was (B01)', async () => {
    const { b, s } = family()
    const text = JSON.stringify(await exportBackup(s, 'family', [MAY, NANG], T0))
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    expect(applyRestore(s2, await ok(text))).toBe('ok')
    expect(s2.read<Profile[]>('profiles')!.map((p) => p.profileId)).toEqual([MAY, NANG])
    for (const pid of [MAY, NANG]) {
      const from = under(b, pid).map(([k, v]) => [k, JSON.parse(v).data])
      expect(under(b2, pid).map(([k, v]) => [k, JSON.parse(v).data])).toEqual(from)
    }
  })

  it('a copy never touches the original player', async () => {
    const { b, s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)), s.read<Profile[]>('profiles')!)
    const before = under(b, MAY)
    expect(applyRestore(s, plan)).toBe('ok')
    expect(under(b, MAY)).toEqual(before)
    const id = plan.players[0].profile.profileId
    expect(s.read<Profile[]>('profiles')!.map((p) => p.displayName)).toEqual(['Mây', 'Nắng', 'Mây (copy)'])
    const rounds = s.keys(`${id}:attempt:`).map((k) => s.read<{ attemptId: string; parentAttemptId?: string }>(k)!)
    const second = rounds.find((r) => r.parentAttemptId)!
    expect(rounds.map((r) => r.attemptId)).toContain(second.parentAttemptId)
    expect(s.read(`${id}:attempt:${second.attemptId}`)).toMatchObject({ profileId: id, attemptId: second.attemptId })
    expect(s.keys(`${id}:review:`).map((k) => s.read<{ sourceAttemptId: string }>(k)!.sourceAttemptId)).toEqual([second.parentAttemptId])
    // A family file with Mây and her copy (same round ids) is still a good backup
    const all = s.read<Profile[]>('profiles')!.map((p) => p.profileId)
    expect(await checkBackup(JSON.stringify(await exportBackup(s, 'family', all, T0)), [])).toHaveProperty('ok')
  })

  it('a refused write on the fifth key: nothing of this restore stays', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'family', [MAY, NANG], T0)))
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    s2.write('profiles', [profile('kept-0001', 'Kim')])
    let n = 0
    const set = b2.setItem
    b2.setItem = (k, v) => {
      if (++n === 5) throw new DOMException('quota', 'QuotaExceededError')
      set(k, v)
    }
    n = 0
    expect(applyRestore(s2, plan)).toBe('failed')
    expect([...b2.data.keys()]).toEqual([PREFIX + 'profiles'])
    expect(s2.read<Profile[]>('profiles')!.map((p) => p.displayName)).toEqual(['Kim'])
    expect(s2.keys(`${MAY}:`)).toEqual([])
  })

  it('the player list refused at the last step: the in-page list goes back too', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)))
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    const set = b2.setItem
    b2.setItem = (k, v) => {
      if (k === PREFIX + 'profiles') throw new DOMException('quota', 'QuotaExceededError')
      set(k, v)
    }
    expect(applyRestore(s2, plan)).toBe('failed')
    expect(b2.data.size).toBe(0)
    expect(s2.read<Profile[]>('profiles')).toEqual([])
  })

  it('another tab changed the player list: fails and cleans up', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)))
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    s2.write('profiles', [profile('kept-0001', 'Kim')])
    const other = JSON.stringify({ v: 1, rev: 2, data: [profile('kept-0001', 'Kim'), profile('tab-b-0001', 'Lan')] })
    const set = b2.setItem
    b2.setItem = (k, v) => {
      set(k, v)
      if (k.includes(':review:')) b2.data.set(PREFIX + 'profiles', other) // tab B adds a player mid-restore
    }
    expect(applyRestore(s2, plan)).toBe('failed')
    expect([...b2.data.keys()]).toEqual([PREFIX + 'profiles'])
    expect(b2.data.get(PREFIX + 'profiles')).toBe(other)
  })

  it('refuses without writing when the browser cannot save, or a key is already there', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)))
    expect(applyRestore(createStore(null), plan)).toBe('failed')
    const b2 = fakeBackend({ [PREFIX + `${MAY}:attempt:att-may-1`]: JSON.stringify({ v: 1, rev: 1, data: 'orphan' }) })
    expect(applyRestore(createStore(b2), plan)).toBe('failed')
    expect([...b2.data.keys()]).toEqual([PREFIX + `${MAY}:attempt:att-may-1`])
  })

  it('discard removes only the keys it is given', () => {
    const { b, s } = family()
    const keys = [...b.data.keys()]
    s.write(`${MAY}:draft:tmp`, 'x')
    s.discard([`${MAY}:draft:tmp`])
    expect([...b.data.keys()]).toEqual(keys)
    expect(s.read(`${MAY}:draft:tmp`)).toBeNull()
  })
})

describe('found in verify', () => {
  it('plain-JS SHA-256 matches Web Crypto, so plain http (no crypto.subtle) still exports and restores', async () => {
    for (const text of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(63), 'a'.repeat(64), 'Mây và Nắng 🌱'.repeat(100)]) {
      const bytes = new TextEncoder().encode(text)
      expect(Buffer.from(sha256(bytes)).toString('hex')).toBe(createHash('sha256').update(bytes).digest('hex'))
    }
    const { s } = family()
    const withCrypto = JSON.stringify(await exportBackup(s, 'family', [MAY, NANG], T0))
    vi.stubGlobal('crypto', undefined)
    try {
      expect(JSON.stringify(await exportBackup(s, 'family', [MAY, NANG], T0))).toBe(withCrypto)
      expect(await checkBackup(withCrypto, [])).toHaveProperty('ok')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('nesting too deep to check is refused with a message, never a silent failure', async () => {
    const { s } = family()
    const f = await exportBackup(s, 'family', [MAY, NANG], T0)
    const deep = JSON.stringify(f).replace('"answers":{}', `"answers":{"x":${'['.repeat(200_000)}${']'.repeat(200_000)}}`)
    expect(await checkBackup(deep, [])).toEqual({ error: ERRORS.notBackup })
  })

  it('refuses picture data, web addresses and records the app cannot read, even with a good checksum', async () => {
    const { s } = family()
    const { checksum: _, ...base } = await exportBackup(s, 'family', [MAY, NANG], T0)
    const edit = async (fn: (r: Record<string, unknown>) => void) => {
      const f = structuredClone(base)
      fn(f.profiles[0].records['attempt:att-may-1'] as Record<string, unknown>)
      return checkBackup(await sign(f), [])
    }
    const row = (image: string) => (r: Record<string, unknown>) => void (r.groups = [{ id: 'g', title: 'T', subject: 'english', rows: [{ image }] }])
    for (const image of ['data:image/png;base64,iVBORw0KGgo=', 'https://example.com/x.png', '//example.com/x.png', ' javascript:alert(1)', 'abc;base64,AAAA'])
      expect(await edit(row(image))).toEqual({ error: ERRORS.damaged })
    expect(await edit(row('/content/mock-test-1/p1.jpg'))).toHaveProperty('ok')
    expect(await edit((r) => void delete r.groups)).toEqual({ error: ERRORS.damaged })
    expect(await edit((r) => void (r.answers = 'x'))).toEqual({ error: ERRORS.damaged })
    const noAnswers = structuredClone(base)
    delete (noAnswers.profiles[0].records['draft:mock-test-2'] as Record<string, unknown>).answers
    expect(await checkBackup(await sign(noAnswers), [])).toEqual({ error: ERRORS.damaged })
    // __proto__ and constructor never reach a key: the key pattern refuses them and JSON.parse keeps them as plain data
    for (const key of ['__proto__', 'constructor', 'attempt:__proto__x/..', 'littleExplorer:p4:v1:x']) {
      const f = structuredClone(base)
      Object.defineProperty(f.profiles[0].records, key, { value: attempt(MAY, 'x'), enumerable: true })
      expect(await checkBackup(await sign(f), [])).toEqual({ error: ERRORS.damaged })
    }
    expect(({} as Record<string, unknown>).profileId).toBeUndefined()
  })

  it('an unreadable key under the player id stops the restore, and is never deleted even if it cannot be set aside', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)))
    const raw = '{not json'
    const b2 = fakeBackend({ [PREFIX + `${MAY}:attempt:att-may-1`]: raw })
    const set = b2.setItem
    b2.setItem = (k, v) => {
      if (k.includes('quarantine:')) throw new DOMException('quota', 'QuotaExceededError')
      set(k, v)
    }
    expect(applyRestore(createStore(b2), plan)).toBe('failed')
    expect([...b2.data.entries()]).toEqual([[PREFIX + `${MAY}:attempt:att-may-1`, raw]])
  })

  it('a key another tab writes during the restore is theirs: the restore fails and never removes it', async () => {
    const { s } = family()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)))
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    const keys = Object.keys(plan.players[0].records).map((k) => `${PREFIX}${MAY}:${k}`)
    const theirs = JSON.stringify({ v: 1, rev: 1, data: attempt(MAY, 'att-may-2', { score: { correct: 40, total: 48 } }) })
    const set = b2.setItem
    b2.setItem = (k, v) => {
      set(k, v)
      if (k === keys[0]) b2.data.set(keys[1], theirs) // tab B saves the next key first
    }
    expect(applyRestore(s2, plan)).toBe('failed')
    expect([...b2.data.entries()]).toEqual([[keys[1], theirs]])
  })

  it('restoring the same file twice adds two copies and never changes the first', async () => {
    const { b, s } = family()
    const text = JSON.stringify(await exportBackup(s, 'player', [MAY], T0))
    const before = [...b.data.entries()].filter(([k]) => !k.endsWith('profiles'))
    for (let i = 0; i < 2; i++) expect(applyRestore(s, await ok(text, s.read<Profile[]>('profiles')!))).toBe('ok')
    const list = s.read<Profile[]>('profiles')!
    expect(list.map((p) => p.displayName)).toEqual(['Mây', 'Nắng', 'Mây (copy)', 'Mây (copy)'])
    expect(new Set(list.map((p) => p.profileId)).size).toBe(4)
    for (const [k, v] of before) expect(b.data.get(k)).toBe(v)
    // contentVersion and the submitted answers come back as they were
    expect(s.keys(`${list[3].profileId}:attempt:`).map((k) => s.read<{ contentVersion: string }>(k)!.contentVersion)).toEqual(['m1-v1', 'm1-v1'])
  })

  it('Speaking Coach records (p6-coach-ui-games verify): a stage with `ai` beside the grown-up rating, a speaking round and its draft come back as they were', async () => {
    const { b, s } = family()
    const ai = { verdict: 'verified', scope: 'answer', mode: 'local-ai', attemptIds: ['spk-may-1'], hintBeforeAttempt: false }
    const oral = (id: string, outcome: string, extra: object = {}) => ({ id, kind: 'oral', prompt: 'What can you do?', answer: 'I can swim.', outcome, rater: 'parent', example: false, ...extra })
    // A stage 7 record with the AI's result on one card, and an older card without it (re-viewed as before).
    s.write(`${MAY}:attempt:att-may-q7`, attempt(MAY, 'att-may-q7', { testId: 'quest-s7', mode: 'quest', cards: [oral('P1-06', 'own', { ai }), oral('P5B-02', 'help')] }))
    s.write(`${MAY}:draft:quest-s7`, { ...draft(MAY, 'drf-may-q7', 'quest-s7'), practice: { card: 1, rater: 'parent', log: { 'P1-06': { level: 'own', rater: 'parent', ai } } } })
    s.write(`${MAY}:attempt:rnd-may-1`, {
      attemptId: 'rnd-may-1', profileId: MAY, testId: 'speak-picture', title: 'Picture Detective', mode: 'speaking', contentVersion: 'p3-v1', rubricVersion: 'r1', policyVersion: 'p6-policy-2',
      source: { kind: 'game', game: 'picture' }, startedAt: T0, submittedAt: T0 + 1, answers: {}, score: { correct: 0, total: 0, wrong: 0, blank: 0 }, groups: [],
      cards: [{ id: 'P6-01', title: 'Picture Detective', outcome: 'not-assessed', ai: { verdict: 'verified', scope: 'answer', attemptIds: ['spk-may-1'] }, mode: 'local-ai', hintBeforeAttempt: false, skipped: false }],
    })
    s.write(`${MAY}:draft:speak-rnd-may-2`, {
      attemptId: 'rnd-may-2', testId: 'speak-colours', status: 'in-progress', answers: {}, profileId: MAY, roundId: 'rnd-may-2', source: { kind: 'game', game: 'colours' },
      title: 'Colours & Numbers', cards: [{ id: 'P2C-01', title: 'Colours & Numbers' }], position: 0, results: {}, contentVersion: 'p3-v1', startedAt: T0, updatedAt: T0,
    })
    const text = JSON.stringify(await exportBackup(s, 'player', [MAY], T0))
    for (const k of ['attempt:att-may-q7', 'draft:quest-s7', 'attempt:rnd-may-1', 'draft:speak-rnd-may-2']) expect(text).toContain(`"${k}"`)
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    expect(applyRestore(s2, await ok(text))).toBe('ok')
    const under = (x: ReturnType<typeof fakeBackend>) => [...x.data.entries()].filter(([k]) => k.startsWith(PREFIX + MAY + ':')).map(([k, v]) => [k, JSON.parse(v).data]).sort()
    expect(under(b2)).toEqual(under(b))
  })
})

describe('schemaVersion 2: Speaking records (p6-history-parent-hub C08, D6)', () => {
  const assessment = (verdict: string) => ({ verdict, scope: verdict === 'verified' ? 'answer' : 'none', content: 'correct', grammar: 'acceptable', reasonCodes: [], matchedConceptIds: [], feedbackKey: 'speaking.verified', pronunciation: null })
  const speak = (attemptId: string, roundId: string, verdict = 'verified') => ({
    schemaVersion: 1, attemptId, profileId: MAY, roundId, itemId: 'P2C-01', stepId: 'main', sequence: 1, completedAt: '2026-12-19T04:00:00.000Z', durationMs: 900,
    mode: 'local-ai', rubricVersion: 'p6-r1', model: { id: 'Xenova/whisper-base.en', revision: 'r', engineVersion: '4.3.2', backend: 'wasm', assessmentPolicyVersion: 'p6-policy-2' },
    hintBeforeAttempt: false, assessment: assessment(verdict), policyVersion: 'p6-policy-2',
  })
  const round = (attemptId: string, ids: string[]) => ({
    attemptId, profileId: MAY, testId: 'speak-colours', title: 'Colours & Numbers', mode: 'speaking', contentVersion: 'p3-v1', rubricVersion: 'p6-r1', policyVersion: 'p6-policy-2',
    source: { kind: 'game', game: 'colours' }, startedAt: T0, submittedAt: T0 + 1, answers: {}, score: { correct: 0, total: 0, wrong: 0, blank: 0 }, groups: [],
    cards: [{ id: 'P2C-01', title: 'Colours & Numbers', outcome: 'not-assessed', ai: { verdict: 'verified', scope: 'answer', attemptIds: ids }, mode: 'local-ai', hintBeforeAttempt: false, skipped: false }],
  })
  /** Mây after a Coach round (two tries, one saved text), an open Coach round with one try, her Coach settings, and a grown-up's level. */
  function coachFamily() {
    const { b, s } = family()
    s.write(`${MAY}:speak:spk-may-1`, speak('spk-may-1', 'rnd-may-1', 'partial'))
    s.write(`${MAY}:speak:spk-may-2`, speak('spk-may-2', 'rnd-may-1'))
    s.write(`${MAY}:speak-text:spk-may-2`, { profileId: MAY, attemptId: 'spk-may-2', text: 'it is red' })
    s.write(`${MAY}:attempt:rnd-may-1`, round('rnd-may-1', ['spk-may-1', 'spk-may-2']))
    s.write(`${MAY}:speak:spk-may-3`, speak('spk-may-3', 'rnd-may-2'))
    s.write(`${MAY}:draft:speak-rnd-may-2`, { attemptId: 'rnd-may-2', testId: 'speak-colours', status: 'in-progress', answers: {}, profileId: MAY, roundId: 'rnd-may-2', source: { kind: 'game', game: 'colours' }, title: 'Colours & Numbers', cards: [{ id: 'P2C-01', title: 'Colours & Numbers' }], position: 1, results: { 'P2C-01': { verdict: 'verified', scope: 'answer', mode: 'local-ai', attemptIds: ['spk-may-3'], hintBeforeAttempt: false, skipped: false } }, contentVersion: 'p3-v1', startedAt: T0, updatedAt: T0 })
    s.write(`${MAY}:review:rev-may-2`, { schemaVersion: 1, kind: 'speaking-parent', reviewId: 'rev-may-2', profileId: MAY, attemptId: 'rnd-may-1', itemId: 'P2C-01', level: 'help', outcome: 'help', aiVerdict: 'verified', at: T0 + 2 })
    s.write(`${MAY}:coach`, { enabled: true, modelId: 'Xenova/whisper-base.en', saveText: true, consentAt: '2026-12-19T04:00:00.000Z' })
    return { b, s }
  }

  it('exports speak: and speak-text: of the chosen player, never :coach, audio or what was heard; restores on an empty device as it was', async () => {
    const { b, s } = coachFamily()
    const f = await exportBackup(s, 'player', [MAY], T0)
    expect(f.schemaVersion).toBe(2)
    const keys = Object.keys(f.profiles[0].records)
    expect(keys).toEqual(expect.arrayContaining(['speak:spk-may-1', 'speak:spk-may-2', 'speak:spk-may-3', 'speak-text:spk-may-2', 'attempt:rnd-may-1', 'draft:speak-rnd-may-2', 'review:rev-may-2']))
    expect(keys.some((k) => k.includes('coach'))).toBe(false)
    const text = JSON.stringify(f)
    for (const bad of ['blob:', 'base64', 'data:', 'saveText', 'rawText', 'safeTranscript', NANG]) expect(text).not.toContain(bad)
    expect(JSON.stringify(f.profiles[0].records)).not.toContain('Mây') // the name is in the profile only
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    expect(applyRestore(s2, await ok(JSON.stringify(f)))).toBe('ok')
    const under = (x: ReturnType<typeof fakeBackend>) => [...x.data.entries()].filter(([k]) => k.startsWith(PREFIX + MAY + ':') && !k.endsWith(':coach')).map(([k, v]) => [k, JSON.parse(v).data]).sort()
    expect(under(b2)).toEqual(under(b))
    expect(b2.data.has(PREFIX + `${MAY}:coach`)).toBe(false)
  })

  it('a copy gets new round and try ids, the same in keys, round cards, drafts, saved text and levels; item ids stay', async () => {
    const { s } = coachFamily()
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)), s.read<Profile[]>('profiles')!)
    const r = plan.players[0].records as Record<string, Record<string, unknown>>
    expect(JSON.stringify(r)).not.toMatch(/spk-may|rnd-may|rev-may/)
    const tries = Object.entries(r).filter(([k]) => k.startsWith('speak:'))
    expect(tries).toHaveLength(3)
    for (const [k, t] of tries) {
      expect(k).toBe(`speak:${t.attemptId}`)
      expect(t.itemId).toBe('P2C-01')
      expect(r[`attempt:${t.roundId}`] ?? r[`draft:speak-${t.roundId}`]).toBeDefined()
    }
    const done = Object.values(r).find((x) => x.mode === 'speaking') as { attemptId: string; cards: { ai: { attemptIds: string[] } }[] }
    for (const id of done.cards[0].ai.attemptIds) expect(r[`speak:${id}`]).toMatchObject({ roundId: done.attemptId })
    const [textKey, saved] = Object.entries(r).find(([k]) => k.startsWith('speak-text:'))!
    expect(r[`speak:${saved.attemptId}`]).toBeDefined()
    expect(textKey).toBe(`speak-text:${saved.attemptId}`)
    expect(Object.values(r).find((x) => x.kind === 'speaking-parent')).toMatchObject({ attemptId: done.attemptId, itemId: 'P2C-01' })
    // Restored next to the original: both players' records stay apart and whole
    expect(applyRestore(s, plan)).toBe('ok')
    expect(s.keys(`${MAY}:speak:`)).toHaveLength(3)
    expect(s.keys(`${plan.players[0].profile.profileId}:speak:`)).toHaveLength(3)
  })

  it('refuses a newer schema, a try in no round of the file, text with no try, a try carrying what was heard, odd saved text; still reads v1', async () => {
    const { s } = coachFamily()
    const good = await exportBackup(s, 'player', [MAY], T0)
    const { checksum: _, ...base } = structuredClone(good)
    const edit = (fn: (f: typeof base) => void) => {
      const f = structuredClone(base)
      fn(f)
      return sign(f)
    }
    const recs = (f: typeof base) => f.profiles[0].records as Record<string, Record<string, unknown>>
    const cases: [string, string][] = [
      [await edit((f) => void ((f as { schemaVersion: number }).schemaVersion = 3)), ERRORS.newer],
      [await edit((f) => void (recs(f)['speak:spk-may-9'] = speak('spk-may-9', 'rnd-nowhere'))), ERRORS.damaged],
      [await edit((f) => void (recs(f)['speak-text:spk-may-9'] = { profileId: MAY, attemptId: 'spk-may-9', text: 'red' })), ERRORS.damaged],
      [await edit((f) => void (recs(f)['speak:spk-may-1'].safeTranscript = 'my name is Minh')), ERRORS.damaged],
      [await edit((f) => void (recs(f)['speak-text:spk-may-2'].text = '<img src=x>')), ERRORS.damaged],
      [await edit((f) => void (recs(f)['speak:spk-may-1'].profileId = NANG)), ERRORS.damaged],
    ]
    for (const [text, error] of cases) expect(await checkBackup(text, [])).toEqual({ error })
    // A version 1 file (no Speaking records) still restores
    expect(await checkBackup(await edit((f) => void ((f as { schemaVersion: number }).schemaVersion = 1)), [])).toHaveProperty('ok')
    const v1 = (await import('../e2e/fixtures/p6-baseline-backup.json')).default
    expect(v1.schemaVersion).toBe(1)
    expect(await checkBackup(JSON.stringify(v1), [])).toHaveProperty('ok')
  })
})

describe('Mock Test 3–7 parts (mt37-packs-4-7 4.2, E11)', () => {
  const content = (id: string) => [...packTests, ...oralExams].find((c) => c.testId === id) as Content
  /** Mây with a rated Mock Test 3 Speaking part, a Mock Test 3 English round and a Mock Test 4 Science part in progress, made the app's way. */
  function packFamily() {
    const { b, s } = family()
    const oral = content('mock-test-3-oral') as unknown as OralExam
    const od = createDraft(MAY, oral as unknown as Content, T0)
    const log = Object.fromEntries(oral.cards.slice(0, 3).map((c, i) => [c.id, { level: (['own', 'help', 'practice'] as const)[i], rater: 'parent' as const }]))
    const oralRec = buildRecord({ ...od, practice: { ...od.practice!, log } }, oral as unknown as Content, T0 + 1)
    const en = content('mock-test-3-english')
    const enRec = buildRecord({ ...createDraft(MAY, en, T0), answers: keyAnswers(en) }, en, T0 + 2)
    const sc = content('mock-test-4-science')
    const scDraft = { ...createDraft(MAY, sc, T0), answers: { [sc.groups[0].id]: keyAnswers(sc)[sc.groups[0].id] } }
    s.write(`${MAY}:attempt:${oralRec.attemptId}`, oralRec)
    s.write(`${MAY}:attempt:${enRec.attemptId}`, enRec)
    s.write(`${MAY}:draft:mock-test-4-science`, scDraft)
    s.write(`${MAY}:coach`, { enabled: true, modelId: 'Xenova/whisper-base.en', saveText: false, consentAt: '2026-12-19T04:00:00.000Z' })
    return { b, s, oralRec, enRec, scDraft }
  }
  const under = (x: ReturnType<typeof fakeBackend>, pid: string) =>
    [...x.data.entries()].filter(([k]) => k.startsWith(PREFIX + pid + ':') && !k.endsWith(':coach') && !k.includes('quarantine')).map(([k, v]) => [k, JSON.parse(v).data]).sort()

  it('exports the parts with their contentVersion, the Speaking part rated by a grown-up with no audio, never :coach; restores on an empty device as it was', async () => {
    const { b, s, oralRec, enRec } = packFamily()
    const f = await exportBackup(s, 'player', [MAY], T0)
    const r = f.profiles[0].records as Record<string, Record<string, unknown>>
    expect(Object.keys(r)).toEqual(expect.arrayContaining([`attempt:${oralRec.attemptId}`, `attempt:${enRec.attemptId}`, 'draft:mock-test-4-science']))
    expect(Object.keys(r).some((k) => k.includes('coach'))).toBe(false)
    expect([r[`attempt:${oralRec.attemptId}`].contentVersion, r[`attempt:${enRec.attemptId}`].contentVersion, r['draft:mock-test-4-science'].contentVersion]).toEqual(['m3-or-v1', 'm3-en-v1', 'm4-sc-v1'])
    expect((r[`attempt:${oralRec.attemptId}`].cards as { id: string; level?: string }[]).slice(0, 3).map((c) => c.id)).toEqual(oralRec.cards!.slice(0, 3).map((c) => c.id))
    for (const bad of ['blob:', 'base64', 'data:audio', '.webm', 'safeTranscript']) expect(JSON.stringify(f)).not.toContain(bad)
    const b2 = fakeBackend()
    const s2 = createStore(b2)
    expect(applyRestore(s2, await ok(JSON.stringify(f)))).toBe('ok')
    expect(under(b2, MAY)).toEqual(under(b, MAY))
  })

  it('on a device that has Mây: a copy with new round ids, the same item ids and versions; Mây untouched; a file from before the packs still restores', async () => {
    const { b, s, oralRec, enRec, scDraft } = packFamily()
    const mine = under(b, MAY)
    const plan = await ok(JSON.stringify(await exportBackup(s, 'player', [MAY], T0)), s.read<Profile[]>('profiles')!)
    expect(plan.players[0].profile.displayName).toBe('Mây (copy)')
    const r = plan.players[0].records as Record<string, Record<string, unknown>>
    for (const id of [oralRec.attemptId, enRec.attemptId, scDraft.attemptId]) expect(JSON.stringify(r)).not.toContain(id)
    const oral = Object.values(r).find((x) => x.testId === 'mock-test-3-oral')!
    const en = Object.values(r).find((x) => x.testId === 'mock-test-3-english')!
    const sc = r['draft:mock-test-4-science']
    expect(r[`attempt:${oral.attemptId}`]).toBe(oral)
    expect([oral.contentVersion, en.contentVersion, sc.contentVersion]).toEqual(['m3-or-v1', 'm3-en-v1', 'm4-sc-v1'])
    expect((oral.cards as { id: string }[]).map((c) => c.id)).toEqual(oralRec.cards!.map((c) => c.id))
    expect(Object.keys(en.answers as object)).toEqual(Object.keys(enRec.answers))
    expect(en.score).toEqual(enRec.score)
    expect(sc.answers).toEqual(scDraft.answers)
    expect(applyRestore(s, plan)).toBe('ok')
    expect(under(b, MAY)).toEqual(mine)
    // A family file made before Mock Test 3–7 (p6 baseline, schemaVersion 1) restores next to them.
    const old = (await import('../e2e/fixtures/p6-baseline-backup.json')).default
    expect(applyRestore(s, await ok(JSON.stringify(old), s.read<Profile[]>('profiles')!))).toBe('ok')
    expect(under(b, MAY)).toEqual(mine)
    expect(s.read<Profile[]>('profiles')!.map((p) => p.displayName)).toEqual(['Mây', 'Nắng', 'Mây (copy)', 'Player A', 'Player B'])
  })
})
