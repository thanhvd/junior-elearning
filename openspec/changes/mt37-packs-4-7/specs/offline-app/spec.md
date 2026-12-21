# Spec Delta

## ADDED Requirements

### Requirement: Bộ đề mới dùng được offline
"Save for offline use" SHALL lưu mọi tranh và MP3 của các bộ đề mới theo SHA-256 trong danh sách tài nguyên, không tải trước khi bố mẹ bấm. Sau khi lưu, mất mạng MUST vẫn mở trọn mọi phần và phát trọn track; bản build mới MUST NOT làm hỏng bản nháp cũ và MUST NOT tự tải lại trang.

#### Scenario: Thi khi mất mạng (E12)
- **WHEN** bố mẹ đã lưu offline, tắt mạng, rồi Mây làm `mock-test-5-english`
- **THEN** mọi tranh hiện và cả hai track phát trọn
