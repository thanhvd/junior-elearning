# Design

## Context

See proposal.md — Why. Today `App.tsx` holds the whole navigation in `useState`: `screen` (27 values) plus `player`, `testId`, `pack`, `area`, `viewing`, `hubAt`, `coachOpen`, `menu`. About 60 call sites call `setScreen`. Openers already exist for every way in: `enter`, `openStage`, `openRound`, `openPart`, `openQuestStage`, `showRound`, `openSection`, `openCoach`. A draft already stores where the child stopped (`stageId`, `question`, card index), so reopening a round lands on the same question. `deploy/nginx.conf` has no SPA fallback on purpose; `public/sw.js` answers every navigation with `/`.

## Goals / Non-Goals

**Goals:** one place that turns state into an address and one place that turns an address back into state through the existing openers; refresh, shared link and Back/Forward all go through that one path.

**Non-Goals:** path URLs (`/learn`), the player in the URL, sharing results across devices, the card number in the URL, addresses for dialogs/menus, Coach inner screens (games, a card), Coach preview, query parameters (`?coach=0`, `?dev` stay as they are).

## Decisions

### D1 Hash URLs
`/#/learn/english`. The host, the service worker, the CSP and the release checks stay unchanged; unknown real paths still 404 (`static-hosting`). Path URLs would need an nginx fallback, a SW change and a `static-hosting` spec change for no gain.

### D2 Address table (pure module `src/route.ts`)
`toHash(state) → string` and `parseHash(hash) → Route`, no DOM, no store. Vitest round-trips every row.

| Address | Screen / opener |
|---|---|
| `#/` | Home if a player is chosen, else players / welcome |
| `#/players`, `#/welcome` | choose / add a player |
| `#/home` | Home (`garden`) |
| `#/learn/{speaking\|english\|science}` | Practice Garden, that tab (`area`) |
| `#/learn/progress` | Progress |
| `#/discovery`, `#/words` | Discovery Garden, Word Garden |
| `#/tests`, `#/tests/{pack}` | Practice Tests, with the pack panel open |
| `#/tests/{pack}/results` | pack results |
| `#/play/{testId}` | any round: `openStage`/`openRound`/`openPart`; `quest-s{k}` → `openQuestStage(k)` |
| `#/results/{attemptId}` | a submitted round (`showRound`) |
| `#/quest`, `#/review`, `#/my-garden`, `#/report`, `#/history` | those screens |
| `#/coach` | Speaking Coach home (`openCoach` with no source) |
| `#/parent/{section-slug}` | Parent Hub section (`overview`, `results`, `backup`, `device-check`…) |
| `#/parent/results/{attemptId}` | a result opened inside the Hub: opens that result while the Hub is open (Back/Forward); with the Hub closed (reload, link) the check opens, then the Results section |

Alternative: a router library. Rejected: no runtime dependency beyond React (stack rule), and the table is small.

### D3 State → URL, one effect
An effect in `App` computes `toHash(state)` after each render; when it differs from `location.hash` it calls `history.pushState(null, '', '#' + h)`. Redirects (D6) and the first normalisation use `replaceState`. `pushState` fires no event, so there is no loop. The 60 `setScreen` sites stay untouched.

### D4 URL → state, on load and on `popstate`
`popstate` fires for Back/Forward and for a hand-edited hash. The handler closes any menu (`setMenu(null)`), stops audio, and runs the route through the same openers a tap uses. Opening by address does exactly what the matching tap does: an original test without a draft shows "Get ready", a practice round with no draft starts one, as a tap would.

### D5 The tab remembers the player: `sessionStorage['hk1:v1:active']`
On `enter(p)` the tab writes the `profileId`; `leavePlayer` writes `''`. On load: a known id → `enter(p)` then the route; none or unknown → the players screen, the route kept as pending and run after the child picks or creates a player.
Why `sessionStorage` rather than the `hk1:v1:active` localStorage key named in the storage contract: a reload keeps the tab's player, but a new visit (or a sibling's new tab) still asks "Who's playing today?" as `player-profiles` requires, and two tabs with two players don't fight over one key. It holds only the random id; no backup, no log. The localStorage key stays unused.

### D6 An address that can't open → nearest area screen, `replaceState`
Unknown `testId`, an unreleased pack, a draft of a version this build no longer has (`outdated` → existing "updated" dialog), an attempt not on this device, a quest stage with no quest, or a Coach address with the flag off → the area screen of that address (`areaOf`, Practice Tests, the quest map, Home). No error screen, nothing created that the catalogue doesn't hold.

### D7 Parent Hub by address asks the gate
Loading or going Back into `#/parent/…` while the Hub isn't open opens the gate with `gateTo` = that section. Passing opens the section; closing the gate goes to Home (or players) with `replaceState`. Moving between sections inside an open Hub needs no new gate (unchanged rule: asked again only after leaving the Hub, switching player or reloading).

### D8 Leaving a round by Back
Back from `#/play/…` is the same as the round's "Home": every confirmed action is already saved; audio stops (D4); a timed test keeps its deadline-based clock and expires as it does today.

## Risks / Trade-offs

- [Back inside the Coach card drops the in-memory recording] → same as leaving the card today (object URLs revoked); nothing is stored.
- [Two players in two tabs] → each tab has its own `sessionStorage`; drafts already use the revision check for multi-tab.
- [A shared `#/play/…` link starts a practice draft on the receiving device] → same as tapping that round; no answer or record crosses devices.
- [The pending route after picking a player surprises a child who wanted Home] → only for a link opened with no player; Home stays one tap away (logo).
- [`window.event` used by `openLesson` for focus return] → address-driven opens don't come from a click; fall back to no focus target.

## Migration Plan

No data migration: no new localStorage key, no record change. Deploy as usual (push to `main`). Rollback = revert the commit; older builds ignore the hash and the `sessionStorage` key.
