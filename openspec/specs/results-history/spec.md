# results-history Specification

## Purpose

Cho bé và bố mẹ xem điểm, câu cần luyện và câu bỏ trống của từng lượt đã nộp, theo đúng dữ liệu lúc nộp, và chỉ của hồ sơ đang chọn.

## Requirements

### Requirement: Màn kết quả
Màn kết quả SHALL hiện dòng đầu "Round N · {ngày giờ}" (đề thi thử: "{tên đề} · Round N · {ngày giờ}"), tiêu đề "Time’s up!" khi lượt nộp do hết giờ, "Great job! You got them all right!" khi đúng hết, hoặc "Let’s check your answers!", điểm "x/tổng", điểm từng phần và dòng "N to practise · M skipped". Discovery Garden giữ dòng "English x/11 · Science y/4". Đề thi thử MUST hiện chế độ ("40 min" hoặc "No timer") và số phút làm thực tế.

#### Scenario: Kết quả kịch bản review
- **WHEN** bé nộp lượt chỉ làm đúng câu 1 Listen and Match, câu 1 Listen and Colour, xếp goat và gắn đúng 4 nhãn
- **THEN** màn hiện 7/15, "English 3/11 · Science 4/4" và "0 to practise · 8 skipped"

#### Scenario: Science theo phần (§5.2)
- **WHEN** bé nộp Science với 8, 9 và 7 ý đúng theo từng phần, còn lại bỏ trống
- **THEN** màn hiện 24/30, "Living things 8/9", "Sound 9/11", "Materials 7/10" và "0 to practise · 6 skipped"

#### Scenario: Hết giờ
- **WHEN** lượt Mock Test 1 "40 min" được nộp do hết giờ
- **THEN** tiêu đề là "Time’s up!" và màn ghi "40 min"

### Requirement: Chi tiết từng chặng
Mỗi chặng SHALL mở ra được thành danh sách từng câu, có câu trả lời của bé hoặc "Skipped". Với đề thi thử, chặng MUST đánh số như "All tasks" kèm điểm chặng, và mỗi câu MUST có câu hỏi (nếu có) và tranh nhỏ của câu (nếu có). Câu đúng MUST có "Well done!". Câu sai hoặc trống MUST có "Answer · …" với đáp án. Trạng thái MUST được thể hiện bằng ký hiệu và chữ, không chỉ bằng màu. Màn MUST NOT sửa câu trả lời của bé.

#### Scenario: Chỉ ra ô cần sửa (P11)
- **WHEN** bé mở Label the Plant ở kết quả của lượt đảo stem và leaf
- **THEN** dòng "Box 2 · stem" có "Answer · leaf", dòng "Box 3 · leaf" có "Answer · stem", còn ô 1 và ô 4 có "Well done!"

#### Scenario: Câu bỏ trống
- **WHEN** bé chưa làm câu 2 Listen and Match và mở chặng này ở kết quả
- **THEN** dòng "Question 2 · Skipped" có "Answer · Lucy · Teacher"

#### Scenario: Câu ✓/✗ có tranh (T19)
- **WHEN** bé nộp Mock Test 2 với ✗ ở M2.R3.03 và mở chặng ✓/✗ (số 5 trong danh sách) ở kết quả
- **THEN** dòng câu 3 có câu "I’m making glasses for my puppet.", tranh của câu, câu trả lời ✗ và "Well done!", và không dòng nào ghi chờ kiểm tra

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
Màn Garden (Discovery Garden), màn chọn đề và bản đồ Garden Quest SHALL có nút "My results"; mục "Results" của Parent Hub MUST hiện cùng danh sách này trong bảng của Hub. Màn này MUST liệt kê các lượt đã nộp của mọi bài, mới nhất trước, mỗi dòng có tên bài, "Round N" đếm riêng trong từng bài, ngày giờ, chế độ với đề thi thử, "Time’s up" khi hết giờ, và điểm "x/tổng".

#### Scenario: Hai lượt
- **WHEN** Mây đã nộp hai lượt Discovery Garden và mở "My results"
- **THEN** dòng đầu là "Round 2" với lượt mới nhất, dòng sau là "Round 1"

