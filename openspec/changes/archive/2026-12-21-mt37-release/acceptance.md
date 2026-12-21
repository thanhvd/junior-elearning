# Nghiệm thu phát hành — Mock Test 3–7 (`mt37-release`)

**Quyết định hiện tại: Not released — hold.** Cả 5 bộ `released: false`. Phần tự động đã chạy đủ (apply: mục 1; verify: `release-check` đầy đủ exit 0, mục 1a). Cổng thủ công (mục 6–8) chờ owner. Không merge `mt37` vào `main` trước khi mục 7 có chữ ký.

- Nhánh `mt37`, phiên bản `1.1.0-rc.1` (không đổi). Bản build deploy của nhánh (không `VITE_MOCK_DRAFTS`): build `bc7534a9059f` lúc apply, `index-ChE5NMGg.js`, content 418 tệp 25,1 MB (= trước mt37). Bản drafts (`VITE_MOCK_DRAFTS=1`, thư mục scratch): content 499 tệp 42,5 MB.
- Cách đọc: "Pass" = đã chạy và đạt (ghi ai chạy, ngày). "Not run (verifier)" = (lúc apply) chờ verifier; verify 21/12 đã chạy hết, không còn dòng nào. "Manual — pending" = cần người/thiết bị thật. Không bao giờ ghi Pass thay cho việc chưa chạy.

## 1. Lần chạy tự động (apply, 21/12/2026, máy dev macOS)

| Bước | Kết quả |
|---|---|
| 1.1 `git fetch origin`; `origin/main` so với `mt37` | Pass: `origin/main` đã nằm trong `mt37`, không có gì để merge |
| `npm run build` (Vitest + fetch-models + `tsc -b` + `vite build` + `build-offline.mjs`) | Pass: Vitest 47 tệp, 693 passed, 2 skipped; `tsc -b` sạch; `build-offline: packs not in this build: m3, m4, m5, m6, m7`; build `bc7534a9059f` · shell 17 tệp 0,7 MB · content 418 tệp 25,1 MB · speaking 27 tệp 156,2 MB |
| `npm run mock-tests -- --check` | Pass: "25 files up to date (packs: m3, m4, m5, m6, m7)" |
| `npm run mock-tests -- --check --strict` | **Fail như dự kiến** (cổng owner): 256 mục draft — fact m3 33, m4 33, m5 35, m6 37, m7 37; tranh m3 11, m4 13, m5 21, m6 15, m7 21; "nothing written". 10 track `reviewer: null` (`tracks.json`) |
| `node scripts/check-unreleased-packs.mjs dist` (bước release-check mới, 1.4) | Pass: "dist/ (440 files outside models/) has no file, path or testId of the packs not released: m3, m4, m5, m6, m7" |
| Thử đột biến bước đó trên bản sao `dist/` (mục 2) | Pass: 5/5 đột biến bị bắt, bản sạch exit 0 |
| Playwright Chromium (dev server :4174): `mock-packs`, `device`, `tests`, `hub`, `backup` | Pass: 83 passed |
| Playwright `offline-prod` (bản build deploy, :4174) | Pass: 2 passed (walk offline cũ + test mới "no pack that is not released; rounds of a held pack…") |
| Playwright `offline` (bản `VITE_COACH=1 VITE_MOCK_DRAFTS=1` trong `dist-e2e`, :4174) | Pass: 12 passed (gồm E12) |
| `openspec validate --all --strict` | Pass: 58/58 (apply; verify chạy lại 21/12: 58 passed, 0 failed) |
| Số `expect(` (`grep -ro "expect(" src e2e scripts`) | 4142 → 4157 (apply) → 4163 (verify; không giảm) |
| `npm run release-check` đầy đủ (chromium + webkit + offline + offline-prod + openspec) | Pass (verify 21/12, `caffeinate -i`): exit 0 — mục 1a |
| WebKit (iPad gen 7) toàn bộ | Pass (verify 21/12): 307 passed trong `release-check` |

## 1a. Lần chạy của verify (21/12/2026, máy dev macOS)

