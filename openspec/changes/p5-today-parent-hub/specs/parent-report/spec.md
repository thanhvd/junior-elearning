# Spec Delta

## MODIFIED Requirements

### Requirement: Mở Report và chữ hiển thị
Report SHALL mở từ mục "Quest report" của Parent Hub và hiện bằng tiếng Anh (en-GB), ngày theo thiết bị, không phần trăm khi chưa có dữ liệu. Khi hồ sơ chưa có chặng nào chốt, màn MUST hiện "No quest results yet." và nút về Parent Hub. Chạm một dòng mở kết quả chặng; nút chính của kết quả MUST đưa về Report.

#### Scenario: Hồ sơ mới
- **WHEN** hồ sơ mới mở "Quest report" trong Parent Hub
- **THEN** màn hiện "No quest results yet." và không có con số phần trăm nào
