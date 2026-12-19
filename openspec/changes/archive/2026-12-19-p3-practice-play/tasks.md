# Tasks

## 1. Trạng thái và hành động luyện tập (3–4 giờ)

- [x] 1.1 Thêm `Draft.practice`, `CardLog`, `Level`, `createDraft` cho `PracticeRound` và hàm thuần `outcome(card, log)` trong `src/session.ts` (design D1, D2); xác nhận `session.test.ts`: lượt mới có `card: 0`, `rater: 'self'`, `log: {}`; `outcome` cho First try, Corrected, Answer shown, Skipped (có và không có lần đầu), thẻ nói chưa đánh giá → `null`
- [x] 1.2 Thêm hành động `card`, `check`, `skip`, `example`, `rate`, `rater`, `toggle` vào `applyAction` và khóa `set`/`clear`/`type`/thẻ chữ khi thẻ đã xong; xác nhận `session.test.ts`: Check khi trống bị từ chối (trả lại cùng đối tượng); Check lần ba bị từ chối; "is" → Check → "are" → Check cho Corrected với `given` "is" rồi "are"; Skip sau lần sai giữ lần đầu; `rate` lần hai bị từ chối; `toggle` radio, drum, drum lưu "radio", radio + mobile phone theo hai thứ tự đều lưu "radio + mobile phone" (QA07); `set` vào thẻ đã xong không đổi bản nháp; `go` không đổi bản nháp luyện tập
- [x] 1.3 `buildRecord` thêm `mode: 'practice'`, `lessonId`, `round`, `sourceAttemptId?`, `cards` (design D3); xác nhận `attempts.test.ts`: dòng E8-01 có lần đầu "is", lần cuối "are", đáp án "are", Corrected; dòng thẻ nói có câu mẫu, mức, người đánh giá, đã mở mẫu; `submit` hai lần cùng `attemptId` chỉ có một bản ghi; bản ghi Phase 1–2 dựng ra không đổi (so snapshot test hiện có)

## 2. Practice Garden và chọn lượt (2–3 giờ)

- [x] 2.1 Khối "Practice Garden" trên `Garden.tsx`, màn `PracticeGarden` và `RoundPicker` trong `src/screens/Practice.tsx`, nối `App.tsx` (màn mới, `contentOf` gồm lượt, `enter()` nạp bản nháp `practice-*`, Continue theo `updatedAt`, design D4, D6); xác nhận `e2e/practice.spec.ts`: hồ sơ mới → "Quick practice" mở tab Speaking, không có Continue; tab English có 15 bài, E2 ghi "10 cards · 0/2 rounds done"; PW01 mở "Cards 1–6", "Cards 7–12", "Cards 13–19"; E7 vào thẳng thẻ 1
- [x] 2.2 Thêm ca e2e: hai lượt dở (E8 rồi PW01 lượt 2) → Continue ở Garden mở PW01 lượt 2 tại thẻ đã dừng; Mây và Nắng mỗi người hai nháp, tải lại, mở từng nháp đúng dữ liệu, không thấy lịch sử của nhau (QA10); xác nhận qua trên Chromium và WebKit

## 3. Màn thẻ (4–5 giờ)

- [x] 3.1 Thẻ đóng: khung "{bài} · Card n/m", Home, Check/Skip/Next, vùng phản hồi `aria-live`, chuyển tiêu điểm, `Choice` chọn nhiều + đoạn đọc, `locked` cho `Choice`/`Spell`/`Write` (design D4); xác nhận e2e: E8 "is" → Check → "Not yet." + gợi ý → "are" → Check → "You fixed it!" + "The children are playing." (QA06); E1-01 sai hai lần → "The answer is knee." + "The other three are actions."; Check tắt khi E2-05 mới có 4/7 thẻ; S2C-01 radio → Not yet → thêm mobile phone → You fixed it! (QA07); E9 hai câu liên tiếp đều hiện trọn đoạn; thẻ đã xong chạm phương án không đổi
- [x] 3.2 Thẻ nói cơ bản: tranh/chữ lớn/ô màu, lời nhắc, "Show an example", bốn mức + Skip, nút Self/Parent (design D4, D5); xác nhận e2e: `page.content()` của P6-02 không chứa "It’s a robot." trước khi bấm "Show an example" (QA02); mở mẫu rồi "On my own" chuyển sang thẻ sau; đổi "Parent" giữ cho thẻ sau; ô màu P2C không có tên màu trong DOM trước khi mở mẫu
- [x] 3.3 Lưu dở (QA05): xếp g, l, a, s, s vào E2-05, Home, tải lại, mở lại → đúng thứ tự, đủ hai chữ s, không thẻ nào dùng hai lần; chạy với localStorage bị chặn → vẫn chơi được, có cảnh báo "This browser can’t save your work…", không báo lưu thành công (QA12 phần lưu); xác nhận e2e qua

## 4. Chốt lượt và kết quả (2–3 giờ)

- [x] 4.1 "See my results" chỉ khi mọi thẻ xong, khóa nút ngay, gọi `submit`; màn `PracticeResults` (số theo trạng thái, "On my own a/b rated" hoặc "Speaking · Not assessed", "Review the cards", "Play again"); My results liệt kê lượt luyện "{bài} · Cards a–b · Round N" + tóm tắt trạng thái; xác nhận e2e: 2 own/1 help/1 not assessed/1 skipped → "On my own 2/3 rated" (QA03); lượt bỏ qua hết chốt được, "Speaking · Not assessed", không lỗi chia 0 (QA04); mở thẻ robot trong Review có câu mẫu, "With help", "Rated by Parent"
- [x] 4.2 Chốt hai lần và hai tab (QA11): bấm nhanh hai lần → một bản ghi; tab B chốt cùng lượt sau tab A → "This page is out of date. Reload to keep going."; "Play again" tạo `attemptId` mới với `parentAttemptId`, bản ghi cũ mở lại giữ nguyên bản chụp; xác nhận e2e qua
- [x] 4.3 Kiểm tra màn luyện ở 360 × 800, 390 × 844, 768 × 1024, 1280 px và bàn phím (QA14 phần luyện): không cuộn ngang toàn trang, nút ≥ 48 px, mọi nút dùng được bằng Tab/Enter; xác nhận bằng e2e đo kích thước nút và `scrollWidth` của trang

## 5. Kiểm tra tích hợp

- [x] 5.1 Chạy `npm run build` và toàn bộ e2e (Chromium + WebKit), gồm e2e Phase 1–2 không sửa kịch bản; mở một lượt câu mở (PW01 lượt 1) và một lượt câu đóng (E8 lượt 1) trên hai hồ sơ tới kết quả (điều kiện hoàn thành mốc 3.2)
- [ ] 5.2 **Thủ công, không chặn:** cho bé thử một lượt Speaking, một lượt English, một lượt Science trên máy tính bảng (mốc 3.0): ghi bé có hiểu "Show an example", "Check", "Skip" không, có tìm thấy "Continue" không, và chỗ bé dừng quá 10 giây; ghi kết quả vào cuối tệp này
