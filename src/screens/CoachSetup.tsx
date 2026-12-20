// Parent Hub · Local Speaking Coach (p6-local-inference D7): the Setup screen of docs/PHASE-6.html inside the Hub frame
// (inventory U01–U19; real-mode words: deviations L12, L14). Consent per player (`…:coach`), model choice, the offline
// model pack (download / cancel / remove, byte progress), a real microphone check, and the fixed Off / Planned rows.
// The microphone opens only on "Check microphone"; the model downloads only on "Download model".
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Profile } from '../profiles.ts'
import type { Store } from '../storage.ts'
import { cancelAll, CaptureError, startCapture } from '../speaking/audio/capture.ts'
import { asr, endCoachWork } from '../speaking/asr/asrClient.ts'
import { cancelDownload, downloadMB, MESSAGE, modelState, refreshModel, removeModel, startDownload, subscribeModels, type ModelState } from '../speaking/asr/modelCache.ts'
import { readCoach, saveCoach } from '../speaking/coachSettings.ts'

const MODELS = [
  { id: 'Xenova/whisper-base.en', name: 'Base English', note: 'Candidate for everyday practice.' },
  { id: 'Xenova/whisper-tiny.en', name: 'Tiny English', note: 'Candidate for lower-memory devices.' },
]
const TAG: Record<ModelState['state'], string> = {
  unavailable: 'Not downloaded', 'not-downloaded': 'Not downloaded', cancelled: 'Not downloaded',
  downloading: 'Downloading…', 'warming-up': 'Getting ready…', ready: 'Ready', error: 'Couldn’t download',
}
const MIC: Record<string, string> = {
  ok: 'Microphone works.',
  denied: 'Microphone is off. Ask a grown-up to allow the microphone.',
  'no-microphone': 'No microphone found.',
}
const CHECK_MS = 2000

