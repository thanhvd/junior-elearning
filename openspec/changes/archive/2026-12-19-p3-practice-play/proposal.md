# Proposal

## Why

`p3-practice-banks` dựng được 59 bài, 103 lượt, 624 thẻ nhưng bé chưa chơi được. Change này đưa vòng luyện lên giao diện: chọn bài, chọn lượt, làm từng thẻ với phản hồi hai bước (thẻ đóng) hoặc tự/bố mẹ đánh giá (thẻ nói), lưu dở theo từng lượt, chốt một lần thành bản ghi bất biến và xem lại. Đây là điều kiện hoàn thành mốc 3.2 của `docs/PHASE-3.md`: "Một lượt câu mở và một lượt câu đóng hoạt động trên hai hồ sơ."

Tương ứng mốc 3.2 và phần giao diện English/Science của 3.4–3.5 (ước lượng 12–16 giờ). Phụ thuộc `p3-practice-banks`.

## What Changes

- Garden có khối **Practice Garden**: nút "Quick practice" và "Continue" mở lượt luyện dở chạm gần nhất.
- Màn Practice Garden: ba tab Speaking, English, Science (mặc định Speaking), các nhóm chủ đề, mỗi bài một thẻ có tranh gợi nhớ, số thẻ và "x/y rounds done". Bài nhiều lượt mở màn chọn lượt ("Cards 1–6", Start / Continue / Play again); bài một lượt vào thẳng. Không khóa bài nào.
- Mỗi lượt là một bản nháp riêng `hk1:v1:{profileId}:draft:practice-{lessonId}-r{n}`; nhiều lượt dở cùng lúc được. Lưu sau mỗi thao tác đã xác nhận (chọn, đặt thẻ chữ, gõ, Check, Skip, mở mẫu, đánh giá, đổi người đánh giá).
- Thẻ đóng (`choice`, chọn nhiều, `spell`, `write`, đoạn đọc E9) dùng lại màn chơi Phase 2, thêm **Check** hai bước: đúng lần đầu → First try; sai → một gợi ý, sửa đúng → Corrected; sai lần hai → Answer shown kèm đáp án; Skip bất cứ lúc nào → Skipped (giữ lần đầu nếu có). Thẻ đã xong chỉ đọc.
- Thẻ nói cơ bản: tranh/chữ lớn/ô màu, lời nhắc, "Show an example" (ẩn cho tới khi bấm, ghi nhận đã mở), bốn mức On my own / With help / Needs practice / Not assessed và Skip; nút Self/Parent đổi người đánh giá cho cả lượt.
- Hết thẻ → "See my results" chốt lượt **một lần** qua đường nộp hiện có (ghi bản ghi trước, rồi đánh dấu bản nháp). Bản ghi có chế độ `practice`, mã bài, số lượt và bản chụp từng thẻ (lần đầu, lần cuối, đáp án hoặc câu mẫu, trạng thái, người đánh giá, đã mở mẫu).
- Màn kết quả lượt luyện: số thẻ theo từng trạng thái, "Review the cards", "Play again" (lượt mới, `parentAttemptId`). My results liệt kê cả lượt luyện.
- Không giọng đọc, không thống kê tổng hợp, không hạt giống (hai change sau).

## Capabilities

### New Capabilities
- `practice-round`: Practice Garden, chọn bài và lượt, bản nháp theo lượt, phản hồi hai bước của thẻ đóng, thẻ nói và người đánh giá, chốt lượt, kết quả lượt.

### Modified Capabilities
- `attempt-session`: Garden có khối Practice Garden.
- `attempt-submission`: bản ghi của lượt luyện tập (chế độ, bản chụp từng thẻ).
- `results-history`: My results liệt kê lượt luyện tập.
- `interactions/choice`: chọn nhiều phương án; đoạn đọc dùng chung cho nhóm.
- `device-storage`: không đọc khóa `littleExplorer:p3:v1:*` của nguyên mẫu.

## Impact

- Mã: `src/session.ts` (trạng thái luyện tập trong bản nháp, hành động `check`, `skip`, `rate`, `example`, `rater`, `card`, `toggle`; khóa thẻ đã xong), `src/attempts.ts` (`buildRecord` thêm bản chụp thẻ), `src/App.tsx` (màn `practice`, `round`, nạp bản nháp luyện tập, `contentOf` gồm lượt), `src/screens/Practice.tsx` (mới), `src/screens/games.tsx` (chọn nhiều, đoạn đọc, khóa khi xong), `src/screens/Garden.tsx`, `src/screens/Results.tsx`, `src/styles.css`, `e2e/practice.spec.ts` (mới).
- Không thêm phụ thuộc, không thêm khóa lưu trữ mới (dùng `draft:{testId}` và `attempt:{attemptId}` hiện có).
- Ca nghiệm thu: QA03, QA04 (phần chia 0), QA05, QA06, QA07, QA10, QA11, QA12 (phần lưu), QA14 (phần màn luyện).
- Ngoài phạm vi: giọng đọc, khung câu P6, phần dành cho người lớn (`p3-speaking-voice`); thống kê, hạt giống, liên kết từ đề (`p3-progress-links`).
