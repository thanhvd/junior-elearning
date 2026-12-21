# Spec Delta

## ADDED Requirements

### Requirement: Năm bộ đề đủ khối lượng
Danh mục SHALL có năm bộ Mock Test 3–7 (School Day, A Day on the Farm, At Home, Play and Sports, Little Explorers) với tổng 240 ý English, 150 ý Science, 45 thẻ oral và 10 track nghe mới. 15 câu Parent Check Science MUST được dùng đúng một lần trên năm bộ.

#### Scenario: Kiểm kê năm bộ
- **WHEN** đếm các phần của năm bộ
- **THEN** có 390 ý chấm tự động, 45 thẻ, 10 MP3 mới, mỗi MP3 một gói nghe riêng

### Requirement: Không trùng giữa các bộ
Fingerprint của ý SHALL không trùng trong một phần; 10 tranh nghe và 10 track MUST khác nhau và khác đề gốc. Ý trùng giữa các bộ hoặc với M1/M2/Mini Test MUST có lý do dùng lại trong báo cáo.

#### Scenario: Quét trùng (C08)
- **WHEN** tạo báo cáo novelty cho năm bộ
- **THEN** mọi ý trùng được liệt kê kèm reuseReason và không có tranh/track nghe nào trùng

### Requirement: Khoá phiên bản đã bắt đầu
Bản nháp và lượt đã nộp của bộ mới SHALL luôn mở bằng đúng contentVersion lúc bắt đầu. Sửa nội dung MUST tạo phiên bản mới với tài nguyên ở thư mục mới, giữ bản cũ. Nếu phiên bản của bản nháp không còn, app MUST báo rõ, giữ bản nháp để sao lưu và MUST NOT đổi thứ tự hay khoá.

#### Scenario: Có phiên bản v2
- **WHEN** Mây đang làm `mock-test-4-english` bản v1 và app có thêm v2
- **THEN** "Continue" mở bản v1 với đúng tranh và câu đã làm; lượt mới bắt đầu bằng v2
