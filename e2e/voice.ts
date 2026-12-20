// The voice fixture for the real-model specs (asr.spec, offline.spec): made here with macOS `say`, into a temp folder.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import lock from '../speaking-models.lock.json' with { type: 'json' }
import { decodeWav } from '../src/speaking/audio/wav.ts'

export const tiny = lock.models.find((m) => m.id === 'Xenova/whisper-tiny.en')!
export const havePack = existsSync(`public/models/${tiny.id}/${tiny.revision}/onnx/encoder_model_quantized.onnx`) && existsSync(`public/models/ort/${lock.runtime.version}`)
export const hasSay = (() => {
  try {
    execFileSync('which', ['say', 'afconvert'])
    return true
  } catch {
    return false
  }
})()

/** "It's red." by the en-GB voice Daniel: PCM 16 kHz mono, half a second of quiet first (a tap comes before the voice). */
export function itsRedPcm(): Float32Array {
  const dir = mkdtempSync(join(tmpdir(), 'little-explorer-asr-'))
  try {
    execFileSync('say', ['-v', 'Daniel', '-o', join(dir, 's.aiff'), '--', 'It’s red.'], { timeout: 30_000 })
    execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@16000', '-c', '1', join(dir, 's.aiff'), join(dir, 's.wav')])
    const { channels } = decodeWav(readFileSync(join(dir, 's.wav')).buffer as ArrayBuffer)
    const pcm = new Float32Array(8000 + channels[0].length)
    pcm.set(channels[0], 8000)
    return pcm
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
