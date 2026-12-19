// Test helper only: never imported by the app.
/** Fake localStorage. `fail` makes every setItem throw (blocked or full). */
export function fakeBackend(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed))
  const b = {
    data,
    fail: false,
    listFails: false,
    getItem: (k: string) => data.get(k) ?? null,
    key(i: number) {
      if (b.listFails) throw new DOMException('blocked', 'SecurityError')
      return [...data.keys()][i] ?? null
    },
    get length() {
      return data.size
    },
    setItem(k: string, v: string) {
      if (b.fail) throw new DOMException('quota', 'QuotaExceededError')
      data.set(k, v)
    },
    removeItem: (k: string) => void data.delete(k),
  }
  return b
}
