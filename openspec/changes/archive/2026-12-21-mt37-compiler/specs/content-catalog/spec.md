# Spec Delta

## ADDED Requirements

### Requirement: Đề gốc và Quest không đổi khi thêm bộ đề mới
Nội dung Discovery Garden, Mock Test 1, Mock Test 2, Science Mini Test và blueprint Garden Quest `mixed-v1` SHALL giữ nguyên nội dung (SHA-256 của JSON chuẩn hoá: mọi khoá, giá trị và thứ tự mảng) khi thêm các bộ đề mới; snapshot Quest sinh với các seed cố định MUST không đổi. Ngân hàng của Quest MUST chỉ gồm ba đề gốc và các bài Learn sẵn có.

#### Scenario: Golden của đề gốc (C11)
- **WHEN** chạy test golden sau khi thêm bộ đề mới
- **THEN** SHA-256 của bốn Content gốc, `quest.json` và các snapshot Quest seed cố định khớp giá trị đã lưu

#### Scenario: Quest không lấy đề mới
- **WHEN** sinh một Garden Quest
- **THEN** không nhóm nào lấy từ `mock-test-3`…`mock-test-7`
