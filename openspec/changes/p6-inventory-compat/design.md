# Design

## Context

- App Phase 1–5 (React 19 + TS + Vite, không router: `App.tsx` giữ `Screen`), store `src/storage.ts` (khóa `hk1:v1:…`, revision, cách ly bản hỏng), hồ sơ `src/profiles.ts`, Practice Garden `src/content/practice.ts` + `src/screens/Practice.tsx` (thẻ nói `OralCard`, đánh giá Self/Parent bằng On my own / With help / Needs practice / Not assessed / Skipped), Garden Quest `src/quest.ts` (9 thẻ Speaking), review `src/review.ts`, backup `src/backup.ts` (`schemaVersion: 1`), log `src/log.ts`, service worker `public/sw.js` + `scripts/build-offline.mjs`, CSP chỉ khi build (`vite.config.ts`).
- Đếm thật (vitest, 20/12/2026): khu Speaking có 27 bài (P1, P2C, P2N, P2T, PW01–12, P3, P4, P4R, P5B, P5M, P5W, P5D, P6, PC1–3) = **319** thẻ nói. Baseline PHASE-6 §4.1 = 320; khác ở P4R: app 4 thẻ (`speaking.activities`), PHASE-3.html có `P4R-01…05`. Ngoài khu Speaking app còn 143 thẻ nói ở English (EV1–4, EA, EU) và Science (S1A, S2A, S2C/D/E, S3A/B/C/G) — ngoài phạm vi 27 deck của §4.1.
- `docs/` bị gitignore (chứa tài liệu gốc riêng tư): mọi tài liệu kỹ thuật Phase 6 mà §8 đặt ở `docs/phase6/` sẽ nằm trong thư mục change (archive cùng change).

## Goals / Non-Goals

**Goals:** mapping thật; baseline đo được; inventory máy đọc được làm nguồn cho rubric (`p6-coverage-evaluation`); khung kiểu và flag để 8 change sau cắm vào; luật CLAUDE.md mới.

**Non-Goals:** micro, model, UI, rubric thật (các change sau). Không sửa nội dung Phase 3 để "đủ 320".

## Decisions

### D0. Chia Phase 6 thành 9 change theo §9

| # | Change | Mốc | Phạm vi |
|---|---|---|---|
| 1 | `p6-inventory-compat` | 6.0 | mapping, baseline, inventory, contract, khung, CLAUDE.md |
| 2 | `p6-model-spike` | 6.1 | pin Transformers.js + model, giấy phép, tải model khi build có SHA-256, harness benchmark, fixture tổng hợp, chính sách thiết bị v1 |
| 3 | `p6-audio-recorder` | 6.2 | thu âm, PCM 16 kHz, kiểm chất lượng, nghe lại, mức âm |
| 4 | `p6-local-inference` | 6.3 | worker Whisper, cache model, service worker, CSP/nginx, mục Setup trong Hub |
| 5 | `p6-coverage-evaluation` | 6.4 | rubric 319(+1) item, chuẩn hoá, bộ chấm thuần, policy, báo cáo phủ |
| 6 | `p6-coach-ui-games` | 6.5 | màn Coach theo PHASE-6.html, 6 trò, preview, lối vào, lỗi; **design inventory** |
| 7 | `p6-history-parent-hub` | 6.6 | bản ghi, báo cáo Speaking, review/thưởng, backup v2, quyền riêng tư |
| 8 | `p6-verification-pilot` | 6.7 | 43 ca §11.2, chỉ tiêu §11.1, thử thật, pilot gia đình, phát hành |
| 9 | `p6-pronunciation-research` | 6.8 | R1–R4, báo cáo nghiên cứu GOP, không vào release |

Áp lần lượt, archive xong change trước mới áp change sau. Lệch nhỏ so với §9: adapter lưu bản nháp/commit lần nói chuyển từ 6.6 sang 6.5 (6.5 cần Save & exit/resume để nghiệm thu C05, D07); 6.6 giữ phần cứng hoá (idempotency thưởng, hai tab, lỗi lưu, restore). Setup trong Hub chuyển sang 6.3 (giao diện của model manager, cần để tải model và kiểm micro).

### D1. Luật mới trong CLAUDE.md (task 3.1)

Thay câu mở đầu "No server, no accounts, no AI, no microphone." bằng: "No server, no accounts, no cloud AI. Phase 6 adds an opt-in Local Speaking Coach: speech recognition runs on the device; the microphone is off until a grown-up enables it for a player." Thêm vào Hard rules (nguyên văn ý PHASE-6 §1.3, §5, §7.4):

