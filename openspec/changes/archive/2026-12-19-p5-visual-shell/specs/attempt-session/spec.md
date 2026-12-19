# Spec Delta

## MODIFIED Requirements

### Requirement: Màn Garden
Màn Garden (Discovery Garden) SHALL mở từ banner "Discovery Garden" của Practice Garden và hiển thị lời chào "Hi, {tên}!", nút "My results", thanh tiến độ "x/15", nút chính và bốn thẻ chặng, mỗi thẻ có icon, tên, môn và số ý đã làm. Nút chính MUST là "Start" khi chưa có bản nháp, "Continue" khi có bản nháp chưa đủ 15 ý, và "Review my answers" khi bản nháp đủ 15 ý. Khi bản nháp chưa đủ 15 ý, Garden MUST có thêm một nút "Review my answers" phụ. Sau khi chọn hồ sơ, Home (đặc tả ở `app-shell`) mở ra; ở các spec khác, "vào Garden" hay "về Garden" chỉ Home, còn tiến độ "x/15", nút "Start"/"Continue"/"Review my answers" và thẻ chặng chỉ màn Garden này. Khối Today ở Home (`app-shell`, `today-plan`); thẻ đề ở màn chọn đề (`app-shell`); Garden Quest ở bản đồ (`garden-quest`); lượt luyện dở ở Practice Garden (`practice-round`).

#### Scenario: Garden lần đầu
- **WHEN** hồ sơ mới mở Learn rồi "Discovery Garden"
- **THEN** tiến độ là 0/15, nút chính là "Start" và bốn thẻ chặng đều ghi 0 ý đã làm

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

#### Scenario: Icon thẻ chặng không lộ đáp án
- **WHEN** màn Garden hiện bốn thẻ chặng
- **THEN** icon của mỗi thẻ ẩn khỏi trình đọc màn hình và tên truy cập của thẻ gồm tên chặng, môn và số ý đã làm

#### Scenario: Mở đề lần đầu
- **WHEN** Mây chạm Mock Test 1 ở màn chọn đề khi chưa có bài dở rồi bấm "Start test" ở hộp Get ready
- **THEN** một bản nháp mới của `mock-test-1` được lưu và task 1 câu 1 mở ra

#### Scenario: Dở cả ba đề (T20)
- **WHEN** Mây đã làm 3 ý Mock Test 1, 2 ý Mock Test 2 và 4 ý Science rồi về màn chọn đề
- **THEN** ba thẻ ghi "3/48 answered", "2/43 answered", "4/30 answered", mỗi thẻ có "Continue" mở đúng chỗ đã dừng của đề đó

#### Scenario: Lối vào Practice Garden
- **WHEN** hồ sơ mới vào Home và bấm "Learn"
- **THEN** màn Practice Garden mở ở tab Speaking và không có banner "Continue"

#### Scenario: Tiếp tục lượt luyện gần nhất
- **WHEN** Mây có lượt dở của E8 (sửa lúc 9:00) và PW01 lượt 2 (sửa lúc 9:05) rồi bấm "Continue" ở banner của Practice Garden
- **THEN** PW01 lượt 2 mở tại thẻ đã dừng

#### Scenario: Khối Garden Quest
- **WHEN** hồ sơ mới bấm ô "Garden Quest" ở Home
- **THEN** bản đồ có nút "Start quest"; sau khi tạo hành trình và chốt Science, bản đồ ghi "1 / 7 stages" và thẻ chặng tiếp theo có "Continue"

#### Scenario: Khối Today đứng đầu
- **WHEN** Mây vào Home
- **THEN** thẻ Today là phần đầu tiên của màn, phía trên ba ô hoạt động, và Discovery Garden, Garden Quest, Practice Garden, Practice tests vẫn mở được qua ba ô với đủ nút như trước
