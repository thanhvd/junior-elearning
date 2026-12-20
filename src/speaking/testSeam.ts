// FAKE speech recognition for tests only (p6-coach-ui-games UI-D7). Active only on the dev server or in a build made with
// VITE_COACH_FAKE=1 (never the deploy build: release-check fails on that variable and on the name below in dist/). In any
// other build the condition is the constant false, so this code and the global's name are dropped. A test sets
// window.__coachFakeAsr before the app loads; its replies stand in for Whisper (the microphone, the silence gate, the
// rubrics and the policy still run). Every reply is labelled FAKE in its evidence (revision, engine).
export interface FakeAsr {
  label: 'FAKE'
  /** What "was heard" for this item; `modelId` may claim a real model so its calibrated cohort applies (tests of verdicts). */
  reply(itemId: string): string | { rawText: string; modelId?: string }
  /** How long "Checking your answer…" stays (default 400 ms); screenshots of Checking hold it longer. */
  delayMs?: number
}

export function fakeAsr(): FakeAsr | null {
  if (!(import.meta.env.DEV || import.meta.env.VITE_COACH_FAKE === '1')) return null
  const f = (globalThis as { __coachFakeAsr?: FakeAsr }).__coachFakeAsr
  return f?.label === 'FAKE' ? f : null
}
