# Spec Delta

## MODIFIED Requirements

### Requirement: Màn Garden
Garden SHALL bắt đầu bằng khối "Today" (đặc tả ở `today-plan`), sau đó hiển thị lời chào có tên, thanh tiến độ "x/15", nút chính và bốn thẻ chặng, mỗi thẻ có tên, môn và số ý đã làm. Nút chính MUST là "Start" khi chưa có bản nháp, "Continue" khi có bản nháp chưa đủ 15 ý, và "Review my answers" khi bản nháp đủ 15 ý. Khi bản nháp chưa đủ 15 ý, Garden MUST có thêm một nút "Review my answers" phụ. Garden MUST có khối "Practice tests" với ba thẻ Mock Test 1, Mock Test 2, Science Mini Test; mỗi thẻ ghi số câu và thời lượng ("40 min or no timer" hoặc "No timer"), hoặc "x/N answered" cùng "Continue" khi có bài dở. Garden MUST có khối "Garden Quest" với nút "Start quest" khi hồ sơ chưa có hành trình đang làm (hoặc "New quest" khi hành trình gần nhất đã chốt đủ 7 chặng), "Continue quest" cùng "{n} of 7 stages finished" khi có hành trình đang làm; nút mở bản đồ Garden Quest. Garden MUST có khối "Practice Garden" với nút "Quick practice" mở màn Practice Garden, và khi hồ sơ có lượt luyện dở, thêm nút "Continue" mở lượt luyện dở có `updatedAt` mới nhất tại thẻ đã dừng.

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

#### Scenario: Lối vào Practice Garden
- **WHEN** hồ sơ mới vào Garden và bấm "Quick practice"
- **THEN** màn Practice Garden mở ở tab Speaking và khối Practice Garden không có nút "Continue"

#### Scenario: Tiếp tục lượt luyện gần nhất
- **WHEN** Mây có lượt dở của E8 (sửa lúc 9:00) và PW01 lượt 2 (sửa lúc 9:05) rồi bấm "Continue" ở khối Practice Garden
- **THEN** PW01 lượt 2 mở tại thẻ đã dừng

#### Scenario: Khối Garden Quest
- **WHEN** hồ sơ mới vào Garden
- **THEN** khối "Garden Quest" có nút "Start quest"; sau khi tạo hành trình và chốt Science, khối ghi "1 of 7 stages finished" và nút "Continue quest"

#### Scenario: Khối Today đứng đầu
- **WHEN** Mây vào Garden
- **THEN** khối "Today" là phần đầu tiên của màn, phía trên khối Discovery Garden, và các khối Discovery Garden, Garden Quest, Practice Garden, Practice tests vẫn có đủ nút như trước
