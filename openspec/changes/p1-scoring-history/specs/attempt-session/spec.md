# Spec Delta

## MODIFIED Requirements

### Requirement: Màn Garden
Garden SHALL hiển thị lời chào có tên, thanh tiến độ "x/15", nút chính và bốn thẻ chặng, mỗi thẻ có tên, môn và số ý đã làm. Nút chính MUST là "Start" khi chưa có bản nháp, "Continue" khi có bản nháp chưa đủ 15 ý, và "Review my answers" khi bản nháp đủ 15 ý. Khi bản nháp chưa đủ 15 ý, Garden MUST có thêm một nút "Review my answers" phụ.

#### Scenario: Garden lần đầu
- **WHEN** hồ sơ mới vào Garden
- **THEN** tiến độ là 0/15, nút chính là "Start" và bốn thẻ đều ghi 0 ý đã làm

#### Scenario: Continue mở đúng chỗ
- **WHEN** Mây đã dừng ở chặng Spell the Word và bấm "Continue"
- **THEN** chặng Spell the Word mở tại vị trí đã lưu

#### Scenario: Thẻ chặng mở câu trống đầu tiên
- **WHEN** Mây đã làm câu 1 và 2 của Listen and Match rồi chạm thẻ chặng này
- **THEN** câu 3 của Listen and Match mở ra

#### Scenario: Câu trống nằm trước câu đã làm
- **WHEN** Mây chỉ làm câu 2 của Listen and Match rồi chạm thẻ chặng này
- **THEN** câu 1 của Listen and Match mở ra

#### Scenario: Đủ 15 ý
- **WHEN** bản nháp của Mây có đủ 15 ý
- **THEN** nút chính là "Review my answers" và mở màn Check your answers

### Requirement: Tính tiến độ
Tiến độ SHALL là số ý không trống theo đúng quy tắc trống của phần chấm điểm, độc lập với đúng sai. Câu trả lời không thuộc ý nào, như nối tên Dan hay tô xe trên cây, MUST NOT làm tăng tiến độ. Bộ chuyển câu MUST đánh dấu đã làm cho từng câu theo đúng ý của câu đó.

#### Scenario: Xếp dở chưa tính (P04)
- **WHEN** bé đặt g, o vào Spell the Word, tải lại và chọn lại hồ sơ
- **THEN** hai thẻ g, o còn nguyên và tiến độ của chặng là 0/1

#### Scenario: Tiến độ theo kịch bản review
- **WHEN** bé làm câu 1 Listen and Match, câu 1 Listen and Colour, xếp đủ 4 chữ và gắn đủ 4 nhãn
- **THEN** Garden hiển thị 7/15

#### Scenario: Câu trả lời ngoài đáp án không tính
- **WHEN** bé chỉ nối Dan với một người và chỉ tô xe trên cây
- **THEN** Listen and Match và Listen and Colour đều là 0/5

#### Scenario: Đánh dấu đúng câu đã làm
- **WHEN** bé chỉ nối Lucy, tên của câu 2 Listen and Match
- **THEN** bộ chuyển câu chỉ đánh dấu câu 2 là đã làm
