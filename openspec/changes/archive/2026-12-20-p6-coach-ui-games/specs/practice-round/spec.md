# Spec Delta

## ADDED Requirements

### Requirement: Hai chế độ cho deck Speaking
Khi Coach dùng được cho người chơi, mỗi deck Speaking của Practice Garden MUST có "Speak with Little Explorer" (vòng đó trong thẻ Coach) và "Speak together" (vòng Phase 3 không đổi); khi Coach không dùng được, deck MUST giống trước Phase 6.

#### Scenario: Coach tắt
- **WHEN** hồ sơ chưa bật Coach
- **THEN** deck Speaking chỉ có luồng Phase 3, không có nút AI

#### Scenario: Speak Like a Scientist
- **WHEN** bé mở "Speak with AI" ở bài PC1 từ Science
- **THEN** thẻ dùng cùng item PC1-01…05 và kết quả chỉ được ghi một lần
