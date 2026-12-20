# Spec Delta

## ADDED Requirements

### Requirement: Bằng chứng do AI kiểm tách riêng
Lần nói verified với scope answer và không mở ví dụ trước MUST được tính là bằng chứng loại "Answer checked by AI", tách khỏi đánh giá của người lớn; MUST NOT được đổi thành "On my own" hay "With help"; kết quả chưa kiểm được MUST NOT tạo bằng chứng thành thạo.

#### Scenario: Practice progress
- **WHEN** bé có 3 thẻ AI verified và chưa có đánh giá người lớn
- **THEN** Practice progress không tăng "On my own · Parent" hay "On my own · Self"; số "Answer checked by AI" là 3