#### Scenario: Nhiều bài
- **WHEN** Mây nộp Discovery Garden, rồi Mock Test 1 "40 min" hết giờ, rồi Mock Test 1 "No timer"
- **THEN** dòng đầu là "Mock Test 1 · Round 2" với "No timer", dòng hai là "Mock Test 1 · Round 1" với "40 min" và "Time’s up", dòng ba là "Discovery Garden · Round 1"

#### Scenario: Mở từ Parent Hub
- **WHEN** bố mẹ mở mục "Results" trong Parent Hub của Mây
- **THEN** danh sách giống "My results" của Mây hiện trong bảng của Parent Hub, không có nút về riêng, và thanh mục của Hub vẫn hiện

### Requirement: Mở một dòng và My results trống
Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về màn đã mở nó.

#### Scenario: Chưa có lượt
- **WHEN** hồ sơ mới mở "My results"
- **THEN** màn hiện "No scores yet. Finish a round to see your score here." và có nút về màn đã mở nó

### Requirement: Dòng lượt luyện tập trong My results
Dòng của lượt luyện tập MUST ghi tên bài, khoảng thẻ ("Cards 1–6"), "Round N" đếm riêng theo lượt đó, ngày giờ và số thẻ theo trạng thái thay cho điểm.

#### Scenario: Lượt luyện tập trong My results
- **WHEN** Mây chốt lượt 1 của E8 với 4 First try và 1 Corrected, rồi mở "My results"
- **THEN** dòng đầu là "Is or are? · Cards 1–5 · Round 1" kèm "4 first try · 1 corrected", không có điểm "x/tổng"

### Requirement: Bộ lọc của My results
Màn MUST có bộ lọc "All", "Tests", "Speaking", "English", "Science" (mặc định "All"); "Tests" gồm Discovery Garden và ba đề, ba bộ lọc còn lại gồm lượt luyện của khu vực đó.

#### Scenario: Lọc theo khu vực
- **WHEN** Mây có một lượt Mock Test 2, một lượt E8 và một lượt PW01, rồi chọn bộ lọc "Speaking"
- **THEN** chỉ dòng PW01 hiện ra; chọn "Tests" thì chỉ dòng Mock Test 2 hiện ra

#### Scenario: Lọc theo ngày
- **WHEN** Mây nộp E8 hôm nay và Mock Test 1 cách đây 10 ngày, rồi chọn "Last 7 days"
- **THEN** chỉ dòng E8 hiện ra; chọn thêm "Tests" thì màn hiện "Nothing here yet."

### Requirement: Dòng và bộ lọc Garden Quest trong My results
Màn MUST có thêm bộ lọc "Quest" gồm bản ghi chặng Garden Quest; dòng của chặng quest MUST ghi "Garden Quest N · {chặng}" (N là số thứ tự hành trình), ngày giờ, và điểm "x/tổng" với chặng 1–5 hoặc số thẻ đã đánh giá với chặng 6–7. Màn MUST có thêm bộ lọc ngày "All time" (mặc định), "Last 7 days", "Today" theo giờ của thiết bị và thời điểm nộp, kết hợp với bộ lọc loại bài.

#### Scenario: Dòng chặng quest
- **WHEN** Mây chốt Science (25 đúng) và Speaking (4 thẻ đánh giá) của hành trình 2 rồi chọn bộ lọc "Quest"
- **THEN** chỉ hai dòng "Garden Quest 2 · Speaking" kèm "4/9 rated" và "Garden Quest 2 · Science" kèm "25/30" hiện ra

### Requirement: Chỉ lịch sử của hồ sơ đang chọn
"My results" SHALL chỉ đọc bản ghi dưới khóa mang `profileId` của hồ sơ đang chọn và có `profileId` trùng với hồ sơ đó.

#### Scenario: Đổi người chơi (P03)
- **WHEN** Mây có hai lượt đã nộp, đổi sang Nắng và mở "My results"
- **THEN** màn của Nắng không có lượt nào của Mây

