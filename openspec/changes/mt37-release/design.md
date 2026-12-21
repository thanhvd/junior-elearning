# Design

## Context

Xem proposal.md và quyết định chung trong design của `mt37-compiler` (đặc biệt 4 quyền công bố, 7 Git). Mẫu: `openspec/changes/archive/2026-12-19-p5-release-gate/` (acceptance.md có bằng chứng và chữ ký). Trên `mt37` không có live check; `release-check -- --live` chỉ chạy sau khi merge vào `main`.

## Goals / Non-Goals

**Goals:** bằng chứng đầy đủ cho C01–C11, E01–E15; danh sách thủ công §9.3; cổng quyền; công thức merge + rollback.

**Non-Goals:** nội dung/tính năng mới.

## Decisions

### D1. acceptance.md
Bảng: mã, kết quả mong đợi, bằng chứng (spec + test name, lệnh, đường dẫn screenshot trong `evidence/` gitignored), trạng thái. Mục thủ công §9.3 có cột người làm, ngày, chữ ký (tên viết tắt), ghi chú — để trống cho owner.

### D2. Duyệt fact bởi owner
Owner (hoặc người review thứ hai theo checklist §5.3) đặt `reviewer` và `status: approved` trong `facts.json`; chạy `npm run mock-tests -- --check --strict`; bộ nào còn fact draft giữ `released: false`.

### D3. Công thức merge (owner duyệt mới chạy)
```
git checkout mt37 && git fetch origin && git merge origin/main   # giải xung đột nếu có
npm run release-check                                              # exit 0
git checkout main && git pull --rebase origin main
git merge --no-ff mt37 -m "Merge mock tests 3–7 (mt37)"
npm run release-check
git push origin main                                               # tự deploy
# ≈ 90 s sau:
scripts/deploy.sh --check https://junior-elearning.thanhvu.work    # index-*.js và build id khớp dist/
```
Không force-push, không `--no-verify`. Rollback: mục "Stop and roll back" của `deploy/README.md` (không xoá localStorage). Sau merge thành công: archive change này, sync spec, commit "Archive mt37-release and add its main specs" trên `main`.

## Risks / Trade-offs

- [Owner chưa có thời gian pilot] → bộ chưa pilot giữ `released: false`; có thể merge sớm chỉ bộ 3 nếu owner muốn (bộ khác hold).
- [Xung đột với main trong lúc chờ] → merge `origin/main` vào `mt37` định kỳ, chạy lại `release-check`.

## Migration Plan

Xem D3. Rollback theo `deploy/README.md`.

## Quyết định khi áp (apply, 21/12/2026)

