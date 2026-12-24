import { lazy, Suspense, useEffect, useReducer, useRef, useState } from 'react'
import { allTests, discoveryGarden, loadPacks, oralExams, packContent, packOf, packs, packsLoaded, packTests, partTitle, tests } from './content/index.ts'
import { allRounds, lessonRounds, lessons } from './content/practice.ts'
import type { Content, Lesson, OralExam, PracticeRound } from './content/types.ts'
import { editProfile, type Profile } from './profiles.ts'
import { applyAction, createDraft, draftKey, expired, firstOpenQuestion, outcome, totalItems, totalProgress, upgradeDraft, type Action, type Draft } from './session.ts'
import { isSubmitted, listAttempts, saveAgain, submit, type AttemptRecord } from './attempts.ts'
import { browserBackend, createStore, PREFIX } from './storage.ts'
import { stopAudio } from './audio.ts'
import { Avatar, Backdrop, Dialog, Icon, Logo, Notice } from './ui/index.tsx'
import { Players, Welcome, ProfileForm } from './screens/Welcome.tsx'
import { Garden, questLabel } from './screens/Garden.tsx'
import { Home } from './screens/Home.tsx'
import { Tests } from './screens/Tests.tsx'
import { MyGarden } from './screens/MyGarden.tsx'
import { Report } from './screens/Report.tsx'
import { gardenOf } from './rewards.ts'
import { questReport } from './report.ts'
import { Stage } from './screens/Stage.tsx'
import { CheckAnswers, History, Results } from './screens/Results.tsx'
import { Ready } from './screens/Ready.tsx'
import { PracticeCard, PracticeGarden, PracticeResults, ProgressScreen, rangeText, RoundPicker, scienceTalk, type StageCoachSlot } from './screens/Practice.tsx'
import { progressOf } from './progress.ts'
import { newQuest, QUEST_DRAFT, questBroken, questStage, questStatus, questTestId, stageLabel, type QuestDraft } from './quest.ts'
import { QuestMap } from './screens/Quest.tsx'
import { ReviewList } from './screens/Review.tsx'
import { reviewKey, reviewQueue, speakingReview } from './review.ts'
import { aiChecked, type ReviewRecord } from './evidence.ts'
import { applySettings, readSettings, saveSettings, type Settings } from './settings.ts'
import { todayOf, type Step } from './today.ts'
import { Today } from './screens/Today.tsx'
import { About, Gate, HubShell, Overview, ReviewPlan, SettingsScreen, type Section } from './screens/ParentHub.tsx'
import { cardRange } from './content/practice.ts'
import { isWordRound, learnedWords, wordRound, wordsTotal } from './content/words.ts'
import { WordGarden } from './screens/Words.tsx'
import { BackupScreen, saveFamily } from './screens/Backup.tsx'
import { DeviceCheck } from './screens/DeviceCheck.tsx'
import { defaultModel, readCoach } from './speaking/coachSettings.ts'
import { coachEnabled } from './speaking/flag.ts'
import { useCoachOn } from './speaking/coachOn.ts'
import { storeAdapter } from './speaking/speakingAdapter.ts'
import type { CoachOpen } from './screens/Coach.tsx'
import { setLogScreen } from './log.ts'
import { parseHash, SECTION, toHash, type Route, type Screen } from './route.ts'

const store = createStore(browserBackend())
// Speaking Coach (p6-local-inference D3): its code, model list and worker load only when the flag is on and a grown-up opens it.
const CoachSetup = lazy(() => import('./screens/CoachSetup.tsx').then((m) => ({ default: m.CoachSetup })))
// The Coach area (p6-coach-ui-games UI-D2): its own chunk, with the rubrics and the evaluator.
const Coach = lazy(() => import('./screens/Coach.tsx').then((m) => ({ default: m.Coach })))
// Coach preview (p6-coach-ui-games UI-D1): docs/PHASE-6.html with simulated results, opened from Local Speaking Coach.
const StageCoach = lazy(() => import('./screens/Coach.tsx').then((m) => ({ default: m.StageCoach })))
const CoachPreview = lazy(() => import('./screens/CoachPreview.tsx').then((m) => ({ default: m.CoachPreview })))
// Parent Hub · Speaking report (p6-history-parent-hub D3): its own chunk, with the §7.3 numbers.
const SpeakingReport = lazy(() => import('./screens/SpeakingReport.tsx').then((m) => ({ default: m.SpeakingReport })))
// Mock Test 3–7 (mt37-pack3 D5): the part panel and the pack results, in their own chunk.
// The panel waits for the pack parts' own chunk too (mt37-packs-4-7 decision 1): opening a pack loads them.
const PackPanel = lazy(() => Promise.all([import('./screens/MockPack.tsx'), loadPacks()]).then(([m]) => ({ default: m.PackPanel })))
const PackResults = lazy(() => import('./screens/MockPack.tsx').then((m) => ({ default: m.PackResults })))
const coachWork = (f: (m: typeof import('./speaking/asr/asrClient.ts')) => void) => void import('./speaking/asr/asrClient.ts').then(f)
const rounds = new Map(allRounds().map((r) => [r.testId, r]))
type Menu = null | 'player' | 'edit' | 'gate' | 'check' | 'rounds' | 'updated'
/** Where a result opened from goes back to with its main button (quest stages), and that button's words. */
const RETURN = { review: 'Back to my list', report: 'Back to report', overview: 'Back to Overview', plan: 'Back to Review plan', history: 'Back to Results' } as const
/** 'pack': a part of a Mock Test 3–7 pack goes back to its panel ("Back to Mock Test N", mt37-pack3 D5). */
type ReturnTo = keyof typeof RETURN | 'pack' | null
/** The area screen a round belongs to: where its "Home" button goes (design D7). */
const areaOf = (testId: string): Screen =>
  testId === discoveryGarden.testId ? 'discovery' : testId.startsWith('quest-s') ? 'quest' : testId.startsWith('practice-') ? 'practice' : isWordRound(testId) ? 'words' : 'tests'
/** The tab's player (url-routing D5): kept for a reload of this tab only, so a new visit still asks who is playing. */
const ACTIVE = 'hk1:v1:active'
const tabPlayer = (id?: string) => {
  try {
    if (id === undefined) return sessionStorage.getItem(ACTIVE)
    sessionStorage.setItem(ACTIVE, id)
  } catch {} // no session storage: a reload asks who is playing, as before
  return null
}

