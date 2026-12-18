# Spec Delta

## MODIFIED Requirements

### Requirement: Chấm xếp chữ theo cả chuỗi
Mỗi ý xếp thẻ SHALL đúng khi các thẻ trong ô, theo thứ tự, ghép thành đúng đáp án của ý đó. Với xếp chữ, ký tự không phải chữ trong đáp án (như dấu gạch của `T-shirt`) là ô cố định. Với xếp câu, các cụm được nối bằng một khoảng trắng và không có khoảng trắng trước dấu chấm hay dấu hỏi. Khi chưa đặt hết thẻ, ý MUST là trống. Khi đặt hết nhưng ghép thành chuỗi khác, ý MUST là sai. Hai thẻ cùng chữ cho cùng kết quả.

#### Scenario: Xếp đủ nhưng sai thứ tự
- **WHEN** các ô là g, a, o, t
- **THEN** ý Spell the Word là sai

#### Scenario: Xếp dở
- **WHEN** các ô chỉ có g, o
- **THEN** ý Spell the Word là trống

#### Scenario: Dấu gạch cố định (T09)
- **WHEN** các ô của M1.R2.02 là T, s, h, i, r, t theo đúng thứ tự
- **THEN** ý được ghép thành `T-shirt` và là đúng

#### Scenario: Hai chữ t đổi chỗ (T09)
- **WHEN** ý `tent` được xếp bằng thẻ t thứ hai trước thẻ t thứ nhất
- **THEN** ý vẫn đúng

#### Scenario: Câu hỏi có dấu hỏi tách riêng (T11)
- **WHEN** các thẻ của M1.R5.05 được xếp What, is, she, wearing, ?
- **THEN** ý được ghép thành "What is she wearing?" và là đúng

### Requirement: Điểm theo môn và tổng
Kết quả SHALL có điểm của từng phần (`section`) của bộ nội dung và tổng, cùng số ý sai và số ý trống. Discovery Garden có phần English trên 11 và Science trên 4, tổng trên 15. Ví dụ và phần không chấm (Speaking) MUST NOT nằm trong mẫu số.

#### Scenario: Toàn đúng (P13)
- **WHEN** mọi ý đều theo đáp án
- **THEN** kết quả là 15/15, English 11/11, Science 4/4, 0 sai, 0 trống

#### Scenario: Kịch bản review (P13)
- **WHEN** chỉ làm đúng câu 1 Listen and Match, câu 1 Listen and Colour, xếp goat và gắn đúng 4 nhãn
- **THEN** kết quả là 7/15, English 3/11, Science 4/4, 0 sai, 8 trống

#### Scenario: Mock Test 1 theo phần (§5.2)
- **WHEN** Mock Test 1 có đúng 8 ý nghe và 31 ý đọc–viết, còn lại sai
- **THEN** kết quả là 39/48, Listening 8/10, Reading & Writing 31/38

#### Scenario: Mock Test 2 theo phần (§5.2)
- **WHEN** Mock Test 2 có đúng 9 ý nghe và 32 ý đọc–viết, còn lại sai
- **THEN** kết quả là 41/43, Listening 9/10, Reading & Writing 32/33

#### Scenario: Science theo phần (§5.2)
- **WHEN** Science có đúng 8 ý Living things, 9 ý Sound, 7 ý Materials
- **THEN** kết quả là 24/30, Living things 8/9, Sound 9/11, Materials 7/10

#### Scenario: Nộp trống cả ba đề (§5.2)
- **WHEN** chấm ba lượt không có câu trả lời nào
- **THEN** số ý trống lần lượt là 48, 43, 30 và điểm đều là 0

## ADDED Requirements

### Requirement: Chấm chọn một phương án
Mỗi ý chọn phương án (chọn từ, ✓/✗, YES/NO, nối hỏi–đáp, L/N, A/P, Yes/No, Loud/Quiet, tính chất) SHALL đúng khi phương án đã chọn trùng đáp án, sai khi khác, trống khi chưa chọn. Đổi lựa chọn trước khi nộp MUST NOT ảnh hưởng điểm.

#### Scenario: Hai câu M2.R3 đã chốt (T19)
- **WHEN** chấm một lượt có ✗ ở M2.R3.03 và ✓ ở M2.R3.05, rồi chấm lượt có ✓ ở M2.R3.03 và ✗ ở M2.R3.05
- **THEN** lượt đầu cả hai ý đúng, lượt sau cả hai ý sai, không ý nào ở trạng thái chờ

#### Scenario: Nối hỏi–đáp chấm từng cặp
- **WHEN** M1.R6 chọn đúng câu 1, 2, 3 và đổi chỗ đáp án câu 4 và 5
- **THEN** task là 3/5, câu 4 và câu 5 sai

### Requirement: Chấm điền chữ thiếu
Mỗi ý điền chữ thiếu SHALL ghép các chữ đã gõ vào chỗ trống của mẫu theo thứ tự, rồi so với đáp án không phân biệt hoa thường. Khi số chữ ít hơn số chỗ trống, ý MUST là trống. Khi đủ chữ nhưng ghép sai, ý MUST là sai. Hàm chấm MUST NOT sửa chính tả.

#### Scenario: Điền dở boots (T10)
- **WHEN** ý `b__ts` chỉ có một chữ o
- **THEN** ý là trống

#### Scenario: Điền đủ boots
- **WHEN** ý `b__ts` có hai chữ o
- **THEN** ý được ghép thành `boots` và là đúng

#### Scenario: Điền đủ nhưng sai
- **WHEN** ý `b__ts` có chữ o, a
- **THEN** ý là sai

### Requirement: Chấm gõ từ
Mỗi ý gõ từ (vật liệu, bent/twisted) SHALL bỏ khoảng trắng hai đầu rồi so với đáp án không phân biệt hoa thường. Chuỗi rỗng sau khi bỏ khoảng trắng MUST là trống. Giá trị gõ gốc MUST được giữ nguyên trong câu trả lời.

#### Scenario: Hoa thường và khoảng trắng
- **WHEN** ý ghế của task vật liệu có giá trị " Wood "
- **THEN** ý là đúng và câu trả lời vẫn lưu " Wood "

#### Scenario: Sai chính tả không được sửa
- **WHEN** ý ghế có giá trị "wod"
- **THEN** ý là sai
