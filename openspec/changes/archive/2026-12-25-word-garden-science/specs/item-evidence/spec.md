## ADDED Requirements

### Requirement: Lượt Word Garden không là bằng chứng ý
Lượt Play và Check của Word Garden SHALL NOT tạo bằng chứng ý, trạng thái yếu, chuỗi tự làm hay Mastered cho bất kỳ mã ý nào, kể cả khi mã thẻ chứa mã mục của ngân hàng Science.

#### Scenario: Check Word Garden không đổi bằng chứng
- **WHEN** bé nộp một lượt Check Word Garden có thẻ của `U1C-stem`
- **THEN** bằng chứng của `U1C-stem` giống hệt trước lượt đó
