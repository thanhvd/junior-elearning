# Tasks

## 1. Logic thuần

- [x] 1.1 `toCard(id, title, fallback?)` trong `src/speaking/game/games.ts` (D4); vitest `games.test.ts`: thẻ English/Science tìm thấy trong kho, thẻ Mock dùng dự phòng, id lạ không dự phòng → null, quest ghép không đổi.
- [x] 1.2 `CoachController.aiAllowed` riêng tư theo id/bank (D6); vitest `coachController.test.ts`: thẻ có bank P1-01 không có rubric → together, `tap()` không làm gì; thẻ không rubric → `parent-required` `NO_RUBRIC`, `transcribe` không được gọi.
- [x] 1.3 `cardRows` nhận bản ghi practice có `ai` (D8); vitest `speakingMetrics.test.ts`: hàng practice có tiêu đề bài, bản ghi không `ai` (mock oral) không có hàng.

## 2. Màn hình

- [x] 2.1 `PracticeCard`: `coachHere` cho mọi vòng; slot mang `items`, `exam`, chỉ số thẻ nói; exam không `act ai` (D2, D3, D7). Kiểm: `npx tsc -b`.
- [x] 2.2 `StageCoach` đọc `slot.items` (toCard + dự phòng), exam: `commit` không ghi; `CoachCard` prop `exam` (ẩn mẫu, "Finish speaking") (D7).
- [x] 2.3 App: truyền `coach` cho mọi vòng khi `coachOn`; `ReviewList` nhận `coach` (D9); `SpeakingReport` truyền bản ghi practice (D8).

## 3. Kiểm thử và so ảnh

- [x] 3.1 Playwright `e2e/coach-every-card.spec.ts` (FAKE seam): thẻ English/Science có "Tap to speak" và về khung tay sau Next; vòng Speaking mở kiểu thường có "Tap to speak"; Mock Test 3 O2 có "Tap to speak", không mẫu trước khi chấm, chấm của phụ huynh quyết định, không khoá `speak:`; M3.O1/P1-01 không có "Tap to speak"; Coach tắt → "No recording"; My review list thẻ Speaking có "Tap to speak". Chạy `npx playwright test --project=chromium e2e/coach-every-card.spec.ts e2e/coach.spec.ts`.
- [x] 3.2 So ảnh: thẻ Coach trong vòng English giống chặng 7 (`p6-*-real`); thêm screen vào `scripts/compare-screens.mjs` nếu cần; `npm run compare` trên build preview/scratch.
- [x] 3.3 Cổng: `npm test`, `npx tsc -b`, `npm run build` (budget entry), số `expect(` không giảm.

## 4. Tài liệu

- [x] 4.1 CLAUDE.md: Status (phạm vi Coach), dòng storage `mock-test-N-oral`, hàng `src/speaking/`; design.md "Quyết định khi áp".

## Workflow follow-up

- Verify agent: release-check, toàn bộ Playwright; owner duyệt lệch (mục "Lệch so với design"). Verify 2026-12-21: xem design.md "Verify".
