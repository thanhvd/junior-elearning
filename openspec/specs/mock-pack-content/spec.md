# mock-pack-content Specification

## Purpose

Nội dung các bộ đề mới (Mock Test 3–7) khi chạy trong app: mỗi bộ ba phần độc lập (English, Science, Speaking), gói nghe và tranh tự dựng theo phiên bản, manifest track có giấy phép.

## Requirements

### Requirement: Ba phần của một bộ đề
Mỗi bộ `mN` SHALL có ba phần: `mock-test-N-english` (48 ý, 40 phút hoặc không giờ, sound check, hai track mới), `mock-test-N-science` (30 ý, không giờ, không audio) và `mock-test-N-oral` (9 thẻ). Mỗi phần có contentVersion riêng; testId và mã ý MUST không va chạm với nhau và với bốn Content gốc.

#### Scenario: Kiểm kê bộ 3 (C01–C04)
- **WHEN** đọc registry sau khi thêm bộ 3
- **THEN** có `mock-test-3-english` 48 ý (10/38), `mock-test-3-science` 30 ý (9/11/10), `mock-test-3-oral` 9 thẻ, và bốn Content gốc vẫn có đủ

### Requirement: Gói nghe tự dựng nguyên vẹn
Mỗi task nghe của bộ mới SHALL là một gói: một MP3 mới, một tranh, vùng chạm, ví dụ và khoá, cùng kịch bản liên kết fact. Tranh và track MUST khác đề gốc và khác nhau giữa các bộ; MUST NOT ghép track với tranh khác.

#### Scenario: Track của Mock 3
- **WHEN** mở task 1 của `mock-test-3-english`
- **THEN** tranh lớp học mới và track mới của bộ 3 được dùng, không dùng tệp nào của Mock Test 1/2

### Requirement: Manifest track có giấy phép
Mỗi MP3 của bộ mới SHALL có dòng manifest: đường dẫn, SHA-256, thời lượng, giọng, công cụ và giấy phép, sceneVersion, scriptVersion, reviewer. MP3 MUST mono 64–96 kbps, không nhạc nền, không clip. Bộ không có audio hợp lệ MUST chỉ là bản nội bộ "Reused listening" và MUST NOT hiện như bộ hoàn chỉnh.

#### Scenario: Thiếu giấy phép
- **WHEN** một dòng manifest track không có giấy phép
- **THEN** kiểm tra build thất bại nêu đường dẫn đó

### Requirement: Tài nguyên theo phiên bản, tên trung tính
Tranh và MP3 của bộ mới SHALL nằm dưới `/content/mock-tests/v{k}/mN/` với tên trung tính, không bao giờ bị ghi đè. Bản build MUST chỉ chứa tệp được nội dung dùng; tệp biên soạn, kịch bản và báo cáo MUST NOT vào bản build.

#### Scenario: Tệp thừa
- **WHEN** một SVG dưới `public/content/mock-tests/v1/m3/` không được ý nào dùng
- **THEN** build thất bại nêu tệp đó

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
