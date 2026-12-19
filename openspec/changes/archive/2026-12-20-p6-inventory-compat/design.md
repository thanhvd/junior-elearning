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
| 5 | `p6-coverage-evaluation` | 6.4 | rubric 320 item, chuẩn hoá, bộ chấm thuần, policy, báo cáo phủ |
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

> **Thay khi áp (Q1 bên dưới):** P4R-05 dựng được từ nguồn nên đã được thêm; app 320 = baseline.

Kiểm `docs/1A Semester 1 Speaking Revision.docx` mục "Play together" và PHASE-3.html `P4R-05`; ghi kết quả vào `mapping.md`. Không đổi nội dung Phase 3 trong change này (PHASE-6 §1: không đổi hành vi cũ). Baseline phủ của Phase 6 = 319 item thật + 1 chênh lệch có giải thích (§4.1: "xuất danh sách chênh lệch"). Nếu nguồn có lượt thứ năm, ghi đề xuất cho chủ dự án ở mục "Cần duyệt" của `mapping.md`.

### D4. Flag cấp app trong `src/speaking/policy.json`

`{ "enabled": false, "policyVersion": "p6-policy-0", "cohorts": [] }`. `coachEnabled()` = `policy.enabled`; consent theo hồ sơ thêm ở `p6-local-inference`. Tắt bằng một commit (auto-deploy) — đường rollback của §9 6.7 / §12 Rollout. Để test khi flag production còn Off: `coachEnabled()` cũng đúng khi build/dev có `VITE_COACH=1` (Playwright project `offline` và `compare` build với biến này) hoặc, chỉ ở dev server (`import.meta.env.DEV`, bị loại khỏi bản build), URL có `?coach=1`. Lý do: không cần dịch vụ cấu hình; JSON được kiểm khi build; bản production không có cửa hậu.

### D5. Contract test và baseline Off

`e2e/coach-flag.spec.ts`: với flag Off, Home, Learn (tab Speaking), một thẻ nói, Garden Quest chặng Speaking, Parent Hub có cùng nút/tiêu đề như hiện tại và localStorage không có khóa `:speak:`/`:coach` sau một vòng nói. `src/speaking/contracts.test.ts`: id trùng → lỗi; mọi item của inventory có `policy` (mặc định `manual`); `e2e/fixtures/p6-baseline-backup.json` qua `parseBackup` hợp lệ. Checksum tài liệu: `scripts/release-check.sh` thêm bước so SHA-256 của `docs/PLAN.md`, `docs/PHASE-1..5.{md,html}` với danh sách trong `mapping.md` (bỏ qua khi không có `docs/`).

## Risks / Trade-offs

- [Kế hoạch §8 đặt `src/features/speaking/…`] → dùng `src/speaking/…` cho khớp cấu trúc phẳng hiện có (`src/*.ts`, `src/screens/`); mapping ghi rõ.
- [Baseline e2e chậm] → lưu log vào `evidence/` (gitignored), chỉ số đếm vào `baseline.md`.

## Quyết định khi áp

