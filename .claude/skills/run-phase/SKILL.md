---
name: run-phase
description: Build a whole phase of Little Explorer (docs/PHASE-N.md + docs/PHASE-N.html) end to end by commanding one sub-agent at a time through OpenSpec (explore/propose, apply, verify, archive), with gates, pull-before-push, auto-deploy live checks and exact design fidelity. Use when the user says "run phase N", "làm phase N", "/run-phase N", or asks to implement a phase automatically like the earlier phases.
---

# Run a phase as commander

Argument: what to build.
- **A phase number N, or a list of them.** The plan is `docs/PHASE-N.md`, the design is `docs/PHASE-N.html`, and the changes are named `pN-<slug>`.
- **A plan name, for example `PLAN-MOCK-TESTS-3-7`.** The plan is `docs/<name>.md`, the design is `docs/<name>.html` if that file exists, and the change prefix is a short slug of the name (for example `mt37-<slug>`).
- **No argument.** Use the lowest `docs/PHASE-N.md` that has no archived `pN-*` changes in `openspec/changes/archive/`.

If the plan has no HTML design, the approved look is the existing app screens and the PHASE-1..5 prototypes they match. New screens must reuse those components, tokens and interaction states exactly, and the plan's own UI section is followed item by item. If the plan lists open decisions, decide each one, record it, and report it.

This session is the **commander**: it writes briefs, launches **one background sub-agent at a time**, reads each report, decides, and launches the next one. The commander does not edit app code itself.

**Never stop to ask the user.** When something needs deciding, pick the best option, have it recorded in the change's `design.md` under "Quyết định khi áp", and continue. The user reviews later.

Reply to the user in Vietnamese, briefly, after each step: what is done (commit, gate counts, live check), what is running now, and what comes next. Planning docs stay Vietnamese; all app UI text stays en-GB.

## Fixed rules (put them in every brief)

1. **Pull before push.** The user also commits from another machine. Run `git pull --rebase origin main` before work starts and again before every push. If the pull brings anything new, run the gates again before pushing.
2. **Every push to `main` auto-deploys** (GitHub Actions → SSH → `scripts/auto-deploy.sh` on the server). Push only green commits, with a plain `git push origin main`. Never force-push, never use `--no-verify`, and never deploy from this Mac. After each push, wait about 90 s, then run `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` and confirm that the live `index-*.js` (and the build id) match local `dist/`.
3. **Gates (speed policy, user-approved 2026-12-21).**
   - **Apply agent: targeted gates only.** Run `npm test`, `npx tsc -b`, `npm run build` (the full script: build-offline catches missing content files; plain `vite build` does not), and `npx playwright test --project=chromium <the spec files the change touches or adds>`. Do not run the full Playwright suite, WebKit, or `release-check`. Commit, but **do not push**: unpushed work never reaches the live site untested.
   - **Verify agent: the full gates, once, at the end.** That means `npm run release-check`, which covers vitest, tsc, build, all Playwright projects and openspec, and must exit 0. Then `openspec validate --all --strict`. Then push the apply and verify commits together and run the live check.
   - After a fix, re-run only the failed and touched specs (`npx playwright test --last-failed`, or name the files). Never re-run the full suite more than the one final `release-check`.
   - The number of `expect(` calls must never go down. If a test is flaky, re-run it once and report it.
   - Keep the Mac awake during long runs: start `caffeinate -i -w <pid of the run>`, or use `caffeinate -i <command>`.
4. **Commits** end with a blank line plus `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never stage `.agents/`, `AGENTS.md`, `docs/`, evidence or design-shot folders.
5. **The design is exact.** `docs/PHASE-N.html` is the approved look and behaviour, not just a data source.
   - Build every screen, state, element, button, label, icon, animation and hover/pressed/focus/selected/disabled effect in it.
   - **Never drop or "simplify away" anything on your own.** In Phase 5, Print buttons, "Refresh English voices", "Add sample progress" and "Save & exit" were left out, and chips replaced selects. The user counts that as skipping the check.
   - A deviation is allowed only when a CLAUDE.md hard rule forces it (48 px targets, en-GB, privacy). List each one in `design.md` under "Lệch so với design (cần user duyệt)" and in the report to the user.
6. **Reading prototypes.** The PHASE-1..5 HTML files are 2–15 MB of base64: never read them whole. Drive them with Playwright on `file://`, or grep/`sed -n` small ranges. A small prototype (< 200 KB) may be read.
7. **Visual checks.**
   - Compare **only the screens the change touches**: both widths, with `--probe` at 1280. The verify agent compares those same screens independently. Docs-only or research changes with no UI skip compare.
   - Run `npm run compare -- <screens> [--mobile] [--probe]` against a preview build: `npm run build && npx vite preview --port 4174` with `APP_URL=http://localhost:4174`. Playwright owns :4173. The :5173 dev server is not ours, so leave it alone.
   - Playwright runs clear `test-results/`, so run compare again after e2e.
   - Stop any server you start.
   - Check 1280×900, 390×844 and 360×740, Extra large text, reduced motion, and keyboard use in Chromium and WebKit.
