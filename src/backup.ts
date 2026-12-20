// Backup and restore (p5-backup-restore): export players and their records to a JSON file, check a file, plan a restore
// that never overwrites, and apply it all or nothing. Only `applyRestore` and `exportBackup` touch the store.
// schemaVersion 2 (p6-history-parent-hub D6) adds the Speaking Coach's tries (`speak:`) and saved text (`speak-text:`);
// never its settings (`:coach`), audio or what was heard. Version 1 files still restore.
import { AVATARS, NAME_MAX, cleanName, newId, normalizeName, type AvatarId, type Profile } from './profiles.ts'
import type { Store } from './storage.ts'

export const FORMAT = 'little-explorer-backup' as const
export const MAX_BYTES = 5 * 1024 * 1024
export const MAX_PLAYERS = 20
const COPY = ' (copy)'

export type Scope = 'player' | 'family'
/** Records keyed by what follows `{profileId}:` (`draft:mock-test-1`, `attempt:…`, `review:…`, `speak:…`, `speak-text:…`); values are the saved `data`. */
export interface BackupPlayer {
  profile: Profile
  records: Record<string, unknown>
}
export interface BackupFile {
  format: typeof FORMAT
  schemaVersion: 1 | 2
  appVersion: string
  exportedAt: string
  scope: Scope
  profiles: BackupPlayer[]
  checksum: string
}
export interface Plan {
  scope: Scope
  exportedAt: string
  appVersion: string
  /** `copyOf`: the id already on this device; `profile` then has a new id and a "(copy)" name, every record carries it, and its round, review and try ids are new too. */
  players: (BackupPlayer & { copyOf?: string })[]
}

/** Fixed messages only: nothing from the file is ever put into one. */
export const ERRORS = {
  big: 'This file is too big. Export one player at a time.',
  notBackup: 'This file is not a Little Explorer backup.',
  newer: 'This backup is from a newer version of the app.',
  damaged: 'This file has been changed or damaged.',
  twice: 'This backup has the same player twice.',
  empty: 'This backup has no players.',
  tooMany: `There can be up to ${MAX_PLAYERS} players.`,
} as const

/** JSON with object keys in order (arrays keep theirs), so the same data always gives the same text. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : canonical(x))).join(',')}]`
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o)
      .filter((k) => o[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
      .join(',')}}`
  }
  return JSON.stringify(v) ?? 'null'
}

/** SHA-256 (hex) of the canonical file without its checksum. Finds a damaged or edited file; it is not a security signature. */
export async function checksum(file: Omit<BackupFile, 'checksum'> | Record<string, unknown>): Promise<string> {
  const { checksum: _, ...rest } = file as Record<string, unknown>
  const bytes = new TextEncoder().encode(canonical(rest))
  // Web Crypto is missing on plain http other than localhost (`vite --host` opened on an iPad): use the plain version there.
  const hash = globalThis.crypto?.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)) : sha256(bytes)
  return Array.from(hash, (b) => b.toString(16).padStart(2, '0')).join('')
}

// prettier-ignore
const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]
const ror = (x: number, n: number) => (x >>> n) | (x << (32 - n))

/** SHA-256 (FIPS 180-4) in plain JS, for pages without `crypto.subtle`. Same result, slower (a 5 MB file takes well under a second). */
export function sha256(data: Uint8Array): Uint8Array {
  const n = (((data.length + 8) >> 6) + 1) << 6
  const m = new Uint8Array(n)
  m.set(data)
  m[data.length] = 0x80
  const v = new DataView(m.buffer)
  v.setUint32(n - 8, Math.floor(data.length / 2 ** 29))
  v.setUint32(n - 4, data.length * 8)
  const h = Uint32Array.of(0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19)
  const w = new Uint32Array(64)
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) {
      const x = w[i - 15], y = w[i - 2]
      w[i] = w[i - 16] + (ror(x, 7) ^ ror(x, 18) ^ (x >>> 3)) + w[i - 7] + (ror(y, 17) ^ ror(y, 19) ^ (y >>> 10))
    }
    let [a, b, c, d, e, f, g, k] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      ;[k, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0]
    }
    ;[a, b, c, d, e, f, g, k].forEach((x, i) => (h[i] += x))
  }
  const out = new DataView(new ArrayBuffer(32))
  h.forEach((x, i) => out.setUint32(i * 4, x))
  return new Uint8Array(out.buffer)
}