1. **1.1 — main không đổi.** `git fetch origin`: `origin/main` đã nằm trong `mt37` (merge-base = `origin/main`), không có gì để merge. `release-check` đầy đủ, WebKit và mọi project Playwright để verifier chạy một lần (luật tốc độ 3); apply chỉ chạy gate nhắm đích.
2. **1.4 — lọc lúc build bằng module ảo.** `vite.config.ts` plugin `mockPacks`: `virtual:mock-packs` (dòng registry của `packs.json`, nằm trong entry) và `virtual:mock-pack-parts` (import JSON của các phần, chunk `packContent` nạp lười). Bản build (`command === 'build'`) không `VITE_MOCK_DRAFTS=1` chỉ lấy bộ `released: true`; dev server, Vitest (`serve`) và bản `VITE_MOCK_DRAFTS=1` lấy mọi bộ. `index.ts` đọc registry từ module ảo, `packContent.ts` lấy phần thi từ module ảo (thứ tự như cũ: theo `packs.json`, English rồi Science). Lọc cả registry (không chỉ JSON phần thi) để `dist/` không còn testId của bộ chưa phát hành, như bước release-check đòi; `shownPacks` giữ bộ lọc cũ (giờ trùng `packs` ở mọi chế độ, để làm chốt thứ hai).
3. **1.4 — `build-offline.mjs` suy ra bộ có trong bản build từ chính bản build:** bộ nào testId English không có trong script nào của `dist/assets` thì bị bỏ: xoá `dist/content/mock-tests/v1/mN/` (và thư mục `mock-tests` nếu rỗng) trước khi ghi `asset-manifest.json`, và JSON của bộ đó không tính vào tập "used" (nên kiểm thiếu/thừa tệp vẫn chạy đúng cho bộ có trong build). Một nguồn sự thật duy nhất là plugin Vite; không phải truyền `VITE_MOCK_DRAFTS` cho build-offline.
4. **1.4 — bước release-check** `scripts/check-unreleased-packs.mjs [dist]` (tệp riêng để chạy độc lập và thử đột biến): đọc `packs.json`, thất bại khi một tệp ngoài `dist/models` có đường dẫn `/content/mock-tests/v1/mN/` hoặc chứa chuỗi đó hay `mock-test-N-` của bộ `released: false` (JS, JSON, `asset-manifest.json`, `sw.js`, `index.html`). `dist/models` (tệp model bên thứ ba) bỏ qua.
5. **1.4 — `links.json` giữ trong entry.** Bảng nhóm → bài luyện (`"M3.R1": ["EV2", …]`, `practice.ts` `testLinks`) không có khoá, tranh hay testId; chỉ là id nhóm. Không lọc (lọc cần thêm một module ảo cho một bảng vô hại).
6. **1.4 — E12 chạy trên bản build drafts của project `offline`.** Project `offline` (`dist-e2e`, đã là bản build riêng `VITE_COACH=1`, không bao giờ `dist/`) thêm `VITE_MOCK_DRAFTS=1`; E12 chuyển nguyên văn từ `offline-prod.spec.ts` sang `offline.spec.ts`, đọc `dist-e2e/asset-manifest.json` và `dist-e2e/content/mock-tests/v1` (không bỏ expect nào). Không thêm web server thứ tư (thêm một bản build mỗi lần chạy đủ bộ). `offline-prod.spec.ts` (bản deploy) có test mới thay chỗ: manifest/script không có bộ chưa phát hành, bộ đã phát hành có mặt, hash mọi tệp content đúng, và một thiết bị có lượt của bộ bị giữ lại vẫn mở được (quyết định 7).
7. **4.1 — lỗi tìm thấy: kết quả của một bộ không có trong bản build, bấm "Try again" → "Something went wrong".** Tình huống: một bộ đã phát hành, bé đã làm, rồi bộ đó về `released: false` (hoặc quay về bản cũ). Lượt vẫn hiện trong My results (tiêu đề và điểm nằm trong bản ghi), nhưng nút chính "Try again" gọi `contentOf` của một phần không còn nội dung → `TypeError … soundCheck` → ErrorBoundary (dữ liệu không mất, tải lại là xong). Sửa nhỏ nhất ở `App.tsx`: `heldPart(testId)` (testId dạng `mock-test-N-…` mà registry của bản build không có) → nút chính là "My results" và về My results (cả kết quả thẻ lẫn kết quả bài thi); không thêm chữ UI mới. Bài dở của bộ đó không hiện ở Today/Continue và không bị chạm. Test: `offline-prod.spec.ts` "deploy build: no pack that is not released; rounds of a held pack still open and stay on the device" (fixture `e2e/fixtures/mt37-held-pack.json` = localStorage thật tạo trên bản drafts: một lượt Science m3 đã nộp, một bài dở English m3); thất bại trên mã cũ (`Try again` còn, `toHaveCount(0)` nhận 1). Bản `main` hiện tại (`index-B2dXYM3z.js`) có cùng hành vi khi gặp lượt như vậy (đã thử) → ghi trong `deploy/README.md`: khi bé đã làm bộ đề, quay lại bằng `released: false` thay vì revert merge.
8. **Bundle (bản build deploy, gzip):** entry `index-*.js` 161,71 kB → 161,55 kB (registry 5 bộ ra khỏi entry, +`heldPart`); chunk `packContent` 15,08 kB → 0,09 kB (rỗng); `dist/content` 499 tệp 42,5 MB → 418 tệp 25,1 MB (đúng bằng trước mt37). Bản drafts giữ nguyên (chunk ≈ 15 kB, 499 tệp).
9. **2.1 — `acceptance.md`** chỉ ghi Pass cho những gì đã chạy trong change này hoặc đã ghi kết quả trong mục Verify của ba change đã archive (nêu nguồn); phần verifier sẽ chạy (release-check đủ, WebKit, `openspec validate --all --strict`) ghi "Not run (verifier)". Mục thủ công để trống cột người làm/ngày/chữ ký.
10. **`npm run mock-tests` cần plugin.** `scripts/generate-mock-tests.ts` chạy compiler qua `runnerImport` của Vite với `configFile: false`; `compile.ts` → `quest.ts` → `index.ts` giờ import `virtual:mock-packs`. Sửa: `vite.config.ts` export `mockPacks`, generator truyền `plugins: [mockPacks()]` (chế độ serve → mọi bộ, như trước). `--check` lại "25 files up to date".

## Verify (agent verify, 21/12/2026)

Kiểm hoài nghi, không tin báo cáo apply. Nhánh `mt37`, `origin/main` = `51b550e` đã nằm trong nhánh (không có gì để merge).

