# Spec Delta

## MODIFIED Requirements

### Requirement: Màn My results
Garden SHALL có nút "My results". Màn này MUST liệt kê các lượt đã nộp của mọi bài, mới nhất trước, mỗi dòng có tên bài, "Round N" đếm riêng trong từng bài, ngày giờ, chế độ với đề thi thử, "Time’s up" khi hết giờ, và điểm "x/tổng". Dòng của lượt luyện tập MUST ghi tên bài, khoảng thẻ ("Cards 1–6"), "Round N" đếm riêng theo lượt đó, ngày giờ và số thẻ theo trạng thái thay cho điểm. Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về Garden.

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
