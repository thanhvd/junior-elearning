# Spec Delta

## ADDED Requirements

### Requirement: Dòng kết quả mang mã ý
Mỗi dòng trong bản ghi kết quả mới SHALL mang mã ý của câu đó (`id`), cạnh nhãn, câu trả lời, đáp án và trạng thái. Bản ghi cũ không có mã MUST vẫn mở và hiện được như trước.

#### Scenario: Bản ghi Mock Test 1 mới
- **WHEN** bé nộp Mock Test 1
- **THEN** dòng đầu của nhóm M1.R4 có `id` "M1.R4.01"

#### Scenario: Bản ghi trước Phase 4
- **WHEN** mở kết quả một lượt Science Mini Test nộp trước khi có mã trên dòng
- **THEN** màn kết quả hiện đủ các dòng như trước, không lỗi
