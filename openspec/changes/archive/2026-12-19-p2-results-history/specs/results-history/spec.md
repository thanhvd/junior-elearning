# Spec Delta

## MODIFIED Requirements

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

### Requirement: Màn My results
Garden SHALL có nút "My results". Màn này MUST liệt kê các lượt đã nộp của mọi bài, mới nhất trước, mỗi dòng có tên bài, "Round N" đếm riêng trong từng bài, ngày giờ, chế độ với đề thi thử, "Time’s up" khi hết giờ, và điểm "x/tổng". Chạm một dòng mở màn kết quả của lượt đó. Khi chưa có lượt nào, màn MUST hiện "No scores yet. Finish a round to see your score here." và đường về Garden.

#### Scenario: Hai lượt
- **WHEN** Mây đã nộp hai lượt Discovery Garden và mở "My results"
- **THEN** dòng đầu là "Round 2" với lượt mới nhất, dòng sau là "Round 1"

#### Scenario: Chưa có lượt
- **WHEN** hồ sơ mới mở "My results"
- **THEN** màn hiện "No scores yet. Finish a round to see your score here." và có nút về Garden

#### Scenario: Nhiều bài
- **WHEN** Mây nộp Discovery Garden, rồi Mock Test 1 "40 min" hết giờ, rồi Mock Test 1 "No timer"
- **THEN** dòng đầu là "Mock Test 1 · Round 2" với "No timer", dòng hai là "Mock Test 1 · Round 1" với "40 min" và "Time’s up", dòng ba là "Discovery Garden · Round 1"

## ADDED Requirements

### Requirement: Điểm quy đổi tham khảo cho English
Với đề English, mỗi phần SHALL hiện thêm điểm quy đổi 10 × số đúng / số ý của phần, làm tròn một chữ số thập phân, và màn MUST có câu "Practice scores only." Ứng dụng MUST NOT gộp các phần thành một điểm chung trên 10. Science MUST giữ điểm gốc trên 30, không quy đổi.

#### Scenario: Mock Test 1 (§5.2)
- **WHEN** bé nộp Mock Test 1 với 8 ý nghe và 31 ý đọc–viết đúng
- **THEN** màn hiện 39/48, "Listening 8/10 · 8.0/10", "Reading & Writing 31/38 · 8.2/10" và "Practice scores only."

#### Scenario: Mock Test 2 (§5.2)
- **WHEN** bé nộp Mock Test 2 với 9 ý nghe và 32 ý đọc–viết đúng
- **THEN** màn hiện 41/43, "Listening 9/10 · 9.0/10", "Reading & Writing 32/33 · 9.7/10"

### Requirement: Phần không chấm
Phần có trên đề nhưng không có câu hỏi trong ứng dụng SHALL hiện "{phần} · Not assessed". Phần đó MUST NOT hiện điểm 0 và MUST NOT nằm trong tổng.

#### Scenario: Speaking của Mock Test 2 (T19)
- **WHEN** bé nộp Mock Test 2
- **THEN** màn hiện "Speaking · Not assessed" và tổng vẫn trên 43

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
