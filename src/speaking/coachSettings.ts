// Speaking Coach consent per player (p6-local-inference D6, inventory B01): `hk1:v1:{profileId}:coach`, Off by default,
// turned on only in Parent Hub. Holds the switch, the chosen model, "Save speaking text" (Off until p6-history-parent-hub)
// and when a grown-up turned it on. No name, no voice data. Not in backups (backup.ts exports draft/attempt/review only):
// turning it on again after a restore is the grown-up's choice on that device. The model pack itself is per device.
import type { Store } from '../storage.ts'
import { deviceRule } from './asr/backend.ts'
import type { CoachProfileSettings } from './contracts.ts'

export const coachKey = (profileId: string) => `${profileId}:coach`
/** The models of speaking-models.lock.json (a test keeps them equal), kept here so the lock stays out of the app's first download. */
export const MODEL_IDS = ['Xenova/whisper-base.en', 'Xenova/whisper-tiny.en']
export const defaultModel = () => deviceRule().model

/** Missing or damaged → Off, with the device policy's model. Never throws. */
export function readCoach(store: Store, profileId: string): CoachProfileSettings {
  const s = store.read<Partial<CoachProfileSettings>>(coachKey(profileId))
  const ok = !!s && typeof s === 'object' && typeof s.enabled === 'boolean'
  return {
    enabled: ok && s!.enabled === true,
    modelId: ok && MODEL_IDS.includes(s!.modelId as string) ? (s!.modelId as string) : defaultModel(),
    saveText: false,
    consentAt: ok && typeof s!.consentAt === 'string' ? s!.consentAt : null,
  }
}

/** Saved through the store (revision check, the usual warning when the device refuses). */
export function saveCoach(store: Store, profileId: string, next: CoachProfileSettings) {
  const consentAt = next.enabled ? (next.consentAt ?? new Date().toISOString()) : null
  return store.write(coachKey(profileId), { ...next, saveText: false, consentAt })
}

/** The Coach may listen only when all of these hold (D6); otherwise the existing Speak together / self-rating paths. */
export const coachAvailable = (a: { flag: boolean; settings: CoachProfileSettings; ready: boolean; supported: boolean }) =>
  a.flag && a.settings.enabled && a.ready && a.supported