const KIND = /^(draft|attempt|review|speak|speak-text):[A-Za-z0-9_-]{1,80}$/
/** Picture data or a web address: records hold paths and words only, and nothing may make the app load from off the device. */
const OFF_DEVICE = /^\s*((data|https?|ftp|file|blob|javascript|vbscript):|\/\/|\\\\)|;base64,/i
const offDevice = (v: unknown): boolean => (typeof v === 'string' ? OFF_DEVICE.test(v) : !!v && typeof v === 'object' && Object.values(v).some(offDevice))
const ID = /^[A-Za-z0-9_-]{6,64}$/

/** The players' drafts, submitted records, reviews and Speaking tries: never settings (`:coach`), quarantined copies or anything rebuilt (rewards, progress). */
export async function exportBackup(store: Store, scope: Scope, profileIds: string[], now = Date.now()): Promise<BackupFile> {
  const all = store.read<Profile[]>('profiles') ?? []
  const profiles = all
    .filter((p) => profileIds.includes(p.profileId))
    .map((p) => {
      const records: Record<string, unknown> = {}
      for (const k of store.keys(`${p.profileId}:`).sort()) {
        const tail = k.slice(p.profileId.length + 1)
        if (!KIND.test(tail)) continue
        const data = store.read(k)
        if (data !== null) records[tail] = data
      }
      return { profile: p, records }
    })
  const file = { format: FORMAT, schemaVersion: 2 as const, appVersion: __APP_VERSION__, exportedAt: new Date(now).toISOString(), scope, profiles }
  return { ...file, checksum: await checksum(file) }
}

/** `little-explorer-family-2026-12-19.json`, by this device's date. Never the child's name. */
export function backupName(scope: Scope, now = Date.now()): string {
  const d = new Date(now)
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return `little-explorer-${scope}-${day}.json`
}

