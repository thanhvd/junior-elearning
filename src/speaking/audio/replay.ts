// "Hear myself" (p6-audio-recorder D5, inventory P35): the latest recording only, as one object URL in memory. A new
// recording, leaving the card, Next, Cancel or a player change calls clear(): playback stops and the URL is revoked.
// The recording is never written anywhere.
import { micIsOn, onStopAll, stopAudio } from '../../audio.ts'

let url: string | null = null
let el: HTMLAudioElement | null = null

export const hasReplay = () => url !== null

/** Keeps this recording for Hear myself; the one before is let go. */
export function setLatest(blob: Blob) {
  clear()
  url = URL.createObjectURL(blob)
}

/** Call from a tap handler (iOS). Its own element, so the test's MP3 player keeps its place; other sound stops first. */
export function playLatest() {
  if (!url || micIsOn()) return
  stopAudio()
  el ??= new Audio()
  if (el.src !== url) el.src = url
  el.currentTime = 0
  void el.play().catch(() => {})
}

export const stopReplay = () => void el?.pause()

export function clear() {
  stopReplay()
  if (el) {
    el.removeAttribute('src')
    el.load()
  }
  if (url) URL.revokeObjectURL(url)
  url = null
}

onStopAll(stopReplay)
