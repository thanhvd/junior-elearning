// Parent Hub · Device check (p5-device-offline D6, PHASE-5 §8.2, prototype p5-d-10). Everything runs on this device:
// nothing is sent anywhere. Automatic checks say what they can; listening and looking stay with a grown-up.
import { useEffect, useReducer, useState, useSyncExternalStore } from 'react'
import { audioSrc, audioState, playClip, playTrack, speak, stopAudio, subscribeAudio, trackLength } from '../audio.ts'
import { loadPacks, mockTest1, mockTest2, packContent, shownPacks } from '../content/index.ts'
import type { Content } from '../content/types.ts'
import { clearLog, logLine, logText, readLog } from '../log.ts'
import { offlineStatus, runningBuild, saveForOffline, supported, type Readiness } from '../offline.ts'
import type { Settings } from '../settings.ts'
import { probeStorage } from '../storage.ts'
import { Head } from './ParentHub.tsx'

type State = 'pass' | 'manual' | 'fail'
const STATE: Record<State, [string, string]> = { pass: ['✓', 'Pass'], manual: ['?', 'Check manually'], fail: ['!', 'Needs attention'] }

function Row(props: { icon: string; name: string; text: string; state: State }) {
  const [sign, label] = STATE[props.state]
  return (
    <div className="device-row">
      <span className="icon" aria-hidden="true">
        {props.icon}
      </span>
      <div>
        <b>{props.name}</b>
        <p>{props.text}</p>
      </div>
      <span className={`state ${props.state}`}>
        <span aria-hidden="true">{sign}</span> {label}
      </span>
    </div>
  )
}

/** One block per listening track of a test, in test order, built from the content (Mock Test N · Task k). */
const recordingsOf = (t: Content, n: number) =>
  t.groups.filter((g) => g.audio).map((g, k) => ({ label: `Mock Test ${n} · Task ${k + 1}`, src: g.audio!.src, title: g.title, image: g.image }))
type Recording = ReturnType<typeof recordingsOf>[number]
const RECORDINGS = [mockTest1, mockTest2].flatMap((t, i) => recordingsOf(t, i + 1))
/** Every recording: the four originals and two per shown pack (mt37-packs-4-7 D2), "four" in words as in PHASE-5. */
const ALL = RECORDINGS.length + 2 * shownPacks.length
const allText = ALL === 4 ? 'four' : String(ALL)
const SOUND = mockTest1.soundCheck!
const SAMPLE = 'Hello! Can you find the red car?' // fixed sample of this check, not exam content

const englishVoices = () => globalThis.speechSynthesis?.getVoices().filter((v) => v.localService && /^en[-_]/i.test(v.lang)).length ?? 0
const mb = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : `${Math.max(0.1, n / 1024 ** 2).toFixed(1)} MB`)
const part = (part: 'Start' | 'Middle' | 'End', len: number) =>
  part === 'Start' ? { start: 0, end: 8 } : part === 'Middle' ? { start: Math.max(0, len / 2 - 4), end: len / 2 + 4 } : { start: Math.max(0, len - 10), end: len }