export function CoachSetup(props: { store: Store; player: Profile | null; onBack: () => void; onPreview: () => void }) {
  const { store, player } = props
  const [settings, setSettings] = useState(() => (player ? readCoach(store, player.profileId) : null))
  const model = settings?.modelId ?? ''
  const st = useSyncExternalStore(subscribeModels, () => modelState(model)) ?? { state: 'not-downloaded' }
  const [msg, setMsg] = useState('')
  const [level, setLevel] = useState<number | null>(null)
  const checking = useRef(0)

  useEffect(() => {
    if (model) void refreshModel(model)
  }, [model])
  useEffect(() => () => void (checking.current++, cancelAll()), []) // leaving the section ends a microphone check

  if (!player || !settings) return <p>Choose a player first.</p>

  const save = (next: typeof settings) => {
    saveCoach(store, player.profileId, next)
    setSettings(readCoach(store, player.profileId))
  }
  const toggle = () => {
    if (settings.enabled) endCoachWork(true) // Off: the attempt, the microphone track and the worker stop now (§7.4)
    save({ ...settings, enabled: !settings.enabled })
  }
  const choose = (id: string) => {
    if (id === model) return
    if (asr.loadedModel() && asr.loadedModel() !== id) endCoachWork(true) // one pipeline in memory
    save({ ...settings, modelId: id })
  }

  /** "Check microphone" (inventory U11, U14): asks for permission, listens 2 s showing the level, stops the track. Nothing is kept. */
  async function checkMic() {
    const mine = ++checking.current
    let live = true
    setMsg('Listening…')
    setLevel(0)
    try {
      const h = await startCapture({ requestId: 'mic-check', profileId: player!.profileId, roundId: 'mic-check', itemId: 'mic-check', stepId: 'mic-check', attemptId: 'mic-check', epoch: asr.epoch() }, CHECK_MS + 1000)
      const tick = () => {
        if (!live || checking.current !== mine) return
        setLevel(h.level())
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
      await new Promise((r) => setTimeout(r, CHECK_MS))
      live = false
      h.cancel() // stops the track
      if (checking.current === mine) setMsg(MIC.ok)
    } catch (e) {
      const code = (e as CaptureError).code
      if (checking.current === mine && code !== 'cancelled') setMsg(MIC[code] ?? (code === 'unsupported' ? MESSAGE.unavailable : MIC.denied))
    } finally {
      live = false
      if (checking.current === mine) setLevel(null)
    }
  }

  const ready = st.state === 'ready'
  const busy = st.state === 'downloading' || st.state === 'warming-up'
  const pct = st.state === 'downloading' && st.total ? Math.floor((st.received / st.total) * 100) : null
  const error = st.state === 'unavailable' ? MESSAGE.unavailable : st.state === 'error' ? MESSAGE[st.error] : null
  return (
    <div className="p6 coach-setup stack">
      <div>
        <span className="tag">For parents</span>
        <h1 style={{ marginTop: 10 }}>Local Speaking Coach</h1>
        <p>Your voice is processed on this device. Recordings are not saved. No paid API is required.</p>
      </div>
      <div className="setting">
        <div>
          <b>Enable local speaking</b>
          <p>Allow the child to use the local microphone coach.</p>
        </div>
        <button type="button" className={`switch${settings.enabled ? ' on' : ''}`} role="switch" aria-label="Enable local speaking" aria-checked={settings.enabled} onClick={toggle}>
          <i />
        </button>
      </div>
      <div className="grid">
        {MODELS.map((m) => (
          <button key={m.id} type="button" className={`model${m.id === model ? ' active' : ''}`} aria-pressed={m.id === model} onClick={() => choose(m.id)}>
            <strong>{m.name}</strong>
            <p className="small">{m.note}</p>
            <p className="small">Download size: {downloadMB(m.id)} MB</p>
            <span className="tag blue">{m.id === model ? 'Selected' : 'Choose model'}</span>
          </button>
        ))}
      </div>
      <div className="subtle stack">
        <div className="between">
          <b>Offline model</b>
          <span className={`tag${ready ? '' : ' warm'}`}>{TAG[st.state]}</span>
        </div>
        <p>Download size: {downloadMB(model)} MB. It stays on this device until you remove it.</p>
        {st.state === 'downloading' && (
          <div className="stack download">
            <div className="meter" role="progressbar" aria-label="Download progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct ?? undefined}>
              <span style={{ width: `${pct ?? 0}%` }} />
            </div>
            <p className="small" role="status">
              {pct === null ? 'Downloading speaking model…' : `Downloading speaking model… ${pct}%`}
            </p>
          </div>
        )}
        {error && (
          <p className="small error-line" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button type="button" className="primary" disabled={!settings.enabled || ready || busy || st.state === 'unavailable'} onClick={() => void startDownload(model)}>
            Download model
          </button>
          {st.state === 'downloading' && (
            <button type="button" className="plain" onClick={cancelDownload}>
              Cancel
            </button>
          )}
          <button type="button" className="plain" onClick={() => void removeModel(model)}>
            Remove offline model
          </button>
        </div>
      </div>
      <div className="setting">
        <div>
          <b>Microphone check</b>
          <p>The browser will ask for permission.</p>
        </div>
        <button type="button" className="secondary" disabled={level !== null} onClick={() => void checkMic()}>
          Check microphone
        </button>
      </div>
      <div className="setting">
        <div>
          <b>Save recordings</b>
          <p>Off. Recordings will be temporary in-memory audio.</p>
        </div>
        <span className="tag blue">Off</span>
      </div>
      {/* U18, U19 (L14, D7): saved text is Off by default; clearing removes this player's saved text only */}
      <div className="setting">
        <div>
          <b>Save speaking text</b>
          <p>Keep short answers for closed questions, like colours and numbers.</p>
        </div>
        <button type="button" className={`switch${settings.saveText ? ' on' : ''}`} role="switch" aria-label="Save speaking text" aria-checked={settings.saveText} onClick={() => save({ ...settings, saveText: !settings.saveText })}>
          <i />
        </button>
      </div>
      <button type="button" className="secondary" style={{ justifySelf: 'start' }} onClick={() => (store.clearSpeakText(player.profileId), setMsg('Saved speaking text cleared.'))}>
        Clear saved speaking text
      </button>
      <div className="setting">
        <div>
          <b>Pronunciation assessment</b>
          <p>Requires a validated acoustic model.</p>
        </div>
        <span className="tag warm">Planned research</span>
      </div>
      <p className="statusline" aria-live="polite">
        {msg}
      </p>
      {level !== null && (
        <div className="meter" role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level * 100)}>
          <span style={{ width: `${Math.round(level * 100)}%` }} />
        </div>
      )}
      <button type="button" className="primary" onClick={() => (endCoachWork(), props.onBack())}>
        Back to speaking →
      </button>
      {/* U20 (L14): the prototype with simulated results; no microphone, no model, nothing saved */}
      <button type="button" className="plain" style={{ justifySelf: 'start' }} onClick={() => (endCoachWork(), props.onPreview())}>
        Open coach preview
      </button>
    </div>
  )
}
