# scoring Specification

## Purpose

Chấm một lượt làm bài bằng một hàm thuần: từ câu trả lời đã lưu và đáp án cố định, cho ra đúng / sai / trống của từng ý và điểm theo môn, dùng chung cho mọi loại đề về sau.

## Requirements

### Requirement: Chấm là hàm thuần
Kết quả chấm SHALL chỉ phụ thuộc vào câu trả lời đã lưu và đáp án của phiên bản nội dung. Kết quả MUST NOT phụ thuộc DOM, thứ tự mở chặng, số lần bấm, thời gian làm bài hay phần thưởng. Cùng đầu vào MUST cho cùng kết quả.

#### Scenario: Thứ tự làm không ảnh hưởng điểm
- **WHEN** hai lượt có cùng câu trả lời cuối cùng, một lượt làm từ chặng 1 đến 4, lượt kia làm ngược lại và sửa nhiều lần
- **THEN** hai lượt có cùng trạng thái từng ý và cùng điểm

### Requirement: Đúng, sai và trống tách riêng
Mỗi ý SHALL có đúng một trong ba trạng thái: đúng, sai hoặc trống. Ý trống MUST được đếm riêng và MUST NOT bị tính là sai. Chỉ ý đúng được 1 điểm.

#### Scenario: Không điền gì (P13)
- **WHEN** chấm một lượt chưa có câu trả lời nào
- **THEN** điểm là 0/15, có 15 ý trống và 0 ý sai

### Requirement: Chấm nối tên theo cặp
Mỗi ý Listen and Match gắn với một tên trong đáp án. Ý SHALL đúng khi tên đó được nối với đúng người, sai khi tên đó được nối với người khác, và trống khi tên đó chưa được nối. Tên thừa Dan và người không có trong đáp án MUST NOT tạo thêm ý hay làm đổi điểm.

#### Scenario: Đúng tên sai người (P07)
- **WHEN** Anna được nối với bạn giơ tay
- **THEN** ý của Anna là sai và được 0 điểm

#### Scenario: Nối tên thừa
- **WHEN** chỉ có Dan được nối, với bạn viết trên bảng
- **THEN** cả 5 ý Listen and Match đều trống và điểm chặng là 0/5

### Requirement: Chấm tô màu theo xe và màu
Mỗi ý Listen and Colour gắn với một xe trong đáp án. Ý SHALL đúng khi xe đó có đúng màu, sai khi xe đó có màu khác, và trống khi xe đó chưa tô. Xe ví dụ và xe trên cây MUST NOT được chấm.

#### Scenario: Đúng màu sai xe, đúng xe sai màu, đúng cả hai (P08)
- **WHEN** lần lượt chấm ba trường hợp cho câu 1: chỉ xe trên cây được tô blue; xe giữa hai bạn được tô purple; xe giữa hai bạn được tô blue
- **THEN** điểm câu 1 lần lượt là 0, 0 và 1; trường hợp đầu là trống, trường hợp thứ hai là sai

### Requirement: Chấm xếp chữ theo cả chuỗi
Ý Spell the Word SHALL đúng khi các chữ trong ô, theo thứ tự, ghép thành đúng từ của đáp án. Khi chưa đủ ô, ý MUST là trống. Khi đủ ô nhưng ghép thành chuỗi khác, ý MUST là sai.

#### Scenario: Xếp đủ nhưng sai thứ tự
- **WHEN** các ô là g, a, o, t
- **THEN** ý Spell the Word là sai

#### Scenario: Xếp dở
- **WHEN** các ô chỉ có g, o
- **THEN** ý Spell the Word là trống

### Requirement: Chấm từng ô nhãn
Mỗi ô của Label the Plant SHALL là một ý riêng: đúng khi ô có đúng từ, sai khi có từ khác, trống khi chưa có từ.

#### Scenario: Đảo stem và leaf (P11)
- **WHEN** ô 1 là flower, ô 2 là stem, ô 3 là leaf, ô 4 là roots
- **THEN** Science là 2/4, ô 2 và ô 3 là sai

### Requirement: Điểm theo môn và tổng
Kết quả SHALL có điểm English trên 11, Science trên 4 và tổng trên 15, cùng số ý sai và số ý trống. Ví dụ MUST NOT nằm trong mẫu số.

#### Scenario: Toàn đúng (P13)
- **WHEN** mọi ý đều theo đáp án
- **THEN** kết quả là 15/15, English 11/11, Science 4/4, 0 sai, 0 trống

#### Scenario: Kịch bản review (P13)
- **WHEN** chỉ làm đúng câu 1 Listen and Match, câu 1 Listen and Colour, xếp goat và gắn đúng 4 nhãn
- **THEN** kết quả là 7/15, English 3/11, Science 4/4, 0 sai, 8 trống