- Microphone: never requested before the child taps "Tap to speak" (or a grown-up taps "Check microphone") in a mode a grown-up enabled for that player. Audio only, no camera. Feature flag (app, `src/speaking/policy.json`) + consent per profile (default Off) + browser permission per origin; any of them off or failing → the existing Speak together / self-rating paths.
- Local AI only: Whisper (ONNX via Transformers.js, pinned revision) runs in one Web Worker, files served from this origin only (`allowRemoteModels = false`), no API key, no server inference, no Web Speech recognition. No expected answer or keyed prompt is ever fed to the model (no `initial_prompt`, no constrained decoding, no transcript auto-correction).
- No audio leaves the device or is stored: the recording lives in memory for the latest try only (replay), object URLs revoked when leaving the card. No audio, voice embedding, raw transcript or player name in storage, logs, backups or requests. `safeTranscript` only for allowlisted closed prompts and only after a grown-up turns on "Save speaking text" (never P1 or real-object/open prompts).
- Assessment is a pure function of (ASR evidence, approved rubric, policy): auto verdicts only for approved rubrics in calibrated model+rubric+device cohorts; otherwise "Needs a check" or Parent check. Never a pronunciation score in the MVP ("Not available in this version"). AI verdicts never change On my own / With help labels, test denominators, Garden Quest scores or rewards beyond the idempotent participation rule.

Storage contract thêm (dành sẵn, các change sau dùng): `hk1:v1:{profileId}:coach` (consent + model đã chọn + "Save speaking text"; không backup), `hk1:v1:{profileId}:speak:{attemptId}` (một lần nói `SpeakingAttemptV1`, ghi một lần, không ghi đè), `…:draft:speak-{roundId}` (vòng Coach đang dở). Privacy thêm: gói model (≈ 65–100 MiB) + runtime WASM nằm trong Cache Storage chỉ khi phụ huynh bấm "Download model", không trong localStorage hay backup; "Remove offline model" chỉ xoá gói.

Lý do: giữ mọi luật cũ còn đúng (không AI server, không API key, không gửi gì ra ngoài, không ghi âm trong localStorage) và nói rõ đúng phạm vi PHASE-6 cho phép. Câu "Status" của CLAUDE.md chỉ cập nhật ở `p6-verification-pilot` khi tính năng thật sự phát hành.

### D2. Inventory là hàm thuần trên dữ liệu đã có

`speakingInventory(lessons, questBlueprint)` trả `{ itemId, deck, sourceRef, topic, inQuest }[]` và `baselineDiff()` so với bảng §4.1 (số thẻ theo deck, 12 deck PW 19/12/7/23/30/18/18/12/18/20/15/15). Không đọc DOM, không đọc PHASE-3.html lúc chạy (bảng baseline chép vào code từ §4.1 kèm nguồn). Lý do: `p6-coverage-evaluation` và báo cáo phủ dùng lại; test chạy trong `npm test`.

### D3. P4R-05: ghi nhận, không thêm thẻ

Kiểm `docs/1A Semester 1 Speaking Revision.docx` mục "Play together" và PHASE-3.html `P4R-05`; ghi kết quả vào `mapping.md`. Không đổi nội dung Phase 3 trong change này (PHASE-6 §1: không đổi hành vi cũ). Baseline phủ của Phase 6 = 319 item thật + 1 chênh lệch có giải thích (§4.1: "xuất danh sách chênh lệch"). Nếu nguồn có lượt thứ năm, ghi đề xuất cho chủ dự án ở mục "Cần duyệt" của `mapping.md`.

### D4. Flag cấp app trong `src/speaking/policy.json`

`{ "enabled": false, "policyVersion": "p6-policy-0", "cohorts": [] }`. `coachEnabled()` = `policy.enabled`; consent theo hồ sơ thêm ở `p6-local-inference`. Tắt bằng một commit (auto-deploy) — đường rollback của §9 6.7 / §12 Rollout. Để test khi flag production còn Off: `coachEnabled()` cũng đúng khi build/dev có `VITE_COACH=1` (Playwright project `offline` và `compare` build với biến này) hoặc, chỉ ở dev server (`import.meta.env.DEV`, bị loại khỏi bản build), URL có `?coach=1`. Lý do: không cần dịch vụ cấu hình; JSON được kiểm khi build; bản production không có cửa hậu.

### D5. Contract test và baseline Off

`e2e/coach-flag.spec.ts`: với flag Off, Home, Learn (tab Speaking), một thẻ nói, Garden Quest chặng Speaking, Parent Hub có cùng nút/tiêu đề như hiện tại và localStorage không có khóa `:speak:`/`:coach` sau một vòng nói. `src/speaking/contracts.test.ts`: id trùng → lỗi; mọi item của inventory có `policy` (mặc định `manual`); `e2e/fixtures/p6-baseline-backup.json` qua `parseBackup` hợp lệ. Checksum tài liệu: `scripts/release-check.sh` thêm bước so SHA-256 của `docs/PLAN.md`, `docs/PHASE-1..5.{md,html}` với danh sách trong `mapping.md` (bỏ qua khi không có `docs/`).

## Risks / Trade-offs

- [Kế hoạch §8 đặt `src/features/speaking/…`] → dùng `src/speaking/…` cho khớp cấu trúc phẳng hiện có (`src/*.ts`, `src/screens/`); mapping ghi rõ.
- [Baseline e2e chậm] → lưu log vào `evidence/` (gitignored), chỉ số đếm vào `baseline.md`.
