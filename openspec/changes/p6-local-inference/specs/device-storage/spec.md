# Spec Delta

## ADDED Requirements

### Requirement: Khóa cài đặt Coach theo hồ sơ
Cài đặt Speaking Coach của một hồ sơ MUST nằm ở `hk1:v1:{profileId}:coach` (bật/tắt, model đã chọn, lưu chữ nói an toàn, thời điểm đồng ý), không chứa tên hay dữ liệu giọng, và MUST NOT nằm trong tệp backup.

#### Scenario: Xuất backup
- **WHEN** phụ huynh xuất backup của một hồ sơ đã bật Coach
- **THEN** tệp không có khóa `:coach`
