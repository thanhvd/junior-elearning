#!/usr/bin/env bash
# Release gate, automated part (p5-release-gate). Manual checks: openspec/changes/archive/2026-12-19-p5-release-gate/acceptance.md.
#
#   npm run release-check                  gates + dist/ + CSP + OpenSpec
#   npm run release-check -- --live [url]  also scripts/deploy.sh --check on the live site (default: the family URL)
set -euo pipefail
cd "$(dirname "$0")/.."

step() { printf '\n== %s\n' "$1"; }
fail() { echo "FAIL  $1" >&2; exit 1; }
pass() { echo "PASS  $1"; }

step "npm run build = npm test (Vitest) + tsc -b + vite build + asset manifest (fails on missing or unused content)"
npm run build

step "Mock Tests 3–7 (mt37-compiler): committed pack JSON and reports = the compiler; no authoring data in dist/"
npm run mock-tests -- --check
[ -z "$(find dist -ipath '*content-authoring*')" ] && [ -z "$(grep -rl --exclude-dir=models 'content-authoring' dist)" ] || fail "dist/ has or names content-authoring/"
pass "no content-authoring/ in dist/"
# mt37-release 1.4: only packs with released: true reach the deploy build (vite.config.ts mockPacks + build-offline.mjs).
node scripts/check-unreleased-packs.mjs dist || fail "dist/ carries a Mock Test 3–7 pack that is not released"

step "dist/ holds only what the app uses"
[ -z "$(find dist -name docs -o -iname '*.pdf' -o -iname '*.docx' -o -iname '*.doc')" ] || fail "dist/ has docs/, PDF or DOCX"
pass "no docs/, PDF or DOCX"
[ -z "$(find dist -iname '*.mp3' -not -path 'dist/content/*')" ] || fail "an MP3 outside dist/content"
node -e '
const fs = require("fs"), path = require("path")
const walk = (d) => fs.readdirSync(d).flatMap((n) => (fs.statSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n)) : [path.join(d, n)]))
const files = walk("dist/content").map((f) => "/" + path.relative("dist", f).split(path.sep).join("/")).sort()
const listed = JSON.parse(fs.readFileSync("dist/asset-manifest.json", "utf8")).content.map((e) => e.url).sort()
if (JSON.stringify(files) !== JSON.stringify(listed)) { console.error("dist/content and asset-manifest.json differ"); process.exit(1) }
console.log(`PASS  every dist/content file (${files.length}) is in asset-manifest.json and used by the content`)
// Speaking Coach model pack (p6-model-spike D8): dist/models = the `speaking` group = speaking-models.lock.json, never in the shell.
const m = JSON.parse(fs.readFileSync("dist/asset-manifest.json", "utf8"))
const models = walk("dist/models").map((f) => "/" + path.relative("dist", f).split(path.sep).join("/")).sort()
const lock = JSON.parse(fs.readFileSync("speaking-models.lock.json", "utf8"))
const locked = [...lock.models.flatMap((x) => x.files.map((f) => `/models/${x.id}/${x.revision}/${f.path}`)), ...lock.runtime.files.map((f) => `/models/ort/${lock.runtime.version}/${f.path}`)].sort()
if (JSON.stringify(models) !== JSON.stringify(m.speaking.map((e) => e.url).filter((u) => u.startsWith("/models/")).sort()) || JSON.stringify(models) !== JSON.stringify(locked)) { console.error("dist/models, the speaking group of asset-manifest.json and speaking-models.lock.json differ"); process.exit(1) }
if (m.shell.some((e) => e.url.startsWith("/models/"))) { console.error("a model file is in the app shell"); process.exit(1) }
console.log(`PASS  dist/models (${models.length} files) = the speaking group of asset-manifest.json = speaking-models.lock.json; none in the shell`)
// Coach worker chunk (p6-local-inference D2, D3): only in assets/speaking/, listed with the model, never in the shell.
const chunk = walk("dist/assets/speaking").map((f) => "/" + path.relative("dist", f).split(path.sep).join("/")).sort()
if (!chunk.length || JSON.stringify(chunk) !== JSON.stringify(m.speaking.map((e) => e.url).filter((u) => u.startsWith("/assets/speaking/")).sort())) { console.error("dist/assets/speaking and the speaking group of asset-manifest.json differ"); process.exit(1) }
if (m.shell.some((e) => e.url.startsWith("/assets/speaking/"))) { console.error("the Coach worker chunk is in the app shell"); process.exit(1) }
if (chunk.some((u) => u.endsWith(".wasm"))) { console.error("a WASM runtime copy in dist/assets/speaking (it belongs in /models/ort/)"); process.exit(1) }
for (const f of fs.readdirSync("dist/assets").filter((n) => /^index-.*\.js$/.test(n)))
  if (/onnxruntime|@huggingface\/transformers/.test(fs.readFileSync(path.join("dist/assets", f), "utf8"))) { console.error(`dist/assets/${f} carries the speech runtime`); process.exit(1) }
