// Live microphone level and a count-up clock for the Listening screen (p6-audio-recorder 3.2, inventory P22: the wave
// bars scale with it). Display only: never a score, never a reward by loudness (PHASE-6 §3.2).

export interface Meter {
  /** 0 (−60 dBFS or less) … 1 (0 dBFS), from the latest analyser frame. Call once per animation frame. */
  level(): number
  /** Milliseconds since the meter started; stops counting at close(). */
  elapsedMs(): number
  close(): void
}

export function meter(stream: MediaStream, ctx: AudioContext | undefined, now = () => performance.now()): Meter {
  const start = now()
  let end: number | null = null
  let analyser: AnalyserNode | undefined, source: MediaStreamAudioSourceNode | undefined, buf: Float32Array<ArrayBuffer> | undefined
  try {
    source = ctx!.createMediaStreamSource(stream)
    analyser = ctx!.createAnalyser()
    analyser.fftSize = 1024
    source.connect(analyser)
    buf = new Float32Array(analyser.fftSize)
    void ctx!.resume().catch(() => {})
  } catch {
    analyser = undefined // no Web Audio: the wave stays still, recording goes on
  }
  return {
    level() {
      if (!analyser || !buf || end !== null) return 0
      analyser.getFloatTimeDomainData(buf)
      let sumSq = 0
      for (const x of buf) sumSq += x * x
      const db = 10 * Math.log10(sumSq / buf.length)
      return Math.max(0, Math.min(1, (db + 60) / 60)) || 0
    },
    elapsedMs: () => Math.round((end ?? now()) - start),
    close() {
      if (end !== null) return
      end = now()
      source?.disconnect()
      analyser?.disconnect()
      void ctx?.close().catch(() => {})
    },
  }
}
