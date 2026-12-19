# Spec Delta

## ADDED Requirements

### Requirement: Bản ghi lượt luyện tập
Bản ghi của lượt luyện tập SHALL có đủ trường của bản ghi kết quả, chế độ `practice`, mã bài, số lượt, `sourceAttemptId` khi lượt được mở từ một kết quả đề, và bản chụp từng thẻ theo thứ tự: mã, lời nhắc, tranh (đường dẫn), câu trả lời lần đầu và lần cuối, đáp án hoặc câu mẫu, trạng thái, người đánh giá và đã mở mẫu hay chưa. Bản ghi MUST được ghi qua cùng đường nộp một lần, ghi bản ghi trước bản nháp.

#### Scenario: Bản chụp thẻ tự sửa
- **WHEN** bé chọn "is" cho E8-01, bấm Check, đổi thành "are", bấm Check, rồi chốt lượt
- **THEN** bản ghi có dòng E8-01 với lần đầu "is", lần cuối "are", đáp án "are", trạng thái Corrected

#### Scenario: Chốt hai lần (QA11)
- **WHEN** bé bấm "See my results" hai lần liên tiếp hoặc ở hai tab
- **THEN** chỉ có một bản ghi cho `attemptId` đó và tab kia hiện "This page is out of date. Reload to keep going."