### Requirement: Xem lại theo bản chụp lúc nộp
Màn kết quả SHALL hiển thị điểm, trạng thái và chữ của từng câu từ bản ghi đã lưu. Xem lại MUST NOT chấm lại hay đọc đáp án từ nội dung hiện tại, kể cả khi `contentVersion` đã đổi.

#### Scenario: Nội dung đã cập nhật (P17)
- **WHEN** một bản ghi được lưu với `contentVersion` cũ và chữ đáp án khác nội dung hiện tại
- **THEN** màn kết quả hiện đúng điểm và chữ trong bản ghi

### Requirement: Ngày giờ và chữ theo en-GB
Mọi chữ trên màn Check your answers, kết quả và My results SHALL là tiếng Anh en-GB. Ngày giờ MUST theo dạng en-GB như "19 Dec 2026, 14:05". Tên người chơi MUST giữ nguyên dấu.

#### Scenario: Rà chữ giao diện (P21)
- **WHEN** đi từ màn chào đến kết quả và My results với hồ sơ "Minh Nguyệt"
- **THEN** mọi chữ giao diện là tiếng Anh en-GB (ví dụ "practise", "colour"), ngày giờ theo dạng "19 Dec 2026, 14:05" và tên hiện là "Minh Nguyệt"

### Requirement: Điểm quy đổi tham khảo cho English
Với đề English, mỗi phần SHALL hiện thêm điểm quy đổi 10 × số đúng / số ý của phần, làm tròn một chữ số thập phân, và màn MUST có câu "Practice scores only." Ứng dụng MUST NOT gộp các phần thành một điểm chung trên 10. Science MUST giữ điểm gốc trên 30, không quy đổi.

#### Scenario: Mock Test 1 (§5.2)
- **WHEN** bé nộp Mock Test 1 với 8 ý nghe và 31 ý đọc–viết đúng
- **THEN** màn hiện 39/48, "Listening 8/10 · 8.0/10", "Reading & Writing 31/38 · 8.2/10" và "Practice scores only."

#### Scenario: Mock Test 2 (§5.2)
- **WHEN** bé nộp Mock Test 2 với 9 ý nghe và 32 ý đọc–viết đúng
- **THEN** màn hiện 41/43, "Listening 9/10 · 9.0/10", "Reading & Writing 32/33 · 9.7/10"

### Requirement: Phần không chấm
Phần có trên đề nhưng không có câu hỏi trong ứng dụng SHALL hiện "{phần} · Not assessed". Phần đó MUST NOT hiện điểm 0 và MUST NOT nằm trong tổng. Với "Speaking · Not assessed", màn MUST có nút "Practise speaking" mở tab Speaking của Practice Garden; nút này MUST NOT tạo điểm Speaking cho lượt đề.

#### Scenario: Speaking của Mock Test 2 (T19)
- **WHEN** bé nộp Mock Test 2
- **THEN** màn hiện "Speaking · Not assessed" và tổng vẫn trên 43

#### Scenario: Luyện nói từ Mock Test 2 (QA13)
- **WHEN** bé bấm "Practise speaking" ở kết quả Mock Test 2, chốt một lượt P4 rồi mở lại kết quả Mock Test 2
- **THEN** kết quả đề vẫn ghi "Speaking · Not assessed", điểm vẫn trên 43 như cũ, và có dòng "Practice from this test: Questions and answers · Round 1"

### Requirement: Lượt có sự cố âm thanh
Lượt có lỗi bài nghe đã ghi nhận SHALL hiện "There was a sound problem. This is not a standard test result." trên màn kết quả. Điểm và trạng thái từng câu MUST NOT bị đổi vì sự cố.

#### Scenario: Ghi chú sự cố
- **WHEN** mở kết quả của lượt Mock Test 2 có cờ sự cố âm thanh
- **THEN** màn hiện câu ghi chú sự cố và điểm đúng như khi chấm các câu trả lời

