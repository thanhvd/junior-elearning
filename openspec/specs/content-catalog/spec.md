# content-catalog Specification

## Purpose

Mô tả nội dung bài học dưới dạng dữ liệu có phiên bản: nhóm bài, ý chấm điểm, nguồn, tranh, vùng chạm, đoạn audio và đáp án, được kiểm tra tự động trước khi build để không bao giờ phát hành đề thiếu hoặc sai cấu trúc.

## Requirements

### Requirement: Bộ nội dung Discovery Garden
Bộ nội dung `discovery-garden` SHALL gồm đúng bốn nhóm theo thứ tự: Listen and Match (5 ý), Listen and Colour (5 ý), Spell the Word (1 ý), Label the Plant (4 ý), tổng 15 ý, trong đó 11 ý English và 4 ý Science. Bộ nội dung MUST mang một `contentVersion`.

#### Scenario: Đếm ý
- **WHEN** đọc bộ nội dung `discovery-garden`
- **THEN** có 4 nhóm, 15 ý được chấm, English 11, Science 4 và một `contentVersion` không rỗng

### Requirement: Mỗi ý có nguồn và mã ổn định
Mỗi nhóm và mỗi ý SHALL có mã ổn định, duy nhất trong toàn bộ nội dung, cùng nguồn gồm mã tài liệu (M1, M2, P, S), trang hoặc task và số câu gốc.

#### Scenario: Nguồn của ý gắn nhãn cây
- **WHEN** đọc ý ô 1 của Label the Plant
- **THEN** nguồn là S, trang 17, Mini Test A câu 3

#### Scenario: Nguồn của ý Mock Test 1
- **WHEN** đọc ý M1.R4.01
- **THEN** nguồn là M1, Part 2 Task 4, câu 1

### Requirement: Vùng chạm theo tỉ lệ tranh
Mỗi vùng chạm SHALL có tọa độ là tỉ lệ từ 0 đến 1 theo chiều rộng và chiều cao của tranh gốc, để thay đổi kích thước hiển thị không làm lệch vị trí.

#### Scenario: Tọa độ hợp lệ
- **WHEN** kiểm tra mọi vùng chạm trong bộ nội dung
- **THEN** mọi tọa độ nằm trong khoảng 0 đến 1

### Requirement: Gói nghe nguyên vẹn
Mỗi nhóm nghe SHALL tham chiếu một MP3 nguyên bản, một tranh, vùng chạm, ví dụ và đáp án của cùng một task. Mỗi ý nghe MUST tham chiếu một đoạn `{start, end}` tính bằng giây bên trong MP3 đó, không dùng tệp cắt riêng.

#### Scenario: Đoạn nghe câu 1 Listen and Match
- **WHEN** đọc ý 1 của Listen and Match
- **THEN** ý tham chiếu Track 07 với đoạn 62,6–76,2 giây và tranh lớp học của Mock Test 2 trang 1

### Requirement: Đáp án nối tên theo cặp
Đáp án Listen and Match SHALL được mô tả là các cặp tên → mã người: Anna → bạn viết trên bảng, Lucy → cô giáo, Tom → bạn đeo kính giơ tay, Sue → bạn nhìn vào cặp, Bill → bạn viết vào vở. Kim → người ví dụ là cặp ví dụ không tính điểm. Dan là tên thừa và bạn nhìn ra cửa sổ là người thừa, cả hai MUST không có trong đáp án.

#### Scenario: Tên thừa không có đáp án
- **WHEN** đọc đáp án Listen and Match
- **THEN** có 5 cặp chấm điểm, 1 cặp ví dụ, và Dan không xuất hiện trong cặp nào

### Requirement: Đáp án tô màu theo vật và màu
Đáp án Listen and Colour SHALL là các cặp mã xe → màu: xe giữa hai bạn → blue, xe sau bạn bắt bóng → orange, xe trước bạn đang nhảy → purple, xe trong túi → yellow, xe trên tường → pink. Xe cạnh cây là ví dụ đã tô red và MUST bị khóa. Xe trên cây là phương án nhiễu, không có đáp án.

#### Scenario: Xe ví dụ bị khóa
- **WHEN** đọc dữ liệu Listen and Colour
- **THEN** xe cạnh cây có cờ ví dụ với màu red, không nằm trong 5 ý chấm điểm

### Requirement: Đáp án xếp chữ và gắn nhãn
Spell the Word SHALL có bốn thẻ chữ, mỗi thẻ một mã riêng, và đáp án là chuỗi `goat`. Label the Plant SHALL có bốn nhãn và bốn ô số với đáp án 1 flower, 2 leaf, 3 stem, 4 roots.

#### Scenario: Đáp án gắn nhãn
- **WHEN** đọc đáp án Label the Plant
- **THEN** ô 1 là flower, ô 2 là leaf, ô 3 là stem, ô 4 là roots