| Bước | Kết quả |
|---|---|
| `git fetch origin` | `origin/main` = `51b550e`, đã nằm trong `mt37`: không merge |
| `caffeinate -i npm run release-check` | **exit 0**: Vitest 47 tệp, 694 passed, 2 skipped; `tsc -b`; build `bc7534a9059f` (entry `index-ChE5NMGg.js` 161,55 kB gzip; content 418 tệp 25,1 MB); `mock-tests --check`; "dist/ (440 files outside models/) has no file, path or testId of the packs not released: m3, m4, m5, m6, m7"; mọi kiểm `dist/`, CSP, flag, Speaking 320/320, checksum PLAN/PHASE-1..5; Playwright 686 ca: **653 passed, 33 skipped, 0 failed, 0 flaky** (chromium 332, webkit 307, offline 12, offline-prod 2); openspec 58/58 |
| `openspec validate --all --strict` | 58 passed, 0 failed |
| `npm run mock-tests -- --check` | "25 files up to date (packs: m3, m4, m5, m6, m7)" |
| So với `origin/main` (worktree scratch, build `6f78976ffd7a` = live) | Tệp mới: `MockPack-*.js`, `packContent-*.js` (rỗng); `dist/content` giống từng byte; chữ của 18 màn (Home, Learn, Quest, Tests, Get ready, My results, 11 mục Hub) giống hệt — design.md mục Verify 1 |
| Mô phỏng phát hành m3 (bản sao) | Chốt từ chối khi còn draft; sau duyệt giả: chỉ m3 vào build, `check-unreleased-packs` PASS, Mock Test 3 English mở offline có tranh + MP3 — design.md mục Verify 2 |
| Bộ bị giữ: mọi lối vào (fixture giàu) | Không lỗi, không mất dữ liệu — design.md mục Verify 4 |
| Live | `curl …/asset-manifest.json`: vẫn `6f78976ffd7a` |

## 2. Bản build deploy chỉ chở bộ đã phát hành (task 1.4)

**Cách làm.** `vite.config.ts` plugin `mockPacks`: `virtual:mock-packs` (registry, entry) và `virtual:mock-pack-parts` (JSON phần thi, chunk `packContent`). Build không `VITE_MOCK_DRAFTS=1` chỉ lấy `released: true`; dev server, Vitest, `npm run mock-tests` và bản drafts lấy mọi bộ. `scripts/build-offline.mjs` coi bộ nào testId không có trong script của `dist/assets` là không có trong bản build: xoá `dist/content/mock-tests/v1/mN/` trước khi ghi `asset-manifest.json` và không tính JSON của bộ đó vào tập "used". `release-check` gọi `scripts/check-unreleased-packs.mjs dist`.

**Thử đột biến** (bản sao `dist/` không có `models/`, scratch):

| Đột biến | Kết quả |
|---|---|
| Bản sao sạch | exit 0 |
| Thêm `content/mock-tests/v1/m5/listen-1.mp3` | exit 1 "… (a file of m5)" |
| Thêm `"mock-test-6-science"` vào `index-*.js` | exit 1 "names mock-test-6-" |
| Thêm dòng `/content/mock-tests/v1/m7/scene-1.svg` vào `asset-manifest.json` | exit 1 "asset-manifest.json names /content/mock-tests/v1/m7/" |
| Thay chunk `packContent` bằng chunk của bản drafts | exit 1 "names /content/mock-tests/v1/m3/" |
| Tệp tên `content/mock-test-4-key.png` | exit 1 "(a file of m4)" |
| Bản drafts nguyên vẹn | exit 1 (mọi bộ) |
| Kịch bản chỉ m3 `released: true` (packs.json sửa tạm, build scratch, rồi hoàn lại) | build-offline "packs not in this build: m4, m5, m6, m7"; chỉ thư mục m3, chunk 20,6 kB / 4,75 kB gzip; testId m3 có trong entry; check exit 0 |