### Requirement: Bốn con số cộng đúng tổng
Trên màn kết quả, số đúng, số sai ("to practise") và số trống ("skipped") SHALL cộng lại bằng số ý của bài. Trong bản ghi, mẫu số của mỗi phần MUST bằng số ý của phần đó.

#### Scenario: Làm một phần (T24)
- **WHEN** bé nộp Mock Test 1 với 20 ý đúng, 10 ý sai và 18 ý trống
- **THEN** màn hiện 20/48 và "10 to practise · 18 skipped", Listening có mẫu số 10 và Reading & Writing có mẫu số 38

### Requirement: Luyện tiếp từ kết quả đề
Trên màn kết quả của Discovery Garden và ba đề, mỗi task có ít nhất một ý sai hoặc trống SHALL có nút "Practise this skill" mở bài luyện đầu tiên được nối với task đó. Nút MUST chỉ có trên màn kết quả, không bao giờ trong khi đang làm đề.

#### Scenario: Sai nhãn cây ở Science (QA13)
- **WHEN** bé nộp Science Mini Test với ô rễ sai ở task Label the plant và bấm "Practise this skill" của task đó
- **THEN** bài S1D Plant parts mở; quay lại kết quả đề thì điểm 30 ý và trạng thái từng ý không đổi

#### Scenario: Task đúng hết
- **WHEN** mọi ý của task M1.R5 đều đúng
- **THEN** task đó không có nút "Practise this skill"

### Requirement: Kết quả chặng Garden Quest
Kết quả chặng 1–5 SHALL dùng màn kết quả của đề với dòng đầu "Garden Quest N · {chặng} · {ngày giờ}", điểm chặng "x/tổng", "N to practise · M skipped" và chi tiết từng câu theo bản chụp lúc nộp. Kết quả chặng 6–7 SHALL dùng màn kết quả lượt thẻ với số thẻ theo trạng thái và "On my own {a}/{b} rated". Màn MUST NOT hiện điểm hành trình /90.

#### Scenario: Kết quả Listening
- **WHEN** Mây chốt Listening của hành trình 1 với 9 ý đúng và 1 sai
- **THEN** dòng đầu là "Garden Quest 1 · Listening · {ngày giờ}", điểm 9/10, câu sai có "Answer · …"

#### Scenario: Kết quả Speaking
- **WHEN** Speaking có 4 On my own, 2 With help, 1 Needs practice, 1 Not assessed, 1 Skipped
- **THEN** màn ghi "On my own 4/7 rated" và số từng trạng thái 4, 2, 1, 1, 1, không có điểm /10

### Requirement: Dòng của bộ đề mới trong My results
Mỗi lượt của một phần bộ đề mới SHALL hiện trong My results như một dòng riêng "Mock Test N · English", "Mock Test N · Science" hoặc "Mock Test N · Speaking" với ngày giờ và điểm theo phần (Speaking: số thẻ theo mức, không điểm). Bộ lọc SHALL lọc được theo một bộ đề. Xem lại dùng đúng contentVersion lúc nộp.

#### Scenario: Lọc theo bộ
- **WHEN** Mây có lượt Mock Test 1 và hai phần của Mock Test 3 rồi chọn bộ lọc Mock Test 3
- **THEN** chỉ hai dòng của Mock Test 3 hiện, mỗi dòng một phần

### Requirement: Dòng Word Garden trong My results
Dòng của lượt Word Garden SHALL ghi "Word Garden · {tên bài} · {tên trò hoặc Check}", ngày giờ và số thẻ theo trạng thái thay cho điểm, như dòng lượt luyện tập. Lượt Word Garden MUST hiện ở bộ lọc "All" và "Science", MUST NOT hiện ở "Tests", "Speaking", "English" hay "Quest". Mở dòng MUST hiện kết quả lượt theo bản chụp lúc nộp.

#### Scenario: Lượt Check trong My results
- **WHEN** Mây nộp lượt Check bài Materials với 7 First try và 1 Corrected, rồi mở "My results" và chọn "Science"
- **THEN** có dòng "Word Garden · Materials · Check" kèm "7 first try · 1 corrected", không có điểm "x/tổng"