console.log(`PASS  Coach worker chunk (${chunk.length} files) only in dist/assets/speaking and the speaking group; the app entry has no speech runtime`)
'
[ -z "$(find dist -iname '*.wav' -o -iname '*.aiff' -o -path 'dist/bench*' -o -path 'dist/fixtures*' -o -path 'dist/test-results*')" ] || fail "dist/ has a voice fixture or the bench page"
for d in dist/models/Xenova/*/*/; do [ -f "$d/LICENSE" ] && [ -f "$d/LICENSE-whisper" ] || fail "$d has no LICENSE + LICENSE-whisper"; done
[ -f "$(ls -d dist/models/ort/*/ | head -1)LICENSE" ] || fail "dist/models/ort has no LICENSE"
pass "no voice fixture or bench page in dist/; every model folder has its licences"
# p6-pronunciation-research 4.3 (D1, D7): the research stays out of the build, and the U13 Setup row stays "Planned research".
[ -z "$(find dist -ipath '*research*')" ] && [ -z "$(grep -rl 'research/pronunciation' dist)" ] || fail "dist/ has a file of research/ or points at research/pronunciation"
node -e '
const fs = require("fs"), path = require("path")
const walk = (d) => fs.readdirSync(d).flatMap((n) => (fs.statSync(path.join(d, n)).isDirectory() ? walk(path.join(d, n)) : [path.join(d, n)]))
const files = walk("dist").filter((f) => !f.startsWith(path.join("dist", "models")) && /\.(js|html|css|json|webmanifest)$/.test(f)) // dist/models: the Whisper vocabulary has the word
const rows = []
for (const f of files) {
  const s = fs.readFileSync(f, "utf8")
  if (/Experimental/.test(s)) { console.error(`${f} says "Experimental"`); process.exit(1) } // a UI word; transformers.js has lowercase experimental_ options
  for (let i = s.indexOf("Pronunciation assessment"); i >= 0; i = s.indexOf("Pronunciation assessment", i + 1)) rows.push([f, s.slice(i, i + 240)])
}
const bad = rows.filter(([, r]) => !r.includes("Requires a validated acoustic model.") || !r.includes("Planned research") || /switch/i.test(r.slice(0, r.indexOf("Planned research"))))
if (!rows.length || bad.length) { console.error(`the Pronunciation assessment line changed: ${bad.map(([f]) => f).join(", ") || "not found"}`); process.exit(1) }
console.log(`PASS  no research/ in dist/; the Pronunciation line (${rows.length}×) is "Requires a validated acoustic model. · Planned research", no switch, no "Experimental"`)
'