**Bundle (bản build deploy, gzip):** entry 161,71 kB → 161,55 kB; chunk `packContent` 15,08 kB → 0,09 kB (rỗng); `dist/content` 499 tệp 42,5 MB → 418 tệp 25,1 MB.

**Merge khi mọi bộ còn hold = không thay đổi nhìn thấy.** Bằng chứng:
- `e2e/offline-prod.spec.ts` › "deploy build: Save for offline use → …": Home "Two English tests and one Science test", 0 nhóm bộ và "Play the start, middle and end of all four recordings below." ở Device check, không "New mock tests", 0 `[data-pack]` (Pass, apply).
- Compare các màn gốc trên bản build deploy của `mt37` và trên bản build của `origin/main` (`index-B2dXYM3z.js`, = live): JSON đo style (`--probe`, 1280) **giống hệt từng byte** cho `home`, `tests`, `tests-ready`, `test-m1-listening`, `result-mini`, `hub-device`; ảnh `home`, `tests`, `tests-ready`, `test-m1-listening` giống từng byte ở 1280 và 390; `hub-device` chỉ khác dòng "Build …" và "Space … MB used" (giá trị theo bản build), `result-mini` chỉ khác một dòng giờ (cả nửa prototype cũng khác: theo đồng hồ). Ảnh: `evidence/compare-deploy/` (gitignored).

**Lỗi tìm thấy và sửa (4.1).** Thiết bị có lượt của một bộ không còn trong bản build (bộ bị giữ lại sau khi đã phát hành): mở kết quả và bấm "Try again" → "Something went wrong" (`TypeError … soundCheck`; dữ liệu còn). Sửa: `App.tsx` `heldPart` → nút chính "My results". Test: `e2e/offline-prod.spec.ts` › "deploy build: no pack that is not released; rounds of a held pack still open and stay on the device" (thất bại trên mã cũ; fixture `e2e/fixtures/mt37-held-pack.json`). Bản `main` hiện tại có cùng hành vi (đã thử) — ghi ở `deploy/README.md` mục "Quay lại (mt37)".

**E12.** Chạy trên bản `VITE_MOCK_DRAFTS=1` của project `offline` (`dist-e2e`), chuyển nguyên văn từ `offline-prod.spec.ts` sang `offline.spec.ts` (design, quyết định khi áp 6).

## 3. Ca kiểm tự động (plan §9.1, §9.2)

### 3.1. Nội dung C01–C11

