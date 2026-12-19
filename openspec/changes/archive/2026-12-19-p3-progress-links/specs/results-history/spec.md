# Spec Delta

## MODIFIED Requirements

### Requirement: Màn My results
Garden SHALL có nút "My results". Màn này MUST liệt kê các lượt đã nộp của mọi bài, mới nhất trước, mỗi dòng có tên bài, "Round N" đếm riêng trong từng bài, ngày giờ, chế độ với đề thi thử, "Time’s up" khi hết giờ, và điểm "x/tổng". Dòng của lượt luyện tập MUST ghi tên bài, khoảng thẻ ("Cards 1–6"), "Round N" đếm riêng theo lượt đó, ngày giờ và số thẻ theo trạng thái thay cho điểm. Màn MUST có bộ lọc "All", "Tests", "Speaking", "English", "Science" (mặc định "All"); "Tests" gồm Discovery Garden và ba đề, ba bộ lọc còn lại gồm lượt luyện của khu vực đó. Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về Garden.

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

### Requirement: Phần không chấm
Phần có trên đề nhưng không có câu hỏi trong ứng dụng SHALL hiện "{phần} · Not assessed". Phần đó MUST NOT hiện điểm 0 và MUST NOT nằm trong tổng. Với "Speaking · Not assessed", màn MUST có nút "Practise speaking" mở tab Speaking của Practice Garden; nút này MUST NOT tạo điểm Speaking cho lượt đề.

#### Scenario: Speaking của Mock Test 2 (T19)
- **WHEN** bé nộp Mock Test 2
- **THEN** màn hiện "Speaking · Not assessed" và tổng vẫn trên 43

#### Scenario: Luyện nói từ Mock Test 2 (QA13)
- **WHEN** bé bấm "Practise speaking" ở kết quả Mock Test 2, chốt một lượt P4 rồi mở lại kết quả Mock Test 2
- **THEN** kết quả đề vẫn ghi "Speaking · Not assessed", điểm vẫn trên 43 như cũ, và có dòng "Practice from this test: Questions and answers · Round 1"

## ADDED Requirements

### Requirement: Luyện tiếp từ kết quả đề
Trên màn kết quả của Discovery Garden và ba đề, mỗi task có ít nhất một ý sai hoặc trống SHALL có nút "Practise this skill" mở bài luyện đầu tiên được nối với task đó. Nút MUST chỉ có trên màn kết quả, không bao giờ trong khi đang làm đề.

#### Scenario: Sai nhãn cây ở Science (QA13)
- **WHEN** bé nộp Science Mini Test với ô rễ sai ở task Label the plant và bấm "Practise this skill" của task đó
- **THEN** bài S1D Plant parts mở; quay lại kết quả đề thì điểm 30 ý và trạng thái từng ý không đổi

#### Scenario: Task đúng hết
- **WHEN** mọi ý của task M1.R5 đều đúng
- **THEN** task đó không có nút "Practise this skill"
