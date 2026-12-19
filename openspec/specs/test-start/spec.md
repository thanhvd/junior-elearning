# test-start Specification

## Purpose

Đưa bé vào một lượt đề thi thử qua một bước chuẩn bị ngắn: xem đề có gì, chọn có tính giờ hay không, và chỉ bắt đầu khi loa và bài nghe đã sẵn sàng, để không mất thời gian thi vì lỗi thiết bị.

## Requirements

### Requirement: Màn Get ready trước mỗi lượt mới
Bắt đầu một lượt mới của đề thi thử (từ thẻ đề khi chưa có bài dở, hoặc "Try again") SHALL mở hộp "Get ready" với tên đề, từng phần và số câu. Bản nháp MUST chỉ được tạo khi bé bấm "Start test"; đóng hộp hoặc bấm "Back" MUST NOT tạo lượt.

#### Scenario: Get ready của Mock Test 1
- **WHEN** Mây chạm thẻ Mock Test 1 khi chưa có bài dở
- **THEN** hộp "Get ready" hiện Listening 10 và Reading & Writing 38, và chưa có khóa bản nháp `mock-test-1`

#### Scenario: Có bài dở thì không hỏi lại
- **WHEN** Mây có bài dở Mock Test 1 và chạm thẻ
- **THEN** bài mở đúng chỗ đã dừng, không có hộp "Get ready"

#### Scenario: Try again qua Get ready
- **WHEN** Mây bấm "Try again" ở kết quả một lượt Mock Test 2
- **THEN** hộp "Get ready" của Mock Test 2 mở ra; sau "Start test" lượt mới có `parentAttemptId` là lượt vừa xem

### Requirement: Chọn chế độ cho đề English
Với đề có thời lượng, hộp SHALL có hai lựa chọn "No timer" (mặc định) và "40 min" với trạng thái nhấn rõ ràng, kèm một câu: "You can stop and come back later." hoặc "The clock keeps running if you leave." Đề không có thời lượng MUST NOT có lựa chọn này và luôn không giờ.

#### Scenario: Science không có đồng hồ
- **WHEN** Mây mở Get ready của Science Mini Test
- **THEN** không có "40 min" hay "Test my sound", có câu "Take your time. You can come back later." và nút "Start test" bấm được ngay

### Requirement: Kiểm tra loa trước khi bắt đầu
Với đề có bài nghe, "Start test" SHALL bị khóa cho tới khi bé bấm "Test my sound", mẫu loa phát hết, và không bài nghe nào của đề báo lỗi tệp. Một bài nghe không trả lời gì trong 15 giây (iOS có thể không tải thông tin tệp) MUST NOT khóa "Start test" khi mẫu loa đã phát hết. Khi thành công, hộp MUST hiện "If you heard the voice, you’re ready." Khi thất bại, hộp MUST hiện "The sound didn’t play. Check your speakers, then try again." cùng "Try again" và "Back". Mẫu loa MUST NOT chứa câu nào của đề.

#### Scenario: Chưa kiểm tra loa (T04)
- **WHEN** Mây mở Get ready của Mock Test 1 và chưa bấm "Test my sound"
- **THEN** "Start test" bị khóa và chưa có bản nháp

#### Scenario: Kiểm tra thất bại (T04)
- **WHEN** tệp bài nghe Task 1 của Mock Test 1 trả lỗi và Mây bấm "Test my sound"
- **THEN** hộp hiện thông báo lỗi, "Try again" và "Back", "Start test" vẫn khóa và chưa có bản nháp

#### Scenario: Kiểm tra thành công (T04)
- **WHEN** mẫu loa phát hết và hai bài nghe tải được
- **THEN** "Start test" bấm được; bấm vào tạo bản nháp với thời điểm bắt đầu là lúc bấm

#### Scenario: Bài nghe không trả lời (iOS)
- **WHEN** tệp bài nghe Task 1 của Mock Test 1 không bao giờ trả lời, mẫu loa phát hết và đã qua 15 giây
- **THEN** hộp hiện "If you heard the voice, you’re ready." và "Start test" bấm được

### Requirement: Chế độ được lưu cùng lượt
Lượt SHALL lưu chế độ đã chọn. Chế độ MUST NOT đổi được sau khi bắt đầu.

#### Scenario: Thẻ đề cho biết chế độ
- **WHEN** Mây bắt đầu Mock Test 1 với "40 min", về Garden
- **THEN** thẻ Mock Test 1 ghi số ý đã làm và số phút còn lại
