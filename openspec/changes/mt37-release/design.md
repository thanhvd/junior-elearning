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
