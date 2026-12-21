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