**1. Merge an toàn khi mọi bộ còn hold.** Bản build deploy của `mt37` (`bc7534a9059f`, `index-ChE5NMGg.js`) so với bản build của `origin/main` trong worktree scratch (ra đúng build `6f78976ffd7a` = live, `index-B2dXYM3z.js`; worktree đã xoá):
- Danh sách tệp (ngoài `models/`, giống hệt từng byte): khác đúng 2 tệp mới `assets/MockPack-*.js` (màn panel/kết quả bộ, lazy, không tải khi không có bộ) và `assets/packContent-*.js` (chunk rỗng: `var e=[],t=[]…`); mọi chunk khác chỉ đổi tên hash. `dist/content` 418 tệp giống hệt từng byte; `index.html` chỉ khác build id + tên entry/CSS; `sw.js` chỉ khác `BUILD`; `asset-manifest.json` khác theo các tên đó.
- CSS: chỉ thêm luật `.pack-*`, `.device-section details/summary`, `.state.todo`, `.testgrid+.pack-shelf` (không có phần tử nào ở bản hold) và `dialog > .stack > .between:first-child { flex-wrap: nowrap }` (sửa "Close xuống dòng" của verify `mt37-pack3`, áp cho mọi hộp thoại: Close luôn góc phải như prototype).
- Entry: không testId, đường dẫn, tiêu đề bộ ("School Day"…) hay JSON phần thi nào; còn lại duy nhất `links.json` (90 khoá `M3.L1`…`M7.O9` → id bài luyện, không khoá/tranh/testId; quyết định 5) — chính nó giúp "Practise this skill" của lượt bộ bị giữ vẫn chạy.
- Hành vi: dump chữ của welcome, Home, Learn, Garden Quest, Practice Tests, Get ready Mock Test 1, My results và cả 11 mục Parent Hub (Overview … About, gồm Settings, Backup, Device check) trên hai bản: **giống hệt** (943 dòng, đã thay build id/giờ/MB). Home "Two English tests and one Science test", không "New mock tests", Device check "all four recordings" (`offline-prod.spec`).
- `check-unreleased-packs.mjs dist`: PASS (440 tệp). Live vẫn `6f78976ffd7a`.

**2. Đường phát hành (bản sao scratch, đã xoá; `git diff` của repo không bị chạm).** m3 `released: true` với fact draft → `compile.test.ts` từ chối ("m3 is released with draft content", 46 mục) và `content.test.ts` (dòng khẳng định registry). Rồi duyệt giả m3 (fact/tranh `approved` + reviewer, `reviewer` 2 track) → tìm ra 3 lỗi của công thức (dưới), sửa xong: `npm run mock-tests` (2 báo cáo đổi), `--check --strict --pack m3` exit 0, Vitest 47 tệp xanh, build: "packs not in this build: m4, m5, m6, m7", chỉ thư mục m3 (429 tệp content, 28,5 MB; chunk 20,6 kB / 4,75 kB gzip), `check-unreleased-packs` PASS; `offline-prod.spec` 2/2; probe: Save for offline use → mất mạng → Mock Test 3 English mở, tranh m3 tải, `listen-1.mp3` phát; Mock Test 4 không có; Home "Three English, two Science and one Speaking test".

**3. `check-unreleased-packs.mjs`.** Đột biến lại: testId trong `sw.js`, tệp `content/mock-tests/v1/m4/x.svg`, đường dẫn m6 trong `index.html` → exit 1; chuỗi hợp lệ thêm vào entry (`"mock-test-2"`, `/content/mock-test-1/task-1.mp3`, `mock-test-12`, `Mock Test 3`, `M3.R1`) → exit 0 (không báo nhầm; entry vốn có "mock-test-1" 2 lần). Thứ tự trong `release-check`: build → `mock-tests --check` → content-authoring → bộ chưa phát hành → các kiểm `dist/` → Playwright (project `offline-prod` build lại `dist/` cùng cấu hình) → openspec: đúng.

**4. `heldPart` và các lối vào khác.** Fixture giàu hơn tạo trên dev server (mọi bộ): lượt English 0/48, Science 0/30, Speaking 9 thẻ đã chấm, bài dở English, bài dở Speaking (thẻ 2), rồi mở trên bản deploy: Home/Today (không "Continue", không "Mock Test 3"), Learn (không banner), Garden Quest, Practice Tests, My results → mở cả 3 lượt → nút chính "My results" (không "Try again"), "Practise this" từ kết quả Speaking mở bài luyện; Parent Hub: 11 mục, Results → mở cả 3 lượt; Backup (chỉ mở mục; `backup.ts` không tra nội dung bộ, E11 phủ xuất/nhập), Device check, Speaking report, Settings. Không `pageerror`, không "Something went wrong.", localStorage giữ nguyên từng chuỗi. Không có lỗi mới.

