// Shared navigation for the app shell (p5-visual-shell): Home → Learn / Garden Quest / Practice Tests, and Learn →
// Discovery Garden. Steps only: each spec keeps its own assertions.
import type { Page } from '@playwright/test'

const tile = (page: Page, name: string) => page.getByRole('region', { name: 'What shall we do?' }).getByRole('button', { name: new RegExp(`^${name}`) })

/** Types a name, picks a buddy (by its position, if given) and enters; Home shows "Hello, {name}!". */
export async function newPlayer(page: Page, name = 'Mây', buddy?: number) {
  await page.getByLabel('What’s your name?').fill(name)
  if (buddy !== undefined) await page.getByRole('group', { name: 'Pick a buddy' }).getByRole('button').nth(buddy).click()
  await page.getByRole('button', { name: 'Let’s go!' }).click()
  await page.getByRole('heading', { name: `Hello, ${name}!` }).waitFor()
}
/** The logo: Home from any screen once a player is in. */
export const goHome = (page: Page) => page.getByRole('button', { name: 'Little Explorer home' }).click()
export async function openLearn(page: Page) {
  await goHome(page)
  await tile(page, 'Learn').click()
}
export async function openDiscovery(page: Page) {
  await openLearn(page)
  await page.getByRole('button', { name: /^Discovery Garden/ }).click()
}
export async function openTests(page: Page) {
  await goHome(page)
  await tile(page, 'Practice Tests').click()
}
export async function openQuest(page: Page) {
  await goHome(page)
  await tile(page, 'Garden Quest').click()
}
/** My results from any screen: Home has no such button, so go through Practice Tests when it is not there. */
export async function myResults(page: Page) {
  const b = page.getByRole('button', { name: 'My results' })
  if (!(await b.first().isVisible())) await openTests(page)
  await b.click()
}
