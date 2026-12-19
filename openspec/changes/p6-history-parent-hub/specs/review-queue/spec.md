# Spec Delta

## ADDED Requirements

### Requirement: Thẻ Speaking cần ôn và cần kiểm
Thẻ Coach có kết quả cuối partial hoặc retry MUST vào My review list theo lịch 1–3–7 ngày của canonical id; thẻ uncertain hoặc parent-required chưa có xác nhận MUST vào danh sách "Needs a check" riêng trong Review plan; lỗi micro hay lỗi kỹ thuật MUST NOT vào danh sách nào; hủy hay Skip MUST NOT trừ gì.

#### Scenario: Partial
- **WHEN** PC1-03 có kết quả cuối partial
- **THEN** thẻ có trong My review list với ngày ôn kế tiếp

#### Scenario: Lỗi micro
- **WHEN** một thẻ chỉ có lần nói lỗi kỹ thuật
- **THEN** thẻ không có trong My review list hay "Needs a check"
