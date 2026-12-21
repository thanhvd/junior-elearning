# Spec Delta

## ADDED Requirements

### Requirement: Dòng của bộ đề mới trong My results
Mỗi lượt của một phần bộ đề mới SHALL hiện trong My results như một dòng riêng "Mock Test N · English", "Mock Test N · Science" hoặc "Mock Test N · Speaking" với ngày giờ và điểm theo phần (Speaking: số thẻ theo mức, không điểm). Bộ lọc SHALL lọc được theo một bộ đề. Xem lại dùng đúng contentVersion lúc nộp.

#### Scenario: Lọc theo bộ
- **WHEN** Mây có lượt Mock Test 1 và hai phần của Mock Test 3 rồi chọn bộ lọc Mock Test 3
- **THEN** chỉ hai dòng của Mock Test 3 hiện, mỗi dòng một phần
