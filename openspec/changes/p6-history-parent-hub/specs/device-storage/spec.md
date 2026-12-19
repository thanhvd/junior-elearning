# Spec Delta

## ADDED Requirements

### Requirement: Khóa dữ liệu Speaking
Dữ liệu Speaking của hồ sơ MUST nằm ở `hk1:v1:{profileId}:speak:{attemptId}` (một lần nói, ghi một lần, không ghi đè), `…:draft:speak-{roundId}` (vòng dở) và `…:speak-text:{attemptId}` (chữ an toàn khi phụ huynh bật); MUST NOT chứa âm thanh, embedding giọng, transcript thô hay tên bé; `removeItem` MUST chỉ dùng thêm cho khóa `speak-text:` khi phụ huynh bấm "Clear saved speaking text".

#### Scenario: Sau một vòng Coach
- **WHEN** bé xong một vòng Coach với "Save speaking text" tắt
- **THEN** localStorage có bản ghi `speak:` và bản ghi vòng, không có `speak-text:`, không có dữ liệu âm thanh