/** "Mây (copy)", shortened so the whole name fits NAME_MAX. */
export function copyName(name: string): string {
  let s = cleanName(name)
  while ((s + COPY).length > NAME_MAX) s = [...s].slice(0, -1).join('').trimEnd()
  return s + COPY
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Does one record have the shape the app reads? Its tail is the part of the key after `draft:` / `attempt:` / `review:` / `speak:` / `speak-text:`. */
function recordOk(kind: string, tail: string, r: Record<string, unknown>): boolean {
  // A try: never with what was heard (its safeTranscript stays empty); saved text is short, apart, and only words.
  if (kind === 'speak')
    return r.attemptId === tail && r.schemaVersion === 1 && isStr(r.roundId) && isStr(r.itemId) && isStr(r.completedAt) && isObj(r.assessment) && isStr(r.assessment.verdict) && !r.safeTranscript
  if (kind === 'speak-text') return r.attemptId === tail && isStr(r.text) && /^[a-z0-9' ]{1,80}$/.test(r.text)
  if (kind === 'attempt')
    return r.attemptId === tail && isStr(r.testId) && isStr(r.contentVersion) && isNum(r.submittedAt) && isObj(r.score) && isNum(r.score.correct) && isNum(r.score.total) && isObj(r.answers) && Array.isArray(r.groups)
  if (kind === 'review') return r.reviewId === tail && isStr(r.itemId) && isNum(r.at)
  // A round in progress, or a Garden Quest snapshot (draft:garden-quest, draft:garden-quest-{questId}).
  return (isStr(r.attemptId) && isStr(r.testId) && isStr(r.status) && isObj(r.answers)) || (isStr(r.questId) && isObj(r.snapshot))
}

/**
 * Checks a backup file, in order, stopping at the first problem (design D3), and plans the restore.
 * `hasData`: is anything saved under this player id on this device (a player missing from an unreadable list)? Then it is a copy too.
 */
export async function checkBackup(text: string, existing: Profile[], hasData: (profileId: string) => boolean = () => false): Promise<{ ok: Plan } | { error: string }> {
  try {
    return await check(text, existing, hasData)
  } catch {
    return { error: ERRORS.notBackup } // e.g. nesting too deep to read: never a silent failure
  }
}

async function check(text: string, existing: Profile[], hasData: (profileId: string) => boolean): Promise<{ ok: Plan } | { error: string }> {
  if (text.length > MAX_BYTES) return { error: ERRORS.big }
  let f: unknown
  try {
    f = JSON.parse(text)
  } catch {
    return { error: ERRORS.notBackup }
  }
  if (!isObj(f) || f.format !== FORMAT) return { error: ERRORS.notBackup }
  if (isNum(f.schemaVersion) && f.schemaVersion > 2) return { error: ERRORS.newer }
  if ((f.schemaVersion !== 1 && f.schemaVersion !== 2) || (f.scope !== 'player' && f.scope !== 'family') || !Array.isArray(f.profiles)) return { error: ERRORS.notBackup }
  if (f.scope === 'player' && f.profiles.length !== 1) return { error: ERRORS.damaged }
  if (!isStr(f.checksum) || (await checksum(f)) !== f.checksum) return { error: ERRORS.damaged }
  if (!isStr(f.exportedAt) || !isStr(f.appVersion)) return { error: ERRORS.damaged }
  if (!f.profiles.length) return { error: ERRORS.empty }

  const players: BackupPlayer[] = []
  for (const entry of f.profiles as unknown[]) {
    if (!isObj(entry) || !isObj(entry.profile) || !isObj(entry.records)) return { error: ERRORS.damaged }
    const p = entry.profile
    const name = isStr(p.displayName) ? cleanName(p.displayName) : ''
    if (!isStr(p.profileId) || !ID.test(p.profileId) || !name || name.length > NAME_MAX || !AVATARS.includes(p.avatarId as AvatarId) || !isNum(p.createdAt))
      return { error: ERRORS.damaged }
    if (players.some((x) => x.profile.profileId === p.profileId)) return { error: ERRORS.twice }
    for (const [key, r] of Object.entries(entry.records)) {
      if (!KIND.test(key) || !isObj(r) || r.profileId !== p.profileId || !recordOk(key.split(':')[0], key.slice(key.indexOf(':') + 1), r) || offDevice(r))
        return { error: ERRORS.damaged }
    }
    // A try belongs to a round of this player in the file, saved text to a try: a wrong link is damage.
    const recs = entry.records as Record<string, Record<string, unknown>>
    const rounds = new Set(Object.entries(recs).filter(([k]) => k.startsWith('attempt:') || k.startsWith('draft:')).map(([, r]) => r.attemptId))
    for (const [key, r] of Object.entries(recs))
      if ((key.startsWith('speak:') && !rounds.has(r.roundId)) || (key.startsWith('speak-text:') && !recs[`speak:${r.attemptId}`])) return { error: ERRORS.damaged }
    // Only the fields a profile has: a name, a buddy, an id and when it was made.
    const profile: Profile = { profileId: p.profileId, displayName: name, normalizedName: normalizeName(name), avatarId: p.avatarId as AvatarId, createdAt: p.createdAt, version: 1 }
    players.push({ profile, records: entry.records })
  }

  // A link into another player's rounds in this file is damage. A copy keeps its round ids (D4), so one id can be in two players.
  const ids = new Map(players.map(({ profile, records }) => [profile.profileId, new Set(Object.values(records).map((r) => (r as Record<string, unknown>).attemptId))]))
  for (const { profile, records } of players)
    for (const r of Object.values(records) as Record<string, unknown>[])
      for (const link of [r.parentAttemptId, r.sourceAttemptId]) {
        if (isStr(link) && !ids.get(profile.profileId)!.has(link) && [...ids.values()].some((set) => set.has(link))) return { error: ERRORS.damaged }
      }

  if (existing.length + players.length > MAX_PLAYERS) return { error: ERRORS.tooMany }
  return {
    ok: {
      scope: f.scope,
      exportedAt: f.exportedAt,
      appVersion: f.appVersion,
      players: players.map(({ profile, records }) => {
        if (!existing.some((x) => x.profileId === profile.profileId) && !hasData(profile.profileId)) return { profile, records }
        // A copy (p6-history-parent-hub D6, PHASE-6 §7.2.7): a new player id, and new round, review and try ids, the same
        // everywhere (keys, links, reward ids); item and quest ids stay.
        const id = newId()
        const displayName = copyName(profile.displayName)
        const moved = Object.fromEntries(Object.entries(remap(records)).map(([k, r]) => [k, { ...(r as object), profileId: id }]))
        return { profile: { ...profile, profileId: id, displayName, normalizedName: normalizeName(displayName) }, records: moved, copyOf: profile.profileId }
      }),
    },
  }
}

/** New round, review and try ids for a copy: one new id per old id, replaced in keys and in every string that is that id or a `:` part of one. */
function remap(records: Record<string, unknown>): Record<string, unknown> {
  const ids = new Map<string, string>()
  const add = (v: unknown) => isStr(v) && !ids.has(v) && ids.set(v, newId())
  for (const [k, r] of Object.entries(records) as [string, Record<string, unknown>][]) {
    if (!k.startsWith('draft:')) add(k.slice(k.indexOf(':') + 1))
    add(r.attemptId)
    if (k.startsWith('speak:')) add(r.roundId)
  }
  const part = (x: string) => ids.get(x) ?? (x.startsWith('speak-') && ids.get(x.slice(6)) ? `speak-${ids.get(x.slice(6))}` : x)
  const str = (s: string) => s.split(':').map(part).join(':')
  const walk = (v: unknown): unknown => (isStr(v) ? str(v) : Array.isArray(v) ? v.map(walk) : isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v)
  return Object.fromEntries(Object.entries(records).map(([k, r]) => [str(k), walk(r)]))
}

/**
 * Writes every record first and the player list last (design D5). Any key already on the device, a refused write or another tab's
 * change: the keys written so far are discarded and nothing else changes.
 */
export function applyRestore(store: Store, plan: Plan): 'ok' | 'failed' {
  if (store.status().ephemeral || store.status().stale) return 'failed'
  const before = store.read<Profile[]>('profiles') ?? []
  const writes = plan.players.flatMap((p) => Object.entries(p.records).map(([k, data]) => [`${p.profile.profileId}:${k}`, data] as const))
  // Never over anything: not a player in the list, not any key under the player id, even an unreadable one no player reads
  // (reading it would set it aside and report nothing there, and a later discard would then delete it).
  if (plan.players.some((p) => before.some((x) => x.profileId === p.profile.profileId) || store.keys(`${p.profile.profileId}:`).length)) return 'failed'
  // Reading each key marks it "not on the device" here, so another tab writing it meanwhile makes our write 'stale', never an overwrite.
  if (writes.some(([key]) => store.read(key) !== null)) return 'failed'
  const written: string[] = []
  for (const [key, data] of writes) {
    const res = store.write(key, data)
    if (res !== 'stale') written.push(key) // 'stale': another tab wrote this key since; it is theirs, never discard it
    if (res !== 'ok') return (store.discard(written), 'failed')
  }
  // ponytail: closing the page before this line leaves records no player reads; add a start-up sweep if they ever take real space.
  const res = store.write('profiles', [...before, ...plan.players.map((p) => p.profile)])
  if (res === 'ok') return 'ok'
  if (res === 'failed') store.write('profiles', before) // the refused list stays in this page otherwise; never discard 'profiles'
  store.discard(written)
  return 'failed'
}
