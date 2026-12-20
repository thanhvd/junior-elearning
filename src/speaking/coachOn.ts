// May the Coach listen for this player right now (p6-local-inference D6, `coachAvailable`)? The app flag, the player's
// consent, a browser that can run it, and a model pack that is saved here (or ready in memory). Decides whether Learn,
// Today and Garden Quest show any AI way in (p6-coach-ui-games 7.1–7.3); any of them off → the Phase 1–5 screens.
// The model cache code loads only once the flag and the consent are on, so it stays out of the first download.
import { useEffect, useState } from 'react'
import type { Profile } from '../profiles.ts'
import type { Store } from '../storage.ts'
import { coachAvailable, readCoach } from './coachSettings.ts'
import { coachEnabled } from './flag.ts'
import { fakeAsr } from './testSeam.ts'

export function useCoachOn(store: Store, player: Profile | null): boolean {
  const settings = player && coachEnabled() ? readCoach(store, player.profileId) : null
  const id = settings?.enabled ? settings.modelId! : null
  /** The model id found ready (saved complete, or warm), with whether this browser can run the Coach. */
  const [found, setFound] = useState<{ id: string; ok: boolean } | null>(null)
  useEffect(() => {
    if (!id) return
    if (fakeAsr()) return setFound({ id, ok: true })
    let live = true
    let off = () => {}
    void import('./asr/modelCache.ts').then((m) => {
      if (!live) return
      const set = (ok: boolean) => live && setFound({ id, ok: ok && m.supported() })
      const saved = () => void m.complete(id).then(set, () => set(false))
      off = m.subscribeModels(() => {
        const st = m.modelState(id)?.state
        if (st === 'ready') set(true)
        else if (st === 'not-downloaded' || st === 'cancelled' || st === 'error' || st === 'unavailable') set(false)
      })
      if (m.modelState(id)?.state === 'ready') set(true)
      else saved()
    })
    return () => void ((live = false), off())
  }, [id])
  return !!settings && coachAvailable({ flag: true, settings, supported: found?.id === id && found.ok, ready: found?.id === id && found.ok })
}