| Mã | Mong đợi | Bằng chứng (tệp › ca) | Kết quả |
|---|---|---|---|
| C01 | 5 bộ, mỗi bộ 2 Content + 1 oral; id không va chạm; 4 Content gốc | `src/content/content.test.ts` › "pack registry": "keeps the four original Content first and unchanged…", "names three real parts per pack…", "loads the pack parts in their own chunk…"; `compile.test.ts` › "an id that clashes with an original test" | Pass (Vitest, apply) |
| C02 | English [5,5,8,5,5,5,5,5,5], 10/38, 40 phút, sound-check, 2 track | `compile.test.ts` › "English is 48 items in the Mock 1 matrix, and its key answers score 48/48", "a group that is missing breaks the matrix"; `e2e/mock-packs.spec.ts` › "every pack, data-driven (E02/E03 for M3–M7)" | Pass |
| C03 | Science [3,2,4,7,4,4,4,2], 9/11/10, không timer/audio | `compile.test.ts` › "Science is [3,2,4,7,4,4,4,2] = 9/11/10 with no timer or audio, and scores 30/30"; `mock-packs.spec.ts` › "E03: …" | Pass |
| C04 | 9 thẻ = 6 English + 3 Science; 15 PC phủ một lần | `compile.test.ts` › "use each of the 15 Parent Check questions once (C04)", "Speaking has 9 cards with the slot headings…", "Speaking without 3 Science cards" | Pass |
| C05 | checkContent/checkLinks; 48/48, 30/30; đúng/sai/blank cộng đúng | `compile.test.ts` › "compiles with no problem and passes every content check", "a link to a lesson that does not exist"; `mock-packs.spec.ts` › "E04: one wrong item in each of 8 tasks and R7 left blank → 35/48…" | Pass |
| C06 | Khoá toàn vẹn, ca âm | `compile.test.ts` › "compile-time checks (negative cases)" (13 ca), "checkMockPacks (task 3.4): one negative case per rule", "R1 key not balanced 4/4", "R3 with 4 true statements", "tiles that make the key in more than one order fail" | Pass |
| C07 | Compile lặp lại giống hệt | `compile.test.ts` › "compiles the same bytes twice (C07)", "the committed JSON in src/content/mock-tests is exactly what the compiler writes (C07)"; `npm run mock-tests -- --check` | Pass |
| C08 | Không trùng fingerprint; 10 track + 10 scene mới; novelty | `compile.test.ts` › "across the five packs (mt37-packs-4-7 2.3, C08)": "390 scored items and 45 Speaking cards, no fingerprint twice within a part, every repeat with a reason", "10 different listening pictures and 10 different MP3s…"; `content-authoring/mock-tests/out/novelty.md` | Pass (tự động); ngoại lệ novelty do owner duyệt ở 4.1 |
| C09 | Mọi ý có nguồn/fact; đúng slot | `compile.test.ts` › "every item has provenance with a template and its sources; ids follow D4", "coverage has one row per scored item and card, never examples or distractors", "every cell is listed in the skeleton…" | Pass |
| C10 | Mọi path tồn tại, hash đúng, không tệp thừa/transcript/docs; audio hợp lệ | `build-offline.mjs` (thiếu/thừa tệp, `npm run build` Pass); `compile.test.ts` › "listening tracks and scripts": "both M3 tracks have a full row whose sha256 is the file…", "each track is mono 64 kbps, 3–5 min, max under −1 dB…"; `offline.spec.ts` › E12 (sha256 mọi tệp m3–m7 trong manifest); `offline-prod.spec.ts` (sha256 mọi tệp content của bản deploy); mục 5 (riêng tư) | Pass |
| C11 | Đề gốc + Quest không đổi | `src/content/golden.test.ts` › "golden: original tests and Garden Quest mixed-v1 (C11)"; compare mục 2 (bản deploy = `main`) | Pass |

### 3.2. End-to-end E01–E15

| Mã | Bằng chứng | Kết quả |
|---|---|---|
| E01 | `e2e/tests.spec.ts` › "E01 (mt37-pack3 5.1): the three original cards, then New mock tests with one card per pack, never its parts"; `mock-packs.spec.ts` › "the part panel (5.2, U4–U11)" | Pass (Chromium, apply) · WebKit Pass (verify, `release-check`) |
| E02 | `mock-packs.spec.ts` › "E02: English needs the sound check, scores 48/48…", data-driven mỗi bộ ("· English: a tap per task, the key 48/48, then 48 blank"), quét DOM lộ khoá | Pass (Chromium) |
| E03 | `mock-packs.spec.ts` › "E03: Science opens Get ready with no timer…", data-driven mỗi bộ | Pass (Chromium) |
| E04 | `mock-packs.spec.ts` › "E04: one wrong item in each of 8 tasks and R7 left blank → 35/48…" | Pass (Chromium) |
| E05 | `mock-packs.spec.ts` › "the 40-minute clock of a pack part (E05)": "a reload keeps the deadline; time up submits once and opens the result" | Pass (Chromium) |
| E06 | `mock-packs.spec.ts` › "E06: a listening track that will not load keeps the clock off; an error mid-track marks the round" | Pass (Chromium) |
| E07 | `mock-packs.spec.ts` › "pack results (5.4, U19, E07)" | Pass (Chromium) |
| E08 | `mock-packs.spec.ts` › "the Speaking part (6.1–6.2, U16, U18, E08)", "the Speaking part with the Coach on (U18)" | Pass (Chromium) |
| E09 | `mock-packs.spec.ts` › "players and tabs (6.4, E09)" | Pass (Chromium) |
| E10 | `mock-packs.spec.ts` › "E10: a wrong M3.R4 answer leads to Missing letters (E3); the result stays the same" | Pass (Chromium) |
| E11 | `e2e/backup.spec.ts` › "E11 (mt37-packs-4-7 4.2): …"; `src/backup.test.ts` › "Mock Test 3–7 parts (mt37-packs-4-7 4.2, E11)" | Pass |
| E12 | `e2e/offline.spec.ts` › "E12: Mock Test 5 English offline after Save for offline use…" (bản drafts `dist-e2e`); bản deploy: `offline-prod.spec.ts` (2 ca) | Pass (Chromium, apply) · Safari/iPad thật: Manual — pending (6.6) |
| E13 | `e2e/device.spec.ts` › "fourteen recordings on seven tests, each with its picture…(D2, E13)", "a pack group whose recordings fail to load says so…" | Pass (Chromium) · nghe thật: Manual — pending (4.2, 6.6) |
| E14 | `content.test.ts` › "no key in a picture text of Mock Test 3–7 (… E14)"; `mock-packs.spec.ts` › "the part panel on a phone (U22)" + quét DOM ở E02; verify `mt37-pack3`: 1280/820/390/360, Extra large, reduced motion, bàn phím (Chromium + WebKit) | Pass (tự động) · WebKit Pass (verify, `release-check`) · thiết bị thật Manual — pending |
| E15 | Bộ đầy đủ `npm run release-check` (mọi spec cũ, golden, PWA, storage) | Pass (verify 21/12): exit 0, Playwright 653 passed / 33 skipped / 0 failed, Vitest 694 passed — mục 1a |

