// Device storage for hk1:v1:* keys. Never deletes data (only `discard`, for the keys a failed restore just wrote, `probeStorage`, for its own test key,
// and `clearSpeakText`, for one player's saved speaking text);
// never overwrites a newer revision written by another tab; keeps working in memory when the browser refuses to save.
import { logEvent } from './log.ts'

export const PREFIX = 'hk1:v1:'

/** Browser-wide preferences, last write wins: another tab changing them never makes this page out of date (p5-today-parent-hub). */
const LOOSE = new Set(['settings'])
/** Device keys this page never reads through the store: the technical log and Device check's test value (p5-device-offline D7). */
const OUTSIDE = new Set(['log', 'device-check'])

export type Backend = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>
export type WriteResult = 'ok' | 'stale' | 'failed'
export interface StoreStatus {
  /** A write failed: work lives only in this page. */
  ephemeral: boolean
  /** Another tab changed data this page uses: reload before editing. */
  stale: boolean
  /** Keys whose saved data could not be read and was moved aside. */
  quarantined: string[]
}

interface Envelope<T> {
  v: 1
  rev: number
  data: T
}

export function browserBackend(): Backend | null {
  try {
    return window.localStorage
  } catch {
    return null // blocked by browser settings
  }
}

export function createStore(backend: Backend | null, now: () => number = Date.now) {
  const memory = new Map<string, Envelope<unknown>>()
  /** Revision on the device as of this page's last successful read or write. */
  const persisted = new Map<string, number>()
  /** Keys that must never be written to the device (moving them aside failed). */
  const locked = new Set<string>()
  const status: StoreStatus = { ephemeral: !backend, stale: false, quarantined: [] }
  let failLogged = false
  const listeners = new Set<() => void>()
  const changed = () => listeners.forEach((l) => l())

  function load(key: string): { env: Envelope<unknown> | null; raw: string | null } | 'error' {
    if (!backend) return 'error'
    let raw: string | null
    try {
      raw = backend.getItem(PREFIX + key)
    } catch {
      return 'error'
    }
    if (raw === null) return { env: null, raw }
    try {
      const env = JSON.parse(raw) as Envelope<unknown>
      if (env?.v === 1 && Number.isInteger(env.rev) && 'data' in env) return { env, raw }
    } catch {
      /* fall through */
    }
    return { env: null, raw } // unreadable or unsupported version
  }

  /** Key → the unreadable text already moved aside, so reading it again (every render) never copies it again. */
  const kept = new Map<string, string>()
  function quarantine(key: string, raw: string) {
    if (kept.get(key) === raw) return
    kept.set(key, raw)
    try {
      backend!.setItem(`${PREFIX}quarantine:${key}:${now()}`, raw)
    } catch {
      locked.add(key) // could not keep a copy, so never write over the original
    }
    status.quarantined.push(key)
    logEvent('damaged-data', key.split(':')[1] ?? key) // the record type only: never the profileId
    changed()
  }

  function read<T>(key: string): T | null {
    const held = memory.get(key)
    if (held) return held.data as T
    const got = load(key)
    if (got === 'error') {
      if (!status.ephemeral) {
        status.ephemeral = true
        changed()
      }
      return null
    }
    if (!got.env) {
      if (got.raw !== null) quarantine(key, got.raw)
      persisted.set(key, 0)
      return null
    }
    memory.set(key, got.env)
    persisted.set(key, got.env.rev)
    return got.env.data as T
  }

  function write(key: string, data: unknown): WriteResult {
    const loose = LOOSE.has(key)
    if (status.stale && !loose) return 'stale'
    if (!memory.has(key) && !persisted.has(key)) read(key)
    const got = locked.has(key) ? 'error' : load(key)
    if (got !== 'error' && loose) {
      memory.delete(key) // last write wins: build on what is on the device now
      persisted.set(key, got.env?.rev ?? 0)
    }
    if (got !== 'error') {
      const onDevice = got.env?.rev ?? 0
      if (onDevice !== (persisted.get(key) ?? 0)) {
        status.stale = true
        changed()
        return 'stale'
      }
    }
    const env: Envelope<unknown> = { v: 1, rev: (memory.get(key)?.rev ?? persisted.get(key) ?? 0) + 1, data }
    memory.set(key, env)
    if (got !== 'error') {
      try {
        backend!.setItem(PREFIX + key, JSON.stringify(env))
        persisted.set(key, env.rev)
        return 'ok'
      } catch {
        /* quota or blocked */
      }
    }
    if (!failLogged) {
      failLogged = true
      logEvent('storage-failed')
    }
    if (!status.ephemeral) {
      status.ephemeral = true
      changed()
    }
    return 'failed'
  }

  /** Call with the key of every window 'storage' event. */
  function externalChange(fullKey: string | null) {
    if (fullKey === null) return // another tab cleared storage: nothing of ours is overwritten
    if (!fullKey.startsWith(PREFIX)) return
    const key = fullKey.slice(PREFIX.length)
    if (OUTSIDE.has(key)) return
    if (LOOSE.has(key)) {
      // Forget this page's copy; the next read takes the other tab's value.
      memory.delete(key)
      persisted.delete(key)
      return changed()
    }
    if (persisted.has(key) && !status.stale) {
      status.stale = true
      changed()
    }
  }

  /** Keys (without the prefix) that start with `prefix`, on the device or held in this page. */
  function keys(prefix: string): string[] {
    const found = new Set([...memory.keys()].filter((k) => k.startsWith(prefix)))
    try {
      for (let i = 0; backend && i < backend.length; i++) {
        const k = backend.key(i)
        if (k?.startsWith(PREFIX + prefix)) found.add(k.slice(PREFIX.length))
      }
    } catch {
      /* listing blocked: what this page holds is all we know */
    }
    return [...found]
  }

  /**
   * Removes keys from the device and this page. Only for the keys one restore wrote before it failed (p5-backup-restore D5)
   * and for `clearSpeakText`: never call it with anything else, so history is never deleted.
   */
  function discard(written: string[]) {
    for (const key of written) {
      memory.delete(key)
      persisted.delete(key)
      try {
        backend?.removeItem(PREFIX + key)
      } catch {
        /* blocked: the key was never saved, or nobody reads it (its player is not in the list) */
      }
    }
  }

  /**
   * Phase 6 "Clear saved speaking text" (p6-history-parent-hub D7): removes this player's `speak-text:` keys, and nothing
   * else — the only removeItem besides `discard` and `probeStorage`. Returns how many there were.
   */
  function clearSpeakText(profileId: string): number {
    if (!/^[A-Za-z0-9_-]+$/.test(profileId)) return 0
    const found = keys(`${profileId}:speak-text:`)
    discard(found)
    return found.length
  }

  return {
    read,
    write,
    keys,
    discard,
    clearSpeakText,
    externalChange,
    status: () => status,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
  }
}

export type Store = ReturnType<typeof createStore>

/**
 * Device check (p5-device-offline D6): writes, reads back and removes its own test value at hk1:v1:device-check.
 * That key is the only one it removes; it touches no other key. True when the value read back was the one written.
 */
export function probeStorage(backend: Backend | null = browserBackend()): boolean {
  if (!backend) return false
  const key = PREFIX + 'device-check'
  const value = String(Math.random())
  try {
    backend.setItem(key, value)
    return backend.getItem(key) === value
  } catch {
    return false
  } finally {
    try {
      backend.removeItem(key)
    } catch {
      /* blocked: it was never written */
    }
  }
}
