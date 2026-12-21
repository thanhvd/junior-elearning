## MODIFIED Requirements

### Requirement: Không micro, không điểm, không ảnh hưởng luyện tập
Phần oral MUST NOT lưu âm thanh hay lần nói: khi Coach dùng được, bé MAY nói với Coach (chỉ trong bộ nhớ, nghe lại lần gần nhất), không ghi `speak:` và không ghi kết quả AI vào lượt. Phần MUST NOT có điểm, MUST NOT tính vào Practice progress, My review list, Today plan, phần thưởng; chỉ chấm của phụ huynh quyết định kết quả.

#### Scenario: Practice progress không đổi
- **WHEN** nộp phần oral với 3 thẻ "Needs practice"
- **THEN** Practice progress và My review list không đổi

#### Scenario: Coach nghe mà không lưu
- **WHEN** bé có Coach bật nói ở thẻ O2 của Mock Test 3 rồi phụ huynh chấm "With help"
- **THEN** thẻ không hiện câu mẫu trước khi chấm, không có khoá `speak:` mới, và kết quả thẻ là "With help"