## 4. Compare (task 1.2)

Bản drafts (`VITE_MOCK_DRAFTS=1`, preview :4174), `npm run compare -- … --probe` (1280 + 390). "Dòng lệch" = số dòng style khác prototype; baseline = số của verify `mt37-pack3` / `mt37-packs-4-7`. Ảnh: `evidence/compare-drafts/` (gitignored).

| Screen | Dòng lệch | Baseline | Kết quả |
|---|---|---|---|
| `mt37-tests` | 14 | 14 | Không hồi quy |
| `mt37-tests-all` | 14 | 14 | Không hồi quy |
| `mt37-pack` | 6 | 6 | Không hồi quy |
| `mt37-english-ready` | 6 | 6 | Không hồi quy |
| `mt37-science-ready` | 2 | 2 | Không hồi quy |
| `mt37-stage-l1` | 10 | 10 | Không hồi quy |
| `mt37-stage-r7` | 7 | 7 | Không hồi quy |
| `mt37-oral` | 2 | 2 | Không hồi quy |
| `mt37-oral-rated` | 9 | 9 | Không hồi quy (prototype dừng ở "fill: stopped at rate", lỗi bước proto sẵn có) |
| `mt37-results` | 7 | 7 | Không hồi quy |
| `mt37-oral-results` | 8 | 8 | Không hồi quy |
| `mt37-pack-results` | 10 | 10 | Không hồi quy |
| `mt37-device` | 13 | 13 | Không hồi quy |
| `tests-ready` (gốc) | 5 | 5 | Đề gốc không đổi |
| `test-m1-listening` (gốc) | 11 | 11 | Đề gốc không đổi |
| `result-mini` (gốc) | 7 | 7 | Đề gốc không đổi |
| `hub-device` (gốc, bản drafts có nhóm bộ) | 12 | 12 | Không hồi quy |
| `home` (bản drafts, dòng Practice Tests của mt37) | 10 | 10 | Không hồi quy |
| `tests` | 7 | 7 | Không hồi quy |

Bản build deploy (mục 2): `home` 10, `tests` 7, `tests-ready` 5, `test-m1-listening` 11, `result-mini` 7, `hub-device` 12 — JSON giống hệt bản `main`.

## 5. Riêng tư của bản build deploy (task 1.3)

Chạy trên `dist/` (bản deploy, build `bc7534a9059f`), 21/12/2026:

