# Spec Delta

## ADDED Requirements

### Requirement: Chính sách nội dung của bản build
Trang HTML của bản build MUST mang Content-Security-Policy chỉ cho phép script, style, ảnh, âm thanh, manifest, worker và kết nối từ cùng origin (ảnh và âm thanh thêm `data:` và `blob:`), style nội tuyến được phép (giao diện đặt style qua thuộc tính), không cho script inline hay từ nguồn ngoài, `object-src 'none'` và `base-uri 'none'`. App MUST chạy đủ mọi màn dưới chính sách này.

#### Scenario: Script từ nguồn ngoài bị chặn
- **WHEN** bản build chạy và một script từ origin khác được chèn vào trang
- **THEN** trình duyệt chặn script đó và báo vi phạm CSP

#### Scenario: Các màn chạy dưới CSP
- **WHEN** chạy bản build qua `vite preview` và đi qua chọn hồ sơ, một chặng nghe, Parent Hub, Backup, Device check
- **THEN** không có vi phạm CSP nào trong console

#### Scenario: Kiểm tra sau deploy
- **WHEN** chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`
- **THEN** có dòng PASS cho thẻ Content-Security-Policy của trang chủ

### Requirement: Quay về bản trước không mất dữ liệu
Quy trình phát hành SHALL cho phép deploy lại một commit trước đó trên cùng origin. Bản trước MUST đọc được dữ liệu do bản mới ghi khi định dạng bản ghi và `schemaVersion` của tệp sao lưu không đổi; quy trình MUST NOT xoá localStorage hay Cache Storage của thiết bị.

#### Scenario: Rollback sau một bản lỗi
- **WHEN** bản 1.0.1 bị dừng và server deploy lại commit của bản 1.0.0
- **THEN** sau khi tải lại có mạng, thiết bị chạy bản 1.0.0, hồ sơ, bài dở và kết quả đã nộp vẫn mở được
