# Little Explorer — Grade 1 bilingual semester-1 revision web app

Family-use static web app so a Grade 1 child can revise English, Speaking and Science for the term-1 exam (school year 2026–2027). Parents review results. No server, no accounts, no AI, no microphone.

**Status:** Phases 1–5 built in `src/`; release candidate `1.0.0-rc.1` is live, the release gate waits for manual sign-off (devices, child, parent: `openspec/changes/archive/2026-12-19-p5-release-gate/acceptance.md`; automated part: `npm run release-check`). Code in `src/` (profiles, storage, games, three practice tests with timer and full-track audio, per-section results, history per test; Practice Garden: 624 cards, device read-aloud, progress rebuilt from attempts in `src/progress.ts`, test → practice links `testLinks`; Garden Quest: generator `src/quest.ts`, map `src/screens/Quest.tsx`, 7 stages played and finished one by one as `mode: 'quest'` records, My review list `src/review.ts`, seeds/flowers/stickers `src/rewards.ts` (My garden), parent Report `src/report.ts`); Phase 5: navigation Home `src/screens/Home.tsx` (Today card, My garden card, three activities) → Learn (Practice Garden; Discovery Garden via its banner) / Garden Quest (illustrated map) / Practice Tests `src/screens/Tests.tsx`, logo in the header = Home, "Home" inside a round goes back to its area; Today block `src/today.ts` + `src/screens/Today.tsx` on Home, Parent Hub behind a times-table check `src/screens/ParentHub.tsx` — one screen with a side nav (Child home + 9 sections) and a panel, display settings `src/settings.ts`, Backup section `src/screens/Backup.tsx` + `src/backup.ts` (JSON export per player/family with SHA-256 checksum, checked preview, restore that never overwrites: a player already here comes back as "… (copy)"; "Save a backup file" on the can't-save notice), Device check section `src/screens/DeviceCheck.tsx` (version + build, storage probe, space, keep data, screen, motion, English voice, test sound, Start/Middle/End of the four test recordings with their pictures, connection, offline status), offline: hand-written `public/sw.js` + `src/offline.ts` + `scripts/build-offline.mjs` (writes `dist/asset-manifest.json` with SHA-256 per file, fails the build on a missing content file), web app manifest + icons, technical log `src/log.ts` (≤ 50 events at `hk1:v1:log`, Copy/Clear in Device check, off in Settings); visuals of every screen match the PHASE-1..5 prototypes, check with `npm run compare` → `test-results/visual/`), build-only Content-Security-Policy meta (`vite.config.ts`), static site — see `deploy/README.md` (Release, Stop and roll back).

## Where things are

| Path | What it is |
|---|---|
| `docs/PLAN.md` | Master plan (Vietnamese). Source inventory, test matrices, game rules, scoring, storage keys, milestones, coverage appendix. Read first. |
| `docs/PHASE-1..5.md` | Per-phase spec (Vietnamese): scope, screens, data contracts, task estimates, acceptance cases, exit criteria. |
| `docs/PHASE-1..5.html` | Standalone clickable prototypes — **the approved design** (look, states, art), not just data. 2–15 MB each (base64 images + audio embedded). **Never read whole** — grep or `sed -n` small ranges, or open in Playwright. |
| `docs/*.pdf`, `docs/*.docx`, `docs/mock-test-*/` | Original source material (worksheets, mock tests, 4 MP3s). Contains answer keys. |
| `src/content/quest.json` | Phase 4 Garden Quest blueprint `mixed-v1` (7 stages, 24 groups, sources, 8 Try It Out tasks, 9 Speaking cards). Generator, stage builder and checks in `src/quest.ts`; evidence in `src/evidence.ts`. |
| `openspec/` | OpenSpec (spec-driven). Use `/opsx:propose`, `/opsx:apply`, etc. for changes. `specs/` is empty so far. |

Source codes used everywhere: **E** = English PDF, **P** = Speaking DOCX, **S** = Science booklet, **M1/M2** = mock tests, **M1-L1, M1-L2, M2-L1, M2-L2** = the 4 listening tracks (M2-L2 file is named "Part 4" but is Task 2).

## Phases

1. **Discovery Garden** — profiles, 4 interaction types (match, colour, spell, label), save/resume, submit, history. 15 items.
2. **Practice Tests** — Mock 1 (48 items), Mock 2 (43), Science Mini Test (30) = 121. Timer, audio, per-section scoring.
3. **Practice Garden** — topic practice + Speaking/Parent Check over full E, P, S banks (~633 cards).
4. **Garden Quest** — reproducible 7-stage mixed test generator (73 auto-scored + 17 parent-rated = 90), review queue, rewards garden.
5. **Family Ready** — Today screen, Parent Hub, backup/restore, device check, PWA/offline, release gate.

## Stack

React + TypeScript + Vite, no other runtime dependency. Content as JSON validated at build time (`checkContent`, `build-offline.mjs` fails on a missing or unused content file). Picture + SVG hotspot overlay (coordinates as ratios of the image). One HTML Audio element for MP3; device speechSynthesis for read-aloud. localStorage for profiles/attempts. Hand-written service worker (`public/sw.js`) + `asset-manifest.json` for offline. Build-only CSP meta: scripts, workers and connections same-origin only, inline styles allowed, `object-src 'none'`, `base-uri 'none'` (the inline SVG art needs nothing more). Vitest for logic, Playwright (chromium, webkit = iPad, offline = production build via `vite preview` :4173) for interaction. Release gate: `npm run release-check` (`scripts/release-check.sh`; `-- --live` adds `deploy.sh --check`). Static deploy to one stable URL.

## Matching the design

- `npm run compare -- <screen…> [--mobile] [--probe]` (`scripts/compare-screens.mjs`, dev only, needs local `docs/`): prototype | app screenshots in `test-results/visual/`, and with `--probe` computed styles at rest/hover/pressed. Check every UI change with it; add screens to its `SCREENS` list.
- `npm run extract-art` (`scripts/extract-art.mjs`): regenerates the decorative SVGs at the end of `src/ui/art.ts` from the prototypes. Decorative art is `aria-hidden` and never shows an answer.
- Theme tokens and interaction states live in `src/styles.css` (PHASE-1..4 base, PHASE-5 parts under `.p5`). Reduced motion (OS or Settings) turns off transitions and button lift.

## Hard rules

- **All UI text is English (en-GB)** — instructions, feedback, errors, parent views, alt text, aria labels. Short sentences for 6-year-olds. Keep original exam sentences verbatim. Planning docs stay Vietnamese.
- **Build tests, games and lessons dynamically from source data.** Generate items from templates over the source banks (words, pictures, patterns, passages, tracks): e.g. one vocab entry → spell, missing letter, odd-one-out, vowel choice. Every answer must be derivable deterministically from the data and have exactly one valid key (or an accepted-answers list). Don't free-write new sentences/facts, and don't make picture-truth items (✓/✗, YES/NO) unless the picture's facts are in the data. Generated items are validated by schema + uniqueness checks. Missing item type → fail validation, never ship a test with a missing type.
- **Original tests are fixed:** same pictures, order, groups, examples, audio. No hints, no feedback until submit. Examples score 0.
- **Scoring is a pure function** — no DOM, no click order, no time, no rewards. Science out of 30; English shown as correct/total per Listening and Reading+Writing. Speaking for Mock 2 is "Not assessed", never 0. Blank ≠ wrong; count separately.
- **Submitted attempts are immutable** and always re-viewed with their original `contentVersion`. Retries get a new `attemptId` (link via `parentAttemptId`/`sourceAttemptId`).
- **Listening bundles stay whole:** one MP3 ↔ one scene ↔ its hotspots and example. Never split a pair.
- Rewards never affect scores. No leaderboards, no lockouts, no penalties.
- Touch targets ≥ 48 px, no precise drag required, keyboard usable, one instruction per screen.

## Storage contract (production app)

- `hk1:v1:profiles`, `hk1:v1:active`, `hk1:v1:settings` (text size, motion, sound effects for this browser; no personal data)
- `hk1:v1:{profileId}:attempt:{attemptId}`, `…:draft:{testId}`, `…:review:{reviewId}`, `…:progress` (progress must be rebuildable from attempts)
- `…:review:{reviewId}` holds one Phase 4 review (a Check or parent rating in My review list): written once under a new random id, never overwritten; it never changes the source quest record. Review records count as item evidence.
- Garden Quest: snapshot + seed at `…:draft:garden-quest` (saved before any stage opens), one draft per stage at `…:draft:quest-s{1..7}`; a quest replaced because it can't open is copied to `…:draft:garden-quest-{questId}` / `…:draft:quest-s{k}-{questId}`, never deleted.
- `hk1:v1:log`: technical log (time, version, screen, error code, file path or record type; never a name, profileId or answer), written straight to localStorage, not through the store, so another tab never goes out of date. "Clear log" writes `[]`. `hk1:v1:device-check`: Device check's test value, written and removed at once by `probeStorage` (the only removeItem besides `discard`). `hk1:v1:quarantine:{key}:{time}`: a damaged record set aside (never deleted) so the screen still opens.
- `…:progress` is still unused: Practice progress, quest seeds/flowers/stickers and the Report are rebuilt from records every time, never stored.
- Profile id is random, never the name. Name match = NFC, trim, collapse spaces, case-insensitive, **keep diacritics** ("Minh Nguyệt").
- Save after every confirmed action. Revision check for multi-tab. On write failure: warn, keep in memory, never silently delete history.
- The only delete is `store.discard(keys)`, and only for the keys one restore wrote before it failed (records first, `profiles` last; a key already on the device or a stale page → nothing is written). Restore only adds new keys, never writes over a record.
- Backup files (`little-explorer-{player|family}-YYYY-MM-DD.json`, `schemaVersion: 1`) live outside localStorage: profiles (name, buddy, id, createdAt) + their `draft:`/`attempt:`/`review:` data. No settings, quarantine copies, rewards or progress (rebuilt).
- Never store images, audio, base64, recordings or the question bank in localStorage.
- Prototypes use separate keys (`littleExplorer:p3:v1:…`, `littleExplorer:p4:v1:…`) — the app must not import them.

## Privacy

- Never publish `docs/` source files (PDF, DOCX, mock-test folders, unused MP3s) to a public repo or host. Build only bundles the approved content.
- The built app is hosted publicly at https://junior-elearning.thanhvu.work with `noindex` + `robots.txt` (parent's decision). Its bundle holds the answer keys and the pictures/MP3s the app uses. Re-check this decision whenever a phase adds content (re-checked for Phase 2's four tracks and Phase 3's ≈ 343 practice pictures + workbook keys, no new audio; Phase 4 adds no pictures or MP3, only the quest blueprint JSON in the JS bundle: kept public, `dist/content` holds only the files the content uses; Phase 5 adds 2 practice cover pictures from the PHASE-3 prototype (no answers), icons, `sw.js`, `manifest.webmanifest` and `asset-manifest.json` (paths + hashes of files already public), and no MP3: kept public, re-checked at the release gate). Deploy: every push to `main` auto-deploys via GitHub Actions + SSH into the deploy checkout `~/deploy/junior-elearning` (`scripts/auto-deploy.sh`); never publish from the working checkout. See `deploy/README.md`.
- Offline: the service worker saves the app shell (≈ 0.6 MB) when installed; the content pictures and MP3s (≈ 25 MB, 418 files) go into the browser's Cache Storage only when a parent taps "Save for offline use" in Device check. The service worker never touches localStorage, caches no learning data and only handles same-origin GET. A new worker takes over only when a page of its own build asks (`adoptWorker` in `src/offline.ts`); the app never reloads itself. The technical log has no personal data and is never sent.
- Store only display name + avatar. No analytics, nothing sent off-device. Backup files are downloaded by the family and kept by them; the app never sends them anywhere.
