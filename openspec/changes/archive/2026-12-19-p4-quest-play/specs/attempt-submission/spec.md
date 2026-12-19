# Spec Delta

## ADDED Requirements

### Requirement: Bản ghi chặng Garden Quest
Chốt một chặng Garden Quest SHALL tạo một bản ghi qua cùng đường nộp một lần (ghi bản ghi trước bản nháp), có `attemptId` riêng, chế độ `quest`, mã hành trình, số thứ tự hành trình, số chặng, mã blueprint, seed, phần bản chụp của chặng và `contentVersion` của bản chụp. Chặng 1–5 MUST có dòng từng ý như bản ghi đề; chặng 6–7 MUST có bản chụp từng thẻ như bản ghi lượt luyện. Bản ghi MUST bất biến.

#### Scenario: Bản ghi chặng Science
- **WHEN** Mây chốt Science của hành trình 1 với 3 đúng, 1 sai, 26 trống
- **THEN** có một bản ghi chế độ `quest`, chặng 5, hành trình 1, điểm 3/30, 1 sai, 26 trống, dòng S.A3.01 có `id` "S.A3.01"

#### Scenario: Bản ghi chặng Speaking
- **WHEN** Mây chốt Speaking với thẻ "P5M-02+P5W-03" With help do Parent
- **THEN** bản ghi có dòng thẻ mã "P5M-02+P5W-03", trạng thái With help, người đánh giá Parent, và không có điểm
