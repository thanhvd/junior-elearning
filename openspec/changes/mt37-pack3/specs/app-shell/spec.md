# Spec Delta

## MODIFIED Requirements

### Requirement: Màn Practice tests
Màn chọn đề SHALL có lời chào "Pick a test, {tên}!", nút "My results" và ba thẻ Mock Test 1, Mock Test 2, Science Mini Test, mỗi thẻ có tranh bìa, môn, tên đề và số câu cùng thời lượng ("40 min or no timer" hoặc "No timer") với "Get ready", hoặc "x/N answered" cùng "Continue" khi có bài dở. Dưới đó SHALL có khu "New mock tests" với thẻ các bộ đề mới. Chạm thẻ đề gốc không có bài dở MUST mở hộp "Get ready"; có bài dở MUST mở đúng chỗ đã dừng.

#### Scenario: Lần đầu
- **WHEN** hồ sơ mới mở Practice Tests
- **THEN** ba thẻ ghi 48, 43, 30 câu và mỗi thẻ có "Get ready"

#### Scenario: Dở cả ba đề (T20)
- **WHEN** Mây đã làm 3 ý Mock Test 1, 2 ý Mock Test 2 và 4 ý Science rồi về màn chọn đề
- **THEN** ba thẻ ghi "3/48 answered", "2/43 answered", "4/30 answered", mỗi thẻ có "Continue" mở đúng chỗ đã dừng của đề đó

#### Scenario: Mở đề lần đầu
- **WHEN** Mây chạm Mock Test 1 khi chưa có bài dở rồi bấm "Start test" ở hộp Get ready
- **THEN** một bản nháp mới của `mock-test-1` được lưu và task 1 câu 1 mở ra

#### Scenario: Khu đề mới
- **WHEN** hồ sơ mới mở Practice Tests
- **THEN** dưới ba thẻ gốc có tiêu đề "New mock tests" và các thẻ bộ đề mới
