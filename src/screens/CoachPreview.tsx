// Coach preview (p6-coach-ui-games UI-D1, tasks 6.1–6.2): docs/PHASE-6.html rebuilt word for word — its header (🌱 tile,
// "Little Explorer", nav, player pill with a "Demo player" select), the "Design preview" bar, the five screens (play, home,
// parent, setup, summary), "Review controls" with "Example response", the 650 ms simulated check with its token, and the
// footer. Opened by a grown-up from Parent Hub · Local Speaking Coach. Only change: the brand is a button that leaves the
// preview (deviation L1). Nothing here touches the microphone, a worker, /models/ or localStorage: every result lives in
// this component's memory, one list per player (inventory B07, B09, B10), and is gone when the preview closes.
// The five sample cards are the bank's items (same ids) with the prototype's own words and simulated answers.
import { useEffect, useReducer, useRef, type CSSProperties } from 'react'
import type { CardResult } from '../speaking/game/coachController.ts'
import { CoachSummary, Metrics } from './CoachSummary.tsx'

interface SampleCard {
  id: string
  group: string
  icon: string
  q: string
  example: string
  good: string
  partial: string
  wrong: string
  hint: string
  correct?: string
  image?: string
  paint?: true
  science?: true
  big?: string
  manual?: true
}
// The prototype's `cards`, its picture being the bank's P6-01 picture (the same file).
const CARDS: SampleCard[] = [
  { id: 'P6-01', group: 'Picture Detective', icon: '🐴', image: '/content/practice/p6-01.png', q: 'Say one or two sentences.', example: "She's riding a horse. The horse is brown.", good: "She's riding a horse.", partial: 'A horse.', wrong: "She's swimming.", hint: 'What is the girl doing?', correct: 'You described the picture!' },
  { id: 'P2C-01', group: 'Colours & Numbers', icon: '🎨', paint: true, q: 'What colour is it?', example: "It's red.", good: "It's red.", partial: 'It is…', wrong: 'Blue.', hint: 'Look at the colour one more time.', correct: 'You named the colour!' },
  { id: 'P5M-02', group: 'One or Many?', icon: '🦶', big: 'a foot', q: 'What do we say for two?', example: 'Two feet.', good: 'Two feet.', partial: 'Foot.', wrong: 'Two foots.', hint: 'Try the word “feet”.', correct: 'You remembered the plural!' },
  { id: 'PC1-04', group: 'Little Scientist', icon: '🌱', science: true, q: 'What do plants need to grow well?', example: 'They need light and water.', good: 'Plants need water and sunlight.', partial: 'Water.', wrong: 'Only stones.', hint: 'Can you name one more thing?', correct: 'You named both things!' },
  { id: 'PC3-04', group: 'Little Scientist', icon: '✋', big: '🖐️', q: 'Show bend, twist, stretch and compress.', example: 'Show each action to a grown-up.', good: 'Bend, twist, stretch and compress.', partial: 'Bend and twist.', wrong: 'Stretch.', hint: 'Show how you do it.', manual: true },
]
const STATUS_NAMES: Record<string, string> = { verified: 'Verified', partial: 'Keep practising', retry: 'Try again', uncertain: 'Needs a check', 'parent-required': 'Parent check', skipped: 'Skipped', technical: 'Audio issue' }
const SCENARIOS: [Scenario, string][] = [['good', 'Correct answer'], ['partial', 'Incomplete answer'], ['wrong', 'Clear mismatch'], ['unclear', 'Unclear speech'], ['silent', 'Microphone issue']]
const GAMES: [string, string, string, number, string][] = [
  ['🖼️', 'Picture Detective', 'Look at a picture and say a sentence.', 0, '#edf8ff'],
  ['🎨', 'Colours & Numbers', 'Say the colour you see.', 1, '#fff6de'],
  ['🦜', 'Repeat After Me', 'Listen and practise words and plurals.', 2, '#f6efff'],
  ['🔬', 'Little Scientist', 'Explain light, water and more.', 3, '#e5f6ef'],
  ['🏅', 'Speaking Challenge', 'A mix of review cards.', 0, '#fff6de'],
]
const WAVE = [12, 27, 44, 33, 17, 48, 31, 41, 25, 12]
const MODELS: [string, string, string][] = [['base', 'Base English', 'Candidate for everyday practice.'], ['tiny', 'Tiny English', 'Candidate for lower-memory devices.']]