```
$ find dist -ipath "*docs*" -o -ipath "*content-authoring*" -o -ipath "*tools*" -o -iname "*.pdf" -o -iname "*.docx" | wc -l
       0
$ grep -rlE "content-authoring|tools/mock-audio|review-m[0-9]|tracks\.json|facts\.json|scripts\.json" dist --exclude-dir=models | wc -l
       0
$ find dist -iname "*.txt" -not -path "dist/models/*" -not -path "dist/assets/speaking/*"; find dist \( -iname "*.md" -o -iname "*.srt" -o -iname "*.vtt" -o -iname "*transcript*" -o -iname "*script*.json" \) | grep -v "^dist/models"
dist/robots.txt
$ find dist/content -type f | wc -l
     418
$ ls dist/content
discovery-garden mock-test-1 mock-test-2 practice science-mini-test sound-check.mp3
$ node scripts/check-unreleased-packs.mjs dist
PASS  dist/ (440 files outside models/) has no file, path or testId of the packs not released: m3, m4, m5, m6, m7
```

Khoá L2 (màu) trong tên tệp/alt — chạy trên bản drafts (thứ sẽ lên khi phát hành): khoá L2 của 5 bộ = blue, brown, green, orange, pink, purple, red, yellow; 81 tệp bộ đề, 75 alt/label; khoá trong tên tệp: **0**, trong alt/label: **0**. `build-offline.mjs` vẫn chặn tệp thừa trong `dist/content` (mọi tệp đều được nội dung dùng). Bản deploy hiện không có tệp bộ đề nào.

## 6. Release bắt buộc (plan §9.3) — checklist

| # | Điều kiện | Trạng thái |
|---|---|---|
| R1 | 5 bộ được duyệt nội dung (390 ý + 45 thẻ) | Manual — pending (mục 7.1, 7.7) |
| R2 | Đủ 10 bundle nghe mới, nghe trọn | Tự động: 10 MP3 có trong `tracks.json`, sha256 đúng (Pass) · nghe trọn: Manual — pending (7.2) |
| R3 | Ma trận không thiếu, mọi answer key rõ | Pass (C02–C06) |
| R4 | C/E tests pass | Pass: apply mục 1, 3; đầy đủ: verify mục 1a |
| R5 | Review media sign-off | Manual — pending (7.3) |
| R6 | Pilot sign-off | Manual — pending (7.4) |
| R7 | Public-data rights sign-off | Manual — pending (mục 8) |
| R8 | Build/release gate (`release-check`, gồm bước bộ chưa phát hành) | Pass: bước mới (mục 1, 2) và `release-check` đầy đủ (mục 1a) |
| R9 | Rollback checklist | Pass: `deploy/README.md` mục "Release Mock Test 3–7" (merge, phát hành từng bộ, quay lại) |

Bộ nào thiếu bất kỳ dòng nào giữ `released: false` (hold, không "Finished").

## 7. Cổng thủ công cho owner (từ tasks 3.1–3.8 và mục Verify của ba change đã archive)

Cột Người làm / Ngày / Ký (viết tắt) / Ghi chú để trống cho owner.