/** `coachModels` (Speaking Coach flag on only): models of the players with the Coach on, and the one the "Speaking model" row shows. */
export function DeviceCheck(props: { settings: Settings; coachModels?: { on: string[]; shown: string } | null }) {
  const [storageOk] = useState(() => probeStorage())
  const [space, setSpace] = useState<string>('Checking…')
  const [kept, setKept] = useState<{ text: string; state: State }>({ text: 'Checking…', state: 'manual' })
  const [size, setSize] = useState(() => [innerWidth, innerHeight])
  const [voices, setVoices] = useState(englishVoices)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [offline, setOffline] = useState<'unsupported' | Readiness | null>(null)
  const [model, setModel] = useState<boolean | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [saveFailed, setSaveFailed] = useState<'some' | 'full' | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  /** src → length in seconds, or 'error' when the file did not load. */
  const [lengths, setLengths] = useState<Record<string, number | 'error'>>({})
  /** Pack → its recordings, once its group was opened (D2: nothing of Mock Test 3–7 loads before that). */
  const [packRecordings, setPackRecordings] = useState<Record<string, Recording[]>>({})
  /** Packs whose parts' chunk failed to load (offline before "Save for offline use"). */
  const [packFailed, setPackFailed] = useState<string[]>([])
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  useSyncExternalStore(subscribeAudio, () => `${audioState()}:${audioSrc()}`)
  const log = readLog() // read on every draw: an error logged while this is open shows at once

  useEffect(() => {
    const st = navigator.storage
    st?.estimate?.()
      .then((e) => setSpace(e.usage !== undefined && e.quota ? `About ${mb(e.usage)} used. The browser may allow about ${mb(e.quota)}. This is an estimate.` : 'The browser doesn’t say how much space is left.'))
      .catch(() => setSpace('The browser doesn’t say how much space is left.'))
    if (!st?.estimate) setSpace('The browser doesn’t say how much space is left.')
    if (st?.persisted) st.persisted().then((p) => setKept(p ? { text: 'Kept on this device.', state: 'pass' } : { text: 'The browser may clear data when space is low. Keep a backup file.', state: 'manual' }), () => {})
    else setKept({ text: 'This browser can’t promise to keep data. Keep a backup file.', state: 'manual' })
    void offlineStatus(props.coachModels?.on).then(setOffline)
    const shown = props.coachModels?.shown
    if (shown) void import('../speaking/asr/modelCache.ts').then((m) => m.complete(shown)).then(setModel, () => setModel(false))
    measure(RECORDINGS)
    const resize = () => setSize([innerWidth, innerHeight])
    const net = () => setOnline(navigator.onLine)
    const voice = () => setVoices(englishVoices())
    addEventListener('resize', resize)
    addEventListener('online', net)
    addEventListener('offline', net)
    globalThis.speechSynthesis?.addEventListener?.('voiceschanged', voice)
    return () => {
      stopAudio() // leaving Device check (another section, Back, Child home) stops any sound
      removeEventListener('resize', resize)
      removeEventListener('online', net)
      removeEventListener('offline', net)
      globalThis.speechSynthesis?.removeEventListener?.('voiceschanged', voice)
    }
  }, [])

  /** Loads each length (metadata only), so Middle and End can start at once. */
  function measure(list: Recording[]) {
    for (const r of list)
      trackLength(r.src).then(
        (n) => setLengths((l) => ({ ...l, [r.src]: n })),
        (e: Error) => e.message === 'error' && setLengths((l) => ({ ...l, [r.src]: 'error' })),
      )
  }

  /** Opening or closing a pack's group stops any sound; opening it loads its recordings the first time. */
  function toggle(pack: string, english: string, n: number, open: boolean) {
    stopAudio()
    if (!open) return setPackFailed((all) => all.filter((x) => x !== pack)) // opening it again tries again
    if (packRecordings[pack]) return
    void loadPacks().then(
      () => {
        const list = recordingsOf(packContent(english) as Content, n)
        setPackRecordings((all) => ({ ...all, [pack]: list }))
        measure(list)
      },
      () => setPackFailed((all) => [...all, pack]),
    )
  }

  /** From a tap (iOS plays only inside one). The length is loaded when Device check opens, so Middle and End can start at once. */
  function play(src: string, which: 'Start' | 'Middle' | 'End') {
    const len = lengths[src]
    if (which === 'Start' || typeof len === 'number') return playClip(src, part(which, typeof len === 'number' ? len : 0))
    // ponytail: length not known yet (slow network): plays when it is, outside the tap, which iOS may refuse; tap again then.
    trackLength(src).then((n) => playClip(src, part(which, n)), () => setLengths((l) => ({ ...l, [src]: 'error' })))
  }

  async function save() {
    setSaveFailed(null)
    const r = await saveForOffline((done, total) => setSaving(`Saving ${done} of ${total}`))
    setSaving(null)
    setSaveFailed(r.full ? 'full' : r.failed > 0 ? 'some' : null)
    setOffline(await offlineStatus(props.coachModels?.on))
  }

  async function keep() {
    const ok = await navigator.storage?.persist?.().catch(() => false)
    setKept(ok ? { text: 'Kept on this device.', state: 'pass' } : { text: 'The browser may still clear data. Keep a backup file.', state: 'manual' })
  }

  const playing = (src: string) => audioSrc() === src && audioState() !== 'idle'
  const failed = (src: string) => lengths[src] === 'error' || (audioSrc() === src && audioState() === 'error')
  const motion =
    props.settings.motion === 'reduce' ? 'Reduce motion is on in Settings.' : matchMedia('(prefers-reduced-motion: reduce)').matches ? 'This device asks for less motion, so movement is reduced.' : 'Standard motion is active.'
  const offlineRow: [string, State] =
    saving !== null ? [saving, 'manual']
    : offline === null ? ['Checking…', 'manual']
    : offline === 'unsupported' ? ['This browser can’t work offline.', 'manual']
    : offline.ready ? ['Ready offline', 'pass']
    : [`Not ready offline. ${offline.reason}`, 'manual']

  const block = (r: Recording) => (
    <div key={r.src} className="recording" aria-label={r.label} role="group">
      <small>{r.label}</small>
      <h3>{r.title}</h3>
      {r.image && <img src={r.image.src} alt={r.image.alt} loading="lazy" />}
      <div className="row wrap">
        {(['Start', 'Middle', 'End'] as const).map((p) => (
          <button key={p} type="button" className="outline" onClick={() => play(r.src, p)}>
            {p}
          </button>
        ))}
      </div>
      {failed(r.src) ? (
        <p className="warning" role="alert">
          This recording didn’t load.
        </p>
      ) : (
        playing(r.src) && <p className="hub-note">Playing…</p>
      )}
    </div>
  )

  return (
    <>
      <Head title="Is this device ready?" note="Automatic checks help. Listening and touch still need a real person." />
      <div>
        <Row icon="⚙️" name="App version" text={`JavaScript is running · Version ${__APP_VERSION__} · Build ${runningBuild()}`} state="pass" />
        <Row
          icon="💾"
          name="Browser storage"
          text={storageOk ? 'A test value was written and removed.' : 'This browser can’t save. Use a backup file.'}
          state={storageOk ? 'pass' : 'fail'}
        />
        <Row icon="🗂️" name="Space" text={space} state="manual" />
        <Row icon="📌" name="Keep data" text={kept.text} state={kept.state} />
        <Row icon="📱" name="Screen size" text={`${size[0]} × ${size[1]} CSS pixels${size[0] < 360 ? '. Very narrow: some parts may not fit.' : ''}`} state={size[0] < 360 ? 'fail' : 'pass'} />
        <Row icon="🌀" name="Motion" text={motion} state="pass" />
        <Row
          icon="🗣️"
          name="English voice"
          text={voices ? `${voices} English voice${voices === 1 ? '' : 's'} on this device. Listen to check.` : 'No English voice. A grown-up can read the prompts.'}
          state={voices ? 'pass' : 'manual'}
        />
        <Row icon="🎧" name="Learning recordings" text={`Play the start, middle and end of all ${allText} recordings below.`} state="manual" />
        <Row icon="🌐" name="Connection" text={online ? 'The browser reports an internet connection.' : 'This device is offline.'} state="manual" />
        <Row icon="📦" name="Offline" text={offlineRow[0]} state={offlineRow[1]} />
        {props.coachModels && (
          <Row icon="🎙️" name="Speaking model" text={model === null ? 'Checking…' : model ? 'Ready offline' : 'Not downloaded'} state={model ? 'pass' : 'manual'} />
        )}
      </div>
      <div className="grid cols device-actions">
        <button type="button" className="primary" aria-pressed={playing(SOUND)} onClick={() => playTrack(SOUND)}>
          Play a test sound
        </button>
        <button type="button" className="outline" onClick={() => speak(SAMPLE)}>
          Try an English voice
        </button>
        <button type="button" className="outline" onClick={() => void keep()}>
          Keep data on this device
        </button>
        <button type="button" className="outline" disabled={!supported() || saving !== null} onClick={() => void save()}>
          Save for offline use
        </button>
      </div>
      {failed(SOUND) && (
        <p className="warning" role="alert">
          The test sound didn’t play. Check the speakers, then try again.
        </p>
      )}
      {saveFailed && (
        <p className="warning" role="alert">
          {saveFailed === 'full' ? 'This device is out of space. Free some space, then try again.' : 'Some files could not be saved. Try again later.'}
        </p>
      )}
      <section className="device-section" aria-label="Original recordings">
        <h3>Original recordings</h3>
        <div className="grid cols">
          {RECORDINGS.map(block)}
        </div>
      </section>
      {shownPacks.length > 0 && (
        <section className="device-section" aria-label="New mock test recordings">
          <h3>New mock test recordings</h3>
          {shownPacks.map((p) => (
            <details key={p.pack} onToggle={(e) => toggle(p.pack, p.english, p.n, e.currentTarget.open)}>
              <summary>
                Mock Test {p.n} · {p.title}
              </summary>
              {packRecordings[p.pack] && <div className="grid cols">{packRecordings[p.pack].map(block)}</div>}
              {packFailed.includes(p.pack) && (
                <p className="warning" role="alert">
                  These recordings didn’t load. Close and open again to try again.
                </p>
              )}
            </details>
          ))}
        </section>
      )}
      <section className="device-section" aria-label="Manual checks">
        <h3>Manual checks</h3>
        <div className="checks">
          {[`Listen to all ${allText} recordings`, 'Try portrait and landscape', 'Tap close picture areas', 'Export and restore a test profile'].map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
      </section>
      <section className="device-section" aria-label="Technical log">
        <h3>Technical log</h3>
        <p className="hub-note">Errors on this device only. No names or answers. Nothing is sent.</p>
        {log.length ? (
          <ol className="log-list">
            {[...log].reverse().map((e, i) => (
              <li key={i}>{logLine(e)}</li>
            ))}
          </ol>
        ) : (
          <p>Nothing logged.</p>
        )}
        <div className="row wrap">
          <button
            type="button"
            className="outline"
            disabled={!log.length}
            onClick={() =>
              void (navigator.clipboard?.writeText(logText(log)) ?? Promise.reject()).then(
                () => setCopied('Copied.'),
                () => setCopied('Copy didn’t work in this browser.'),
              )
            }
          >
            Copy log
          </button>
          <button type="button" className="outline" disabled={!log.length} onClick={() => (clearLog(), setCopied(null), redraw())}>
            Clear log
          </button>
        </div>
        {copied && <p role="status">{copied}</p>}
      </section>
    </>
  )
}
