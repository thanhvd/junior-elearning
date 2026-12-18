# practice-test-content Specification

## Purpose
Mô tả nội dung ba đề thi thử gốc (Mock Test 1, Mock Test 2, Science Mini Test) dưới dạng dữ liệu có phiên bản: phần, task, ý, ví dụ, tranh, bài nghe và khóa đáp án, giữ nguyên thứ tự và chữ của đề giấy.

## Requirements

### Requirement: Ma trận ba đề
Ứng dụng SHALL có ba bộ nội dung `mock-test-1`, `mock-test-2`, `science-mini-test`, mỗi bộ có `title` và `contentVersion`. Mock Test 1 MUST có 9 task, 48 ý (Listening 10, Reading & Writing 38). Mock Test 2 MUST có 8 task, 43 ý (Listening 10, Reading & Writing 33). Science Mini Test MUST có 8 task, 30 ý (Living things 9, Sound 11, Materials 10). Ví dụ MUST NOT nằm trong số ý.

#### Scenario: Kiểm kê (T01)
- **WHEN** đếm task và ý của ba bộ nội dung
- **THEN** số task là 9/8/8, số ý là 48/43/30, tổng 121, và số ý từng phần đúng như trên

### Requirement: Thứ tự và dạng task theo đề giấy
Task trong mỗi đề SHALL theo đúng thứ tự in trên đề. Mock Test 1: nối tên, tô màu, chọn từ (8), xếp chữ (5), ✓/✗ (5), điền chữ thiếu (5), xếp từ thành câu (5), nối hỏi–đáp (5), YES/NO theo tranh bãi biển (5). Mock Test 2: nối tên, tô xe, chọn từ (8), xếp chữ (5), ✓/✗ (5), điền chữ thiếu (5), nối hỏi–đáp (5), YES/NO theo tranh nông trại (5). Science: L/N (3), A/P (2), nhãn cây (4), Yes/No (7), Loud/Quiet (4), viết vật liệu (4), tính chất (4), bent/twisted (2).

#### Scenario: Năm câu cuối không đổi nhầm tranh (T13)
- **WHEN** đọc task cuối của Mock Test 1 và Mock Test 2
- **THEN** task cuối Mock Test 1 dùng tranh bãi biển, task cuối Mock Test 2 dùng tranh nông trại, mỗi task 5 ý YES/NO dùng chung một tranh

#### Scenario: Mock Test 2 không có task xếp câu (T11)
- **WHEN** liệt kê dạng task của Mock Test 2
- **THEN** không có task xếp từ thành câu

### Requirement: Mã ý theo đề in
Mỗi ý SHALL có mã `M{1|2}.{L|R}{n}.{câu}` cho đề English và `S.{A|B|C}{n}.{câu}` cho Science, trong đó `n` là số task in trên đề trong phần đó và câu đánh 01, 02, … Mã MUST duy nhất trong bộ nội dung và MUST NOT dựa trên số thứ tự điều hướng.

#### Scenario: Mã câu ✓/✗ số 3 của Mock Test 2
- **WHEN** đọc ý thứ ba của task ✓/✗ trong Mock Test 2
- **THEN** mã ý là `M2.R3.03`

### Requirement: Khóa đáp án theo bảng đã duyệt
Khóa đáp án SHALL đúng bảng PHASE-2 §3. M2.R3.03 MUST là ✗ và M2.R3.05 MUST là ✓ (phụ huynh chốt ngày 19/12/2026). Mỗi ý đóng MUST có đúng một đáp án; không ý nào ở trạng thái chờ duyệt.

#### Scenario: Hai câu từng chờ duyệt
- **WHEN** đọc khóa của M2.R3.03 và M2.R3.05
- **THEN** M2.R3.03 là ✗, M2.R3.05 là ✓

#### Scenario: Khóa Science
- **WHEN** đọc khóa của Science Mini Test
- **THEN** L/N là L, N, L; A/P là P, A; nhãn cây là flower, leaf, stem, roots; vật liệu là wood, metal, fabric, glass; tính chất là hard, transparent, soft, waterproof; câu cuối là bent, twisted

### Requirement: Chữ của đề giữ nguyên
Câu hỏi, phương án, cụm từ, dấu câu và ngân hàng từ SHALL giữ nguyên chữ in trên đề. Phương án nối hỏi–đáp của Mock Test 1 MUST giữ nhãn chữ cái A–F của đề. Mock Test 2 chọn từ MUST giữ đúng chữ in, không thêm mạo từ.

#### Scenario: Cụm từ xếp câu
- **WHEN** đọc các thẻ của M1.R5.01
- **THEN** các thẻ là "is", "He", "a ball.", "catching" và đáp án là "He is catching a ball."

#### Scenario: Ngân hàng từ vật liệu
- **WHEN** đọc task viết vật liệu của Science
- **THEN** ngân hàng từ là metal, glass, wood, fabric

### Requirement: Ví dụ cố định không tính điểm
Mỗi task có ví dụ trên đề SHALL giữ ví dụ đó: ví dụ in trong tranh (Nick ở M1 nối tên, ngôi sao vàng ở M1 tô màu), ví dụ có vùng chạm khóa (Kim, xe cạnh cây màu red ở M2), hoặc dòng ví dụ bằng chữ. Phương án đã dùng cho ví dụ nối hỏi–đáp MUST NOT là phương án chọn được.

#### Scenario: Ví dụ nối hỏi–đáp Mock Test 1
- **WHEN** đọc task nối hỏi–đáp của Mock Test 1
- **THEN** ví dụ là "What’s your name?" với "D. My name’s Lucy.", và D không nằm trong các phương án chọn được

### Requirement: Gói nghe của từng đề
Mỗi task nghe SHALL tham chiếu đúng một MP3 gốc và đúng một tranh: M1.L1 ↔ Task 1 Mock 1 ↔ tranh đường phố; M1.L2 ↔ Task 2 Mock 1 ↔ tranh đồ vật; M2.L1 ↔ Track 07 ↔ tranh lớp học; M2.L2 ↔ Track 10 (ghi "Part 4") ↔ tranh sân chơi. Ý nghe của ba đề MUST NOT tham chiếu đoạn cắt; cả bài được phát trọn.

#### Scenario: Không lấy nhầm Part 4 (T03)
- **WHEN** đọc task nghe thứ nhất của Mock Test 2
- **THEN** task dùng Track 07 và tranh lớp học, không dùng Track 10

### Requirement: Tài nguyên dùng chung không nhân đôi
Tranh và MP3 đã có của Phase 1 (lớp học, sân chơi, cây, Track 07, Track 10) SHALL được Mock Test 2 và Science dùng lại theo cùng đường dẫn. Mỗi tệp tài nguyên MUST có mặt một lần trong bản build.

#### Scenario: Tranh cây dùng chung
- **WHEN** đọc tranh của task nhãn cây trong Science Mini Test và trong Discovery Garden
- **THEN** hai task tham chiếu cùng một tệp tranh

### Requirement: Thông tin đề cho màn chuẩn bị
Mỗi bộ nội dung SHALL khai báo thời lượng (Mock Test 1 và 2: 40 phút; Science: không có), tệp mẫu kiểm tra loa cho đề có nghe, và phần không chấm (Mock Test 2: Speaking).

#### Scenario: Science không có thời lượng
- **WHEN** đọc thông tin Science Mini Test
- **THEN** không có thời lượng, không có mẫu kiểm tra loa và không có phần không chấm
