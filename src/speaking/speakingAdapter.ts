// Speaking storage. memoryAdapter (p6-inventory-compat): the contract in memory, for tests. storeAdapter (p6-coach-ui-games
// UI-D5): the same rules through src/storage.ts — one write per attemptId, never overwritten. p6-history-parent-hub 2.2: a
// second commit of the same attemptId (Next twice, a repeated callback, another tab) is skipped and reported `ok`; another
// tab's change is the store's `stale` (revision check), and a refused write stays in this page (`failed`, never deleted).
import type { Store, WriteResult } from '../storage.ts'
import type { CommitResult, SpeakingAttemptV1 } from './contracts.ts'
import type { CardResult } from './game/coachController.ts'
import type { RoundSource } from './game/games.ts'

export function memoryAdapter() {
  const attempts = new Map<string, SpeakingAttemptV1>()
  let revision = 0
  return {
    revision: () => String(revision),
    read: (attemptId: string) => attempts.get(attemptId),
    async commitAttempt(attempt: SpeakingAttemptV1, expectedRevision: string): Promise<CommitResult> {
      if (expectedRevision !== String(revision)) return { ok: false, error: 'stale' }
      if (attempts.has(attempt.attemptId)) return { ok: false, error: 'duplicate' }
      attempts.set(attempt.attemptId, structuredClone(attempt))
      return { ok: true, revision: String(++revision) }
    },
  }
}

// ---------- The app's adapter (p6-coach-ui-games UI-D5): writes through src/storage.ts ----------

/**
 * A stored try: the §7.1 attempt plus the policy version it was judged under (rubricVersion is in the attempt) and how long
 * the recognition took (Tech reliability, §7.3). Its `safeTranscript` is never set: saved text lives at `…:speak-text:`.
 */
export type StoredAttempt = SpeakingAttemptV1 & { policyVersion: string; processingMs?: number }
/** "Save speaking text" (D7): the short checked text of one try, kept apart so the try itself stays immutable. */
export interface SpeakText { profileId: string; attemptId: string; text: string }
export type Level = 'own' | 'help' | 'practice'
/**
 * A grown-up's level for one card of one round (p6-history-parent-hub D1): a new review record at `…:review:{reviewId}`,
 * written once, never over the round or its tries. The AI's verdict at that moment is kept beside it.
 */
export interface ParentMark {
  schemaVersion: 1
  kind: 'speaking-parent'
  reviewId: string
  profileId: string
  /** The round (`…:attempt:` / `…:draft:speak-` / Garden Quest stage) the card was spoken in. */
  attemptId: string
  itemId: string
  level: Level
  outcome: 'independent' | 'help'
  aiVerdict: string
  at: number
}
export const isMark = (v: unknown): v is ParentMark => (v as ParentMark)?.kind === 'speaking-parent' && typeof (v as ParentMark).at === 'number' && typeof (v as ParentMark).itemId === 'string'
export const speakKey = (profileId: string, attemptId: string) => `${profileId}:speak:${attemptId}`
export const speakTextKey = (profileId: string, attemptId: string) => `${profileId}:speak-text:${attemptId}`
export const speakDraftKey = (profileId: string, roundId: string) => `${profileId}:draft:speak-${roundId}`
const roundKey = (profileId: string, roundId: string) => `${profileId}:attempt:${roundId}`

/**
 * An unfinished Coach round at `…:draft:speak-{roundId}`, saved after every confirmed action (Next, Skip, Save & exit).
 * `attemptId`, `testId`, `status` and an empty `answers` give it the shape a schemaVersion 1 backup checks for a draft.
 */
export interface SpeakDraft {
  attemptId: string
  testId: string
  status: 'in-progress' | 'submitted'
  answers: Record<string, never>
  profileId: string
  roundId: string
  source: RoundSource
  title: string
  cards: { id: string; title: string }[]
  /** The card being worked on: reopening goes to its Ready (no audio comes back, §7.2.6). */
  position: number
  results: Record<string, CardResult>
  contentVersion: string
  startedAt: number
  updatedAt: number
}

/**
 * A finished round at `…:attempt:{roundId}`, written once (UI-D5). `mode: 'speaking'` keeps it out of the Phase 1–5 lists
 * (listAttempts); `answers`, an empty `score` and `groups` give it the shape a schemaVersion 1 backup checks. AI results
 * never change On my own / With help: each card is `not-assessed` with the AI's verdict beside it.
 */
export interface SpeakRound {
  attemptId: string
  profileId: string
  testId: string
  title: string
  mode: 'speaking'
  contentVersion: string
  rubricVersion: string
  policyVersion: string
  source: RoundSource
  startedAt: number
  submittedAt: number
  answers: Record<string, never>
  score: { correct: 0; total: 0; wrong: 0; blank: 0 }
  groups: []
  cards: { id: string; title: string; outcome: 'not-assessed'; ai: Pick<CardResult, 'verdict' | 'scope' | 'attemptIds'>; mode: CardResult['mode']; hintBeforeAttempt: boolean; skipped: boolean }[]
}

