# Tasks

## 1. Address table

- [x] 1.1 Add the pure module `src/route.ts` with `toHash(state)` and `parseHash(hash)` covering every row of design D2 (Parent Hub section slugs from `Section`, Learn tabs, `#/play/{testId}`, `#/results/{attemptId}`, unknown → `{ kind: 'unknown' }`); verify with `src/route.test.ts`: every row round-trips, an unknown or malformed hash parses to `unknown`, no output ever contains a name or `profileId`.

## 2. State → URL and URL → state

- [x] 2.1 In `src/App.tsx` add one effect that writes `toHash(state)` with `history.pushState` when it differs from `location.hash`, `replaceState` for the first normalisation and redirects (D3); verify in `e2e/routing.spec.ts`: Home → Learn → Word Garden → a practice round gives `#/home`, `#/learn/speaking`, `#/words`, `#/play/…`, and opening "Get ready" leaves the URL unchanged.
- [x] 2.2 Add the route runner used on load and on `popstate`: close the menu, stop audio, then call the existing openers (`openStage`/`openRound`/`openPart`/`openQuestStage`/`showRound`/`openSection`/`openCoach`, pack panel, Learn tab); an address that can't open (D6) goes to its area screen with `replaceState` and creates no draft; verify in `e2e/routing.spec.ts`: reload keeps the Learn tab, the pack panel, a Mock Test 2 question with its clock (exam mode), a result; `#/results/missing` → `#/history`; `#/play/quest-s3` with no quest → map with no `draft:garden-quest`; `#/abc` → `#/home`; `#/play/mock-test-1` with no draft → "Get ready" and no draft key.
- [x] 2.3 Back/Forward: verify in `e2e/routing.spec.ts` that Home → Learn → Word Garden → Back opens Learn, Back out of a round with audio playing stops the audio and Practice Tests shows "x/N answered" + "Continue", and Back closes an open dialog.
- [x] 2.4 `openLesson` focus return without a click event (design risk): verify a lesson opened by address does not throw and a lesson opened by tap still returns focus (existing `e2e/practice.spec.ts` passes).

## 3. Player of the tab

- [x] 3.1 Write `sessionStorage['hk1:v1:active']` in `enter`, write `''` in `leavePlayer`, read it on load (unknown id → players screen); keep a pending route when no player is known and run it after pick/create (D5); verify in `e2e/routing.spec.ts`: reload on Home keeps the player, a new browser context shows "Who’s playing today?", a shared `#/words` in a new context → pick player → Word Garden, a device with no profile opening `#/tests/m4` → create player → pack panel open; and confirm no `active` key appears in localStorage or a backup file (`e2e/backup.spec.ts` unchanged).

## 4. Parent Hub and Coach by address

- [x] 4.1 `#/parent/{slug}` when the Hub isn't open opens the gate with that section; pass → section, close → `#/home` (or players) with `replaceState`; a section not available → Overview / Settings (D7); verify in `e2e/hub.spec.ts`: reload on Backup asks the gate then opens Backup, closing the gate lands on `#/home`, "Child home" then Back asks a new gate, switching sections in an open Hub asks none.
- [x] 4.2 `#/coach` opens Speaking Coach home only when the Coach may run for the player, else Learn; verify in `e2e/coach.spec.ts` (FAKE seam) that reload on `#/coach` shows Coach home with no microphone request, and in `e2e/coach-flag.spec.ts` that `?coach=0` + `#/coach` opens Learn.

## 5. Docs and integration

- [x] 5.1 Update `CLAUDE.md` (status line + storage contract: the tab's player lives in `sessionStorage['hk1:v1:active']`, the localStorage key stays unused) and `deploy/README.md` only if it mentions "no router"; verify by reading both against design D1/D5.
- [x] 5.2 Run `npm test`, `npx playwright test` (chromium, webkit, offline, offline-prod: a hash address opens offline after "Save for offline use") and `npm run release-check`; verify all pass, and `npm run compare` for Home, Learn and Practice Tests shows no visual change.

## Workflow follow-up

- Verify with `/opsx:verify url-routing`, then archive with `/opsx:archive url-routing`.
- Pull before push; the push to `main` auto-deploys. Live check: reload on https://junior-elearning.thanhvu.work/#/words keeps Word Garden.
