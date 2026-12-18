# Spec Delta

## MODIFIED Requirements

### Requirement: Màn Garden
Garden SHALL hiển thị lời chào có tên, thanh tiến độ "x/15", nút chính và bốn thẻ chặng, mỗi thẻ có tên, môn và số ý đã làm. Nút chính MUST là "Start" khi chưa có bản nháp, "Continue" khi có bản nháp chưa đủ 15 ý, và "Review my answers" khi bản nháp đủ 15 ý. Khi bản nháp chưa đủ 15 ý, Garden MUST có thêm một nút "Review my answers" phụ. Garden MUST có khối "Practice tests" với ba thẻ Mock Test 1, Mock Test 2, Science Mini Test; mỗi thẻ ghi số câu và thời lượng ("40 min or no timer" hoặc "No timer"), hoặc "x/N answered" cùng "Continue" khi có bài dở.

#### Scenario: Garden lần đầu
- **WHEN** hồ sơ mới vào Garden
- **THEN** tiến độ là 0/15, nút chính là "Start", bốn thẻ chặng đều ghi 0 ý đã làm, và ba thẻ đề ghi 48, 43, 30 câu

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
- **THEN** nút chính là "Review my answers" và mở màn Check your work

#### Scenario: Mở đề lần đầu
- **WHEN** Mây bắt đầu Mock Test 1 từ thẻ đề khi chưa có bài dở
- **THEN** một bản nháp mới của `mock-test-1` được lưu và task 1 câu 1 mở ra

#### Scenario: Dở cả ba đề (T20)
- **WHEN** Mây đã làm 3 ý Mock Test 1, 2 ý Mock Test 2 và 4 ý Science rồi về Garden
- **THEN** ba thẻ ghi "3/48 answered", "2/43 answered", "4/30 answered", mỗi thẻ có "Continue" mở đúng chỗ đã dừng của đề đó

### Requirement: Khung màn chặng
Mỗi màn chặng SHALL có dòng đầu (Discovery Garden: "Game n of 4 · môn"; đề thi thử: "tên đề · phần · Task n" theo số task in trên đề), tiến độ của cả bài, tên chặng, một câu hướng dẫn, dòng ví dụ khi đề có, bộ chuyển câu khi chặng có nhiều câu, nút "Back", "All tasks", "Next" và "Home". Câu đã có câu trả lời MUST được đánh dấu bằng ký hiệu và chữ, không chỉ bằng màu. "Next" ở câu cuối của chặng là "Next task"; ở câu cuối của bài, nút MUST là "Check my work" và mở màn soát bài, không tự nộp. Màn MUST NOT hiện đúng sai, gợi ý hay bản dịch.

#### Scenario: Về Garden giữ bài
- **WHEN** Mây đang ở câu 3 Listen and Match và bấm "Home"
- **THEN** bản nháp được lưu và Garden hiển thị đúng tiến độ hiện tại

#### Scenario: Dòng đầu theo đề in
- **WHEN** bé mở task ✓/✗ của Mock Test 2
- **THEN** dòng đầu là "Mock Test 2 · Reading & Writing · Task 3" và tiến độ là "x/43"

#### Scenario: Back ở câu đầu của task
- **WHEN** bé ở câu 1 task 3 của Mock Test 1 và bấm "Back"
- **THEN** câu cuối của task 2 mở ra

#### Scenario: Câu cuối của bài
- **WHEN** bé ở câu 5 task cuối của Science Mini Test và bấm "Check my work"
- **THEN** màn soát bài mở ra và chưa có bản ghi kết quả nào