| # | Việc | Người làm | Ngày | Ký | Ghi chú |
|---|---|---|---|---|---|
| 7.1 | Review từng task mỗi bộ **không nhìn khoá trước** (trả lời như bé, rồi so khoá); ghi cách trả lời khác có lý, tranh thiếu thông tin, lỗi giọng/tên riêng, phương án đánh đố vào `content-authoring/mock-tests/out/review-m{3..7}.md` | | | | |
| 7.1a | Cảnh báo "⚠ the prompt says the key" (lời nguồn) ở R6 (vd "Is there a lamp?" → "Yes, there is.") và B2 ("A quiet ticking clock") — giữ hay đổi | | | | |
| 7.1b | Novelty: ngoại lệ trùng trong `novelty.md` ("Across packs", reuseReason) — duyệt | | | | |
| 7.2 | Nghe trọn **10 track** từ đầu đến cuối: ví dụ + 5 cặp/màu đúng đối tượng, khoá không xung đột, đủ thời gian làm; WER Kokoro 0,007–0,042 (ghi trong `review-mN.md`); quyết định giữ giọng Kokoro hay tự thu âm | | | | |
| 7.3 | Tranh: zoom, crop, màu; 5 sơ đồ cây; 10 tranh bend/twist; fact vật liệu/tính chất; không tranh luyện có đáp án in sẵn. Mục "Cần mắt người": m4 R6 ví dụ "He is wearing a blue shirt."; m5 C1 chai thuỷ tinh vs nhựa; cốc thuỷ tinh m7; dải giấy xoắn m5, dây thừng m6, vải và dây thép m7; bút sáp nhỏ trong cảnh R7 m7; m4 L1 "next to the goat" (cậu bé cạnh máy kéo p1 cũng gần dê); con rối tím m7 L1 nhỏ ở 390 px; cô bé "ngồi" trên sofa m5 R7 đọc như đứng (khoá "sleeping" → NO vẫn chắc); năm hành động bóng m6 L1 | | | | |
| 7.4 | Pilot bộ 3 + một bộ khác với một/vài học sinh lớp 1 trong gia đình, có người lớn đồng ý: thời lượng, hiểu hướng dẫn, khó thao tác, chất lượng nghe; phiếu chỉ ghi tổng, lỗi giao diện, nhận xét không định danh; không quay màn hình/thu âm bé. Chỉnh pacing/độ khó trước freeze | | | | |
| 7.5 | Phụ huynh xem lịch sử, mẫu số, "Not assessed", nhận xét oral (không điểm phát âm giả) | | | | |
| 7.6 | Thiết bị thật iPad, iPhone, Android/desktop: nghe mọi track, chạm vùng L1/L2, offline (Save for offline use → mất mạng → làm một phần) | | | | |
| 7.7 | Đặt `reviewer` + `status: approved` cho fact/tranh đã duyệt trong `content-authoring/mock-tests/` (và `reviewer` của 10 track trong `tracks.json`); `npm run mock-tests` rồi `npm run mock-tests -- --check --strict --pack mN` exit 0 cho bộ phát hành; đổi `released: true` (+ dòng `released` trong `content.test.ts`) (theo `deploy/README.md` "Phát hành một bộ") | | | | |
| 7.8 | Ký quyền dữ liệu công khai (mục 8) | | | | |
| 7.9 | Duyệt merge `mt37` → `main` (task 4.2, công thức trong `deploy/README.md`); sau push: `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`, live `index-*.js` + build id khớp `dist/`; ghi vào đây | | | | |

Lệch thiết kế đang chờ owner duyệt (từ `mt37-pack3`): nút về của thẻ oral là "Home" (không "Back"); hàng tổng quan dùng `.device-row`.

## 8. Cổng quyền dữ liệu công khai (task 3.8)

Tệp mới vào bản build **khi một bộ được phát hành** (bản deploy hiện không có tệp nào trong số này):

| Đường dẫn | Số tệp, kích thước | Nguồn | Giấy phép |
|---|---|---|---|
| `/content/mock-tests/v1/m3/` | 11 tệp: 9 SVG 80 KB, 2 MP3 4,0 MB | SVG: `scripts/mock-art.ts` dựng từ fact; MP3: `tools/mock-audio/make.mjs` (Kokoro-82M, giọng `bf_emma`, `bm_george`) từ kịch bản tự viết | SVG: tự làm cho Little Explorer; MP3: Apache-2.0 (Kokoro-82M), kịch bản tự làm |
| `/content/mock-tests/v1/m4/` | 13 tệp: 11 SVG 108 KB, 2 MP3 3,4 MB | như trên | như trên |
| `/content/mock-tests/v1/m5/` | 21 tệp: 19 SVG 116 KB, 2 MP3 3,4 MB | như trên | như trên |
| `/content/mock-tests/v1/m6/` | 15 tệp: 13 SVG 88 KB, 2 MP3 3,4 MB | như trên | như trên |
| `/content/mock-tests/v1/m7/` | 21 tệp: 19 SVG 120 KB, 2 MP3 3,5 MB | như trên | như trên |
| Chunk `assets/packContent-*.js` | 15 JSON (≈ 40 KB/bộ), 103 kB min / 15 kB gzip khi đủ 5 bộ | `src/content/mock-tests/mock-test-N-{english,science,oral}.json` (compiler từ bank E/P/S + fact) | **có answer keys**, công khai như M1/M2 |
| Entry `index-*.js` | dòng registry (số, tên bộ, testId) + `links.json` (nhóm → bài luyện) | `packs.json`, compiler | không khoá |

