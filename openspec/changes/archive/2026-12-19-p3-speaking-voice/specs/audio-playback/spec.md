# Spec Delta

## MODIFIED Requirements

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