type Screen = 'home' | 'play' | 'parent' | 'setup' | 'summary'
type Scenario = 'good' | 'partial' | 'wrong' | 'unclear' | 'silent'
interface Rec { id: string; group: string; status: string; mode: 'parent' | 'local-ai'; support: boolean; parent: string | null }
interface Player { i: number; records: Rec[]; enabled: boolean; model: string; ready: boolean }
interface Res { status: string; title: string; message: string; text: string }

/** The prototype's counts(): each card's last record. */
function lastRecords(p: Player) {
  const last = new Map<string, Rec>()
  for (const r of p.records) last.set(r.id, r)
  return [...last.values()]
}
/** Records as Round finished counts them (CoachSummary's Metrics, §6.3): verified, partial and retry are answers checked. */
const asResults = (rows: Rec[]): CardResult[] =>
  rows.map((r) => ({ verdict: r.status as CardResult['verdict'], scope: ['verified', 'partial', 'retry'].includes(r.status) ? 'answer' : 'none', mode: r.mode, attemptIds: [], hintBeforeAttempt: r.support, skipped: r.status === 'skipped' }))

export function CoachPreview(props: { names: string[]; onExit: () => void }) {
  const names = props.names.length ? props.names : ['Maya', 'Alex']
  // The prototype's globals, kept as they are and drawn again on every change (its render()).
  const s = useRef({
    players: Object.fromEntries(names.map((n, k) => [n, { i: 0, records: [], enabled: true, model: k ? 'tiny' : 'base', ready: true } as Player])),
    who: names[0], screen: 'play' as Screen, state: 'ready' as 'ready' | 'recording' | 'checking' | 'feedback', scenario: 'good' as Scenario,
    result: null as Res | null, showExample: false, hintUsed: false, run: 0, msg: '', timer: 0, manualMode: false,
  }).current
  const [, render] = useReducer((n: number) => n + 1, 0)
  const p = () => s.players[s.who]
  const card = () => CARDS[p().i]

  function endPending() {
    s.run++
    clearTimeout(s.timer)
    s.timer = 0
    globalThis.speechSynthesis?.cancel()
  }
  function resetCard() {
    endPending()
    s.state = 'ready'
    s.result = null
    s.showExample = false
    s.hintUsed = false
    s.msg = ''
    s.manualMode = !p().enabled || !p().ready
  }
  function go(to: Screen) {
    if (s.screen === 'play' && (s.state === 'recording' || s.state === 'checking')) resetCard()
    endPending()
    s.screen = to
    s.msg = ''
    render()
  }
  function choose(i: number) {
    p().i = i
    resetCard()
    s.screen = 'play'
    render()
  }
  function listen(t: string) {
    const voices = globalThis.speechSynthesis?.getVoices() ?? []
    const v = voices.find((x) => x.localService && x.lang.toLowerCase() === 'en-gb') ?? voices.find((x) => x.localService && x.lang.toLowerCase().startsWith('en'))
    if (!v) {
      s.msg = 'Local English voice is unavailable in this preview.'
      return render()
    }
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(t)
    u.voice = v
    u.lang = v.lang
    u.rate = 0.86
    speechSynthesis.speak(u)
    s.msg = 'Playing a local voice.'
    render()
  }
  function start() {
    if (!p().enabled || !p().ready) {
      s.manualMode = true
      s.state = 'ready'
      return render()
    }
    endPending()
    s.state = 'recording'
    s.result = null
    s.msg = ''
    render()
  }
  /** "✓ Done speaking": the simulated check, 650 ms; a result that comes back for another run, player, card or screen is dropped (B07). */
  function finish() {
    if (s.state !== 'recording') return
    s.state = 'checking'
    const token = ++s.run
    const profile = s.who
    const id = card().id
    const sc = s.scenario
    render()
    s.timer = window.setTimeout(() => {
      if (token !== s.run || s.who !== profile || card().id !== id || s.screen !== 'play') return
      const c = card()
      s.result =
        sc === 'silent' ? { status: 'technical', title: "Let's speak again.", message: 'Move a little closer to the microphone.', text: '' }
        : sc === 'unclear' ? { status: 'uncertain', title: "I couldn't check that.", message: 'Say it once more, or ask a grown-up.', text: '' }
        : c.manual || s.manualMode ? { status: 'parent-required', title: 'Thanks for sharing!', message: 'Ask a grown-up to check your action.', text: c[sc] || c.good }
        : sc === 'good' ? { status: 'verified', title: 'Great job!', message: c.correct!, text: c.good }
        : sc === 'partial' ? { status: 'partial', title: 'Almost there!', message: c.hint, text: c.partial }
        : { status: 'retry', title: "Let's try again.", message: c.hint, text: c.wrong }
      s.state = 'feedback'
      render()
    }, 650)
  }
  function useManual() {
    endPending()
    s.manualMode = true
    s.state = 'ready'
    s.result = null
    s.msg = ''
    render()
  }
  function manualDone() {
    s.result = { status: 'parent-required', title: 'Thanks for sharing!', message: 'Ask a grown-up to check your answer.', text: '' }
    s.state = 'feedback'
    render()
  }
  function toggleExample() {
    s.showExample = !s.showExample
    if (s.showExample && (!s.result || s.result.status !== 'verified')) s.hintUsed = true
    render()
  }
  function saveNext(skip = false) {
    endPending()
    if (!skip && (!s.result || s.result.status === 'technical')) return
    const c = card()
    p().records.push({ id: c.id, group: c.group, status: skip ? 'skipped' : s.result!.status, mode: s.manualMode ? 'parent' : 'local-ai', support: s.hintUsed, parent: null })
    if (p().i === CARDS.length - 1) {
      p().i = 0
      resetCard()
      s.screen = 'summary'
      return render()
    }
    p().i++
    resetCard()
    render()
  }
  function retry() {
    endPending()
    s.state = 'ready'
    s.result = null
    s.msg = ''
    render()
  }
  function saveExit() {
    if (s.state === 'feedback' && s.result && s.result.status !== 'technical') saveNext()
    else if (s.state === 'recording' || s.state === 'checking') retry()
    go('home')
  }
  function parentMark(id: string, v: string) {
    const rows = p().records
    for (let i = rows.length - 1; i >= 0; i--)
      if (rows[i].id === id) {
        rows[i].parent = v
        break
      }
    render()
  }
  const setMsg = (m: string) => ((s.msg = m), render())

  // The prototype's pagehide → endPending(); leaving the preview does the same.
  useEffect(() => {
    window.addEventListener('pagehide', endPending)
    return () => (window.removeEventListener('pagehide', endPending), endPending())
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  let body
  if (s.screen === 'home') {
    body = (
      <section className="card stack">
        <div className="between">
          <div>
            <span className="tag">Speaking garden</span>
            <h1 style={{ marginTop: 10 }}>Let’s talk, {s.who}!</h1>
            <p>Practise a few cards. Speak, listen and try again.</p>
          </div>
          <button type="button" className="secondary" onClick={() => go('setup')}>
            ⚙ Speaking setup
          </button>
        </div>
        <div className="subtle between">
          <div>
            <b>Continue speaking</b>
            <p className="small">
              Card {p().i + 1} of 5 · {card().group}
            </p>
          </div>
          <button type="button" className="primary" onClick={() => go('play')}>
            Continue →
          </button>
        </div>
        <div className="grid">
          {GAMES.map(([emoji, t, desc, i, tint]) => (
            <button key={t} type="button" className="game" style={{ '--tile': tint } as CSSProperties} onClick={() => choose(i)}>
              <span className="emoji">{emoji}</span>
              <b>{t}</b>
              <p>{desc}</p>
            </button>
          ))}
        </div>
        <p className="small">Full implementation also includes scripted Talk to Me rounds and all 27 speaking decks.</p>
      </section>
    )
  } else if (s.screen === 'play') {
    const c = card()
    const ready = p().enabled && p().ready
    const r = s.result
    let content
    if (s.state === 'ready') {
      content = (
        <>
          <button type="button" className="listen" onClick={() => listen(card().q)}>
            🔊 Listen to the question
          </button>
          <h2>{c.q}</h2>
          {s.manualMode || !ready ? (
            <>
              <div className="subtle small">Speak together. Say your answer to a grown-up.</div>
              <button type="button" className="primary mic" onClick={manualDone}>
                I have spoken
              </button>
              {ready ? (
                <button type="button" className="secondary" onClick={() => ((s.manualMode = false), render())}>
                  Use AI coach
                </button>
              ) : (
                <button type="button" className="secondary" onClick={() => go('setup')}>
                  Open speaking setup
                </button>
              )}
            </>
          ) : (
            <>
              <p>When you are ready, tap the microphone.</p>
              <button type="button" className="primary mic" onClick={start}>
                <span className="orb" aria-hidden="true">
                  🎙️
                </span>
                Tap to speak
              </button>
              <button type="button" className="secondary" onClick={useManual}>
                Speak together
              </button>
            </>
          )}
        </>
      )
    } else if (s.state === 'recording') {
      content = (
        <>
          <h2>{c.q}</h2>
          <div className="feedback warm" role="status">
            <span className="tag warm">● Listening… (simulated)</span>
            <div className="wave" aria-hidden="true">
              {WAVE.map((h, i) => (
                <i key={i} style={{ '--h': `${h}px`, '--d': `${i * 0.08}s` } as CSSProperties} />
              ))}
            </div>
            <p>Speak slowly and clearly.</p>
          </div>
          <button type="button" className="primary mic" onClick={finish}>
            ✓ Done speaking
          </button>
          <button type="button" className="plain" onClick={retry}>
            Cancel
          </button>
        </>
      )
    } else if (s.state === 'checking') {
      content = (
        <>
          <h2>Checking your answer…</h2>
          <div className="feedback blue" role="status">
            <span className="row">
              <span className="spinner" aria-hidden="true" /> Local model simulation
            </span>
            <p>No recording is being processed in this preview.</p>
          </div>
          <button type="button" className="plain" onClick={retry}>
            Cancel
          </button>
        </>
      )
    } else if (r) {
      const verified = r.status === 'verified'
      const cls = verified ? '' : r.status === 'partial' || r.status === 'retry' ? ' warm' : ' blue'
      content = (
        <>
          <div className={`feedback${cls}`} role="status">
            <span className={`tag${verified ? '' : ' warm'}`}>
              {verified ? '★ ' : ''}
              {STATUS_NAMES[r.status]}
            </span>
            <h3>{r.title}</h3>
            <p>{r.message}</p>
            {r.text && (
              <>
                <div className="small">Simulated recognised text</div>
                <div className="heard">“{r.text}”</div>
              </>
            )}
          </div>
          <div className="row">
            <button type="button" className="plain" onClick={() => setMsg('Replay is available in the real recorder, not this design preview.')}>
              🔊 Hear myself
            </button>
            <button type="button" className="plain" onClick={toggleExample}>
              {' '}
              {s.showExample ? 'Hide example' : 'Show an example'}
            </button>
          </div>
          <div className="row">
            <button type="button" className={verified ? 'secondary' : 'primary'} onClick={retry}>
              Try again
            </button>
            {r.status !== 'technical' && (
              <button type="button" className={verified ? 'primary' : 'secondary'} onClick={() => saveNext()}>
                Next →
              </button>
            )}
          </div>
          {(r.status === 'uncertain' || r.status === 'technical') && (
            <button type="button" className="secondary" onClick={useManual}>
              Speak together
            </button>
          )}
        </>
      )
    }
    body = (
      <div className="layout">
        <section className="card">
          <div className="between">
            <div>
              <span className="tag">{c.group}</span>
              <p className="small" style={{ marginTop: 7 }}>
                Card {p().i + 1} of {CARDS.length}
              </p>
            </div>
            <span className="tag blue">{s.manualMode || !ready ? 'Speak together' : 'Local speaking coach'}</span>
          </div>
          <div className="meter" style={{ marginTop: 12 }} role="progressbar" aria-label="Card position" aria-valuenow={p().i + 1} aria-valuemin={0} aria-valuemax={CARDS.length}>
            <span style={{ width: `${((p().i + 1) / CARDS.length) * 100}%` }} />
          </div>
          <div className="scene">
            <div className="picture">
              {c.image ? (
                <img alt="Illustration for the speaking question" src={c.image} />
              ) : c.paint ? (
                <span className="colour" role="img" aria-label="Colour swatch" />
              ) : c.science ? (
                <div className="science" aria-hidden="true">
                  🌱
                </div>
              ) : (
                <div className="big">{c.big || c.icon}</div>
              )}
            </div>
            <div className="question">
              {content}
              {s.showExample && (
                <div className="subtle stack">
                  <div className="small">One example</div>
                  <b>{c.example}</b>
                  <button type="button" className="plain" onClick={() => listen(card().example)}>
                    🔊 Listen to the example
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="under">
            <div className="row controls">
              <button type="button" className="plain" onClick={saveExit}>
                Save &amp; exit
              </button>
              <button type="button" className="plain" onClick={() => saveNext(true)} disabled={s.state === 'recording' || s.state === 'checking'}>
                Skip card
              </button>
            </div>
            <p className="statusline" aria-live="polite">
              {s.msg}
            </p>
          </div>
        </section>
        <aside className="card stack">
          <div>
            <h3>Review controls</h3>
            <p className="small">Choose a card and a simulated speaking outcome.</p>
          </div>
          <div className="options">
            {CARDS.map((x, i) => (
              <button key={x.id} type="button" className={`option${i === p().i ? ' active' : ''}`} onClick={() => choose(i)}>
                <b>
                  {x.icon} {x.group}
                </b>
                <span>{x.id}</span>
              </button>
            ))}
          </div>
          <div className="divider stack">
            <div>
              <h3>Example response</h3>
              <p className="small">Used when you finish simulated recording.</p>
            </div>
            <div className="options">
              {SCENARIOS.map(([id, v]) => (
                <button key={id} type="button" className={`option${s.scenario === id ? ' active' : ''}`} aria-pressed={s.scenario === id} disabled={s.state === 'checking'} onClick={() => ((s.scenario = id), render())}>
                  {v}
                </button>
              ))}
            </div>
            <div className="subtle small">Pronunciation scores are unavailable in the MVP. A separate acoustic model must be validated first.</div>
          </div>
        </aside>
      </div>
    )
  } else if (s.screen === 'parent') {
    const rows = lastRecords(p())
    body = (
      <section className="card stack">
        <div className="between">
          <div>
            <span className="tag">For parents · demo</span>
            <h1 style={{ marginTop: 9 }}>Speaking report</h1>
            <p>{s.who} · This preview session</p>
          </div>
          <button type="button" className="secondary" onClick={() => go('setup')}>
            Speaking settings
          </button>
        </div>
        <Metrics results={asResults(rows)} />
        <div className="table">
          <h3>Card results</h3>
          {rows.length ? (
            rows.map((r) => (
              <article key={r.id} className="entry">
                <div>
                  <b>
                    {r.group} · {r.id}
                  </b>
                  <p className="small">
                    {r.mode === 'parent' ? 'Speaking together: ' : 'AI: '}
                    {STATUS_NAMES[r.status]}
                    {r.support ? ' · Example opened before success' : ''}
                  </p>
                  <p className="small">Parent: {r.parent || 'Not assessed'}</p>
                </div>
                <div className="row">
                  <span className={`badge ${r.status}`}>{STATUS_NAMES[r.status]}</span>
                  {r.status !== 'skipped' &&
                    ['On my own', 'With help', 'Needs practice'].map((v) => (
                      <button key={v} type="button" className="plain small" onClick={() => parentMark(r.id, v)}>
                        {v}
                      </button>
                    ))}
                </div>
              </article>
            ))
          ) : (
            <div className="subtle">No cards yet. Complete a simulated round to see the report.</div>
          )}
        </div>
        <div className="subtle">
          <h3>Privacy</h3>
          <p className="small">
            The production design keeps voice processing on the device. Recordings are not saved. This preview keeps its fake results in memory only, separately for Maya and Alex.
          </p>
        </div>
        <button type="button" className="secondary" onClick={() => ((p().records = []), render())}>
          Clear demo results
        </button>
      </section>
    )
  } else if (s.screen === 'setup') {
    const a = p()
    const set = (f: () => void) => (f(), resetCard(), render())
    body = (
      <section className="card stack">
        <div>
          <span className="tag">For parents · setup preview</span>
          <h1 style={{ marginTop: 10 }}>Local Speaking Coach</h1>
          <p>Speech is processed on the device in the planned app. No paid API is required.</p>
        </div>
        <div className="setting">
          <div>
            <b>Enable local speaking</b>
            <p>Allow the child to use the local microphone coach.</p>
          </div>
          <button type="button" className={`switch${a.enabled ? ' on' : ''}`} role="switch" aria-label="Enable local speaking" aria-checked={a.enabled} onClick={() => set(() => (a.enabled = !a.enabled))}>
            <i />
          </button>
        </div>
        <div className="grid">
          {MODELS.map(([id, t, desc]) => (
            <button key={id} type="button" className={`model${a.model === id ? ' active' : ''}`} onClick={() => set(() => ((a.model = id), (a.ready = false)))}>
              <strong>{t}</strong>
              <p className="small">{desc}</p>
              <span className="tag blue">{a.model === id ? 'Selected' : 'Choose model'}</span>
            </button>
          ))}
        </div>
        <div className="subtle stack">
          <div className="between">
            <b>Offline model</b>
            <span className={`tag${a.ready ? '' : ' warm'}`}>{a.ready ? 'Ready (demo)' : 'Not downloaded'}</span>
          </div>
          <p>Actual model size and performance must be measured before release.</p>
          <div className="row">
            <button type="button" className="primary" disabled={!a.enabled || a.ready} onClick={() => set(() => (a.ready = true))}>
              Simulate model download
            </button>
            <button type="button" className="plain" onClick={() => set(() => (a.ready = false))}>
              Remove demo model
            </button>
          </div>
        </div>
        <div className="setting">
          <div>
            <b>Microphone check</b>
            <p>Browser permission is required in the real app.</p>
          </div>
          <button type="button" className="secondary" onClick={() => setMsg('No microphone is accessed in this design preview.')}>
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
        <div className="setting">
          <div>
            <b>Pronunciation assessment</b>
            <p>Requires a validated acoustic model.</p>
          </div>
          <span className="tag warm">Planned research</span>
        </div>
        <p className="statusline" aria-live="polite">
          {s.msg}
        </p>
        <button type="button" className="primary" onClick={() => (resetCard(), go('play'))}>
          Back to speaking →
        </button>
      </section>
    )
  } else {
    body = (
      <CoachSummary
        name={s.who}
        results={asResults(lastRecords(p()))}
        onAgain={() => ((p().i = 0), resetCard(), go('play'))}
        onReview={() => go('parent')}
        onHome={() => go('home')}
      />
    )
  }

  return (
    <div className="p6 page coach-preview">
      <header>
        <button type="button" className="brand" aria-label="Exit coach preview" title="Exit coach preview" onClick={props.onExit}>
          <span className="leaf" aria-hidden="true">
            🌱
          </span>
          <span>
            Little <em>Explorer</em>
          </span>
        </button>
        <nav className="nav" aria-label="Main navigation">
          {(
            [
              ['home', 'Speaking'],
              ['play', 'Play'],
              ['parent', 'For parents'],
              ['setup', 'Setup'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className={s.screen === id ? 'active' : ''} aria-current={s.screen === id ? 'page' : undefined} onClick={() => go(id)}>
              {label}
            </button>
          ))}
        </nav>
        <label className="profile">
          <span className="avatar" aria-hidden="true">
            🐰
          </span>
          <select aria-label="Demo player" value={s.who} onChange={(e) => ((s.who = e.target.value), resetCard(), render())}>
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </header>
      <div className="notice">
        <strong>Design preview</strong> · Simulated speech and results. No microphone access, AI model, or saved personal data.
      </div>
      <main>{body}</main>
      <footer>Little Explorer · Local AI Speaking Coach · Phase 6 review</footer>
    </div>
  )
}
