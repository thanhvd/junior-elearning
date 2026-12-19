# practice-links Specification

## Purpose

Nối kết quả các đề Phase 1–2 với bài luyện của Practice Garden theo kỹ năng, giữ liên kết giữa lượt luyện và lượt đề gốc, và đối chiếu các từ, cấu trúc chỉ có trong đề với ngân hàng luyện tập.

## Requirements

### Requirement: Bảng nối task đề với bài luyện
Mỗi task của Discovery Garden, Mock Test 1, Mock Test 2 và Science Mini Test SHALL được nối với ít nhất một bài luyện có thật. Build MUST thất bại khi một task không có bài nối, hoặc bài nối không tồn tại.

#### Scenario: Vị trí trong bài nghe sân chơi
- **WHEN** đọc bài nối của task M2.L2 (tô xe theo vị trí)
- **THEN** bài đầu tiên là P5W Where is it?

#### Scenario: Task mất bài nối
- **WHEN** bảng nối thiếu task S.B2
- **THEN** build dừng với thông báo nêu S.B2

### Requirement: Lượt luyện nhớ lượt đề gốc
Lượt luyện được bắt đầu sau khi bấm "Practise this skill" hoặc "Practise speaking" SHALL mang `sourceAttemptId` là lượt đề đó. Màn kết quả đề MUST liệt kê các lượt luyện đã chốt có `sourceAttemptId` trùng, mỗi dòng mở được kết quả lượt luyện. Liên kết MUST chỉ trong cùng hồ sơ và MUST NOT sửa bản ghi đề.

#### Scenario: Hai hồ sơ cùng tên
- **WHEN** hai hồ sơ cùng tên "Mây" (hai mã khác nhau) mỗi người luyện từ Mock Test 2 của mình
- **THEN** kết quả đề của mỗi hồ sơ chỉ liệt kê lượt luyện của chính hồ sơ đó

### Requirement: Đối chiếu từ chỉ có trong đề
Ngân hàng SHALL có bảng các từ, cụm và cấu trúc của M1, M2 và Science Mini Test theo PHASE-3 §5.3, mỗi mục ghi task nguồn và trỏ tới một mục ngân hàng, một bài luyện, hoặc ghi là giữ trong ngữ cảnh đề. Build MUST thất bại khi một mục trỏ tới mục hoặc bài không tồn tại, hoặc ghi task không có trong đề.

#### Scenario: Từ có trong ngân hàng
- **WHEN** đọc mục "skateboard" của M1 nghe
- **THEN** mục trỏ tới bài luyện hoặc mục ngân hàng có thật, hoặc ghi giữ trong ngữ cảnh đề

#### Scenario: Trỏ sai
- **WHEN** mục "helicopter" trỏ tới mục ngân hàng không tồn tại
- **THEN** build dừng với thông báo nêu "helicopter"
