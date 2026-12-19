# audio-playback Specification

## Purpose

Phát đúng đoạn nghe của từng câu từ MP3 gốc, mỗi lúc chỉ một âm thanh, chỉ khi bé bấm, và không bao giờ biến lỗi âm thanh thành câu sai.

## Requirements

### Requirement: Phát đoạn theo mốc thời gian
Nút "Listen" SHALL phát MP3 của nhóm từ `start` đến `end` của câu đang mở rồi tự dừng. Âm thanh MUST chỉ bắt đầu khi bé bấm, không tự phát khi mở màn.

#### Scenario: Nghe câu 2 Listen and Match
- **WHEN** bé mở câu 2 Listen and Match và bấm "Listen"
- **THEN** Track 07 phát từ khoảng 79,9 giây và dừng ở khoảng 99,2 giây

#### Scenario: Không tự phát
- **WHEN** bé mở màn Listen and Colour
- **THEN** không có âm thanh nào phát cho đến khi bé bấm "Listen"

### Requirement: Một nguồn âm tại một thời điểm
Hệ thống SHALL chỉ có tối đa một đoạn đang phát, tính cả MP3 và giọng đọc. Khi đang phát, nút đổi thành "Stop"; bấm "Stop" hoặc bấm nghe đoạn khác MUST dừng đoạn cũ trước.

#### Scenario: Bấm liên tục và đổi câu (P05)
- **WHEN** bé bấm "Listen" ở câu 2 nhiều lần rồi chuyển sang câu 3 và bấm "Listen"
- **THEN** không lúc nào có hai âm thanh cùng phát và đoạn đang phát là đoạn của câu 3

#### Scenario: Giọng đọc rồi bấm nghe câu mẫu
- **WHEN** giọng đang đọc câu hỏi của thẻ P6-01 và bé bấm "Listen" ở câu mẫu
- **THEN** câu hỏi ngừng đọc trước khi câu mẫu bắt đầu

### Requirement: Dừng theo ngữ cảnh
Âm thanh và giọng đọc SHALL dừng khi đổi chặng, đổi thẻ luyện tập, về Garden hoặc Practice Garden, đổi hồ sơ, trang bị ẩn hoặc một hộp thoại mở ra. Với đoạn nghe theo câu, âm thanh MUST dừng cả khi đổi câu. Với bài nghe phát trọn, đổi câu trong cùng chặng MUST NOT dừng hay phát lại từ đầu.

#### Scenario: Đổi hồ sơ khi đang nghe (P03)
- **WHEN** Mây đang nghe một đoạn và đổi sang Nắng
- **THEN** âm thanh dừng ngay và không phát tiếp ở hồ sơ Nắng

#### Scenario: Chuyển tab trình duyệt
- **WHEN** đang phát và trang bị ẩn
- **THEN** âm thanh dừng

#### Scenario: Đổi câu khi đang phát trọn bài (T05)
- **WHEN** bài nghe Task 1 Mock Test 1 đang phát và bé chuyển từ câu 1 sang câu 3
- **THEN** bài nghe vẫn phát tiếp, không bắt đầu lại

#### Scenario: Đổi task khi đang phát trọn bài (T05)
- **WHEN** bài nghe Task 1 đang phát ở 1:10 và bé mở task 2
- **THEN** bài nghe Task 1 dừng, vị trí khoảng 1:10 được lưu và không có hai bài phát cùng lúc

#### Scenario: Đổi thẻ khi giọng đang đọc (QA09)
- **WHEN** giọng đang đọc câu hỏi của PW01-01 và bé chọn một mức để sang PW01-02
- **THEN** giọng ngừng ngay và không đọc tiếp ở thẻ mới

#### Scenario: Đổi hồ sơ khi giọng đang đọc (QA09)
- **WHEN** giọng đang đọc câu mẫu và Mây đổi sang Nắng
- **THEN** giọng ngừng ngay

### Requirement: Lỗi âm thanh không làm sai bài
Khi MP3 không tải được hoặc trình duyệt từ chối phát, hệ thống SHALL hiển thị thông báo lỗi tiếng Anh ("The sound didn’t play. Tap Listen to try again." cho đoạn theo câu, "The recording didn’t play. Tap Try again." cho bài nghe trọn), cho thử lại, và MUST NOT thay đổi câu trả lời hay tiến độ. Với bài nghe trọn, lỗi MUST được ghi vào lượt và thử lại phát từ vị trí đã lưu.

#### Scenario: Mất tệp âm thanh (P06)
- **WHEN** MP3 trả lỗi tải và bé bấm "Listen"
- **THEN** thông báo lỗi tiếng Anh hiện ra, nút "Listen" vẫn bấm được và bản nháp không đổi

#### Scenario: Lỗi giữa bài nghe trọn
- **WHEN** Track 10 lỗi ở 2:00 trong lượt Mock Test 2 có giờ
- **THEN** thông báo lỗi và nút "Try again" hiện ra, câu trả lời không đổi, lượt được ghi có sự cố âm thanh, và "Try again" phát tiếp từ khoảng 2:00

### Requirement: Nghe lại không mất đáp án
Bấm nghe lại SHALL không xóa hoặc đổi câu trả lời đã đặt và không đổi lựa chọn tạm đang cầm.

#### Scenario: Nghe lại sau khi nối
- **WHEN** bé đã nối Anna với một người rồi bấm "Listen" lần nữa
- **THEN** đường nối của Anna vẫn còn

### Requirement: Phát trọn bài có lưu vị trí
Mỗi bài nghe của đề thi thử SHALL có trình phát cho cả MP3 gốc: nút "Play" / "Pause", thời gian đã nghe trên tổng thời lượng. Âm thanh MUST chỉ bắt đầu khi bé bấm. Vị trí phát MUST được lưu vào bản nháp định kỳ khi đang phát và khi dừng, và khi mở lại chặng trình phát MUST tiếp tục từ vị trí đã lưu.

#### Scenario: Đúng cảnh và thời lượng (T03)
- **WHEN** bé lần lượt mở bốn bài nghe của hai đề English
- **THEN** mỗi bài hiện đúng tranh của nó và tổng thời lượng khoảng 4:31, 0:24, 4:33, 6:36

#### Scenario: Vị trí riêng cho từng hồ sơ (T20)
- **WHEN** Mây dừng Track 07 ở 1:00, Nắng nghe Track 07 tới 0:20, rồi đổi lại Mây và mở bài nghe đó
- **THEN** trình phát của Mây ở khoảng 1:00, của Nắng ở khoảng 0:20

### Requirement: Nghe lại theo chế độ
Với lượt không giờ, trình phát SHALL có thêm "Start again" để nghe lại từ đầu bất kỳ lúc nào. Với lượt có giờ, mỗi bài nghe MUST chỉ phát một lượt: được tạm dừng và phát tiếp, không có "Start again"; sau khi phát hết, nút hiện "Played" và không bấm được, trừ khi lượt đã ghi nhận lỗi của bài nghe đó.

#### Scenario: Nghe một lượt khi có giờ
- **WHEN** trong lượt 40 phút, Task 2 Mock Test 1 phát hết
- **THEN** nút hiện "Played", không bấm được và không có "Start again"

#### Scenario: Nghe lại khi không giờ
- **WHEN** trong lượt No timer, Task 2 Mock Test 1 phát hết và bé bấm "Start again"
- **THEN** bài nghe phát lại từ 0:00
