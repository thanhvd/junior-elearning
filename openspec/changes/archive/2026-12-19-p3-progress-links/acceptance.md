# Nghiệm thu Phase 3 — QA01–QA15

Ngày 19/12/2026, nội dung `contentVersion` của ngân hàng luyện tập hiện tại, máy dev (macOS). Chạy: `npm test` (Vitest), `npx tsc -b`, `npm run build`, `npx playwright test` (Chromium desktop + WebKit iPad). Kết quả chạy cuối: xem phần "Lần chạy cuối".

| ID | Kết quả | Cách kiểm |
|---|---|---|
| QA01 | Đạt (tự động) · duyệt nội dung độc lập chờ thủ công | Vitest `src/content/practice.test.ts`: đủ từ E trang 1–4, 207 ô P, 47 từ S, 15 Parent Check, 79 khóa E5–8, khóa S; E7 giữ số in 01, 02, 04–08 (thiếu 3 từ nguồn); 624 thẻ. Phần M1/M2: bảng `testWords` (88 mục) — mỗi mục có task thật, mục ngân hàng/bài có thật và bài đó có thẻ dùng mục, không trùng `term + from`; "helicopter" trỏ mã không có → lỗi nêu tên; không sinh thẻ mới (`test → practice links`). |
| QA02 | Đạt | Playwright `practice.spec.ts`: "the example stays hidden until asked (QA02)", "listening three times changes nothing (QA02)". |
| QA03 | Đạt | Playwright `practice.spec.ts` "counts by outcome (QA03)" (kết quả lượt "On my own 2/3 rated"); Vitest `progress.test.ts` "keeps Self and Parent apart (QA03)" → Parent 2/3, Self 1/1. |
| QA04 | Đạt | Playwright "a round of skips still finishes, with nothing wrong (QA04)"; Vitest `progress.test.ts` "gives no seed for a round that was all skipped (QA04)"; Progress hiện "Not assessed" khi mẫu số 0 (`progress.spec.ts` 2.1). |
| QA05 | Đạt | Playwright "a half-spelt word with two s tiles comes back after reload (QA05)"; Vitest thứ tự chữ s của glasses. |
| QA06 | Đạt | Playwright "wrong, then fixed (QA06)", "two wrong tries show the answer (QA06)"; Vitest `session.test.ts`. |
| QA07 | Đạt | Vitest `scoring.test.ts`/`session.test.ts` pick many; Playwright "pick many: one missing, then fixed (QA07)". |
| QA08 | Đạt (tự động) · so tranh bằng mắt chờ thủ công | Playwright "a bigger picture keeps the answer and gives focus back (QA08)" (xoay ngang/dọc). |
| QA09 | Đạt (giọng giả) · giọng thật trên máy bé chờ thủ công | Playwright "a new card or another player stops the voice (QA09)" với `speechSynthesis` giả. |
| QA10 | Đạt | Playwright "two players keep their own rounds and results (QA10)"; `progress.spec.ts` "another player with the same name never shows in this player’s test results" (hai "Mây", bản ghi của hồ sơ kia trỏ cùng `sourceAttemptId` không hiện). |
| QA11 | Đạt | Playwright "two taps or two tabs make one record (QA11)"; Vitest "gives one seed per round, however often it is worked out (QA11)"; `progress.spec.ts` 2.1: tải lại và mở lại kết quả hai lần → vẫn "1 seed". |
| QA12 | Đạt phần lưu · nhập JSON thuộc Phase 5 | Playwright "keeps playing when the browser refuses to save (QA12)"; hai tab (QA11). Xóa tay một bản ghi rồi tải lại → tiến độ tính lại, không lỗi (`progress.spec.ts` 2.1). Nhập JSON sai phiên bản: chưa có tính năng nhập (Phase 5). |
| QA13 | Đạt | `progress.spec.ts`: Science Mini Test sai một nhãn ở S.A3 → "Practise this skill" mở S1D, lượt mới có `sourceAttemptId`, kết quả đề liệt kê lượt đó, điểm và chuỗi JSON bản ghi đề không đổi; Mock 2 → "Practise speaking" mở tab Speaking, lượt P4 → vẫn "Speaking · Not assessed", "0/43", có dòng "Questions and answers · Round 1". Số ý 48/43/30 giữ (`content.test.ts`). |
| QA14 | Đạt (tự động) · máy thật chờ thủ công | Playwright "fits small and large screens… (QA14)" (màn luyện) và `progress.spec.ts` "Progress, filters and test links fit a small phone with big buttons (QA14)" ở 360 × 800: không cuộn ngang, mọi nút ≥ 48 px; bộ lọc My results dùng được bằng Tab/Enter/Space. Ảnh 390 × 844 và 1280 px của Progress, bộ lọc, kết quả đề có liên kết đã xem. |
| QA15 | Phần bố mẹ đạt (tự động) · bé tự làm chờ thủ công | `progress.spec.ts` 2.1: thẻ E8-01 "Answer shown" có trong "Cards to practise" với nguồn E, nút "Practise" mở đúng bài; Vitest: P6-02 With help → "P6-02 · With help · Describe the Picture · P / 6 · Look, think and speak / B". Chờ thủ công: task 6.5 trên iPhone. |

## Ca thủ công (chờ thủ công)

- Deploy từ server công khai và kiểm `noindex`, `robots.txt` (task 6.4): deploy from the server: `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work`.
- iPhone Safari ở URL công khai: bé làm một lượt mỗi khu vực, bố mẹ tìm thẻ cần giúp trong dưới một phút, Mock 2 → "Practise speaking" → chấm một thẻ (task 6.5, QA15).
- Giọng en-GB thật, tranh lớn khi xoay máy, khả năng tự học của bé (QA08, QA09, QA14, QA15 — xem cả task 4.2 của `p3-speaking-voice`).
- Duyệt nội dung độc lập: tranh, câu, nghĩa, bảng `testLinks` và `testWords` (QA01).

## Điều kiện chuyển Phase 4 (PHASE-3 §10)

- Ca bắt buộc tự động: đạt (bảng trên). Ca thủ công: còn chờ, không chặn.
- Không còn mục nguồn bỏ sót chưa giải thích: E/P/S đủ theo test; mục chỉ có trong M1/M2/Science Mini Test nằm trong `testWords` với bài luyện hoặc ghi giữ ngữ cảnh đề.
- Không lỗi mất bài hay trộn hồ sơ: QA10, QA11, QA12 đạt.
- Bàn giao: ngân hàng `src/content/practice/*.json`, bảng liên kết `testLinks` + `testWords`, hàm `progressOf` và bộ kiểm thử. "Ví dụ lịch sử ẩn danh": các bản ghi giả trong `src/progress.test.ts`.

## Lần chạy cuối

`npm test`: 10 tệp, 193 test đạt · `npx tsc -b`: sạch · `npm run build`: đạt; `dist/` chỉ có `index.html`, `robots.txt`, `assets/` và `content/` (mọi tệp trong `content/` được nội dung dùng — test `ships only files some content or practice round uses`; không PDF, DOCX, MP3 thừa, không khóa `littleExplorer:p3`) · `npx playwright test`: 255 đạt, 11 bỏ qua (bỏ qua có sẵn từ trước, theo dự án), Chromium + WebKit.
