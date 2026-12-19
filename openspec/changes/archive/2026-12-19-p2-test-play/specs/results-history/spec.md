# Spec Delta

## MODIFIED Requirements

### Requirement: Lối đi tiếp từ kết quả
Màn kết quả SHALL có nút về Garden. Nút chính MUST là "Continue" khi hồ sơ đang có bản nháp dở của cùng đề với lượt đang xem, mở bản nháp đó, và là "Try again" khi không có. "Try again" MUST tạo lượt mới của cùng đề với lượt đang xem.

#### Scenario: Xem lượt cũ khi đang làm dở
- **WHEN** Mây có bản nháp dở, mở một lượt cũ từ "My results"
- **THEN** nút chính là "Continue" và bấm vào mở bản nháp dở ở vị trí đã lưu

#### Scenario: Bài dở của đề khác không tính
- **WHEN** Mây có bài dở Mock Test 2 và xem một lượt Science đã nộp
- **THEN** nút chính là "Try again" và bấm vào mở lượt Science mới ở task 1, bài dở Mock Test 2 không đổi
