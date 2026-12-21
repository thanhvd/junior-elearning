# app-shell Specification

## Purpose
Khung điều hướng của app theo thiết kế PHASE-5: đầu trang, màn Home với ba ô hoạt động dẫn tới các màn khu vực, màn chọn đề, và quy tắc nút về, để bé luôn có một điểm vào rõ ràng.

## Requirements

### Requirement: Đầu trang
Đầu trang SHALL có logo "Little Explorer", nút loa và "For parents"; khi đã chọn hồ sơ MUST có thêm nút người chơi (avatar, tên). Khi đã chọn hồ sơ, logo MUST là nút có tên "Little Explorer home" mở Home; khi chưa chọn hồ sơ, logo không phải nút.

#### Scenario: Logo về Home
- **WHEN** Mây đang ở màn chọn đề và bấm logo
- **THEN** Home của Mây mở ra

#### Scenario: Chưa chọn hồ sơ
- **WHEN** màn chào hiện lần đầu
- **THEN** đầu trang có nút loa và "For parents", không có nút người chơi, logo không bấm được

### Requirement: Màn Home
Sau khi chọn hồ sơ, Home SHALL mở ra với: thẻ "Today" ở đầu (kicker "Today", "Hello, {tên}!", khối Today theo `today-plan`), thẻ "My garden", rồi khối "Choose an activity" tiêu đề "What shall we do?" gồm ba ô theo thứ tự "Learn", "Garden Quest", "Practice Tests", mỗi ô có icon, tên và một dòng mô tả.

#### Scenario: Hồ sơ mới
- **WHEN** hồ sơ mới "Mây" được tạo
- **THEN** Home hiện "Hello, Mây!", nút "Start today’s plan", thẻ My garden ghi 0 hạt, 0 hoa, 0 sticker, và ba ô Learn, Garden Quest, Practice Tests

#### Scenario: Today đứng đầu
- **WHEN** Mây vào Home
- **THEN** thẻ Today là phần đầu tiên của màn, phía trên thẻ My garden trên màn dọc và bên trái nó trên màn ngang

### Requirement: Ba ô hoạt động
Ô "Learn" SHALL mở Practice Garden; ô "Garden Quest" MUST mở bản đồ Garden Quest (kể cả khi chưa có hành trình); ô "Practice Tests" MUST mở màn chọn đề. Mở một ô MUST NOT tạo bản nháp hay hành trình.

#### Scenario: Garden Quest khi chưa có hành trình
- **WHEN** hồ sơ mới bấm "Garden Quest"
- **THEN** bản đồ mở ra với nút "Start quest" và chưa có khóa `draft:garden-quest`

#### Scenario: Learn
- **WHEN** hồ sơ mới bấm "Learn"
- **THEN** Practice Garden mở ở tab Speaking, không có banner "Continue"

### Requirement: Thẻ My garden ở Home
Thẻ "My garden" SHALL ghi số hạt, hoa và sticker bằng số và chữ ("Seeds", "Flowers", "Stickers"), cùng số như màn My garden; tiêu đề phụ MUST là "Ready to grow" khi cả ba bằng 0, ngược lại "Keep growing!". Thẻ MUST có nút "See my garden" mở màn My garden (tên khác tiêu đề thẻ).

#### Scenario: Sau một chặng có hạt
- **WHEN** Mây đã chốt chặng Science và nhận 1 hạt rồi về Home
- **THEN** thẻ ghi "1" ở Seeds, tiêu đề phụ "Keep growing!", và nút mở My garden hiện cùng số hạt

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

### Requirement: Nút về trong bài
Nút "Home" trên màn làm bài SHALL lưu và về màn khu vực đã mở bài: chặng Discovery Garden về màn Discovery Garden, chặng đề thi thử về màn chọn đề, thẻ luyện tập về Practice Garden; chặng Garden Quest về bản đồ bằng nút "Map". Bài mở từ Today MUST về màn khu vực của bài đó. Kết quả mở từ Parent Hub giữ đường về Parent Hub.

#### Scenario: Về từ chặng đề
- **WHEN** Mây ở câu 2 của Mock Test 2 và bấm "Home"
- **THEN** bản nháp được lưu và màn chọn đề hiện "1/43 answered" hoặc số đã làm của Mây

#### Scenario: Bài mở từ Today
- **WHEN** Mây mở bước "Find the picture" của Today rồi bấm "Home" trên thẻ
- **THEN** Practice Garden mở ra

### Requirement: Bố cục điện thoại của màn chính
Home, màn chọn đề, Practice Garden, Discovery Garden và bản đồ Garden Quest SHALL xếp một cột ở khung 360 × 740 và MUST NOT cuộn ngang ở khung 360 × 740 và 390 × 844.

#### Scenario: Home trên điện thoại
- **WHEN** Mây mở Home ở khung 360 × 740
- **THEN** thẻ Today, thẻ My garden và ba ô xếp dọc theo thứ tự đó và trang không cuộn ngang
