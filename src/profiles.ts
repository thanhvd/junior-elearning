export const AVATARS = ['fox', 'rabbit', 'panda', 'cat'] as const
export type AvatarId = (typeof AVATARS)[number]
export const NAME_MAX = 28

export interface Profile {
  profileId: string
  displayName: string
  normalizedName: string
  avatarId: AvatarId
  createdAt: number
  version: 1
}

/** Random hex id. getRandomValues also works on plain http (iPad on the LAN), unlike randomUUID. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** NFC, trimmed, single spaces. Keeps case and diacritics. */
export const cleanName = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ')
/** Comparison form: cleanName + lower case. "Mây" and " mây " match; "May" does not. */
export const normalizeName = (s: string) => cleanName(s).toLowerCase()

export function createProfile(name: string, avatarId: AvatarId, now = Date.now()): Profile | null {
  const displayName = cleanName(name).slice(0, NAME_MAX)
  if (!displayName) return null
  return { profileId: newId(), displayName, normalizedName: normalizeName(displayName), avatarId, createdAt: now, version: 1 }
}

export function sameName(profiles: Profile[], name: string): Profile[] {
  const n = normalizeName(name)
  return profiles.filter((p) => p.normalizedName === n)
}

export function editProfile(p: Profile, name: string, avatarId: AvatarId): Profile | null {
  const displayName = cleanName(name).slice(0, NAME_MAX)
  if (!displayName) return null
  return { ...p, displayName, normalizedName: normalizeName(displayName), avatarId }
}
