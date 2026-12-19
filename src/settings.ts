// Display settings for this browser (p5-today-parent-hub D6), saved at hk1:v1:settings. Never part of a player's data.
import type { Store } from './storage.ts'

export interface Settings {
  text: 'normal' | 'large' | 'xlarge'
  motion: 'device' | 'reduce'
  effects: boolean
  /** Technical log on this device (p5-device-offline D7). */
  log: boolean
}
const TEXT: Settings['text'][] = ['normal', 'large', 'xlarge']
const MOTION: Settings['motion'][] = ['device', 'reduce']

/** The saved settings; a missing or odd value falls back to its default, one field at a time. */
export function readSettings(store: Store): Settings {
  const s = (store.read<Partial<Settings>>('settings') ?? {}) as Partial<Settings>
  return {
    text: TEXT.includes(s.text!) ? s.text! : 'normal',
    motion: MOTION.includes(s.motion!) ? s.motion! : 'device',
    effects: typeof s.effects === 'boolean' ? s.effects : true,
    log: typeof s.log === 'boolean' ? s.log : true,
  }
}

/** Saves and applies at once. When the browser refuses to save, the store keeps it for this page and shows its notice. */
export function saveSettings(store: Store, s: Settings): Settings {
  store.write('settings', s)
  applySettings(s)
  return s
}

export function applySettings(s: Settings, root: HTMLElement | undefined = globalThis.document?.documentElement) {
  if (!root) return
  root.dataset.text = s.text
  root.dataset.motion = s.motion
}