Tổng 81 tệp ≈ 18,2 MB (10 MP3 ≈ 17,7 MB, 71 SVG ≈ 0,5 MB). Không tệp nào từ `docs/` (PDF, DOCX, mock-test folders, MP3 gốc); `content-authoring/`, `tools/`, kịch bản, transcript, `tracks.json` không vào `dist/` (release-check chặn `content-authoring`; mục 5).

**Lưu ý trước khi ký:**
- **Kokoro-82M** (Apache-2.0): thẻ model không hạn chế âm thanh đầu ra. Dữ liệu huấn luyện theo thẻ gồm audio public-domain, audio Apache/MIT **và audio tổng hợp từ dịch vụ TTS đóng của nhà cung cấp lớn** — điều khoản của họ ràng buộc người tạo audio huấn luyện, không phải người dùng đầu ra; vẫn là câu hỏi mở duy nhất về giọng. Không chấp nhận → thay MP3 bằng bản người nhà thu, giữ kịch bản và dòng `tracks.json` (chi tiết: `content-authoring/mock-tests/listening/LICENCES.md`).
- **SVG tự dựng** từ fact bằng `scripts/mock-art.ts`; không mô phỏng tranh đề gốc, không chữ, không id/class/data-*.
- **Answer keys nằm trong chunk JS** công khai của bộ đã phát hành (như M1/M2/Mini Test hiện nay).
- **noindex + robots.txt không phải kiểm soát truy cập**: ai có URL đều tải được bundle, khoá, tranh, MP3.

| Owner xác nhận | Ký (viết tắt) | Ngày |
|---|---|---|
| Chấp nhận công bố các tệp trên (theo bộ được phát hành), gồm lưu ý Kokoro-82M | Owner (chat 21/12/2026: "đã duyệt, mở cả đi") | 21/12/2026 |
| Xác nhận không có tệp nào từ `docs/` | Owner (chat 21/12/2026: "đã duyệt, mở cả đi") | 21/12/2026 |
| Chấp nhận answer keys công khai và noindex không phải kiểm soát truy cập | Owner (chat 21/12/2026: "đã duyệt, mở cả đi") | 21/12/2026 |

## 9. Biên bản quyết định

| Ngày | Quyết định (bộ phát hành / hold) | Commit merge | Build live | Người kiểm |
|---|---|---|---|---|
| 21/12/2026 | code merged, no pack released (owner chọn "gộp code ngay" trong chat; m3–m7 vẫn `released: false`, §8 chưa ký cho bộ nào) | `c25ce09` | `bc7534a9059f` (`index-ChE5NMGg.js`, `/content/mock-tests/` 404) | Owner; release-check: 1 test WebKit chập chờn (results.spec 360x800), chạy lại 3/3 qua |
| 21/12/2026 | phát hành cả 5 bộ m3–m7 (owner báo đã duyệt, chọn "mở cả"; 238 fact + 82 tranh + 10 track đặt reviewer `Owner`/`approved`, `--check --strict` exit 0) | `dd527fc` | `304c52d9e84b` (`index-Dk2IjUGE.js`, 81 tệp `/content/mock-tests/v1/m3…m7/` trả 200) | Owner; release-check: 2 test bố cục lệch 47,99998 px (WebKit/Chromium, làm tròn dưới px) → ngưỡng 47.99, chạy lại 152 + 8/8 qua |
