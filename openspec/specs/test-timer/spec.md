# test-timer Specification

## Purpose

Tính giờ một lượt thi có giới hạn bằng hạn nộp tuyệt đối, hiển thị thời gian còn lại, và tự nộp đúng một lần khi hết giờ dù ứng dụng đang mở, bị ẩn hay đã đóng.

## Requirements

### Requirement: Hạn nộp tuyệt đối
Lượt có giờ SHALL lưu `deadlineAt` = thời điểm bấm "Start test" + thời lượng của đề (40 phút = 2.400.000 ms). Thời gian còn lại MUST luôn tính bằng `deadlineAt` trừ giờ hiện tại, không đếm số nhịp của bộ đếm. Lượt không giờ MUST NOT có hạn nộp và MUST NOT tự nộp.

#### Scenario: Tải lại không cộng giờ (T16)
- **WHEN** Mây bắt đầu Mock Test 1 với "40 min", sau 2 phút tải lại trang và chọn lại hồ sơ
- **THEN** đồng hồ hiện khoảng 38:00 và `deadlineAt` không đổi

#### Scenario: Không giờ không tự nộp (T16)
- **WHEN** Mây làm Mock Test 2 "No timer", đóng trang 2 giờ rồi mở lại
- **THEN** bài dở vẫn ở đúng chỗ, không có bản ghi kết quả

#### Scenario: Thời gian trôi khi rời bài (§2 bước 8)
- **WHEN** Mây bắt đầu Mock Test 1 với "40 min", về Garden, đợi 15 giây rồi mở lại bài
- **THEN** đồng hồ đã giảm ít nhất 15 giây

### Requirement: Hiển thị đồng hồ
Màn làm bài SHALL hiện "mm:ss" còn lại cho lượt có giờ và "No timer" cho lượt không giờ. Khi còn 5 phút hoặc ít hơn, đồng hồ MUST đổi màu và hiện chữ "5 minutes left" (đọc màn hình một lần), không phát âm thanh.

#### Scenario: Năm phút cuối
- **WHEN** lượt có giờ còn 4 phút 59 giây
- **THEN** đồng hồ đổi màu, có chữ "5 minutes left" và không có âm thanh nào phát

### Requirement: Tự nộp khi hết giờ
Khi giờ hiện tại đạt `deadlineAt`, lượt SHALL được nộp qua cùng đường nộp với "Finish", với thời điểm nộp là `deadlineAt` và lý do "time-up". Việc này MUST xảy ra khi bài đang mở, khi hộp soát bài hoặc hộp xác nhận đang mở (hộp đóng lại), khi trang hiện lại sau khi bị ẩn, và khi mở hồ sơ hoặc thẻ đề sau hạn. Sau hạn, mọi thay đổi câu trả lời MUST bị từ chối.

#### Scenario: Hết giờ khi đang mở hộp xác nhận (T17)
- **WHEN** hộp "Finish test?" đang mở và lượt hết giờ
- **THEN** hộp đóng, lượt được nộp với lý do hết giờ và màn kết quả mở ra

#### Scenario: Hết hạn khi ứng dụng đóng (T17)
- **WHEN** Mây bắt đầu Mock Test 1 với "40 min", đóng trang, và mở lại hồ sơ sau hạn
- **THEN** có đúng một bản ghi kết quả với thời điểm nộp bằng `deadlineAt`, thẻ Mock Test 1 không còn "Continue", và câu trả lời là câu trả lời đã lưu trước hạn

#### Scenario: Hết hạn ở hồ sơ khác (T17)
- **WHEN** lượt có giờ của Mây hết hạn trong lúc Nắng đang dùng ứng dụng, rồi đổi về Mây
- **THEN** lượt của Mây được nộp khi mở hồ sơ Mây, không có gì ghi vào hồ sơ Nắng

#### Scenario: Thay đổi sau hạn bị từ chối (T17)
- **WHEN** một thao tác đặt câu trả lời xảy ra khi giờ hiện tại đã qua `deadlineAt`
- **THEN** bản nháp không đổi và lượt được nộp

### Requirement: Một bản ghi cho một lượt khi hết giờ
Nộp tay và tự nộp SHALL tạo nhiều nhất một bản ghi cho mỗi `attemptId`. Hết giờ MUST NOT tạo lượt mới.

#### Scenario: Bấm Finish đúng lúc hết giờ (T18)
- **WHEN** bé bấm "Finish" liên tiếp đúng lúc lượt hết giờ
- **THEN** chỉ có một bản ghi kết quả, không có bản nháp mới nào được tạo
