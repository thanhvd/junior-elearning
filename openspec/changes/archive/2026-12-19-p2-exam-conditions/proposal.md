# Proposal

## Why

Sau `p2-test-play`, bé làm được ba đề nhưng chưa có điều kiện như khi thi: chưa chọn 40 phút, chưa kiểm tra loa, bài nghe chưa phát được. Change này thêm màn chuẩn bị, trình phát trọn bài và đồng hồ có hạn nộp tuyệt đối, để thi thử ở nhà giống đề giấy mà không bao giờ mất bài hay tính giờ sai.

Tương ứng task 2.3 (chọn chế độ, kiểm tra loa), 2.4 (vòng đời lượt và đồng hồ, tự nộp, chuyển hồ sơ và phục hồi) và phần quản lý track của 2.5 trong `docs/PHASE-2.md` (ước lượng 7–9 giờ). Phụ thuộc `p2-test-play`.

## What Changes

- Màn **Get ready** (hộp thoại) trước mỗi lượt mới của đề thi thử, kể cả "Try again": tên đề, các phần và số câu. English: chọn **No timer** (mặc định) hoặc **40 min**, bấm **Test my sound**; chỉ bật **Start test** khi mẫu loa phát xong và các bài nghe của đề tải được. Lỗi thì hiện "Try again" và "Back". Science: chỉ có **Start test**, không giờ. Lượt chỉ được tạo khi bấm Start test.
- Đồng hồ 40 phút: hạn nộp = thời điểm bắt đầu + 2.400.000 ms, lưu trong bản nháp; đồng hồ luôn tính lại từ hạn nộp và giờ hiện tại, vẫn chạy khi rời trang hay đóng ứng dụng. Cảnh báo 5 phút cuối bằng màu và chữ, không phát âm.
- Tự nộp khi hết giờ: khi đang mở bài, khi hộp soát bài hoặc xác nhận đang mở, khi trang ẩn rồi hiện lại, khi mở lại hồ sơ sau hạn (thời điểm nộp = hạn nộp). Không nhận câu trả lời sau hạn. Nộp tay và hết giờ dùng chung một đường nộp, mỗi lượt một bản ghi.
- Trình phát trọn bài cho bốn bài nghe: Play/Pause, thời gian đã nghe / tổng, vị trí lưu vào bản nháp; đổi câu trong cùng task không dừng, đổi task / về Garden / đổi hồ sơ / mở hộp thoại / ẩn trang thì dừng và lưu vị trí. No timer: nghe lại tùy ý ("Start again"). 40 min: phát cả bài một lần, không tua lại; chỉ nghe lại từ vị trí đã lưu khi có lỗi được ghi nhận.
- Lỗi âm thanh trong bài: thông báo, giữ đáp án, cho thử lại; lượt có lỗi được đánh dấu "Audio issue" trong bản ghi. Không tự đánh sai, không cộng giờ.
- Bản ghi kết quả có thêm chế độ (No timer / 40 min), hạn nộp, lý do nộp (bé nộp / hết giờ) và cờ sự cố âm thanh.

## Capabilities

### New Capabilities
- `test-start`: màn Get ready, chọn chế độ, kiểm tra loa và điều kiện bắt đầu một lượt đề thi thử.
- `test-timer`: hạn nộp tuyệt đối, hiển thị đồng hồ, cảnh báo 5 phút, tự nộp đúng một lần khi hết giờ.

### Modified Capabilities
- `audio-playback`: thêm phát trọn bài có lưu vị trí và chính sách nghe một lượt khi có giờ; dừng theo ngữ cảnh không dừng khi đổi câu trong cùng bài nghe trọn; lỗi khi phát trọn bài được ghi nhận.
- `attempt-submission`: bản ghi có chế độ, hạn nộp, lý do nộp và cờ sự cố âm thanh; nộp khi hết giờ dùng thời điểm hạn nộp.

## Impact

- Mã: `src/audio.ts` (phát trọn bài, vị trí, hết bài), `src/session.ts` (`mode`, `deadlineAt`, `audio` trong bản nháp, hết hạn), `src/attempts.ts` (lý do, thời điểm nộp), `src/App.tsx` (Get ready, nhịp đồng hồ, tự nộp), `src/screens/Stage.tsx` (đồng hồ, trình phát), `src/screens/games.tsx` (`TrackPlayer`), `Garden.tsx` (thời gian còn lại trên thẻ), `src/styles.css`; e2e mới `e2e/exam.spec.ts`.
- Không thêm phụ thuộc, không thêm khóa lưu trữ.
- Sau change này các đề dùng được trọn vẹn; deploy một lần ở cuối `p2-results-history`.
- Ca nghiệm thu: PHASE-2 §2 bước 2 và 8, T03, T04, T05, T16, T17, T18, T20 (vị trí phát), T21 (một phần).
- Ngoài phạm vi: phụ huynh chủ động kết thúc lượt "Audio issue" hay chuyển lượt sang không giờ (xem design), màn kết quả theo phần (`p2-results-history`).
