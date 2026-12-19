# Spec Delta

## ADDED Requirements

### Requirement: Chọn nhiều phương án
Ý chọn nhiều SHALL cho chạm để bật hoặc tắt từng phương án; mỗi phương án đang chọn MUST có ký hiệu và trạng thái nhấn. Màn MUST ghi "Choose two." (theo số phần của khóa) và lưu ngay sau mỗi lần chạm.

#### Scenario: Bật rồi tắt
- **WHEN** bé chạm radio, chạm drum, rồi chạm drum lần nữa ở S2C-01
- **THEN** chỉ radio đang được chọn và bản nháp lưu "radio"

### Requirement: Đoạn đọc dùng chung
Nhóm có đoạn đọc SHALL hiện đoạn đọc trên mọi câu của nhóm, cùng câu của ý và các phương án, để bé đọc lại mà không rời màn.

#### Scenario: Đọc On the farm
- **WHEN** bé mở E9-01 rồi E9-02
- **THEN** cả hai màn đều hiện trọn đoạn *On the farm* cùng câu của ý và hai phương án Yes, No
