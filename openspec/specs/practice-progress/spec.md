# practice-progress Specification

## Purpose

Tiến độ luyện tập của từng hồ sơ, tính lại hoàn toàn từ các bản ghi lượt luyện đã chốt: độ phủ, đúng ngay, tự sửa, nói độc lập, danh sách cần ôn và hạt giống, hiển thị cho bé và người lớn.

## Requirements

### Requirement: Tính lại từ bản ghi
Mọi chỉ số tiến độ luyện tập SHALL là hàm thuần của danh sách bản ghi lượt luyện đã chốt của hồ sơ và danh mục bài. Chỉ số MUST NOT phụ thuộc bản nháp, thời gian, số lần mở kết quả hay thứ tự đọc bản ghi, và MUST NOT được lưu thành một bản ghi riêng.

#### Scenario: Xóa không có gì để xóa
- **WHEN** tính tiến độ hai lần từ cùng các bản ghi theo hai thứ tự khác nhau
- **THEN** hai kết quả bằng nhau

#### Scenario: Mở lại kết quả
- **WHEN** bé mở lại kết quả một lượt đã chốt ba lần
- **THEN** mọi chỉ số và số hạt không đổi

### Requirement: Các chỉ số
Mỗi khu vực SHALL có: "Seen" = số thẻ khác nhau đã Check ít nhất một lần hoặc đã có một trong bốn mức đánh giá, trên tổng số thẻ của khu vực; "First try" = số thẻ đóng đúng ngay ở lần Check đầu của lần gặp đầu, trên số thẻ đóng đã Check; "Corrected" = số thẻ đóng có lần đầu sai rồi đúng trước khi hiện đáp án; "On my own" = số thẻ nói có mức On my own trên số thẻ có một trong ba mức On my own, With help, Needs practice, tách riêng Self và Parent. Mẫu số bằng 0 MUST hiện "Not assessed".

#### Scenario: Chơi lại không tăng độ phủ
- **WHEN** bé chơi lượt 1 của E8 ba lần
- **THEN** "Seen" của English tăng đúng 5 thẻ, không phải 15

#### Scenario: Tách Self và Parent (QA03)
- **WHEN** các lượt có 2 On my own (Parent), 1 With help (Parent), 1 On my own (Self) và 1 Not assessed
- **THEN** "On my own · Parent 2/3" và "On my own · Self 1/1"

#### Scenario: Xem đáp án không là tự sửa
- **WHEN** một thẻ sai hai lần rồi hiện đáp án
- **THEN** thẻ không được tính vào "Corrected"

### Requirement: Danh sách cần ôn
Danh sách "Cards to practise" SHALL gồm các thẻ có kết quả mới nhất là Answer shown, Needs practice, With help hoặc Corrected, mỗi dòng có lý do, tên bài, nguồn và nút mở bài. Thẻ có kết quả mới nhất là Not assessed hoặc Skipped MUST nằm trong danh sách riêng "Not checked yet", không nằm trong danh sách cần ôn.

#### Scenario: Ôn lại thành công
- **WHEN** thẻ E8-01 ghi Corrected ở lượt đầu và First try ở lượt chơi lại
- **THEN** E8-01 không còn trong "Cards to practise"

#### Scenario: Bỏ qua không phải sai
- **WHEN** thẻ PW01-03 chỉ có kết quả Skipped
- **THEN** PW01-03 nằm trong "Not checked yet" và không nằm trong "Cards to practise"

### Requirement: Hạt giống
Mỗi lượt luyện đã chốt có ít nhất một thẻ không bị bỏ qua SHALL cho đúng một hạt giống. Practice Garden MUST hiện tổng số hạt ("{n} seeds", "1 seed") và kết quả lượt hợp lệ MUST hiện "+1 seed". Lượt bỏ qua toàn bộ MUST NOT cho hạt. Hạt MUST NOT ảnh hưởng điểm, trạng thái hay thứ tự bài.

#### Scenario: Bỏ qua cả lượt (QA04)
- **WHEN** bé chốt một lượt mà mọi thẻ là Skipped
- **THEN** kết quả lượt không có "+1 seed" và số hạt ở Practice Garden không đổi

#### Scenario: Một hạt mỗi lượt (QA11)
- **WHEN** bé chốt một lượt có thẻ With help, tải lại, mở lại kết quả hai lần
- **THEN** số hạt tăng đúng 1

### Requirement: Màn Progress cho người lớn
Practice Garden SHALL có nút "Progress" mở màn liệt kê ba khu vực với các chỉ số, danh sách "Cards to practise" và "Not checked yet". Mọi chữ MUST là tiếng Anh en-GB; màn MUST NOT hiện điểm phát âm, điểm trên 10 hay xếp hạng.

#### Scenario: Bố mẹ tìm thẻ cần giúp (QA15)
- **WHEN** bé đánh dấu With help ở thẻ robot P6-02 và bố mẹ mở "Progress"
- **THEN** dòng "P6-02 · With help · Describe the Picture · P/6/B" có trong "Cards to practise" và nút mở bài P6
