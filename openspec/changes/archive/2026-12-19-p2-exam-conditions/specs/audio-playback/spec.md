# Spec Delta

## MODIFIED Requirements

### Requirement: Dừng theo ngữ cảnh
Âm thanh SHALL dừng khi đổi chặng, về Garden, đổi hồ sơ, trang bị ẩn hoặc một hộp thoại mở ra. Với đoạn nghe theo câu, âm thanh MUST dừng cả khi đổi câu. Với bài nghe phát trọn, đổi câu trong cùng chặng MUST NOT dừng hay phát lại từ đầu.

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

### Requirement: Lỗi âm thanh không làm sai bài
Khi MP3 không tải được hoặc trình duyệt từ chối phát, hệ thống SHALL hiển thị thông báo lỗi tiếng Anh ("The sound didn’t play. Tap Listen to try again." cho đoạn theo câu, "The recording didn’t play. Tap Try again." cho bài nghe trọn), cho thử lại, và MUST NOT thay đổi câu trả lời hay tiến độ. Với bài nghe trọn, lỗi MUST được ghi vào lượt và thử lại phát từ vị trí đã lưu.

#### Scenario: Mất tệp âm thanh (P06)
- **WHEN** MP3 trả lỗi tải và bé bấm "Listen"
- **THEN** thông báo lỗi tiếng Anh hiện ra, nút "Listen" vẫn bấm được và bản nháp không đổi

#### Scenario: Lỗi giữa bài nghe trọn
- **WHEN** Track 10 lỗi ở 2:00 trong lượt Mock Test 2 có giờ
- **THEN** thông báo lỗi và nút "Try again" hiện ra, câu trả lời không đổi, lượt được ghi có sự cố âm thanh, và "Try again" phát tiếp từ khoảng 2:00

## ADDED Requirements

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