export function App() {
  const [profiles, setProfiles] = useState<Profile[]>(() => store.read<Profile[]>('profiles') ?? [])
  const [screen, setScreen] = useState<Screen>(profiles.length ? 'players' : 'welcome')
  const [player, setPlayer] = useState<Profile | null>(null)
  /** testId -> the round in progress. Refs hold the latest values, so several actions in one event chain correctly. */
  const [drafts, setDraftsState] = useState<Record<string, Draft>>({})
  const draftsRef = useRef(drafts)
  /** The player's open Garden Quest (`draft:garden-quest`); its stages are built from its snapshot only. */
  const [quest, setQuestState] = useState<QuestDraft | null>(null)
  const questRef = useRef(quest)
  const setQuest = (q: QuestDraft | null) => {
    questRef.current = q
    setQuestState(q)
  }
  const [questError, setQuestError] = useState<string | null>(null)
  /** Pack parts with a draft of a version this build no longer has (design D3): kept on the device, never opened or replaced. */
  const [outdated, setOutdated] = useState<string[]>([])
  /**
   * A test, a practice round, or a stage of the open quest ('quest-s{k}'). Falls back to Discovery Garden when the quest is gone.
   * A pack part opens on the version its draft started with (design D3), a new round on the newest.
   */
  const contentOf = (id: string): Content => {
    if (packOf(id)) return packContent(id, draftsRef.current[id]?.contentVersion) as Content
    if (!id.startsWith('quest-s')) return tests.find((t) => t.testId === id) ?? rounds.get(id) ?? wordRound(id)!
    const c = questRef.current && questStage(questRef.current, Number(id.slice(7)))
    return c && !('error' in c) ? c : discoveryGarden
  }
  const [testId, setTestIdState] = useState(tests[0].testId)
  const testRef = useRef(testId)
  const content = contentOf(testId)
  const draft = drafts[testId] ?? null
  const current = () => draftsRef.current[testRef.current] ?? null
  const setDrafts = (all: Record<string, Draft>) => {
    draftsRef.current = all
    setDraftsState(all)
  }
  const putDraft = (id: string, d: Draft | null) => {
    const { [id]: _, ...rest } = draftsRef.current
    setDrafts(d ? { ...rest, [id]: d } : rest)
  }
  const select = (id: string) => {
    testRef.current = id
    setTestIdState(id)
  }
  const [menu, setMenu] = useState<Menu>(null)
  /** The Speaking Coach may listen for this player (flag, consent, browser, model): the AI ways in of Learn, Today and Garden Quest. */
  const coachOn = useCoachOn(store, player)
  /** What the Coach area opens on (a round from Learn or Today); `n` gives each request a fresh Coach. */
  const [coachOpen, setCoachOpen] = useState<{ open: CoachOpen | null; n: number }>({ open: null, n: 0 })
  /** The Coach area's nav sits in the header, between the logo and the app's buttons, as in docs/PHASE-6.html (G02). */
  const [coachNav, setCoachNav] = useState<HTMLDivElement | null>(null)
  const openCoach = (open: CoachOpen) => (setMenu(null), setCoachOpen((c) => ({ open, n: c.n + 1 })), setScreen('coach'))
  /** The Mock Test 3–7 pack whose panel is open on Practice Tests (or comes back when a part is left). */
  const [pack, setPack] = useState<string | null>(null)
  /** My results opened from "Other tries": the pack filter it starts on. */
  const [historyFilter, setHistoryFilter] = useState<string | undefined>(undefined)
  /** A practice test waiting on Get ready; its round starts only at Start test. */
  const [ready, setReady] = useState<{ testId: string; parentAttemptId?: string } | null>(null)
  const [viewing, setViewing] = useState<{ record: AttemptRecord; round: number } | null>(null)
  /** A quest result opened from My review list, Report, Overview or Review plan goes back there, not to the map. */
  const [returnTo, setReturnTo] = useState<ReturnTo>(null)
  /** Past the grown-up check. Any child screen (Garden, Welcome, Players) ends it, so the next "For parents" asks again. */
  const [inHub, setInHub] = useState(false)
  /** The Hub section a result's "Home" goes back to. */
  const [hubAt, setHubAt] = useState<Screen>('overview')
  /** A card of Today's plan to open straight away in My review list. */
  const [reviewStep, setReviewStep] = useState<Step['review'] | null>(null)
  /** "On my own" / "With a grown-up": for this visit only, never saved (D2). */
  const [together, setTogether] = useState(false)
  const [settings, setSettingsState] = useState<Settings>(() => readSettings(store))
  const changeSettings = (s: Settings) => setSettingsState(saveSettings(store, s))
  /** A submitted round that only lives in this page because the device refused to save it. */
  const [unsaved, setUnsaved] = useState<AttemptRecord | null>(null)
  const finishing = useRef(false)
  const [area, setArea] = useState<Lesson['area']>('speaking')
  const [lessonId, setLessonId] = useState<string | null>(null)
  /** The test round a "Practise this skill" / "Practise speaking" came from; new practice rounds link to it (design D4). Page state only. */
  const fromAttempt = useRef<string | null>(null)
  /** The lesson card that opened the round picker; closing the picker puts focus back on it. */
  const lessonCard = useRef<HTMLElement | null>(null)
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const status = store.status()

  useEffect(() => store.subscribe(rerender), [])
  // Speaking Coach (p6-local-inference D3, inventory G18/B02): a hidden page or another player starts a fresh epoch.
  useEffect(() => {
    let stop: (() => void) | undefined
    let gone = false
    if (coachEnabled()) coachWork((m) => (gone ? undefined : (stop = m.watchPage())))
    return () => void ((gone = true), stop?.())
  }, [])
  useEffect(() => {
    if (coachEnabled()) coachWork((m) => m.endCoachWork())
  }, [player?.profileId])
  useEffect(() => applySettings(settings), [settings])
  useEffect(() => setLogScreen(screen), [screen])
  useEffect(() => {
    if (screen !== 'coach') setCoachOpen((c) => (c.open ? { ...c, open: null } : c)) // back to the Coach later: its home, not that round again
  }, [screen])
  useEffect(() => {
    if (screen === 'garden' || screen === 'welcome' || screen === 'players') setInHub(false)
  }, [screen])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen]) // a new screen starts at its top, as in the prototypes
  useEffect(() => {
    if (screen === 'garden' || !player) fromAttempt.current = null
  }, [screen, player])
  useEffect(() => {
    if (!['tests', 'stage', 'play', 'results', 'pack-results'].includes(screen)) setPack(null) // the panel comes back only from its own parts
    if (screen !== 'history') setHistoryFilter(undefined)
  }, [screen])
  // The deadline is checked every second (which also redraws the clock), when the page shows again, and on entering a player.
  const expireLatest = useRef(expireDue)
  expireLatest.current = expireDue
  const timed = Object.values(drafts).some((d) => d.deadlineAt !== undefined)
  useEffect(() => {
    if (!timed) return
    const id = setInterval(() => {
      expireLatest.current()
      rerender()
    }, 1000)
    return () => clearInterval(id)
  }, [timed])
  useEffect(() => {
    const onShow = () => document.hidden || (expireLatest.current(), rerender()) // Today is worked out again
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [])
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      store.externalChange(e.key)
      if (e.key === PREFIX + 'settings') setSettingsState(readSettings(store)) // a grown-up changed them in another tab: apply here too
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function saveProfiles(list: Profile[]) {
    if (store.write('profiles', list) === 'stale') return false
    setProfiles(list)
    return true
  }

  /** The rounds in progress of these tests (and Speaking parts) for this player, and the pack parts whose version is gone. */
  function testDrafts(p: Profile, list: (Content | OralExam)[]) {
    const found: Record<string, Draft> = {}
    const gone: string[] = []
    for (const latest of list) {
      const saved = store.read<Draft>(draftKey(p.profileId, latest.testId))
      if (saved?.status !== 'in-progress' || !saved.answers || isSubmitted(store, saved)) continue
      // A pack part reopens on the version it started with (design D3); a version that is gone stays on the device, untouched.
      const c = packOf(latest.testId) ? packContent(latest.testId, saved.contentVersion) : latest
      if (!c) {
        gone.push(latest.testId)
        continue
      }
      // A Speaking part (OralExam) opens only when its card is still in it.
      const fits = !('cards' in c) || (saved.practice && saved.practice.card < (c as OralExam).cards.length)
      if (fits) found[c.testId] = upgradeDraft(saved, c as Content)
    }
    return { found, gone }
  }
  // The pack chunk failed when the player came in (verify): once a panel has loaded it, pick up the parts in progress it missed,
  // so the panel shows them and never starts a new round over one.
  useEffect(() => {
    if (!pack || !player) return
    let live = true
    void loadPacks().then(
      () => {
        if (!live) return
        const { found, gone } = testDrafts(player, [...packTests, ...oralExams].filter((c) => !draftsRef.current[c.testId]))
        if (Object.keys(found).length) setDrafts({ ...draftsRef.current, ...found })
        if (gone.some((id) => !outdated.includes(id))) setOutdated([...new Set([...outdated, ...gone])])
        expireDue()
      },
      () => {},
    )
    return () => void (live = false)
  }, [pack, player])

  function enter(p: Profile, packsFailed = false) {
    // A part of a pack in progress: its content chunk first, so Today, Continue and the clock see it (decision 1).
    const packDraft = packs.some((k) => [k.english, k.science, k.oral].some((id) => store.read(draftKey(p.profileId, id))))
    if (packDraft && !packsLoaded() && !packsFailed) return void loadPacks().then(() => enter(p), () => enter(p, true))
    const { found, gone } = testDrafts(p, [...allTests, ...oralExams])
    setOutdated(gone)
    // Practice rounds: one draft per round. A draft whose cards are no longer in its round stays on the device, unopened (design D6).
    // Word Garden rounds (word-garden-science) the same way: one draft per round.
    for (const k of [...store.keys(`${p.profileId}:draft:practice-`), ...store.keys(`${p.profileId}:draft:words-`)]) {
      const saved = store.read<Draft>(k)
      const r = saved && (rounds.get(saved.testId) ?? wordRound(saved.testId))
      const fits = r && saved.practice && saved.practice.card < r.cards.length && Object.keys(saved.practice.log).every((id) => r.cards.some((c) => c.id === id))
      if (fits && saved.status === 'in-progress' && saved.profileId === p.profileId && !isSubmitted(store, saved)) found[saved.testId] = saved
    }
    // Garden Quest: the snapshot, then the stage drafts of that quest only (design D1, D8).
    const qd = store.read<QuestDraft>(draftKey(p.profileId, QUEST_DRAFT))
    const q = qd?.profileId === p.profileId && Array.isArray(qd.snapshot?.stages) ? qd : null
    for (let k = 1; q && k <= 7; k++) {
      const saved = store.read<Draft>(draftKey(p.profileId, questTestId(k)))
      if (saved?.status === 'in-progress' && saved.quest?.questId === q.questId && saved.profileId === p.profileId && !isSubmitted(store, saved)) found[saved.testId] = saved
    }
    setQuest(q)
    setQuestError(null)
    tabPlayer(p.profileId)
    setPlayer(p)
    setDrafts(found)
    setScreen('garden')
    expireDue() // a round that ran out while the app was closed or another player was in
  }

  /** Saves every confirmed change straight away. */
  function commit(next: Draft) {
    if (store.status().stale || next === draftsRef.current[next.testId]) return
    store.write(draftKey(next.profileId, next.testId), next)
    putDraft(next.testId, next)
  }
  const act = (a: Action) => {
    const d = current()
    if (!d) return
    const now = Date.now()
    if (expired(d, now)) return expireDue(now) // no change after the deadline
    commit(applyAction(d, a, contentOf(d.testId), now))
  }

  /** Submits every timed round of this player that is past its deadline, through the same path as Finish. */
  function expireDue(now = Date.now()) {
    const due = Object.values(draftsRef.current).filter((d) => expired(d, now))
    if (!due.length || finishing.current) return
    finishing.current = true
    stopAudio() // the player saves its place first; that change is refused, as the round is over
    let open: string | null = null
    for (const d of due) {
      const res = submit(store, d, contentOf(d.testId), now, 'time-up')
      if (res === 'stale') continue // the out-of-date notice is showing
      if (!res.saved) setUnsaved(res.record)
      putDraft(d.testId, null)
      if (d.testId === testRef.current && screen === 'stage') open = res.record.attemptId
    }
    finishing.current = false
    if (open) {
      setMenu(null) // Check your work or Finish test? closes
      showRound(open)
    }
  }

  /** Before a new draft can overwrite the old one on the device, try once more to save the unsaved round. */
  function retryUnsaved() {
    if (unsaved && saveAgain(store, unsaved)) setUnsaved(null)
  }

  /** Opens the round in progress of this test (or starts one), at the saved place or at a stage. */
  function openStage(id = testRef.current, stageId?: string) {
    const c = contentOf(id)
    const had = draftsRef.current[id]
    expireDue()
    if (had && !draftsRef.current[id]) return showRound(had.attemptId) // its time ran out: show how it went
    if (!had && c !== discoveryGarden) return setReady({ testId: id })
    select(id)
    if (!current()) retryUnsaved()
    let d = current() ?? createDraft(player!.profileId, c)
    if (stageId) {
      const g = c.groups.find((x) => x.id === stageId)!
      d = applyAction(d, { type: 'go', stageId, question: firstOpenQuestion(g, d) }, c)
    }
    commit(d)
    setScreen('stage')
  }

  /** Opens the round in progress (or starts one; a new round links to the given or the latest round before it). */
  function openRound(id: string, parentAttemptId?: string) {
    select(id)
    if (!current()) {
      retryUnsaved()
      const parent = parentAttemptId ?? listAttempts(store, player!.profileId).find((x) => x.record.testId === id)?.record.attemptId
      const c = contentOf(id)
      const d = createDraft(player!.profileId, c, Date.now(), parent)
      commit(fromAttempt.current && d.practice && !('pack' in c) ? { ...d, practice: { ...d.practice, sourceAttemptId: fromAttempt.current } } : d)
    }
    setScreen('play')
  }
  function openLesson(l: Lesson) {
    const list = lessonRounds(l)
    if (list.length === 1 && !(coachOn && l.area === 'speaking')) return openRound(list[0].testId) // with the Coach: how to speak first
    // Safari does not focus a button on click, so fall back to the clicked card.
    const clicked = (window.event?.target as Element | undefined)?.closest?.('button')
    lessonCard.current = clicked ?? (document.activeElement as HTMLElement | null)
    setLessonId(l.id)
    setMenu('rounds')
  }
  /** A part from the pack panel (U9, U12–U13): English/Science through Get ready (a new round links to the latest), Speaking on its card. */
  function openPart(id: string) {
    if (outdated.includes(id)) return setMenu('updated') // never a new round over the kept draft (design D3)
    if ('pack' in contentOf(id)) return openRound(id)
    if (draftsRef.current[id]) return openStage(id)
    setReady({ testId: id, parentAttemptId: listAttempts(store, player!.profileId).find((x) => x.record.testId === id)?.record.attemptId })
  }
  /** "Home" in a part, or the main button of its result: Practice Tests with the pack's panel open again (U14, U17). */
  const backToPack = (testId: string) => (setPack(packOf(testId)!.pack), setScreen('tests'))
  const packLabel = (testId: string) => `Back to Mock Test ${packOf(testId)!.n}`
  /** A Mock Test 3–7 part this build does not carry (held back after a release, mt37-release 4.1): its rounds still open, never a new one. */
  const heldPart = (testId: string) => /^mock-test-\d+-/.test(testId) && !packOf(testId)
  // Learn's "Continue" banner: practice rounds only, never a quest stage or a mock test Speaking part (mt37-pack3 verify).
  const latestPractice = Object.values(drafts)
    .filter((d) => d.practice && !d.quest && !packOf(d.testId))
    .sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const continuePractice = latestPractice ? () => openRound(latestPractice.testId) : null
  const submitted = () => new Set(listAttempts(store, player!.profileId).map((x) => x.record.testId))
  /**
   * This player's Speaking tries while the Coach flag is on, or null when the player has none and no consent (p6-verification-pilot
   * verify V1): a player the Coach was never turned on for sees Practice progress and Review plan as in PHASE-3/5.
   */
  const speakingTries = () => {
    if (!coachEnabled()) return null
    const tries = storeAdapter(store).attempts(player!.profileId)
    return tries.length || readCoach(store, player!.profileId).enabled ? tries : null
  }
  /** With the Coach on, Practice progress also counts "Answer checked by AI", apart from Parent and Self (item-evidence). */
  const progress = () => {
    const tries = speakingTries()
    return progressOf(listAttempts(store, player!.profileId).map((x) => x.record), lessons, tries ? aiChecked(tries) : undefined)
  }
  /** From a test's results: the practice that follows links back to that round. */
  function practiseFrom(lesson?: Lesson) {
    fromAttempt.current = viewing!.record.attemptId
    if (lesson) return openLesson(lesson)
    setArea('speaking')
    setScreen('practice')
  }

  const records = () => listAttempts(store, player!.profileId).map((x) => x.record)
  const questNow = () => quest && questStatus(quest, records(), drafts)
  /** This player's review records (design D1): each saved once under its own key, never written over. */
  const reviews = () =>
    store
      .keys(`${player!.profileId}:review:`)
      .map((k) => store.read<ReviewRecord>(k))
      // A grown-up's Speaking report level (p6-history-parent-hub D1) is not a Garden Quest review: the Speaking report reads it.
      .filter((v): v is ReviewRecord => v?.profileId === player!.profileId && typeof v.at === 'number' && typeof v.itemId === 'string' && (v.kind as string) !== 'speaking-parent')
  /** Seeds, flowers and stickers: worked out from records every time, never saved (D1). */
  const garden = () => gardenOf(records(), reviews(), coachEnabled() ? { rounds: storeAdapter(store).rounds(player!.profileId), tries: storeAdapter(store).attempts(player!.profileId) } : undefined)
  const openQuest = () => (!quest || questNow()!.complete ? startQuest() : setScreen('quest'))
  /** A bed opens that stage of the open quest, else the latest result of the stage, else the map. */
  function openBed(k: number) {
    if (quest && !questNow()!.complete) return openQuestStage(k)
    const last = records().filter((r) => r.mode === 'quest' && r.quest?.stage === k).sort((a, b) => b.submittedAt - a.submittedAt)[0]
    if (last) return showRound(last.attemptId)
    openQuest()
  }
  function saveReview(r: ReviewRecord) {
    const key = reviewKey(r.profileId, r.reviewId)
    if (store.read(key)) return // ids are random: never write over a saved review
    store.write(key, r) // 'failed' keeps it in this page, with the can't-save notice
    rerender()
  }

  /**
   * "Start quest" / "New quest" / "Start a new quest" (design D4). The seed is drawn once and saved with the snapshot
   * before any stage opens. A quest that can't open is replaced, never deleted: its finished stages stay in history and
   * copies of its snapshot and unfinished stage drafts are kept under its quest id (no lockout, design D9).
   */
  function startQuest() {
    const pid = player!.profileId
    const old = questRef.current
    const made = newQuest(pid, records(), crypto.getRandomValues(new Uint32Array(1))[0], Date.now(), old, reviews())
    setScreen('quest')
    if ('error' in made) return setQuestError(made.error)
    setQuestError(null)
    if (old && !questStatus(old, records(), draftsRef.current).complete) {
      const keep: [string, unknown][] = [[draftKey(pid, `${QUEST_DRAFT}-${old.questId}`), old]]
      for (let k = 1; k <= 7; k++) {
        const d = draftsRef.current[questTestId(k)]
        if (d?.quest?.questId === old.questId) keep.push([draftKey(pid, `${questTestId(k)}-${old.questId}`), d])
      }
      if (keep.some(([key, data]) => store.write(key, data) === 'stale')) return
    }
    if (store.write(draftKey(pid, QUEST_DRAFT), made) === 'stale') return // 'failed' keeps it in this page, with the can't-save notice
    setDrafts(Object.fromEntries(Object.entries(draftsRef.current).filter(([, d]) => !d.quest)))
    setQuest(made)
  }

  /** A finished stage opens its results; an open one opens at its saved place, with no Get ready and no clock (D5). */
  function openQuestStage(k: number) {
    const done = questNow()?.stages[k - 1].record
    if (done) return showRound(done.attemptId)
    if ('error' in questStage(quest!, k)) return // the map shows it can't open
    const id = questTestId(k)
    select(id)
    if (!current()) {
      retryUnsaved()
      commit(createDraft(player!.profileId, contentOf(id)))
    }
    setScreen(current()?.practice ? 'play' : 'stage')
  }

  function finish() {
    const d = current()
    if (d && expired(d)) return expireDue()
    if (!d || finishing.current) return
    finishing.current = true
    const res = submit(store, d, contentOf(d.testId))
    finishing.current = false
    setMenu(null)
    if (res === 'stale') return // the out-of-date notice is showing
    setUnsaved(res.saved ? null : res.record)
    putDraft(d.testId, null)
    showRound(res.record.attemptId)
  }

  function showRound(attemptId: string, from: ReturnTo = null) {
    const found = listAttempts(store, player!.profileId).find((x) => x.record.attemptId === attemptId)
    if (!found) return
    setReturnTo(from)
    setViewing(found)
    setScreen('results')
  }

  function tryAgain() {
    const { testId: id, attemptId } = viewing!.record
    if (contentOf(id) !== discoveryGarden) return setReady({ testId: id, parentAttemptId: attemptId })
    startRound(id, attemptId)
  }

  function startRound(id: string, parentAttemptId?: string, mode?: Draft['mode']) {
    retryUnsaved()
    select(id)
    setReady(null)
    commit(createDraft(player!.profileId, contentOf(id), Date.now(), parentAttemptId, mode))
    setScreen('stage')
  }

  function leavePlayer(to: Screen) {
    // Every confirmed change is already saved; drop this player's state from the screen.
    stopAudio()
    setMenu(null)
    setReady(null)
    tabPlayer('')
    setPlayer(null)
    setOutdated([])
    setQuest(null)
    setQuestError(null)
    setDrafts({})
    setViewing(null)
    setReviewStep(null)
    setTogether(false)
    setScreen(to)
  }

  /** Name and progress of a round in progress, for Today and Overview. Never its answers (I02). */
  function describe(d: Draft) {
    const c = contentOf(d.testId)
    const round = rounds.get(d.testId)
    const title = d.quest ? `Garden Quest ${quest?.snapshot.questNo} · ${stageLabel(d.quest.stage)}` : round ? `${round.title} · ${rangeText(cardRange(round))}` : isWordRound(d.testId) ? `Word Garden · ${c.title}` : c.title
    const cards = 'cards' in c ? (c as PracticeRound).cards : null
    const progress = cards ? `${cards.filter((x) => outcome(x, d.practice?.log[x.id])).length}/${cards.length} done` : `${totalProgress(c, d)}/${totalItems(c)} answered`
    return { title, progress }
  }
  const practiceDone = (d: Draft) => {
    const cards = (contentOf(d.testId) as PracticeRound).cards
    return { done: cards.filter((x) => outcome(x, d.practice?.log[x.id])).length, total: cards.length }
  }
  const today = () =>
    todayOf({ drafts: Object.values(drafts), records: records(), reviews: reviews(), lessons, describe, now: Date.now(), together, speaking: speakingToday() })
  /** Today's Speaking Coach steps (7.2): its rounds in progress and the cards to practise again; none when the Coach can't listen. */
  const speakingToday = () => {
    if (!coachOn || !player) return null
    const a = storeAdapter(store)
    const review = speakingReview(a.attempts(player.profileId), a.marks(player.profileId), Date.now()).round.length
    return { open: a.drafts(player.profileId).map((d) => ({ roundId: d.roundId, title: d.title, n: d.position + 1, of: d.cards.length, updatedAt: d.updatedAt })), review }
  }
  /** Today's main button, a "See all" row or a plan step: each opens an activity that already exists (D3). */
  function openStep(s: Step) {
    if (s.kind === 'speak') return openCoach({ resume: s.roundId! })
    if (s.kind === 'speak-review') return openCoach({ source: { kind: 'review' } })
    const d = s.testId ? draftsRef.current[s.testId] : undefined
    if (s.review) {
      setReviewStep(s.review)
      return setScreen('review')
    }
    if (d?.quest) return openQuestStage(d.quest.stage)
    if (d && !d.practice) return openStage(d.testId)
    openRound(s.testId!)
  }
  /** The Hub section the grown-up check opens: the Coach's "Setup" goes to Local Speaking Coach (L2). */
  const gateTo = useRef<Section | null>(null)
  const openGate = (to: Section | null = null) => ((gateTo.current = to), setMenu('gate'))
  /** A spoken card as a Coach card in the round `roundId` (p6-coach-every-card D1): rounds of every area, mock Speaking, review list. */
  const stageCoach = (roundId: string) => (slot: StageCoachSlot) => (
    <Suspense fallback={<p>Loading…</p>}>
      <StageCoach store={store} player={player!} roundId={roundId} slot={slot} onSetup={() => openGate('Local Speaking Coach')} />
    </Suspense>
  )
  /** The Hub section open now (D6): Results, Practice progress and Quest report reuse their screens inside the Hub panel. */
  const hubSection = inHub ? (Object.keys(SECTION) as Section[]).find((k) => SECTION[k] === screen) : undefined
  const openSection = (s: Section) => (setHubAt(SECTION[s]), setScreen(SECTION[s]))
  /** A row of My results; opened from the Hub, the result's main button goes back to Results. */
  const openListed = (i: number) => {
    setReturnTo(hubSection ? 'history' : null)
    setViewing(listAttempts(store, player!.profileId)[i])
    setScreen('results')
  }
  /** Device check: the models chosen by players with the Coach on (offline readiness), and this player's model (its row). */
  const coachModels = () =>
    coachEnabled()
      ? {
          on: profiles.map((p) => readCoach(store, p.profileId)).filter((c) => c.enabled).map((c) => c.modelId!),
          shown: player ? readCoach(store, player.profileId).modelId! : defaultModel(),
        }
      : null
  const hubBack = () => setScreen(player ? 'garden' : profiles.length ? 'players' : 'welcome')

  // Page addresses (url-routing): state → URL in one effect (D3), URL → state through the openers a tap uses (D4).
  /** An address waiting for a player: the one this page loaded with, or a link opened before a player was chosen (D5). */
  const pending = useRef<Route | null>(parseHash(location.hash))
  /** The next URL write replaces instead of pushing: the address came from the URL itself (load, Back/Forward, a redirect). */
  const replaceNext = useRef(true)
  const place = toHash({ screen, area, pack, testId, attemptId: viewing?.record.attemptId, inHub, section: hubSection })
  useEffect(() => {
    // The gate keeps the Hub address it opened for (D7); a pending address keeps its place until a player is in.
    if (menu === 'gate' || pending.current) return
    if (location.hash !== place) history[replaceNext.current ? 'replaceState' : 'pushState'](null, '', place)
    replaceNext.current = false
  })
  /** Opens an address as the matching tap would (D4); one that can't open goes to its area screen (D6). */
  function go(r: Route) {
    replaceNext.current = true
    pending.current = null
    stopAudio()
    setMenu(null)
    setReady(null)
    rerender()
    if (r.to === 'parent' || (r.to === 'result' && r.hub)) return openHub(r.to === 'parent' ? r.section : 'Results', r.to === 'result' ? r.attemptId : undefined)
    if (r.to === 'screen' && (r.screen === 'players' || r.screen === 'welcome')) {
      // No player (a load): "Who’s playing today?" whenever there are players, as before; with one, Back leaves to that screen.
      return player ? leavePlayer(r.screen) : setScreen(profiles.length ? 'players' : 'welcome')
    }
    if (!player) return void (pending.current = r.to === 'home' || r.to === 'unknown' ? null : r)
    switch (r.to) {
      case 'learn':
        return (setArea(r.area), setScreen('practice'))
      case 'screen':
        if (r.screen === 'coach' && !(coachEnabled() && readCoach(store, player.profileId).enabled)) return (setArea('speaking'), setScreen('practice'))
        return setScreen(r.screen)
      case 'pack':
        if (!packs.some((p) => p.pack === r.pack)) return setScreen('tests')
        setPack(r.pack)
        return setScreen(r.results ? 'pack-results' : 'tests')
      case 'result':
        if (!listAttempts(store, player.profileId).some((x) => x.record.attemptId === r.attemptId)) return setScreen('history')
        return showRound(r.attemptId)
      case 'play':
        return openAddress(r.testId)
      default:
        return setScreen('garden')
    }
  }
  /** `#/play/{testId}`: the round in progress, Get ready, or a new practice round, as a tap opens them. */
  function openAddress(id: string) {
    if (id.startsWith('quest-s')) {
      const k = Number(id.slice(7))
      setScreen('quest')
      const now = questNow()
      return void (now && !now.complete && k >= 1 && k <= 7 && openQuestStage(k))
    }
    const part = packOf(id)
    if (part) {
      if (!packsLoaded()) return void loadPacks().then(() => goLatest.current({ to: 'play', testId: id }), () => setScreen('tests'))
      setPack(part.pack)
      setScreen('tests')
      return openPart(id)
    }
    if (tests.some((t) => t.testId === id)) return (setScreen(areaOf(id)), openStage(id))
    if (rounds.has(id) || wordRound(id)) return openRound(id)
    setScreen(heldPart(id) ? 'tests' : 'garden')
  }
  /** A Hub address: straight there inside an open Hub, else through the grown-up check (D7). */
  function openHub(s: Section, attemptId?: string) {
    const coach = s === 'Local Speaking Coach' || s === 'Speaking report'
    const ok = coach ? coachEnabled() && (!!player || s === 'Local Speaking Coach') : !!player || ['Backup', 'Device check', 'Settings', 'About'].includes(s)
    const to = ok ? s : player ? 'Overview' : 'Settings'
    // Open only while a Hub screen shows: `inHub` itself is cleared by an effect, which Back can outrun.
    if (!inHub || screen === 'garden' || screen === 'welcome' || screen === 'players') return openGate(to)
    if (attemptId && listAttempts(store, player!.profileId).some((x) => x.record.attemptId === attemptId)) return showRound(attemptId, 'history')
    openSection(to)
  }
  const goLatest = useRef(go)
  goLatest.current = go
  useEffect(() => {
    const p = profiles.find((x) => x.profileId === tabPlayer())
    if (p) return enter(p)
    if (pending.current) goLatest.current(pending.current) // no player: a Hub address opens the check, the rest waits for a player
  }, [])
  useEffect(() => {
    if (player && pending.current) goLatest.current(pending.current)
  }, [player])
  useEffect(() => {
    const onPop = () => goLatest.current(parseHash(location.hash))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const quarantinedPlayers = status.quarantined.includes('profiles')
  const viewedRound = viewing && rounds.get(viewing.record.testId)
  const talk = viewedRound ? scienceTalk(viewedRound) : undefined

  if (screen === 'coach-preview')
    return (
      <>
        <Backdrop variant="p6" />
        <Suspense fallback={<p>Loading…</p>}>
          <CoachPreview names={profiles.map((p) => p.displayName)} onExit={() => setScreen('coach-setup')} />
        </Suspense>
      </>
    )
  return (
    <>
      <Backdrop variant={screen === 'garden' || hubSection ? 'home' : screen === 'coach' ? 'p6' : 'scene'} />
      <header>
        {player ? (
          <button type="button" className="brand" aria-label="Little Explorer home" onClick={() => setScreen('garden')}>
            <Logo />
            <span className="brand-name">
              Little <em>Explorer</em>
            </span>
          </button>
        ) : (
          <div className="brand">
            <Logo />
            <span className="brand-name">
              Little <em>Explorer</em>
            </span>
          </div>
        )}
        {screen === 'coach' && player && coachEnabled() && <div className="p6 coach-nav" ref={setCoachNav} />}
        <div className="row">
          <button
            type="button"
            className="square"
            aria-pressed={settings.effects}
            aria-label={settings.effects ? 'Turn off sound effects' : 'Turn on sound effects'}
            onClick={() => changeSettings({ ...settings, effects: !settings.effects })}
          >
            <Icon name={settings.effects ? 'sound' : 'off'} />
          </button>
          <button type="button" className="pill" aria-label="For parents" onClick={() => openGate()}>
            <Icon name="people" />
            <span>For parents</span>
          </button>
          {player && (
            <button type="button" className="profile" aria-haspopup="dialog" aria-label={player.displayName} onClick={() => setMenu('player')}>
              <Avatar id={player.avatarId} />
              <span className="name">{player.displayName}</span>
              <Icon name="down" />
            </button>
          )}
        </div>
      </header>

      {status.stale && (
        <Notice>
          This page is out of date. Reload to keep going.{' '}
          <button type="button" className="flat" onClick={() => location.reload()}>
            Reload
          </button>
        </Notice>
      )}
      {status.ephemeral && (
        <Notice>
          This browser can’t save your work. Keep this page open. If you close or reload it, you’ll lose your changes.{' '}
          <button type="button" className="flat" onClick={() => void saveFamily(store)}>
            Save a backup file
          </button>
        </Notice>
      )}
      {player && outdated.length > 0 && (
        <Notice>
          This test was updated. Your answers are kept.{' '}
          <button type="button" className="flat" onClick={() => void saveFamily(store)}>
            Save a backup file
          </button>
        </Notice>
      )}
      {quarantinedPlayers && <Notice>We couldn’t open the saved list of players. It has been kept safe.</Notice>}
      {status.quarantined.some((k) => k !== 'profiles') && <Notice>We couldn’t open some saved work. It has been kept safe.</Notice>}

      {/* Hub · Local Speaking Coach: 'speaking-setup', as .coach-setup is CoachSetup's own root and main.coach the Coach area's */}
      <main className={screen === 'garden' ? 'garden p5' : hubSection ? `${screen === 'coach-setup' ? 'speaking-setup' : screen} hub p5` : screen === 'coach' ? 'coach p6' : screen}>
        {screen === 'welcome' && (
          <Welcome
            profiles={profiles}
            ephemeral={status.ephemeral}
            onCreate={(p) => saveProfiles([...profiles, p]) && enter(p)}
            onEnter={enter}
            onChoose={() => setScreen('players')}
          />
        )}
        {screen === 'players' && <Players profiles={profiles} ephemeral={status.ephemeral} onEnter={enter} onAdd={() => setScreen('welcome')} />}
        {screen === 'garden' && player && (
          <Home
            player={player}
            today={<Today today={today()} together={together} onTogether={setTogether} onStep={openStep} saved={!status.ephemeral} />}
            garden={garden()}
            onMyGarden={() => setScreen('my-garden')}
            onLearn={() => setScreen('practice')}
            onQuest={() => setScreen('quest')}
            onTests={() => setScreen('tests')}
          />
        )}
        {screen === 'discovery' && player && (
          <Garden
            player={player}
            drafts={drafts}
            onOpen={openStage}
            onReview={() => {
              select(discoveryGarden.testId)
              setMenu('check')
            }}
            onHistory={() => setScreen('history')}
            onHome={() => setScreen('practice')}
          />
        )}
        {screen === 'tests' && player && (
          <Tests
            player={player}
            drafts={drafts}
            submitted={submitted()}
            onOpen={openStage}
            onPack={setPack}
            onHistory={() => setScreen('history')}
            onHome={() => setScreen('garden')}
          />
        )}
        {screen === 'pack-results' && player && pack && (
          <Suspense fallback={<p>Loading…</p>}>
            <PackResults
              pack={packs.find((p) => p.pack === pack)!}
              list={listAttempts(store, player.profileId)}
              onOpen={(id) => showRound(id, 'pack')}
              onOther={(id) => (setHistoryFilter(partTitle(id)), setScreen('history'))}
              onBack={() => setScreen('tests')}
            />
          </Suspense>
        )}
        {screen === 'quest' && player && (
          <QuestMap
            name={player.displayName}
            quest={quest}
            status={questNow()}
            error={questError}
            broken={!!quest && questBroken(quest)}
            onStart={startQuest}
            onStage={openQuestStage}
            onHome={() => setScreen('garden')}
            onHistory={() => setScreen('history')}
            onReview={() => setScreen('review')}
            onGarden={() => setScreen('my-garden')}
            garden={garden()}
            reviewCount={Object.values(reviewQueue(records(), reviews(), Date.now())).flat().length}
          />
        )}
        {screen === 'my-garden' && player && (
          <MyGarden garden={garden()} questLabel={questLabel(questNow())} onBed={openBed} onQuest={openQuest} onHome={() => setScreen('garden')} />
        )}
        {screen === 'review' && player && (
          <ReviewList
            key={reviewStep?.itemId}
            coach={coachOn ? stageCoach : undefined}
            queue={reviewQueue(records(), reviews(), Date.now())}
            reviews={reviews()}
            onSave={saveReview}
            initial={reviewStep}
            onClose={() => (setReviewStep(null), setScreen('garden'))}
            onResult={(id) => (setReviewStep(null), showRound(id, 'review'))}
            onMap={() => setScreen('quest')}
            onPractice={() => setScreen('practice')}
          />
        )}
        {screen === 'practice' && player && (
          <PracticeGarden
            name={player.displayName}
            resume={latestPractice ? { title: describe(latestPractice).title, ...practiceDone(latestPractice) } : null}
            discovery={totalProgress(discoveryGarden, drafts[discoveryGarden.testId] ?? null)}
            discoveryTotal={totalItems(discoveryGarden)}
            onDiscovery={() => setScreen('discovery')}
            words={learnedWords(records()).size}
            wordsTotal={wordsTotal}
            onWords={() => setScreen('words')}
            drafts={drafts}
            submitted={submitted()}
            area={area}
            onArea={setArea}
            onLesson={openLesson}
            onContinue={continuePractice}
            onHome={() => setScreen('garden')}
            seeds={progress().seeds}
            onProgress={() => setScreen('progress')}
          />
        )}
        {screen === 'words' && player && (
          <WordGarden learned={learnedWords(records())} total={wordsTotal} drafts={drafts} submitted={submitted()} onRound={openRound} onHome={() => setScreen('practice')} />
        )}
        {screen === 'progress' && player && !hubSection && <ProgressScreen progress={progress()} onLesson={openLesson} onBack={() => setScreen('practice')} />}
        {screen === 'play' && player && draft?.practice && (
          <PracticeCard
            round={contentOf(testId) as PracticeRound}
            draft={draft}
            act={act}
            onHome={() => (packOf(testId) ? backToPack(testId) : setScreen(draft.quest ? 'quest' : isWordRound(testId) ? 'words' : 'practice'))}
            onFinish={finish}
            coach={coachOn ? stageCoach(draft.attemptId) : undefined}
          />
        )}
        {screen === 'stage' && player && draft && (
          <Stage content={content} draft={draft} act={act} onGarden={() => (packOf(testId) ? backToPack(testId) : setScreen(draft.quest ? 'quest' : areaOf(testId)))} onCheck={() => setMenu('check')} />
        )}
        {screen === 'results' && player && viewing?.record.cards && (
          <PracticeResults
            record={viewing.record}
            round={viewing.round}
            unsaved={unsaved?.attemptId === viewing.record.attemptId}
            hasDraft={!!drafts[viewing.record.testId]}
            onSaveAgain={retryUnsaved}
            onHistory={() => setScreen('history')}
            onHome={() => setScreen(inHub ? hubAt : viewing.record.quest ? 'garden' : isWordRound(viewing.record.testId) ? 'words' : 'practice')}
            onMain={() => (returnTo && returnTo !== 'pack' ? setScreen(returnTo) : packOf(viewing.record.testId) ? backToPack(viewing.record.testId) : heldPart(viewing.record.testId) ? setScreen('history') : viewing.record.quest ? setScreen('quest') : openRound(viewing.record.testId, viewing.record.attemptId))}
            onScienceTalk={talk && (() => openLesson(talk))}
            seeded={(viewing.record.quest ? garden().seeded : progress().seededAttempts).has(viewing.record.attemptId)}
            mainLabel={returnTo && returnTo !== 'pack' ? RETURN[returnTo] : packOf(viewing.record.testId) ? packLabel(viewing.record.testId) : heldPart(viewing.record.testId) ? 'My results' : undefined}
            onPractise={(id: string) => practiseFrom(lessons.find((l) => l.id === id))}
            onPractiseSpeaking={coachOn ? () => (setMenu(null), setScreen('coach')) : undefined}
          />
        )}
        {screen === 'results' && player && viewing && !viewing.record.cards && (
          <Results
            record={viewing.record}
            round={viewing.round}
            unsaved={unsaved?.attemptId === viewing.record.attemptId}
            hasDraft={!!drafts[viewing.record.testId]}
            onSaveAgain={retryUnsaved}
            onHistory={() => setScreen('history')}
            onHome={() => setScreen(inHub ? hubAt : viewing.record.quest ? 'garden' : areaOf(viewing.record.testId))}
            onMain={() => (returnTo && returnTo !== 'pack' ? setScreen(returnTo) : packOf(viewing.record.testId) ? backToPack(viewing.record.testId) : heldPart(viewing.record.testId) ? setScreen('history') : viewing.record.quest ? setScreen('quest') : drafts[viewing.record.testId] ? openStage(viewing.record.testId) : tryAgain())}
            seeded={!!viewing.record.quest && garden().seeded.has(viewing.record.attemptId)}
            mainLabel={returnTo && returnTo !== 'pack' ? RETURN[returnTo] : packOf(viewing.record.testId) ? packLabel(viewing.record.testId) : heldPart(viewing.record.testId) ? 'My results' : undefined}
            practised={listAttempts(store, player.profileId).filter((x) => x.record.sourceAttemptId === viewing.record.attemptId)}
            onOpen={showRound}
            onPractise={(id) => practiseFrom(lessons.find((l) => l.id === id))}
            onPractiseSpeaking={() => practiseFrom()}
          />
        )}
        {screen === 'history' && player && !hubSection && <History key={historyFilter ?? 'All'} initial={historyFilter} list={listAttempts(store, player.profileId)} onOpen={openListed} onHome={() => setScreen('garden')} />}
        {screen === 'coach' && player && coachEnabled() && (
          <Suspense fallback={<p>Loading…</p>}>
            <Coach
              key={`${player.profileId}-${coachOpen.n}`}
              open={coachOpen.open}
              navSlot={coachNav}
              store={store}
              player={player}
              quest={quest?.snapshot ?? null}
              // "For parents" / "Review my cards": the Speaking report; "Setup": Local Speaking Coach (both through the check, L2).
              onGate={(to) => openGate(to === 'setup' ? 'Local Speaking Coach' : 'Speaking report')}
              onDecks={() => (setArea('speaking'), setScreen('practice'))}
            />
          </Suspense>
        )}
        {hubSection && (
          <HubShell player={player} section={hubSection} onSection={openSection} onBack={hubBack}>
            {screen === 'overview' && player && <Overview today={today()} recent={records().slice(0, 5)} garden={garden()} onOpen={(id) => showRound(id, 'overview')} />}
            {screen === 'history' && player && <History list={listAttempts(store, player.profileId)} onOpen={openListed} />}
            {screen === 'progress' && player && <ProgressScreen progress={progress()} onLesson={openLesson} />}
            {screen === 'report' && player && <Report report={questReport(records(), reviews(), Date.now())} onRow={(id) => showRound(id, 'report')} />}
            {screen === 'plan' && player && (
              <ReviewPlan
                queue={reviewQueue(records(), reviews(), Date.now())}
                records={records()}
                reviews={reviews()}
                progress={progress()}
                now={Date.now()}
                onOpen={(id) => showRound(id, 'plan')}
                speaking={speakingTries() ? speakingReview(speakingTries()!, storeAdapter(store).marks(player.profileId), Date.now()) : null}
              />
            )}
            {screen === 'backup' && <BackupScreen store={store} player={player} profiles={profiles} onRestored={() => setProfiles(store.read<Profile[]>('profiles') ?? [])} />}
            {screen === 'coach-setup' && (
              <Suspense fallback={<p>Loading…</p>}>
                <CoachSetup key={player?.profileId ?? ''} store={store} player={player} onPreview={() => setScreen('coach-preview')} onBack={() => (setInHub(false), player ? setScreen('coach') : (setArea('speaking'), setScreen('practice')))} />
              </Suspense>
            )}
            {screen === 'speaking-report' && player && coachEnabled() && (
              <Suspense fallback={<p>Loading…</p>}>
                <SpeakingReport key={player.profileId} store={store} player={player} onSettings={() => openSection('Local Speaking Coach')} />
              </Suspense>
            )}
            {screen === 'device' && <DeviceCheck settings={settings} coachModels={coachModels()} />}
            {screen === 'settings' && <SettingsScreen settings={settings} onChange={changeSettings} />}
            {screen === 'about' && <About />}
          </HubShell>
        )}
      </main>

      {menu === 'updated' && (
        <Dialog title="This test was updated." onClose={() => setMenu(null)}>
          <p>Your answers are kept.</p>
          <button type="button" className="outline" onClick={() => void saveFamily(store)}>
            Save a backup file
          </button>
        </Dialog>
      )}
      {menu === 'check' && player && draft && (
        <Dialog title="Check your work" onClose={() => setMenu(null)}>
          <CheckAnswers
            content={content}
            draft={draft}
            onOpen={(id) => {
              setMenu(null)
              openStage(testId, id)
            }}
            onFinish={finish}
            onBack={() => setMenu(null)}
          />
        </Dialog>
      )}
      {ready && player && (
        <Ready
          content={contentOf(ready.testId)}
          onStart={(mode) => startRound(ready.testId, ready.parentAttemptId, mode)}
          onBack={() => {
            stopAudio() // the speaker test, if it is still playing
            setReady(null)
          }}
        />
      )}
      {pack && screen === 'tests' && !ready && player && (
        <Suspense fallback={null}>
          <PackPanel
            pack={packs.find((p) => p.pack === pack)!}
            drafts={drafts}
            list={listAttempts(store, player.profileId)}
            onPart={openPart}
            onResults={(id) => showRound(id, 'pack')}
            onOverview={() => setScreen('pack-results')}
            // Focus goes back to the pack's card, also when the panel came back from a part (U22; Safari does not focus a clicked button).
            onClose={() => (setPack(null), setTimeout(() => document.querySelector<HTMLElement>(`[data-pack="${pack}"]`)?.focus()))}
          />
        </Suspense>
      )}
      {menu === 'rounds' && player && lessonId && (
        <Dialog title={lessons.find((l) => l.id === lessonId)!.title} onClose={() => (setMenu(null), setTimeout(() => lessonCard.current?.focus()))}>
          <RoundPicker
            lesson={lessons.find((l) => l.id === lessonId)!}
            drafts={drafts}
            submitted={submitted()}
            onRound={(id) => (setMenu(null), openRound(id))}
            coach={coachOn && lessons.find((l) => l.id === lessonId)!.area === 'speaking' ? (r) => openCoach({ source: { kind: 'lesson', lessonId: r.lessonId, round: r.round } }) : undefined}
          />
        </Dialog>
      )}
      {menu === 'player' && player && (
        <Dialog title={player.displayName} onClose={() => setMenu(null)}>
          <button type="button" className="person" onClick={() => leavePlayer('players')}>
            <Icon name="people" />
            <span>Switch player</span>
          </button>
          <button type="button" className="person" onClick={() => leavePlayer('welcome')}>
            <Icon name="plus" />
            <span>Add a player</span>
          </button>
          <button type="button" className="person" onClick={() => setMenu('edit')}>
            <Icon name="edit" />
            <span>Change my name or buddy</span>
          </button>
          <button type="button" className="person" onClick={() => openGate()}>
            <Icon name="shield" />
            <span>For parents</span>
          </button>
        </Dialog>
      )}
      {menu === 'edit' && player && (
        <Dialog title="Change my name or buddy" onClose={() => setMenu(null)}>
          <ProfileForm
            initialName={player.displayName}
            initialAvatar={player.avatarId}
            submitLabel="Save"
            onSubmit={(name, avatar) => {
              const edited = editProfile(player, name, avatar)!
              if (saveProfiles(profiles.map((p) => (p.profileId === edited.profileId ? edited : p)))) setPlayer(edited)
              setMenu(null)
            }}
          />
        </Dialog>
      )}
      {menu === 'gate' && (
        <Gate
          onClose={() => setMenu(null)}
          onPass={() => {
            stopAudio()
            setMenu(null)
            setInHub(true)
            openSection(gateTo.current ?? (player ? 'Overview' : 'Settings'))
          }}
        />
      )}
    </>
  )
}