export function storeAdapter(store: Store) {
  /** This player's tries, oldest first (technical problems included). */
  const attempts = (profileId: string) =>
    store.keys(`${profileId}:speak:`).map((k) => store.read<StoredAttempt>(k))
      .filter((a): a is StoredAttempt => a?.profileId === profileId && typeof a.itemId === 'string' && typeof a.completedAt === 'string' && typeof a.assessment?.verdict === 'string')
      .sort((a, b) => a.completedAt.localeCompare(b.completedAt) || a.sequence - b.sequence)
  return {
    /**
     * One write per attemptId, never over a saved one: the same id again is skipped and `ok` (idempotent, 2.2). 'stale':
     * another tab changed it; 'failed' keeps it in this page (the store's can't-save notice). Nothing is deleted.
     */
    commitAttempt(attempt: StoredAttempt): CommitResult {
      const key = speakKey(attempt.profileId, attempt.attemptId)
      if (store.read(key)) return { ok: true, revision: '1' }
      const r = store.write(key, attempt)
      return r === 'ok' ? { ok: true, revision: '1' } : { ok: false, error: r === 'stale' ? 'stale' : 'failed' }
    },
    attempts,
    /** Item id → its latest verdict (technical problems left out): what the next round is chosen from. */
    history(profileId: string): Map<string, SpeakingAttemptV1['assessment']['verdict']> {
      return new Map(attempts(profileId).filter((a) => a.assessment.verdict !== 'technical-error').map((a) => [a.itemId, a.assessment.verdict]))
    },
    /** This player's finished Coach rounds. */
    rounds(profileId: string): SpeakRound[] {
      return store.keys(`${profileId}:attempt:`).map((k) => store.read<SpeakRound>(k)).filter((r): r is SpeakRound => r?.mode === 'speaking' && r.profileId === profileId && Array.isArray(r.cards))
    },
    /** This player's grown-up levels (D1), oldest first. */
    marks: (profileId: string): ParentMark[] =>
      store.keys(`${profileId}:review:`).map((k) => store.read<ParentMark>(k)).filter((m): m is ParentMark => isMark(m) && m.profileId === profileId).sort((a, b) => a.at - b.at),
    /** "Save speaking text" (D7): written once next to its try, text only. */
    saveText: (t: SpeakText): WriteResult => (store.read(speakTextKey(t.profileId, t.attemptId)) ? 'ok' : store.write(speakTextKey(t.profileId, t.attemptId), t)),
    /** "Clear saved speaking text": this player's `speak-text:` keys only. */
    clearText: (profileId: string) => store.clearSpeakText(profileId),
    /** This player's open rounds, the latest first. */
    drafts(profileId: string): SpeakDraft[] {
      return store.keys(`${profileId}:draft:speak-`).map((k) => store.read<SpeakDraft>(k))
        .filter((d): d is SpeakDraft => d?.profileId === profileId && d.status === 'in-progress' && Array.isArray(d.cards) && typeof d.position === 'number' && !store.read(roundKey(profileId, d.roundId)))
        .sort((a, b) => b.updatedAt - a.updatedAt)
    },
    saveDraft: (d: SpeakDraft): WriteResult => store.write(speakDraftKey(d.profileId, d.roundId), d),
    /** The round record first, then the draft marked submitted. Never over a saved record: finishing it again is `ok`. */
    finishRound(d: SpeakDraft, rubricVersion: string, policyVersion: string, now: number): WriteResult {
      const key = roundKey(d.profileId, d.roundId)
      if (store.read(key)) return 'ok'
      const record: SpeakRound = {
        attemptId: d.roundId, profileId: d.profileId, testId: d.testId, title: d.title, mode: 'speaking', contentVersion: d.contentVersion, rubricVersion, policyVersion,
        source: d.source, startedAt: d.startedAt, submittedAt: now, answers: {}, score: { correct: 0, total: 0, wrong: 0, blank: 0 }, groups: [],
        cards: d.cards.map((c) => {
          const r = d.results[c.id]
          return { id: c.id, title: c.title, outcome: 'not-assessed', ai: { verdict: r?.verdict ?? 'skipped', scope: r?.scope ?? 'none', attemptIds: r?.attemptIds ?? [] }, mode: r?.mode ?? 'local-ai', hintBeforeAttempt: !!r?.hintBeforeAttempt, skipped: !r || r.skipped }
        }),
      }
      const w = store.write(key, record)
      if (w === 'ok') store.write(speakDraftKey(d.profileId, d.roundId), { ...d, status: 'submitted', updatedAt: now })
      return w
    },
  }
}
export type SpeakingStore = ReturnType<typeof storeAdapter>
