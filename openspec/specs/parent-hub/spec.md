# parent-hub Specification

## Purpose
Cho bố mẹ một chỗ duy nhất, sau một cổng chống bấm nhầm, để xem việc tiếp theo của bé, kết quả, tiến độ, báo cáo quest, kế hoạch ôn và chỉnh cài đặt, mà không đưa báo cáo dài vào màn của bé.

## Requirements

### Requirement: Cổng phụ huynh
"For parents" SHALL mở hộp thoại "A quick grown-up check" hỏi một phép nhân hai số từ 3 đến 9 chọn ngẫu nhiên ("What is 6 × 7?"). Đúng thì mở Parent Hub; sai thì hiện "That’s not right. Try again." và giữ hộp thoại. Hộp thoại MUST ghi rõ đây không phải mật khẩu.

#### Scenario: Trả lời đúng
- **WHEN** hộp thoại hỏi "What is 6 × 7?" và bố mẹ nhập 42
- **THEN** Parent Hub mở ra

#### Scenario: Trả lời sai
- **WHEN** bé nhập 7
- **THEN** hộp thoại vẫn mở với "That’s not right. Try again." và Hub không mở

### Requirement: Hỏi lại cổng
Cổng SHALL được hỏi lại mỗi lần mở Hub sau khi đã rời Hub, đổi người chơi hoặc tải lại trang.

#### Scenario: Rời Hub rồi vào lại
- **WHEN** bố mẹ mở Hub, bấm "Back to Garden" rồi bấm "For parents"
- **THEN** cổng hỏi một phép nhân mới

### Requirement: Các mục của Hub
Parent Hub SHALL mở bằng một danh sách mục, mỗi mục là một nút lớn mở màn riêng có nút "Parent Hub" để quay lại. Khi đã chọn hồ sơ, danh sách MUST có "Overview", "Results", "Practice progress", "Quest report", "Review plan", "Settings", "About" và tên người chơi ở đầu. Khi chưa chọn hồ sơ, danh sách MUST chỉ có các mục không cần hồ sơ ("Settings", "About"). Hub MUST có "Back to Garden" (hoặc "Back" khi chưa chọn hồ sơ).

#### Scenario: Chưa chọn hồ sơ
- **WHEN** ở màn chào, bố mẹ qua cổng
- **THEN** Hub chỉ có các mục không cần hồ sơ và không hiện dữ liệu học của ai

#### Scenario: Đã chọn hồ sơ
- **WHEN** Mây đang chơi, bố mẹ qua cổng
- **THEN** Hub ghi "Mây" ở đầu và có đủ bảy mục

### Requirement: Overview
Mục "Overview" SHALL hiện: việc tiếp theo của khối Today kèm lý do, danh sách bài dở với tiến độ, năm bản ghi nộp gần nhất (tên, ngày, điểm hoặc số thẻ theo trạng thái) mở được kết quả, và số hạt, hoa, sticker. Mọi số MUST tính lại từ bản ghi và lượt ôn; Overview MUST NOT cộng English, Science và Speaking thành một điểm.

#### Scenario: Có dữ liệu
- **WHEN** Mây có Mock Test 2 đã nộp, E8 dở và 3 hạt
- **THEN** Overview ghi việc tiếp theo "Continue · Is or are?", dòng Mock Test 2 với điểm theo Listening và Reading & Writing, và "3 seeds"

#### Scenario: Hồ sơ mới
- **WHEN** hồ sơ mới mở Overview
- **THEN** màn ghi "No finished rounds yet." và không có phần trăm hay số 0 giả làm điểm

### Requirement: Review plan
Mục "Review plan" SHALL liệt kê cho người lớn các thẻ Try again, các thẻ Memory check đã và sắp đến hạn kèm ngày theo en-GB ("Due today" hoặc "Due 21 Dec 2026"), các thẻ Finish later với nhãn "Not assessed" hoặc "Skipped" riêng, và "Cards to practise" của Practice Garden; mỗi dòng ghi mã mục, lý do và nguồn, chạm mở kết quả nguồn. Màn chỉ đọc, MUST NOT tạo lượt ôn.

#### Scenario: Thẻ đến hạn và chưa đánh giá
- **WHEN** Mây có ô Science tự đúng hôm qua và thẻ P6-02 Not assessed
- **THEN** Review plan ghi ô Science "Due today", thẻ P6-02 trong Finish later với nhãn "Not assessed", không gộp với Skipped

### Requirement: Mục dùng lại màn sẵn có
"Results" SHALL mở màn My results, "Practice progress" mở màn Progress của Practice Garden, "Quest report" mở Report; nút về của ba màn này MUST đưa lại Parent Hub.

#### Scenario: Quest report
- **WHEN** bố mẹ mở "Quest report" rồi bấm nút về
- **THEN** danh sách mục của Parent Hub hiện lại mà không hỏi lại cổng

### Requirement: Hub không mở đáp án của đề đang làm
Parent Hub MUST NOT hiện đáp án, khóa hay trạng thái đúng sai của bài đang dở; bài dở chỉ hiện tên và tiến độ.

#### Scenario: Đề đang chạy
- **WHEN** Mây có Mock Test 1 "40 min" đang dở và bố mẹ mở Overview, Results và Review plan
- **THEN** không màn nào có câu trả lời hay khóa của lượt Mock Test 1 đang dở

### Requirement: Chữ của Hub
Mọi chữ của Parent Hub SHALL là tiếng Anh en-GB, ngày theo dạng en-GB; tên người chơi giữ nguyên dấu.

#### Scenario: Tên có dấu
- **WHEN** hồ sơ "Minh Nguyệt" mở Hub
- **THEN** đầu Hub ghi "Minh Nguyệt" và không có chữ tiếng Việt nào khác
