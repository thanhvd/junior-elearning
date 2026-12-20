// Technical log on this device (p5-device-offline D7): at most 50 events at hk1:v1:log, newest last.
// Only time, app version, screen, an error code and a safe id (a file path or a record type): never a name, a profileId,
// an answer or typed text. Nothing is ever sent anywhere. Writes go straight to localStorage (not through the store),
// so a log write never makes another tab "out of date" and a failed one never breaks what the child is doing.

export const LOG_KEY = 'hk1:v1:log'
export const LOG_MAX = 50

export type LogCode = 'render-error' | 'script-error' | 'promise-error' | 'audio-error' | 'image-error' | 'damaged-data' | 'storage-failed' | 'offline-save'
  /** Speaking Coach (p6-local-inference): safe = a model file path, or an error code · duration · device class. Never a transcript. */
  | 'model-download' | 'asr-error'
export interface LogEvent {
  at: number
  v: string
  screen: string
  code: LogCode
  safe?: string
}

let screen = 'start'
/** App calls this when the screen changes, so each event says where it happened. */
export const setLogScreen = (name: string) => void (screen = name)

const local = (): Storage | null => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null // blocked by browser settings
  }
}

/** Off only when a grown-up turned "Technical log" off in Settings. */
function enabled(ls: Storage) {
  try {
    return JSON.parse(ls.getItem('hk1:v1:settings') ?? 'null')?.data?.log !== false
  } catch {
    return true
  }
}

export function readLog(): LogEvent[] {
  try {
    const list = JSON.parse(local()?.getItem(LOG_KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((e) => e && typeof e.code === 'string') : []
  } catch {
    return []
  }
}

/** Never throws. A file path keeps its path only: no query string, no other origin. */
export function logEvent(code: LogCode, safe?: string) {
  try {
    const ls = local()
    if (!ls || !enabled(ls)) return
    const e: LogEvent = { at: Date.now(), v: __APP_VERSION__, screen, code }
    if (safe) e.safe = safePath(safe)
    ls.setItem(LOG_KEY, JSON.stringify([...readLog(), e].slice(-LOG_MAX)))
  } catch {
    /* full or blocked: the log is only a help, never worth an error */
  }
}

/** "Clear log": writes an empty list. Never removes a key (storage.ts `discard` stays the only delete). */
export function clearLog() {
  try {
    local()?.setItem(LOG_KEY, '[]')
  } catch {
    /* blocked */
  }
}

const safePath = (s: string) => {
  if (!/^\/|:\/\//.test(s)) return s.slice(0, 80) // a record type or an error name
  try {
    const u = new URL(s, 'http://x')
    return u.origin === 'http://x' || u.origin === globalThis.location?.origin ? u.pathname : u.origin
  } catch {
    return s.slice(0, 80)
  }
}

const TIME = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })
export const logLine = (e: LogEvent) => [TIME.format(e.at), e.screen, e.code, e.safe].filter(Boolean).join(' · ')
/** For "Copy log": newest first, one line each, with the version. */
export const logText = (list: LogEvent[]) => [...list].reverse().map((e) => `${logLine(e)} · v${e.v}`).join('\n')
