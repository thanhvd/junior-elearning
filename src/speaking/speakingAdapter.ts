// Speaking storage adapter, placeholder (p6-inventory-compat): commits into memory with the contract the real adapter
// keeps when it writes through src/storage.ts (p6-coach-ui-games / p6-history-parent-hub): one write per attemptId,
// never overwritten, refused when the caller's revision is stale.
import type { CommitResult, SpeakingAttemptV1 } from './contracts.ts'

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