8. **CLAUDE.md hard rules** (original tests fixed, no hints before submit, pure scoring, immutable attempts, storage contract, privacy, nothing from `docs/` published) are binding. If a phase plan deliberately changes one, the planner adds a task to update CLAUDE.md precisely.
9. **Manual and device tasks** (iPhone, iPad, child sessions, parent content review, server drills) stay unticked. Collect them into the phase's release or acceptance list.

## Step 1: planner (one agent)

Brief the planner to work as follows.

1. Pull first. Read CLAUDE.md, `docs/PHASE-N.md` (all sections), `docs/PLAN.md`, `openspec/specs/` and the archived changes. Use them as the format and split example.
2. Click through every screen and state of `docs/PHASE-N.html` in Playwright, and screenshot each one into `openspec/changes/<change>/design-shots/`. That folder is gitignored; add the pattern if it is missing.
3. Write a **design inventory**: every screen, state, element, text and interaction effect, each mapped to a task, with nothing unmapped. Also map every requirement of PHASE-N.md (benchmarks, risks and research included) to a task or to an explicit manual or research task.
4. Split the work into **as few changes as cleanly possible** (target 3–4 per plan; each apply + verify cycle costs about 30–40 min of fixed overhead), named `pN-<slug>`. Group by milestone or layer (data/generator, screens, checks/release), never mixing a release gate into a build change. Write the changes with the `openspec-propose` skill: proposal, design, tasks and spec deltas. Tasks name the files, tests and compare screens. Add the phase's screens to `scripts/compare-screens.mjs`.
5. Resolve technical choices (hosting, CSP, licences, test strategy, CLAUDE.md conflicts) in `design.md`.
6. Validate the changes, commit "Propose the Phase N changes", pull, push, and run the live check.
7. Report: the ordered list of changes, decisions, design deviations, and manual tasks.

## Step 2: for each change, in order

**Apply agent.** Pull, then use the `openspec-apply-change` skill on `<change>`. Inside the brief, include:
- the fixed rules;
- any notes the previous verify agent left (file locations, patterns, gotchas);
- the screens to compare, and the hover/pressed/focus states to match.

Tick tasks as they are done. Update the CLAUDE.md Status line when it changes. Commit with a descriptive message, using only the targeted gates (rule 3). **Do not push and do not archive.** Report: commits, what now works, decisions, unticked manual tasks, targeted gate counts, and notes for the verifier.

**Verify + archive agent.** This is a sceptical review, not a rubber stamp. Brief it to:
1. Pull, then use the `openspec-verify-change` skill.
2. Take its own prototype vs app shots of every screen in scope, including hover, pressed and focus states. Check sizes, Extra large text, reduced motion, and keyboard use in Chromium and WebKit.
3. Probe the risky areas you name in the brief: data safety, hint leaks, offline/update paths, CSP, privacy, and so on.
4. Check whether any design element is missing. Reverse any "left out" decision that no hard rule forces.
5. Make minimal fixes, with a test for each real bug. Commit "Fix … found in <change> verify".
6. Archive with the `openspec-archive-change` skill, syncing the specs. Run `openspec validate --all --strict`. Commit "Archive <change> and add its main specs".
7. Run the full gates once (`npm run release-check`, exit 0). Then pull, push the apply and verify commits together, and run the live check.
8. Report: bugs and evidence, decisions kept or reversed, gates, live check, and notes for the next change.

The **release-gate** change of a phase (sign-off by the parent) stays unarchived until the user approves it.

## Step 3: wrap up

When every change is archived, check that `git status` is clean apart from `.agents/` and `AGENTS.md`, and that `openspec/changes/` holds only `archive` (plus any change waiting for sign-off). Also check that no preview server or agent started by this session is still running.

Then give the user, in Vietnamese:
- what was built;
- gate counts and the live version;
- every decision and design deviation to review;
- the manual checklist, grouped, with time estimates;
- one concrete next action.