- **Q1. P4R-05 được thêm (thay D3).** Luật của chủ dự án "không tự ý bỏ gì của thiết kế" + thẻ dựng được từ nguồn mà không bịa (bằng chứng ở `mapping.md` §5): hoạt động "đổi con vật" là một nhánh của dòng nguồn "Make your own questions. Change the food, action, animal or object. Practise both yes and no answers."; câu mẫu lấy từ hàng "Is it a cow?" của bank (`speaking.patterns`, thẻ P4-03), không chép chữ: "Is it a cow? Yes, it is. / No, it isn’t." (giữ cả Yes/No như nguồn, theo quy ước D10 của Phase 3); lời nhắc là câu cố định nguyên văn của PHASE-3.html "Ask a new question about an animal."; không gắn tranh (nguyên mẫu `pic: ""`, tranh bò sẽ thành câu đúng/sai theo tranh). P4R-04 giữ nguyên. `contentVersion` practice-1 → practice-2 (bản ghi Practice lưu thẻ "as it was" nên xem lại không đổi; quest mới mang chuỗi mới). Danh sách 320 id của app trùng thứ tự với 320 id trong mảng `decks` của PHASE-3.html (đối chiếu một lần bằng script, không đọc `docs/` lúc test). Commit riêng `Add the missing Speaking card P4R-05`; spec `practice-content` 624 → 625 (Speaking 320). Thay đổi giao diện duy nhất: ô "Play together" ghi 5 cards (đã chụp, thẻ thứ năm dùng mẫu thẻ nói có sẵn).
- **Q2. Bộ đọc backup thật là `checkBackup` (+ `applyRestore`)** trong `src/backup.ts`; app không có `parseBackup`. Contract test chạy fixture qua cả hai: hợp lệ, 7 + 0 bản ghi, khôi phục vào store trống ra đúng 7 khóa, không khóa `:speak`/`:coach`.
- **Q3. Fixture 1.3** `e2e/fixtures/p6-baseline-backup.json`: tạo bằng một script Playwright dùng một lần trên dev server :5173 (đã xoá): "Player A" làm PW01 Cards 1–6 (On my own, With help, Needs practice, On my own, Not assessed, Skip), nộp Science Mini Test (bỏ trống), chặng 7 Garden Quest (một thẻ On my own); "Player B" chỉ tạo hồ sơ; xuất "Export all family data". A có 3 attempt + 4 draft (gồm `draft:garden-quest`), B không có bản ghi. Không có tên thật (grep).
- **Q4. "Cùng tiêu đề/nút như trước change"** = fixture `e2e/fixtures/p6-flag-off-screens.json` (heading + tên nút của Home, Learn · Speaking, thẻ nói đầu của Describe the Picture, Garden Quest chặng 7, Parent Hub Overview; giờ đổi thành `{time}`), ghi bằng `CAPTURE=1`. Bản chụp trước mọi thay đổi ở `evidence/p6-flag-off-screens.before*.json`; khác biệt duy nhất với fixture: "Play together4 cards" → "5 cards" (Q1). Ổn định qua 3 lần chạy và trên Chromium + WebKit.
- **Q5. Spy micro**: `addInitScript` thay `navigator.mediaDevices.getUserMedia`, `navigator.getUserMedia`, `navigator.webkitGetUserMedia` bằng hàm đếm rồi từ chối (không bao giờ gọi thật).
- **Q6. Inventory**: `sourceRef` dùng đúng định dạng `sourceText` của Practice progress ("P / 4 · Ask and answer / 2"); ba deck PC có nguồn S (Parent Check của booklet, `S / Parent Check/p20`), đúng dữ liệu. `inQuest` = id thẻ hoặc id deck nằm trong `parts` của chặng 7 (81 item). Lỗi có mã: `duplicate-item`, `missing-source`, `unknown-quest-part` (+ itemId). Bảng `BASELINE` chép từ §4.1, tách P2C/P2N/P2T, P4/P4R, P5B/P5M theo mảng `decks` của PHASE-3.html (đã đếm: 27 deck, 320).
- **Q7. Contracts**: kiểu §7.1 chép nguyên văn; `RubricCriteria = never` (union rỗng, `p6-coverage-evaluation` thêm thành viên); chữ ký §8 gom trong `interface SpeakingModules`; thêm `AssessmentPolicy` (bảng cohort) cho `EvaluationContext`; `SpeakingMetrics` để trống cho `p6-history-parent-hub`. `itemPolicy()` trả `MANUAL_DRAFT` (`{ mode: 'manual', status: 'draft' }`, frozen) trừ khi rubric `approved`.
- **Q8. Flag**: `flag.ts` đọc `policy.json` qua `parsePolicy` (sai dạng hoặc thừa khóa → `PolicyError` nêu trường, nên build/test hỏng ngay); `VITE_COACH=1` đã hỗ trợ trong `coachEnabled()` nhưng **chưa** bật cho Playwright `offline`/`compare`: chưa có UI Coach, bật bây giờ làm lệch baseline flag Off → `p6-coach-ui-games` nối khi có màn Coach. Kiểm `grep -rl 'coach=1' dist` rỗng nằm trong `release-check.sh`.
- **Q9. Checksum tài liệu** trong `release-check.sh`: đọc khối `docs-checksums` của `mapping.md` (sau khi archive tự tìm `openspec/changes/archive/*-p6-inventory-compat/mapping.md`; `DOCS_SUMS=` để thử), đòi đủ 11 dòng, `shasum -a 256 -c`. Đã thử: PASS với danh sách thật; FAIL khi một byte của bản sao danh sách bị sửa; SKIP khi không có `docs/`.
- **Q10. CLAUDE.md**: theo D1, thêm luôn khóa `…:speak-text:{attemptId}` và ngoại lệ removeItem của "Clear saved speaking text" (thiết kế của `p6-history-parent-hub` D7) dưới dạng khóa dành sẵn, để luật đúng trước khi change đó dựa vào; sửa câu `probeStorage` "the only removeItem besides discard" cho khỏi mâu thuẫn. Dòng Status chỉ đổi số thẻ 624 → 625 (sự thật mới, không đổi trạng thái phát hành). Thêm mục 6 vào "Phases" và hai hàng "Where things are" (`docs/PHASE-6.*`, `src/speaking/`).
- **Q11. Adapter placeholder** `memoryAdapter()`: `commitAttempt` ghi một lần theo `attemptId` (lần hai → `duplicate`), từ chối `expectedRevision` cũ (`stale`), giữ bản sao (`structuredClone`).

## Quyết định khi áp → Khi verify