step "Content-Security-Policy of the build"
csp="$(grep -o 'http-equiv="Content-Security-Policy" content="[^"]*"' dist/index.html)" || fail "dist/index.html has no CSP meta"
for d in "script-src 'self';" "worker-src 'self';" "object-src 'none';" "base-uri 'none';"; do
  grep -qF "$d" <<<"$csp" || fail "CSP lacks $d"
done
! grep -qE "script-src[^;]*('unsafe-inline'|'unsafe-eval'|https?:|data:|blob:|\*)" <<<"$csp" || fail "CSP lets inline or outside scripts run"
! grep -qE '<script(\s+type="module")?\s*>' dist/index.html || fail "dist/index.html has an inline script (CSP would block it)"
[ -f dist/sw.js ] || fail "dist/sw.js missing (worker-src 'self' serves it)"
wcsp="$(sed -n '/location \/assets\/speaking\/ {/,/}/p' deploy/nginx.conf | grep -o 'Content-Security-Policy "[^"]*"' | cut -d'"' -f2)"
[ -n "$wcsp" ] && grep -qF "const WORKER_CSP = \"$wcsp\"" dist/sw.js || fail "dist/sw.js does not give a saved Coach worker the CSP of deploy/nginx.conf"
pass "a saved Coach worker gets the same CSP as nginx sends: $wcsp"
pass "CSP: scripts and the service worker from this origin only; inline SVG art needs no source"

step "Speaking Coach flag (p6-inventory-compat D4)"
[ -z "${VITE_COACH:-}" ] || fail "VITE_COACH is set: this build would turn the Speaking Coach on"
[ -z "$(grep -rlE 'coach=1|\.get\(["'"'"']coach["'"'"']\)' dist)" ] || fail "dist/ has the dev-only ?coach=1 switch"
[ -z "${VITE_COACH_FAKE:-}" ] || fail "VITE_COACH_FAKE is set: this build would take FAKE speech recognition (p6-coach-ui-games UI-D7)"
[ -z "$(grep -rl '__coachFakeAsr' dist)" ] || fail "dist/ has the FAKE speech recognition test seam"
pass "no VITE_COACH, no VITE_COACH_FAKE, no dev-only coach switch or FAKE recognition seam in dist/"

step "Speaking Coach release (p6-verification-pilot 1.2)"
report="$(mktemp)"
COVERAGE_REPORT=1 COVERAGE_OUT="$report" BENCH_DIR=/nonexistent npx vitest run src/speaking/coverage.test.ts src/speaking/contracts.test.ts >/dev/null || fail "Speaking coverage or policy.json checks (vitest src/speaking/coverage.test.ts contracts.test.ts)"
grep -q '320 items (inventory 320; baseline diff: none), 15/15 PC, 207/207 PW' "$report" || fail "Speaking coverage is not 100 % (320/320 items, 15/15 PC, 207/207 PW)"
rm -f "$report"
pass "every Speaking item has a rubric: 320/320, 15/15 PC, 207/207 PW, baseline diff none"
node -e '
const p = JSON.parse(require("fs").readFileSync("src/speaking/policy.json", "utf8"))
const lock = JSON.parse(require("fs").readFileSync("speaking-models.lock.json", "utf8")).models.map((m) => m.id)
const bad = typeof p.enabled !== "boolean" || !p.policyVersion || !Array.isArray(p.cohorts) || p.cohorts.some((c) => !lock.includes(c.modelId) || !p.devicePolicy[c.device] || !c.allow.length || c.allow.some((a) => !["verified", "partial", "retry"].includes(a)))
if (bad) { console.error("src/speaking/policy.json is not valid"); process.exit(1) }
console.log(`PASS  policy.json ${p.policyVersion}: enabled ${p.enabled}, ${p.cohorts.length} cohorts on models of the lock (parsePolicy: contracts.test.ts)`)
'
fetched="$(node scripts/fetch-models.mjs | tail -1)"
grep -q ' 0 fetched, 0 removed$' <<<"$fetched" || fail "public/models did not match speaking-models.lock.json: $fetched"
pass "model pack matches the lock, nothing downloaded ($fetched)"
[ -z "$(grep -rlE '__coachFakeAsr|initial_prompt' dist)" ] || fail "dist/ has the FAKE recognition seam or an initial_prompt"
pass "no __coachFakeAsr and no initial_prompt anywhere in dist/"
# --live: scripts/deploy.sh --check (below) also checks the model files (type, size, immutable, noindex), the Coach worker's CSP and Permissions-Policy.

step "Phase 1–5 plans unchanged (SHA-256 in mapping.md of the archived p6-inventory-compat)"
SUMS="${DOCS_SUMS:-$(ls -d openspec/changes/archive/*-p6-inventory-compat/mapping.md 2>/dev/null | tail -1 || true)}"
if [ ! -d docs ]; then
  echo "SKIP  no docs/ on this machine"
else
  [ -n "$SUMS" ] && [ -f "$SUMS" ] || fail "no checksum list (mapping.md of p6-inventory-compat)"
  list="$(sed -n '/<!-- docs-checksums:begin -->/,/<!-- docs-checksums:end -->/p' "$SUMS" | grep -E '^[0-9a-f]{64}  docs/' || true)"
  [ "$(grep -c . <<<"$list")" -eq 11 ] || fail "the checksum list in $SUMS must name PLAN.md and PHASE-1..5 .md/.html (11 files)"
  # Only the 11 listed files count: other docs (PHASE-6, later plans) may come and go. A listed file this machine lacks is skipped.
  missing="$(cut -c67- <<<"$list" | while read -r f; do [ -f "$f" ] || echo "$f"; done)"
  [ -z "$missing" ] || echo "SKIP  not on this machine: $(tr '\n' ' ' <<<"$missing")"
  if [ "$(grep -c . <<<"$missing")" -eq 11 ]; then
    echo "SKIP  none of the 11 plans on this machine"
  else
    shasum -a 256 -c --quiet --ignore-missing <<<"$list" || fail "a Phase 1–5 plan in docs/ changed (Phase 6 must not edit them; an owner's edit updates the list in $SUMS)"
    pass "PLAN.md and PHASE-1..5 .md/.html match their checksums"
  fi
fi

step "Playwright: chromium, webkit, offline (production build under the CSP)"
npx playwright test

step "OpenSpec"
openspec validate --all --strict

if [ "${1:-}" = "--live" ]; then
  step "Live site"
  scripts/deploy.sh --check "${2:-https://junior-elearning.thanhvu.work}"
fi

printf '\nRelease check passed. Manual checks: openspec/changes/archive/2026-12-19-p5-release-gate/acceptance.md; Speaking Coach: openspec/changes/archive/2026-12-20-p6-verification-pilot/acceptance.md\n'