**5. E12.** Thân test giống nguyên văn bản cũ, chỉ `dist` → `dist-e2e` (3 chỗ); `expect(`: `offline-prod.spec` 21 → 27, `offline.spec` 72 → 81. Project `offline` build `--outDir dist-e2e` + `build-offline.mjs dist-e2e`, không chạm `dist/`.

**6. acceptance.md.** 26 tên test của C01–C11/E01–E15 đều có (grep từng tên); đọc lại E04 (35/48, 8 wrong, 5 blank), C07, golden C11, E13 (14 recordings, 5 nhóm): khẳng định đúng điều ghi. Không dòng thủ công nào ghi Pass. §7 đủ so với ba mục Verify đã archive (mắt người m4/m5/m7, lệch D4/D5, Kokoro, novelty); §8 đủ (SVG, MP3 Kokoro + lưu ý dữ liệu huấn luyện, JSON có khoá, `links.json`, docs, noindex).

**Lỗi tìm thấy và sửa** (commit "Fix … found in mt37-release verify"):
1. **`--check --strict` không thể qua khi phát hành từng bộ.** `runAll` áp `--strict` cho mọi bộ đã commit, `--pack` không giới hạn; công thức README bước 2 (và acceptance 7.7) đòi exit 0 trong khi các bộ khác còn draft → chỉ qua khi cả năm bộ duyệt. Sửa `compile.ts`: `--strict --pack mN` chỉ xét bộ đó (không `--pack`: mọi bộ, như cũ). Test: `compile.test.ts` › "--strict --pack mN judges that pack only…" (thất bại trên mã cũ).
2. **`compile.test.ts` ghim trạng thái draft của m3.** "a released pack has every fact…" khẳng định m3 còn track/fact/tranh draft, và "each track … no reviewer yet" khẳng định `reviewer: null` → owner duyệt m3 là Vitest đỏ (README chỉ nhắc dòng `released`). Sửa: kiểm khả năng bắt của chốt trên một registry toàn draft (mọi bộ, không phụ thuộc owner đã duyệt gì); track: `reviewer` null hoặc chữ thật. Bằng chứng: bản sao m3 đã duyệt chạy xanh; chỉ còn dòng `released` của `content.test.ts` phải sửa (README ghi rõ).
3. **README thiếu bước sinh lại báo cáo.** Duyệt fact làm đổi `out/provenance.json` và `review-mN.md` → `mock-tests --check` (bước release-check) đỏ. README bước 2 thêm `npm run mock-tests` trước `--check --strict --pack mN`; mục quay lại thêm: sau `git revert -m 1`, merge lại phải revert cái revert trước.
4. **Test "rounds of a held pack" tự tắt khi m3 phát hành** (`return` nếu m3 không hold). Sửa: fixture đổi sang bộ đầu tiên còn hold (`mock-test-3-` → `mock-test-N-`), đếm `[data-pack]` theo số bộ đã phát hành; đã chạy trên bản sao m3 phát hành (dùng m4): xanh.
5. CLAUDE.md Status/Privacy còn nói `shownPacks` là chốt và "will ship only released packs": sửa theo `mockPacks`, `check-unreleased-packs`, `heldPart`, `dist/content` 418 tệp khi mọi bộ hold.

**Chưa sửa, ghi lại:** spec `mock-pack-release-gate` đòi owner ký quyền (§8) trước **mọi** merge vào `main`, kể cả khi năm bộ đều hold (bản deploy khi đó không thêm tranh/MP3/khoá nào, chỉ mã + `links.json`). Merge sớm cần owner ký §8 dòng 2–3 (hoặc ghi rõ ở §9 là merge mã, chưa phát hành bộ nào).

**Gates (một lần, cuối):** `caffeinate -i npm run release-check` exit 0 — Vitest 694 passed / 2 skipped; build `bc7534a9059f`, entry 161,55 kB gzip, `dist/content` 418 tệp 25,1 MB; bước bộ chưa phát hành PASS; Playwright 653 passed, 33 skipped, 0 failed, 0 flaky (chromium 332, webkit 307, offline 12, offline-prod 2); openspec 58/58. Sau đó `openspec validate --all --strict` 58/58, `npm run mock-tests -- --check` 25 tệp khớp. `expect(`: 4157 → 4163.
