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
Hệ thống SHALL chỉ có tối đa một đoạn đang phát. Khi đang phát, nút đổi thành "Stop"; bấm "Stop" hoặc bấm nghe đoạn khác MUST dừng đoạn cũ trước.

#### Scenario: Bấm liên tục và đổi câu (P05)
- **WHEN** bé bấm "Listen" ở câu 2 nhiều lần rồi chuyển sang câu 3 và bấm "Listen"
- **THEN** không lúc nào có hai âm thanh cùng phát và đoạn đang phát là đoạn của câu 3

### Requirement: Dừng theo ngữ cảnh
Âm thanh SHALL dừng khi đổi câu, đổi chặng, về Garden, đổi hồ sơ, trang bị ẩn hoặc một hộp thoại mở ra.

#### Scenario: Đổi hồ sơ khi đang nghe (P03)
- **WHEN** Mây đang nghe một đoạn và đổi sang Nắng
- **THEN** âm thanh dừng ngay và không phát tiếp ở hồ sơ Nắng

#### Scenario: Chuyển tab trình duyệt
- **WHEN** đang phát và trang bị ẩn
- **THEN** âm thanh dừng

### Requirement: Lỗi âm thanh không làm sai bài
Khi MP3 không tải được hoặc trình duyệt từ chối phát, hệ thống SHALL hiển thị "The sound didn’t play. Tap Listen to try again.", cho bấm lại, và MUST NOT thay đổi câu trả lời hay tiến độ.

#### Scenario: Mất tệp âm thanh (P06)
- **WHEN** MP3 trả lỗi tải và bé bấm "Listen"
- **THEN** thông báo lỗi tiếng Anh hiện ra, nút "Listen" vẫn bấm được và bản nháp không đổi

### Requirement: Nghe lại không mất đáp án
Bấm nghe lại SHALL không xóa hoặc đổi câu trả lời đã đặt và không đổi lựa chọn tạm đang cầm.

#### Scenario: Nghe lại sau khi nối
- **WHEN** bé đã nối Anna với một người rồi bấm "Listen" lần nữa
- **THEN** đường nối của Anna vẫn còn
