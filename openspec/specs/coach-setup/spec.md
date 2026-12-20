# coach-setup Specification

## Purpose
Mục "Local Speaking Coach" của Parent Hub (Phase 6, sau cổng phụ huynh, chỉ khi flag bật): đồng ý Speaking Coach theo từng hồ sơ (mặc định Off, tắt là dừng ngay micro và nhận dạng), chọn model, tải/hủy/gỡ gói model, kiểm micro thật, dựng đúng màn Setup của `docs/PHASE-6.html` trừ các lệch đã liệt kê.

## Requirements

### Requirement: Đồng ý theo hồ sơ, mặc định Off
Mỗi hồ sơ MUST có cài đặt Speaking Coach riêng tại `hk1:v1:{profileId}:coach`, mặc định tắt; chỉ người lớn (trong Parent Hub) bật được; tắt MUST dừng ngay lần thu, track micro và worker đang chạy.

#### Scenario: Hồ sơ mới
- **WHEN** một hồ sơ mới được tạo
- **THEN** Coach của hồ sơ đó tắt và bé không thấy nút "Tap to speak"

#### Scenario: Tắt khi đang thu
- **WHEN** phụ huynh tắt "Enable local speaking" trong lúc bé đang thu
- **THEN** micro dừng, lần thu bị hủy, không có gì được lưu

### Requirement: Màn Setup theo PHASE-6.html
Mục "Local Speaking Coach" MUST có các phần tử của màn Setup trong `docs/PHASE-6.html` theo inventory U01–U17: tag, tiêu đề "Local Speaking Coach", câu xử lý trên thiết bị, công tắc "Enable local speaking", hai thẻ model "Base English"/"Tiny English" kèm dung lượng tải, khối "Offline model" với tải/hủy/gỡ và trạng thái, "Microphone check", "Save recordings · Off", "Pronunciation assessment · Planned research" và nút "Back to speaking →"; chữ chỉ khác prototype ở các lệch đã liệt kê.

#### Scenario: So ảnh
- **WHEN** chạy `npm run compare -- p6-setup --mobile --probe`
- **THEN** ảnh app và prototype chỉ khác ở header và các chữ của lệch L12/L14

#### Scenario: Kiểm micro
- **WHEN** phụ huynh bấm "Check microphone" và cho phép
- **THEN** app thu 2 giây, hiện "Microphone works." rồi dừng track