### Requirement: Kiểm tra nội dung chặn build
Bước build SHALL chạy kiểm tra nội dung (ba đề, Discovery Garden và mọi lượt dựng từ ngân hàng luyện tập) và MUST thất bại khi có mã trùng, thiếu tệp tranh hoặc âm thanh, tọa độ ngoài 0..1, đoạn audio có `start` ≥ `end`, đáp án tham chiếu mã không tồn tại, ví dụ được tính điểm, một ý đóng không có đúng một đáp án.

#### Scenario: Thiếu tệp tranh
- **WHEN** bộ nội dung tham chiếu một tranh không có trong thư mục tài nguyên
- **THEN** build dừng với thông báo nêu mã nhóm và đường dẫn tệp thiếu

#### Scenario: Đáp án trỏ tới người không tồn tại
- **WHEN** một cặp đáp án Listen and Match dùng mã người không có trong danh sách vùng chạm
- **THEN** build dừng với thông báo nêu mã ý lỗi

#### Scenario: Thiếu dạng bài trong đề thi thử
- **WHEN** một đề thi thử thiếu một task so với ma trận của đề
- **THEN** build dừng với thông báo nêu đề và số task hoặc số ý sai

### Requirement: Kiểm tra phương án, mẫu chữ và tệp thừa
Kiểm tra nội dung đó MUST cũng thất bại khi phương án đáp án không nằm trong các phương án hiển thị, ý chọn nhiều có một phần khóa không nằm trong phương án hoặc có ít hơn hai phần, mẫu chữ thiếu không khớp đáp án, thẻ không ghép được đúng đáp án, một tệp trong thư mục tài nguyên nội dung không được bộ nội dung hay ngân hàng luyện tập nào dùng, hoặc Discovery Garden thiếu một trong bốn dạng bài.

#### Scenario: Đáp án chọn không nằm trong phương án
- **WHEN** một ý ✓/✗ có đáp án là một chuỗi không nằm trong các phương án của ý
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Mẫu chữ thiếu không khớp
- **WHEN** ý điền chữ có mẫu `b__ts` nhưng đáp án là `bats`
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Thẻ không ghép được đáp án
- **WHEN** thẻ của ý xếp chữ `tent` chỉ có một chữ t
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Tệp tài nguyên thừa
- **WHEN** thư mục tài nguyên nội dung có một tệp mà không bộ nội dung nào tham chiếu
- **THEN** build dừng với thông báo nêu đường dẫn tệp đó

#### Scenario: Khóa chọn nhiều ngoài phương án
- **WHEN** ý chọn nhiều S2C-01 có khóa "radio + television" trong khi phương án là radio, handbell, mobile phone, drum
- **THEN** build dừng với thông báo nêu mã ý

#### Scenario: Tranh luyện tập được dùng
- **WHEN** thư mục tài nguyên có tranh của thẻ PW01-02 và ngân hàng Speaking tham chiếu tranh đó
- **THEN** kiểm tra tệp thừa không báo lỗi cho tệp này

### Requirement: Văn bản nội dung dùng tiếng Anh
Mọi tên nhóm, câu hướng dẫn, nhãn vùng chạm, mô tả ảnh và nhãn hỗ trợ đọc màn hình trong bộ nội dung SHALL là tiếng Anh (en-GB), mỗi câu hướng dẫn nêu một thao tác.

#### Scenario: Câu hướng dẫn Listen and Colour
- **WHEN** đọc câu hướng dẫn của Listen and Colour
- **THEN** câu là tiếng Anh, ví dụ "Pick a colour. Then tap the right lorry."

### Requirement: Kiểm rubric Speaking khi build
`checkContent` MUST kiểm tệp `src/content/speaking-rubrics.json` cùng rubric dựng từ bank: mọi item Speaking có rubric, không id trùng, criteria khớp kind, tham chiếu tồn tại, không rubric `draft` nào ở mức `auto`; lỗi MUST làm build dừng.

#### Scenario: Thiếu rubric
- **WHEN** một item Speaking thuộc deck chưa có quy tắc dựng rubric và không có mục trong tệp phủ
- **THEN** `npm run build` thất bại và nêu `itemId`

### Requirement: Đề gốc và Quest không đổi khi thêm bộ đề mới
Nội dung Discovery Garden, Mock Test 1, Mock Test 2, Science Mini Test và blueprint Garden Quest `mixed-v1` SHALL giữ nguyên nội dung (SHA-256 của JSON chuẩn hoá: mọi khoá, giá trị và thứ tự mảng) khi thêm các bộ đề mới; snapshot Quest sinh với các seed cố định MUST không đổi. Ngân hàng của Quest MUST chỉ gồm ba đề gốc và các bài Learn sẵn có.

#### Scenario: Golden của đề gốc (C11)
- **WHEN** chạy test golden sau khi thêm bộ đề mới
- **THEN** SHA-256 của bốn Content gốc, `quest.json` và các snapshot Quest seed cố định khớp giá trị đã lưu

#### Scenario: Quest không lấy đề mới
- **WHEN** sinh một Garden Quest
- **THEN** không nhóm nào lấy từ `mock-test-3`…`mock-test-7`
