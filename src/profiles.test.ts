import { describe, expect, it } from 'vitest'
import { createProfile, editProfile, newId, sameName } from './profiles.ts'

const may = createProfile('Mây', 'rabbit', 1)!

describe('profiles', () => {
  it('rejects empty and blank names', () => {
    expect(createProfile('', 'fox')).toBeNull()
    expect(createProfile('   \t ', 'fox')).toBeNull()
  })

  it('matches the same name with spaces, case or combining marks', () => {
    const combining = 'Ma\u0302y' // "Mây" typed with combining marks
    for (const n of [' mây ', 'MÂY', 'Mây', combining]) expect(sameName([may], n)).toEqual([may])
  })

  it('keeps diacritics: "May" is a different name', () => {
    expect(sameName([may], 'May')).toEqual([])
  })

  it('cleans the display name and keeps diacritics', () => {
    expect(createProfile('  Minh   Nguyệt ', 'cat')!.displayName).toBe('Minh Nguyệt')
  })

  it('gives two players with the same name different ids', () => {
    expect(createProfile('Mây', 'fox')!.profileId).not.toBe(may.profileId)
    expect(newId()).toMatch(/^[0-9a-f]{32}$/)
  })

  it('keeps the id when the name changes', () => {
    const renamed = editProfile(may, 'Mây Mây', 'panda')!
    expect(renamed).toMatchObject({ profileId: may.profileId, displayName: 'Mây Mây', normalizedName: 'mây mây', avatarId: 'panda' })
    expect(editProfile(may, '  ', 'fox')).toBeNull()
  })
})