- **V1. Bản ghi `practice-1` sau khi đổi sang `practice-2`: an toàn, giữ nguyên.** Không chỗ nào so `contentVersion` của bản ghi Practice với bản hiện hành: Progress (`progressOf`), "Seen", evidence (`itemEvents`), Today, review, rewards đều đọc theo id thẻ; bản ghi giữ `cards` + `cardRange` "as it was" (vòng P4R cũ vẫn "Cards 1–4", 4 thẻ); `checkBackup` chỉ đòi `contentVersion` là chuỗi; draft Practice cũ mở được khi mọi id trong log còn trong vòng và `card` < số thẻ mới (P4R 4 → 5 thoả), nộp ra bản ghi mới `practice-2`, Cards 1–5; quest dựng dưới `…|practice-1` vẫn mở (snapshot giữ id, `stageContent` không so phiên bản). Bằng chứng: `e2e/practice-version.spec.ts` (Chromium + WebKit) khôi phục fixture baseline + một vòng P4R 4 thẻ `practice-1` + draft P4R dở dang, rồi kiểm preview, số khóa, Learn ("5 cards · 1/1 rounds done", "3 of 5 cards done"), Progress (Seen 8/320, Parent 1/3, Self 2/4, danh sách ôn theo id), Today, My results (4 dòng, vòng cũ Cards 1–4 · 4 thẻ), tiếp draft tới P4R-05 (không tranh) → bản ghi `practice-2` `[1,5]` có `parentAttemptId`, mọi bản ghi cũ không đổi một byte, Garden Quest chặng 7 vẫn Finished và chặng 1 mở. Không cần sửa mã.
- **V2. P4R-05 giữ (Q1).** Câu mẫu đúng nguyên văn hàng nguồn "Is it a cow?" / "Yes, it is. / No, it isn’t." (DOCX mục 4); lời nhắc nguyên văn PHASE-3.html; id và vị trí (thẻ 5/5 của P4R) trùng nguyên mẫu; không tranh như nguyên mẫu (`pic: ""`). Nguyên mẫu ghi câu mẫu "Is it a cow? No, it isn’t." — app giữ cả Yes/No theo hàng nguồn (D10 của Phase 3), thẻ nói chấm bởi người lớn nên không có khoá đơn cần quyết định. Ghi nhận, không đổi: P4R-04 của nguyên mẫu là lượt "food" ("Ask about food. Try a yes and a no."), còn app giữ P4R-04 là dòng nguồn đầy đủ "Make your own questions…" từ Phase 3 (đã archive) — ngoài phạm vi change này. Giao diện: thêm màn `practice-speak-p4r5` vào `scripts/compare-screens.mjs`; so với nguyên mẫu, 9 hàng probe lệch đúng 9 hàng như `practice-speak` (thẻ PW01 đã duyệt: kicker "… · Card n/N", khối For grown-ups luôn hiện, Back thay Save & exit) — không có lệch mới.
- **V3. Bước release-check "coach=1" không thể hỏng → sửa.** Mã thật viết `get('coach') === '1'`, nên grep `coach=1` không bao giờ bắt được nếu nhánh dev lọt vào bản build. Nay grep `coach=1|.get("coach")`, và FAIL khi `VITE_COACH` đang đặt. Đã chứng minh: build thử `flag.ts` ở chế độ production bỏ hẳn nhánh `?coach=1` (`coachEnabled` chỉ còn `return !!policy.enabled`); với `VITE_COACH=1` thì thành `return true` → thêm chốt chặn trong `scripts/deploy.sh` (từ chối khi `VITE_COACH` có trong môi trường hoặc `.env`, `.env.local`, `.env.production`, `.env.production.local`), đường auto-deploy đi qua đó. Bước kiểm thử FAIL đúng trên bản sao `dist` có chèn chuỗi và khi đặt biến.
- **V4. Bước checksum tài liệu: chịu được docs/ thiếu hoặc thêm file.** Chỉ 11 file trong danh sách được so; file khác (PHASE-6, PLAN-MOCK-TESTS-3-7.md…) không ảnh hưởng. Thiếu `docs/` → SKIP; thiếu một vài file trong 11 → SKIP từng file, so phần còn lại (`--ignore-missing`); thiếu cả 11 → SKIP (trước đây `shasum` báo "no file was verified" → FAIL nhầm); grep danh sách rỗng giờ báo FAIL có lời thay vì `set -e` thoát im lặng. Đã chạy 8 tình huống (thật, không docs, thêm file, sửa 1 byte, thiếu một phần, thiếu hết, sửa danh sách, sau archive).
- **V5. CLAUDE.md chỉnh cho chính xác:** câu "The only delete is `store.discard`" nêu ngoại lệ "Clear saved speaking text"; câu "If the app ever deletes a player…" (đọc như cho phép thêm xoá hồ sơ) đổi thành: không có xoá hồ sơ, Phase 6 không thêm; nếu chủ dự án thêm thì xoá cả khóa speaking của hồ sơ đó và không đụng hồ sơ khác (§7.4); thêm luật §7.4 "P1-01 (tên thật) không bao giờ vào ASR"; dòng `openspec/` không còn ghi "specs/ is empty"; đường dẫn mapping trỏ về bản archive. Danh sách removeItem: `discard` (khôi phục lỗi), `probeStorage` (`hk1:v1:device-check`), "Clear saved speaking text" (`speak-text:` của một hồ sơ) — đủ và chỉ vậy.
- **V6. Cờ Off không thêm trọng lượng:** không mã app nào import `src/speaking/` → `dist/assets/index-*.js` 533 719 B, cùng cỡ baseline (533 kB, chênh do thẻ P4R-05), không chuỗi `coach`/`p6-policy` trong dist.
