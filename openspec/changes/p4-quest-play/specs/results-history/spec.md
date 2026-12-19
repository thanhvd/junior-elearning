# Spec Delta

## MODIFIED Requirements

### Requirement: Lối đi tiếp từ kết quả
Màn kết quả SHALL có nút về Garden. Nút chính MUST là "Continue" khi hồ sơ đang có bản nháp dở của cùng đề với lượt đang xem, mở bản nháp đó, và là "Try again" khi không có. "Try again" MUST tạo lượt mới của cùng đề với lượt đang xem. Với kết quả của một chặng Garden Quest, nút chính MUST là "Back to map" mở bản đồ hành trình, và màn MUST NOT có "Try again", "Play again" hay "Continue" của chặng đó.

#### Scenario: Xem lượt cũ khi đang làm dở
- **WHEN** Mây có bản nháp dở, mở một lượt cũ từ "My results"
- **THEN** nút chính là "Continue" và bấm vào mở bản nháp dở ở vị trí đã lưu

#### Scenario: Bài dở của đề khác không tính
- **WHEN** Mây có bài dở Mock Test 2 và xem một lượt Science đã nộp
- **THEN** nút chính là "Try again" và bấm vào mở lượt Science mới ở task 1, bài dở Mock Test 2 không đổi

#### Scenario: Kết quả chặng quest
- **WHEN** Mây mở kết quả chặng Science đã chốt của hành trình 1
- **THEN** nút chính là "Back to map", không có "Try again", và bấm vào mở bản đồ hành trình 1

### Requirement: Màn My results
Garden SHALL có nút "My results". Màn này MUST liệt kê các lượt đã nộp của mọi bài, mới nhất trước, mỗi dòng có tên bài, "Round N" đếm riêng trong từng bài, ngày giờ, chế độ với đề thi thử, "Time’s up" khi hết giờ, và điểm "x/tổng". Dòng của lượt luyện tập MUST ghi tên bài, khoảng thẻ ("Cards 1–6"), "Round N" đếm riêng theo lượt đó, ngày giờ và số thẻ theo trạng thái thay cho điểm. Màn MUST có bộ lọc "All", "Tests", "Speaking", "English", "Science" (mặc định "All"); "Tests" gồm Discovery Garden và ba đề, ba bộ lọc còn lại gồm lượt luyện của khu vực đó. Màn MUST có thêm bộ lọc "Quest" gồm bản ghi chặng Garden Quest; dòng của chặng quest MUST ghi "Garden Quest N · {chặng}" (N là số thứ tự hành trình), ngày giờ, và điểm "x/tổng" với chặng 1–5 hoặc số thẻ đã đánh giá với chặng 6–7. Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về Garden.

#### Scenario: Hai lượt
- **WHEN** Mây đã nộp hai lượt Discovery Garden và mở "My results"
- **THEN** dòng đầu là "Round 2" với lượt mới nhất, dòng sau là "Round 1"

#### Scenario: Chưa có lượt
- **WHEN** hồ sơ mới mở "My results"
- **THEN** màn hiện "No scores yet. Finish a round to see your score here." và có nút về Garden

#### Scenario: Nhiều bài
- **WHEN** Mây nộp Discovery Garden, rồi Mock Test 1 "40 min" hết giờ, rồi Mock Test 1 "No timer"
- **THEN** dòng đầu là "Mock Test 1 · Round 2" với "No timer", dòng hai là "Mock Test 1 · Round 1" với "40 min" và "Time’s up", dòng ba là "Discovery Garden · Round 1"

#### Scenario: Lượt luyện tập trong My results
- **WHEN** Mây chốt lượt 1 của E8 với 4 First try và 1 Corrected, rồi mở "My results"
- **THEN** dòng đầu là "Is or are? · Cards 1–5 · Round 1" kèm "4 first try · 1 corrected", không có điểm "x/tổng"

#### Scenario: Lọc theo khu vực
- **WHEN** Mây có một lượt Mock Test 2, một lượt E8 và một lượt PW01, rồi chọn bộ lọc "Speaking"
- **THEN** chỉ dòng PW01 hiện ra; chọn "Tests" thì chỉ dòng Mock Test 2 hiện ra


#### Scenario: Dòng chặng quest
- **WHEN** Mây chốt Science (25 đúng) và Speaking (4 thẻ đánh giá) của hành trình 2 rồi chọn bộ lọc "Quest"
- **THEN** chỉ hai dòng "Garden Quest 2 · Speaking" kèm "4/9 rated" và "Garden Quest 2 · Science" kèm "25/30" hiện ra

## ADDED Requirements

### Requirement: Kết quả chặng Garden Quest
Kết quả chặng 1–5 SHALL dùng màn kết quả của đề với dòng đầu "Garden Quest N · {chặng} · {ngày giờ}", điểm chặng "x/tổng", "N to practise · M skipped" và chi tiết từng câu theo bản chụp lúc nộp. Kết quả chặng 6–7 SHALL dùng màn kết quả lượt thẻ với số thẻ theo trạng thái và "On my own {a}/{b} rated". Màn MUST NOT hiện điểm hành trình /90.

#### Scenario: Kết quả Listening
- **WHEN** Mây chốt Listening của hành trình 1 với 9 ý đúng và 1 sai
- **THEN** dòng đầu là "Garden Quest 1 · Listening · {ngày giờ}", điểm 9/10, câu sai có "Answer · …"

#### Scenario: Kết quả Speaking
- **WHEN** Speaking có 4 On my own, 2 With help, 1 Needs practice, 1 Not assessed, 1 Skipped
- **THEN** màn ghi "On my own 4/7 rated" và số từng trạng thái 4, 2, 1, 1, 1, không có điểm /10
