// Synthetic WAV for tests (p6-audio-recorder D6): tones, silence, NaN and clipped samples made in code, so no audio file
// is committed and no test depends on files only one machine has. Never imported by the app.

/** A WAV file: 16-bit PCM, or 32-bit float (the only way to carry NaN). Channels are interleaved. */
export function encodeWav(channels: Float32Array[], rate: number, float = false): Uint8Array<ArrayBuffer> {
  const n = channels[0].length, ch = channels.length, bytes = float ? 4 : 2
  const v = new DataView(new ArrayBuffer(44 + n * ch * bytes))
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); v.setUint32(4, 36 + n * ch * bytes, true); text(8, 'WAVEfmt ')
  v.setUint32(16, 16, true); v.setUint16(20, float ? 3 : 1, true); v.setUint16(22, ch, true); v.setUint32(24, rate, true)
  v.setUint32(28, rate * ch * bytes, true); v.setUint16(32, ch * bytes, true); v.setUint16(34, bytes * 8, true)
  text(36, 'data'); v.setUint32(40, n * ch * bytes, true)
  for (let i = 0; i < n; i++)
    for (let c = 0; c < ch; c++) {
      const x = channels[c][i], at = 44 + (i * ch + c) * bytes
      if (float) v.setFloat32(at, x, true)
      else v.setInt16(at, Math.round(Math.max(-1, Math.min(1, x)) * 32767), true)
    }
  return new Uint8Array(v.buffer)
}

/** Reads a PCM16 or float32 WAV, any chunk order (ffmpeg adds a LIST chunk): the test stand-in for decodeAudioData. */
export function decodeWav(buf: ArrayBuffer): { rate: number; channels: Float32Array[] } {
  const v = new DataView(buf)
  if (buf.byteLength < 44 || v.getUint32(0) !== 0x52494646) throw new Error('not a WAV file')
  let fmt = 0, data = 0, size = 0
  for (let at = 12; at + 8 <= buf.byteLength; at += 8 + v.getUint32(at + 4, true) + (v.getUint32(at + 4, true) & 1)) {
    const id = v.getUint32(at)
    if (id === 0x666d7420) fmt = at + 8 // 'fmt '
    if (id === 0x64617461) [data, size] = [at + 8, Math.min(v.getUint32(at + 4, true), buf.byteLength - at - 8)] // 'data'
  }
  if (!fmt || !data) throw new Error('not a WAV file')
  const float = v.getUint16(fmt, true) === 3, ch = v.getUint16(fmt + 2, true), rate = v.getUint32(fmt + 4, true), bytes = float ? 4 : 2
  const n = Math.floor(size / (ch * bytes))
  const channels = Array.from({ length: ch }, () => new Float32Array(n))
  for (let i = 0; i < n; i++)
    for (let c = 0; c < ch; c++) {
      const at = data + (i * ch + c) * bytes
      channels[c][i] = float ? v.getFloat32(at, true) : v.getInt16(at, true) / 32767
    }
  return { rate, channels }
}

/**
 * `seconds` of a sine at `amp` (0–1), after `lead` seconds of silence. `syllables` > 0 shapes it into that many bursts per
 * second (a voice-like on/off, so a noise suppressor does not take it for a steady hum).
 */
export function tone(rate: number, seconds: number, { freq = 440, amp = 0.5, lead = 0, syllables = 0 } = {}): Float32Array {
  const out = new Float32Array(Math.round((lead + seconds) * rate))
  for (let i = Math.round(lead * rate); i < out.length; i++) {
    const t = i / rate - lead
    const env = syllables ? Math.max(0, Math.sin(Math.PI * syllables * t)) : 1
    out[i] = amp * env * Math.sin(2 * Math.PI * freq * t)
  }
  return out
}
