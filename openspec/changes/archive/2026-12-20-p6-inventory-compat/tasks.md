# Tasks

Trước khi áp: Phase 1–5 đã archive (đúng ở 20/12/2026). Design inventory chung của Phase 6: `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` (change này không xây phần tử UI nào; B01 dựng khung dữ liệu theo hồ sơ ở 2.3). Ước lượng 4–6 giờ.

## 1. Mapping và baseline (1.5–2 giờ)

- [x] 1.1 Viết `openspec/changes/p6-inventory-compat/mapping.md`: bảng module PHASE-6 §8 → đường dẫn thật (`src/speaking/contracts.ts`, `audio/capture.ts`, `audio/prepare.ts`, `asr/modelManifest.ts`, `asr/modelCache.ts`, `asr/asr.worker.ts`, `asr/asrClient.ts`, `assessment/normalize.ts`, `assessment/rubrics.ts`, `assessment/evaluate.ts`, `assessment/policy.ts`, `game/coachController.ts`, `src/screens/Coach*.tsx`, `storage/speakingAdapter.ts`, `reports/speakingMetrics.ts`, `src/content/speaking-rubrics.json`, `public/models/…`, test ở `src/speaking/**/*.test.ts` + `e2e/`), điểm tích hợp thật (`App.tsx` `Screen`, `storage.ts`, `profiles.ts`, `practice.ts`, `Practice.tsx` `Spoken`, `quest.ts`, `review.ts`, `rewards.ts`, `backup.ts`, `log.ts`, `today.ts`, `ParentHub.tsx`, `public/sw.js`, `scripts/build-offline.mjs`, `vite.config.ts`, `deploy/*`), lệnh test cụ thể; không cài/cập nhật dependency; xác nhận: mỗi hàng §8 có một đường dẫn
- [x] 1.2 Chạy `npm test`, `npm run build`, `npm run e2e`, `npm run release-check`; ghi số test, thời gian, phiên bản Node/npm/dependency (`npm ls --depth=0`), kích thước `dist` và `asset-manifest.json` (shell/content) vào `baseline.md`, log vào `evidence/` (gitignored); ghi SHA-256 của `docs/PLAN.md`, `docs/PHASE-1..5.md`, `docs/PHASE-1..5.html` vào `mapping.md`
- [x] 1.3 Tạo fixture `e2e/fixtures/p6-baseline-backup.json`: trên dev server tạo hồ sơ "Player A" và "Player B", A làm một vòng Speaking (PW01 vòng 1, có đánh giá), một đề (Science Mini Test nộp), một chặng Garden Quest; xuất backup gia đình; kiểm tệp không có tên thật

## 2. Inventory và khung module (2–3 giờ)

- [x] 2.1 `src/speaking/inventory.ts` (D2) + `src/speaking/inventory.test.ts`: 27 deck, tổng 320 (sau khi thêm P4R-05, xem 2.2), PW 207 (19/12/7/23/30/18/18/12/18/20/15/15), PC 15, P4R 5, `baselineDiff()` rỗng và báo đúng deck khi lệch; mỗi item có `sourceRef` không rỗng; 9 thẻ Speaking của `quest.json` trỏ về item có trong inventory
- [x] 2.2 Kiểm P4R-05 trong `docs/1A Semester 1 Speaking Revision.docx` và `docs/PHASE-3.html` (D3); ghi nguyên nhân và đề xuất vào `mapping.md` mục "Cần duyệt"; dựng được từ nguồn → thêm thẻ (commit riêng "Add the missing Speaking card P4R-05"), cập nhật số thẻ trong test, spec `practice-content`, inventory
- [x] 2.3 `src/speaking/contracts.ts`: các kiểu PHASE-6 §7.1 nguyên văn (`VoiceContext`, `SpeakingRubric`, `AsrEvidence`, `SpeakingAssessment`, `SpeakingAttemptV1`) + `CaptureHandle`, `PreparedAudio`, `EvaluationContext`, `CommitResult`, `DateRange`, `RubricCriteria` (union rỗng, điền ở `p6-coverage-evaluation`), `CoachProfileSettings` (B01: `enabled`, `modelId`, `saveText`, `consentAt`); `src/speaking/policy.json` + `src/speaking/flag.ts` (D4, gồm `VITE_COACH=1` và `?coach=1` chỉ ở dev; test: bản build không có chuỗi `coach=1` — `grep -r "coach=1" dist/` rỗng); `src/speaking/speakingAdapter.ts` placeholder (`commitAttempt` vào bộ nhớ, trả `CommitResult`) + test
- [x] 2.4 `src/speaking/contracts.test.ts` (D5): id trùng → lỗi có mã; mọi item inventory có chính sách (mặc định `{ mode: 'manual', status: 'draft' }`); fixture 1.3 qua `parseBackup` hợp lệ và giữ số bản ghi; `policy.json` sai dạng → lỗi
- [x] 2.5 `e2e/coach-flag.spec.ts` (Chromium + WebKit): flag Off → Home, Learn tab Speaking, một thẻ nói, Garden Quest chặng 7, Parent Hub có cùng tiêu đề/nút như trước change (danh sách chụp ở 1.2); sau một vòng nói, localStorage không có khóa chứa `:speak:` hoặc `:coach`; không có lời gọi `getUserMedia` (spy qua `addInitScript`) (A01, C01)
- [x] 2.6 `scripts/release-check.sh`: bước so SHA-256 tài liệu Phase 1–5 với `mapping.md` (bỏ qua khi thiếu `docs/`); xác nhận bằng một lần chạy PASS và một lần sửa thử một byte bản sao → FAIL

## 3. Luật và kết thúc (0.5–1 giờ)

- [x] 3.1 Cập nhật `CLAUDE.md` theo D1 (câu mở đầu, Hard rules Phase 6, Storage contract dành sẵn `…:coach`, `…:speak:{attemptId}`, `…:draft:speak-{roundId}`, Privacy: gói model trong Cache Storage); giữ nguyên các luật cũ còn đúng; không đổi dòng Status
- [x] 3.2 Chạy `npm test`, `npm run build`, `npm run e2e`, `openspec validate --all --strict` đều xanh; ghi output vào `baseline.md`
