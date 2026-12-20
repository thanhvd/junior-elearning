// Recorder bench (p6-audio-recorder 4.1). Dev server only (`vite build` takes index.html alone): the audio layer before
// the Coach UI exists, for e2e/mic.spec.ts and the manual Chrome / iPad check. Shows the recorder's MIME type, the
// microphone's sample rate, the 16 kHz PCM length, quality flags and the live level. The PCM goes nowhere.
import { cancelAll, CaptureError, startCapture, type Capture } from '../src/speaking/audio/capture.ts'
import { prepareAudio } from '../src/speaking/audio/prepare.ts'
import { quality } from '../src/speaking/audio/quality.ts'
import { clear, playLatest, setLatest } from '../src/speaking/audio/replay.ts'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const status = (s: string) => ($('status').textContent = s)
const maxMs = Number(new URLSearchParams(location.search).get('max') ?? 12000)
let epoch = 0
let handle: Capture | null = null

function show(r: object) {
  $('out').textContent = JSON.stringify(r, null, 1)
  Object.assign(window, { __result: r })
}

function draw() {
  if (!handle) return
  $<HTMLMeterElement>('level').value = handle.level()
  $('clock').textContent = `${(handle.elapsedMs() / 1000).toFixed(1)} s`
  requestAnimationFrame(draw)
}

$('speak').onclick = async () => {
  clear()
  $<HTMLButtonElement>('hear').disabled = true
  status('Asking for the microphone…')
  try {
    handle = await startCapture({ requestId: 'bench', profileId: 'bench', roundId: 'bench', itemId: 'bench', stepId: 'bench', attemptId: 'bench', epoch: ++epoch }, maxMs)
  } catch (e) {
    status(`Error: ${(e as CaptureError).code ?? e}`)
    return show({ error: (e as CaptureError).code ?? String(e) })
  }
  const h = handle
  $<HTMLButtonElement>('done').disabled = false
  status(`Listening… (${h.mimeType || 'default type'})`)
  requestAnimationFrame(draw)
  let blob: Blob
  try {
    blob = await h.ended
  } catch (e) {
    if (handle === h) handle = null
    $<HTMLButtonElement>('done').disabled = true
    status(`Error: ${(e as CaptureError).code}`)
    return show({ error: (e as CaptureError).code })
  }
  handle = null
  $<HTMLButtonElement>('done').disabled = true
  status('Processing…')
  setLatest(blob)
  $<HTMLButtonElement>('hear').disabled = false
  const r = await prepareAudio(blob, maxMs)
  const q = r.ok ? quality(r.pcm) : null
  show({
    mimeType: blob.type, bytes: blob.size, micSampleRate: h.settings.sampleRate ?? null, micChannels: h.settings.channelCount ?? null,
    elapsedMs: h.elapsedMs(), ...(r.ok ? { ok: true, sampleRate: 16000, samples: r.pcm.length, durationMs: r.durationMs, flags: r.qualityFlags, rmsDb: q!.rmsDb, clippedRatio: q!.clippedRatio, voicedMs: q!.voicedMs } : r),
  })
  status(r.ok ? 'Done.' : `Let's speak again. (${r.error})`)
}
$('done').onclick = () => void handle?.stop()
$('cancel').onclick = () => {
  cancelAll() // also a permission still pending
  clear()
  $<HTMLButtonElement>('hear').disabled = true
  status('Cancelled.')
}
$('hear').onclick = () => playLatest()

// p6-local-inference 8.1 (e2e/asr.spec.ts): a WAV's PCM through the app's own asrClient, as the Coach will send it. The test
// hands the bytes in; nothing is fetched from elsewhere or kept. Returns the AsrEvidence, the backend and whether the PCM reached the worker.
Object.assign(window, {
  __asr: async (wav: number[], modelId = 'Xenova/whisper-tiny.en') => {
    const { asr } = await import('../src/speaking/asr/asrClient.ts')
    const { decodeWav } = await import('../src/speaking/audio/wav.ts')
    const { rate, channels } = decodeWav(new Uint8Array(wav).buffer)
    if (rate !== 16000) throw new Error('16 kHz WAV only')
    const backend = await asr.warm(modelId)
    const before = asr.sentCount()
    const evidence = await asr.transcribe({ requestId: 'bench', profileId: 'bench', roundId: 'bench', itemId: 'bench', stepId: 'bench', attemptId: 'bench', epoch: asr.epoch() }, channels[0])
    return { evidence, backend, sentToWorker: asr.sentCount() - before, workers: asr.workerCount() }
  },
})
