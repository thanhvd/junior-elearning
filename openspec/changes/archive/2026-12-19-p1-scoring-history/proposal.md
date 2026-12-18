# Proposal

## Why

Bé và bố mẹ cần xem lại câu sai hay câu chưa làm, và mỗi lượt đã nộp phải giữ nguyên kết quả mãi mãi. Chấm điểm, nộp và lịch sử là phần mà Phase 2–4 dùng lại cho mọi loại đề, nên cần chốt ngay từ Phase 1: chấm bằng hàm thuần, nộp đúng một lần, lượt đã nộp không đổi.

Tương ứng task 1.8–1.9 trong `docs/PHASE-1.md` (ước lượng 7–10 giờ). Phụ thuộc `p1-foundation` và `p1-interactions`.

## What Changes

- Hàm chấm điểm thuần: đầu vào là câu trả lời và đáp án đã lưu; đầu ra là đúng / sai / trống theo từng ý, English x/11, Science x/4, tổng x/15. Không phụ thuộc DOM, thứ tự mở chặng, số lần bấm, thời gian hay phần thưởng. Ví dụ không tính điểm. Trống được đếm riêng với sai. Nối tên chấm theo cặp; tô màu phải đúng cả xe lẫn màu; xếp chữ phải đủ chuỗi `goat`.
- Màn 08 Check your answers: số đã điền từng chặng, tổng còn thiếu, lối quay lại từng chặng, nút **Finish**. Không lộ đáp án, điền đủ không tự nộp.
- Nộp một lần: khóa nút, ghi trạng thái đã nộp + kết quả + bản chụp đáp án và mô tả câu tại thời điểm nộp vào một bản ghi `…:attempt:{attemptId}` trước khi đánh dấu bản nháp là đã nộp. Lịch sử đọc thẳng từ các bản ghi này, không có chỉ mục riêng phải giữ khớp. Ghi lỗi thì giữ bản dở, báo rõ, cho thử lại, không báo thành công giả. Tab khác không thể nộp trùng hay ghi đè lượt đã nộp.
- Màn 09 Results: tổng, điểm từng môn, số cần luyện, số bỏ trống; mở từng chặng để so câu trả lời và đáp án. **Try again** tạo lượt mới có `attemptId` mới và `parentAttemptId` trỏ về lượt cũ.
- Màn 10 My results: lượt mới nhất trước, ngày giờ en-GB, điểm, chi tiết; trạng thái trống có hướng dẫn về vườn. Chỉ đọc dữ liệu của hồ sơ đang chọn. Xem lượt cũ luôn dùng bản chụp lúc nộp, kể cả khi nội dung đã đổi phiên bản.
- Kiểm thử: Vitest cho hàm chấm và các ca P13; Playwright cho luồng trọn vẹn ở bốn khung 360×800, 390×844, 768×1024, 1366×768; thử trên thiết bị thật và quan sát bé theo PHASE-1 §1.

## Capabilities

### New Capabilities
- `scoring`: hàm chấm thuần cho từng dạng ý, tổng theo môn, quy tắc ví dụ và câu trống.
- `attempt-submission`: xem trước khi nộp, nộp đúng một lần, bản ghi bất biến kèm bản chụp đáp án, làm lại tạo lượt liên kết.
- `results-history`: màn kết quả, danh sách lượt, xem chi tiết từng câu theo bản chụp, tách theo hồ sơ.

### Modified Capabilities
- `attempt-session`: tiến độ tính theo đúng quy tắc "trống" của hàm chấm (nối tên Dan hay tô xe trên cây không tính là đã làm một câu), bộ chuyển câu đánh dấu đúng câu đã làm, nút chính ở Garden thành **Review my answers** khi đủ 15 ý.
- `interactions/colour`: kịch bản xóa màu nói rõ chỉ xe của câu hỏi mới làm giảm tiến độ.

## Impact

- Mã mới: module scoring thuần, màn 08–10, bộ test Vitest và Playwright. Không thêm phụ thuộc.
- Ca nghiệm thu chính: P08 (điểm 0/0/1), P11 (Science 2/4), P12, P13 (15/15, 0/15 với 15 trống, 7/15 với 8 trống), P14, P16 (nộp trùng), P17, P21 (rà tiếng Anh toàn bộ).
- Ngoài phạm vi: điểm quy đổi thang 10, báo cáo phụ huynh có lọc, mức “Mastered”, phần thưởng (Phase 4–5).
- Điều kiện xong: các ca P01–P21 có kết quả ghi nhận và danh sách điều kiện chuyển Phase 2 ở PHASE-1 §8 được rà lại.
