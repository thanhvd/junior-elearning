# Spec Delta

## MODIFIED Requirements

### Requirement: Chọn lượt
Chạm bài có một lượt SHALL mở thẳng lượt đó (tiếp tục bản nháp nếu có). Chạm bài nhiều lượt MUST mở hộp chọn lượt trên Practice Garden (tiêu đề là tên bài) liệt kê từng lượt theo khoảng thẻ ("Cards 1–6"), với nút "Continue" khi lượt có bản nháp, "Play again" khi lượt đã chốt ít nhất một lần, ngược lại "Start". Đóng hộp (nút "Close" hoặc Escape) MUST trả tiêu điểm về thẻ bài vừa chạm và không tạo lượt.

#### Scenario: Ba lượt Animals
- **WHEN** bé chạm bài PW01
- **THEN** hộp chọn lượt "Animals" hiện "Cards 1–6", "Cards 7–12", "Cards 13–19", mỗi dòng có "Start"

#### Scenario: Bài một lượt
- **WHEN** bé chạm bài E7 lần đầu
- **THEN** thẻ đầu tiên của E7 mở ra, không qua hộp chọn lượt

#### Scenario: Đóng hộp
- **WHEN** bé mở hộp chọn lượt của PW01 rồi bấm Escape
- **THEN** hộp đóng, tiêu điểm ở thẻ Animals và không có khóa bản nháp mới
