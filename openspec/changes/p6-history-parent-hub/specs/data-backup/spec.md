# Spec Delta

## ADDED Requirements

### Requirement: Backup mang dữ liệu Speaking
Tệp backup MUST dùng `schemaVersion: 2` và chứa bản ghi `speak:` (và `speak-text:` nếu đã lưu) của hồ sơ được xuất; MUST NOT chứa âm thanh, model, cài đặt `:coach` hay transcript thô; bộ đọc MUST chấp nhận tệp v1 và v2, MUST từ chối phiên bản lớn hơn với "This backup is from a newer version of the app.", và khi khôi phục bản sao MUST đổi nhất quán mọi id hồ sơ/vòng/lần nói, giữ id item nguồn.

#### Scenario: Khôi phục bản sao
- **WHEN** khôi phục một hồ sơ đã có trên máy
- **THEN** hồ sơ "(copy)" có id hồ sơ, vòng và lần nói mới, các liên kết giữa chúng còn đúng, báo cáo Speaking giống bản gốc

#### Scenario: Tệp tương lai
- **WHEN** mở tệp có `schemaVersion: 3`
- **THEN** app từ chối với lý do và không ghi gì
