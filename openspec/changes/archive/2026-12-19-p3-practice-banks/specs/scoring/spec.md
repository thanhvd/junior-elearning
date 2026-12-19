# Spec Delta

## ADDED Requirements

### Requirement: Chấm chọn nhiều theo tập
Mỗi ý chọn nhiều SHALL đúng khi tập phương án đã chọn trùng đúng tập khóa, không phụ thuộc thứ tự chạm; sai khi thiếu một phần khóa hoặc có phương án thừa; trống khi chưa chọn phương án nào. Câu trả lời MUST được lưu theo thứ tự phương án hiển thị để cùng một tập luôn cho cùng một chuỗi.

#### Scenario: Đủ hai vật theo hai thứ tự (QA07)
- **WHEN** bé chọn radio rồi mobile phone, hoặc mobile phone rồi radio, ở S2C-01
- **THEN** cả hai cách đều được lưu là "radio + mobile phone" và là đúng

#### Scenario: Thiếu hoặc thừa
- **WHEN** bé chỉ chọn radio, hoặc chọn radio, mobile phone và drum
- **THEN** ý là sai

#### Scenario: Chưa chọn
- **WHEN** bé chưa chọn phương án nào ở S2C-01
- **THEN** ý là trống
