# Spec Delta

## MODIFIED Requirements

### Requirement: Màn My results
Màn Garden (Discovery Garden), màn chọn đề và bản đồ Garden Quest SHALL có nút "My results"; mục "Results" của Parent Hub MUST hiện cùng danh sách này trong bảng của Hub. Màn này MUST liệt kê các lượt đã nộp của mọi bài, mới nhất trước, mỗi dòng có tên bài, "Round N" đếm riêng trong từng bài, ngày giờ, chế độ với đề thi thử, "Time’s up" khi hết giờ, và điểm "x/tổng". Dòng của lượt luyện tập MUST ghi tên bài, khoảng thẻ ("Cards 1–6"), "Round N" đếm riêng theo lượt đó, ngày giờ và số thẻ theo trạng thái thay cho điểm. Màn MUST có bộ lọc "All", "Tests", "Speaking", "English", "Science" (mặc định "All"); "Tests" gồm Discovery Garden và ba đề, ba bộ lọc còn lại gồm lượt luyện của khu vực đó. Màn MUST có thêm bộ lọc "Quest" gồm bản ghi chặng Garden Quest; dòng của chặng quest MUST ghi "Garden Quest N · {chặng}" (N là số thứ tự hành trình), ngày giờ, và điểm "x/tổng" với chặng 1–5 hoặc số thẻ đã đánh giá với chặng 6–7. Màn MUST có thêm bộ lọc ngày "All time" (mặc định), "Last 7 days", "Today" theo giờ của thiết bị và thời điểm nộp, kết hợp với bộ lọc loại bài. Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về màn đã mở nó.

#### Scenario: Hai lượt
- **WHEN** Mây đã nộp hai lượt Discovery Garden và mở "My results"
- **THEN** dòng đầu là "Round 2" với lượt mới nhất, dòng sau là "Round 1"

#### Scenario: Chưa có lượt
- **WHEN** hồ sơ mới mở "My results"
- **THEN** màn hiện "No scores yet. Finish a round to see your score here." và có nút về màn đã mở nó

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

#### Scenario: Lọc theo ngày
- **WHEN** Mây nộp E8 hôm nay và Mock Test 1 cách đây 10 ngày, rồi chọn "Last 7 days"
- **THEN** chỉ dòng E8 hiện ra; chọn thêm "Tests" thì màn hiện "Nothing here yet."

#### Scenario: Mở từ Parent Hub
- **WHEN** bố mẹ mở mục "Results" trong Parent Hub của Mây
- **THEN** danh sách giống "My results" của Mây hiện trong bảng của Parent Hub, không có nút về riêng, và thanh mục của Hub vẫn hiện
