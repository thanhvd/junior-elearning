# Spec Delta

## ADDED Requirements

### Requirement: Kiểm rubric Speaking khi build
`checkContent` MUST kiểm tệp `src/content/speaking-rubrics.json` cùng rubric dựng từ bank: mọi item Speaking có rubric, không id trùng, criteria khớp kind, tham chiếu tồn tại, không rubric `draft` nào ở mức `auto`; lỗi MUST làm build dừng.

#### Scenario: Thiếu rubric
- **WHEN** một item Speaking thuộc deck chưa có quy tắc dựng rubric và không có mục trong tệp phủ
- **THEN** `npm run build` thất bại và nêu `itemId`
