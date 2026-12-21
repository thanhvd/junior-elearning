# Spec Delta

## ADDED Requirements

### Requirement: Sao lưu các phần của bộ đề mới
Tệp sao lưu SHALL mang bản nháp, lượt nộp English/Science và lượt oral của bộ đề mới cùng contentVersion. Khôi phục MUST chỉ thêm khoá mới, không ghi đè; tệp sao lưu tạo trước các bộ mới MUST vẫn khôi phục như cũ.

#### Scenario: Sao lưu rồi khôi phục (E11)
- **WHEN** xuất sao lưu hồ sơ có lượt `mock-test-3-oral` và bản nháp `mock-test-4-science` rồi khôi phục trên máy khác
- **THEN** lượt oral và bản nháp hiện đúng, mở bằng phiên bản lúc lưu
