# results-history Specification

## Purpose

Cho bé và bố mẹ xem điểm, câu cần luyện và câu bỏ trống của từng lượt đã nộp, theo đúng dữ liệu lúc nộp, và chỉ của hồ sơ đang chọn.

## Requirements

### Requirement: Màn kết quả
Màn kết quả SHALL hiện "Round N · {ngày giờ}", tiêu đề "Great job! You got them all right!" khi đạt 15/15 hoặc "Let’s check your answers!" khi chưa, điểm "x/15", dòng "English x/11 · Science y/4" và dòng "N to practise · M skipped".

#### Scenario: Kết quả kịch bản review
- **WHEN** bé nộp lượt chỉ làm đúng câu 1 Listen and Match, câu 1 Listen and Colour, xếp goat và gắn đúng 4 nhãn
- **THEN** màn hiện 7/15, "English 3/11 · Science 4/4" và "0 to practise · 8 skipped"

### Requirement: Chi tiết từng chặng
Mỗi chặng SHALL mở ra được thành danh sách từng câu, có câu trả lời của bé hoặc "Skipped". Câu đúng MUST có "Well done!". Câu sai hoặc trống MUST có "Answer · …" với đáp án. Trạng thái MUST được thể hiện bằng ký hiệu và chữ, không chỉ bằng màu.

#### Scenario: Chỉ ra ô cần sửa (P11)
- **WHEN** bé mở Label the Plant ở kết quả của lượt đảo stem và leaf
- **THEN** dòng "Box 2 · stem" có "Answer · leaf", dòng "Box 3 · leaf" có "Answer · stem", còn ô 1 và ô 4 có "Well done!"

#### Scenario: Câu bỏ trống
- **WHEN** bé chưa làm câu 2 Listen and Match và mở chặng này ở kết quả
- **THEN** dòng "Question 2 · Skipped" có "Answer · Lucy · Teacher"

### Requirement: Lối đi tiếp từ kết quả
Màn kết quả SHALL có nút về Garden. Nút chính MUST là "Continue" khi hồ sơ đang có bản nháp dở của cùng đề với lượt đang xem, mở bản nháp đó, và là "Try again" khi không có. "Try again" MUST tạo lượt mới của cùng đề với lượt đang xem.

#### Scenario: Xem lượt cũ khi đang làm dở
- **WHEN** Mây có bản nháp dở, mở một lượt cũ từ "My results"
- **THEN** nút chính là "Continue" và bấm vào mở bản nháp dở ở vị trí đã lưu

#### Scenario: Bài dở của đề khác không tính
- **WHEN** Mây có bài dở Mock Test 2 và xem một lượt Science đã nộp
- **THEN** nút chính là "Try again" và bấm vào mở lượt Science mới ở task 1, bài dở Mock Test 2 không đổi

### Requirement: Màn My results
Garden SHALL có nút "My results". Màn này MUST liệt kê các lượt đã nộp, mới nhất trước, mỗi dòng có "Round N", ngày giờ và điểm "x/15". Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về Garden.

#### Scenario: Hai lượt
- **WHEN** Mây đã nộp hai lượt và mở "My results"
- **THEN** dòng đầu là "Round 2" với lượt mới nhất, dòng sau là "Round 1"

#### Scenario: Chưa có lượt
- **WHEN** hồ sơ mới mở "My results"
- **THEN** màn hiện "No scores yet. Finish a round to see your score here." và có nút về Garden

### Requirement: Chỉ lịch sử của hồ sơ đang chọn
"My results" SHALL chỉ đọc bản ghi dưới khóa mang `profileId` của hồ sơ đang chọn và có `profileId` trùng với hồ sơ đó.

#### Scenario: Đổi người chơi (P03)
- **WHEN** Mây có hai lượt đã nộp, đổi sang Nắng và mở "My results"
- **THEN** màn của Nắng không có lượt nào của Mây

### Requirement: Xem lại theo bản chụp lúc nộp
Màn kết quả SHALL hiển thị điểm, trạng thái và chữ của từng câu từ bản ghi đã lưu. Xem lại MUST NOT chấm lại hay đọc đáp án từ nội dung hiện tại, kể cả khi `contentVersion` đã đổi.

#### Scenario: Nội dung đã cập nhật (P17)
- **WHEN** một bản ghi được lưu với `contentVersion` cũ và chữ đáp án khác nội dung hiện tại
- **THEN** màn kết quả hiện đúng điểm và chữ trong bản ghi

### Requirement: Ngày giờ và chữ theo en-GB
Mọi chữ trên màn Check your answers, kết quả và My results SHALL là tiếng Anh en-GB. Ngày giờ MUST theo dạng en-GB như "19 Dec 2026, 14:05". Tên người chơi MUST giữ nguyên dấu.

#### Scenario: Rà chữ giao diện (P21)
- **WHEN** đi từ màn chào đến kết quả và My results với hồ sơ "Minh Nguyệt"
- **THEN** mọi chữ giao diện là tiếng Anh en-GB (ví dụ "practise", "colour"), ngày giờ theo dạng "19 Dec 2026, 14:05" và tên hiện là "Minh Nguyệt"
