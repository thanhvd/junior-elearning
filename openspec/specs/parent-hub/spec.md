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
- **WHEN** bố mẹ mở Hub, bấm "Child home" rồi bấm "For parents"
- **THEN** cổng hỏi một phép nhân mới

### Requirement: Các mục của Hub
Parent Hub SHALL có thanh mục (bên trái trên màn ngang, phía trên trên màn dọc) và bảng nội dung của mục đang chọn; mục đang chọn MUST được đánh dấu bằng nền, vạch và `aria-current`, không chỉ bằng màu. Thanh mục MUST có "Child home" về Home (hoặc "Back" khi chưa chọn hồ sơ). Đổi mục MUST NOT hỏi lại cổng.

#### Scenario: Đổi mục
- **WHEN** bố mẹ ở "Overview" rồi chọn "Review plan"
- **THEN** bảng hiện Review plan, mục "Review plan" có `aria-current="page"` và cổng không hỏi lại

### Requirement: Thanh mục theo hồ sơ
Khi đã chọn hồ sơ, thanh mục MUST có "Overview", "Results", "Practice progress", "Quest report", "Review plan", "Settings", "About", Hub mở ở "Overview" và tên người chơi ở đầu bảng. Khi chưa chọn hồ sơ, thanh mục MUST chỉ có "Settings", "About" và Hub mở ở "Settings".

#### Scenario: Chưa chọn hồ sơ
- **WHEN** ở màn chào, bố mẹ qua cổng
- **THEN** Hub chỉ có các mục không cần hồ sơ, mở ở "Settings" và không hiện dữ liệu học của ai

#### Scenario: Đã chọn hồ sơ
- **WHEN** Mây đang chơi, bố mẹ qua cổng
- **THEN** Hub mở ở "Overview", đầu bảng ghi "Mây" và thanh mục có đủ bảy mục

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
"Results" SHALL hiện nội dung màn My results, "Practice progress" nội dung màn Progress của Practice Garden, "Quest report" nội dung Report, trong bảng của Hub; thanh mục của Hub là đường về nên ba mục này không có nút về riêng. Mở một dòng kết quả từ các mục này rồi bấm nút chính của kết quả MUST đưa lại đúng mục đó của Hub mà không hỏi lại cổng.

#### Scenario: Quest report
- **WHEN** bố mẹ mở "Quest report", chạm một dòng rồi bấm nút chính của kết quả
- **THEN** mục "Quest report" của Parent Hub hiện lại mà không hỏi lại cổng

#### Scenario: Results trong Hub
- **WHEN** bố mẹ mở mục "Results" của Mây
- **THEN** danh sách giống "My results" của Mây hiện trong bảng của Hub cùng bộ lọc, và thanh mục vẫn hiện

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

### Requirement: Mục Local Speaking Coach
Khi feature flag bật, Parent Hub MUST có mục "Local Speaking Coach" (sau "Practice progress") cho người chơi đang chọn; khi flag tắt, mục này MUST NOT hiện.

#### Scenario: Flag tắt
- **WHEN** flag Speaking Coach tắt
- **THEN** danh sách mục của Hub giống trước Phase 6

#### Scenario: Chưa chọn người chơi
- **WHEN** mở mục khi chưa chọn hồ sơ
- **THEN** mục hiện "Choose a player first."

### Requirement: Mục Speaking report
Khi feature flag bật, Parent Hub MUST có mục "Speaking report" (sau "Local Speaking Coach") cho người chơi đang chọn; khi flag tắt, mục MUST NOT hiện.

#### Scenario: Từ khu Coach
- **WHEN** bé bấm "Review my cards" ở tóm tắt vòng và người lớn qua cổng
- **THEN** Hub mở mục "Speaking report" của người chơi đó

### Requirement: Bộ đề mới trong Parent Hub
Overview, Results và Review plan của Hub SHALL hiện tên phần bộ đề mới ("Mock Test N · English/Science/Speaking") với ngày giờ và tiến độ; Hub MUST NOT mở đáp án của phần đang làm và MUST NOT hiện điểm gộp giữa các phần.

#### Scenario: Overview khi đang làm
- **WHEN** Mây đang làm dở `mock-test-6-science` và bố mẹ mở Overview
- **THEN** dòng "Mock Test 6 · Science · x/30 answered" hiện, không có đáp án

### Requirement: Vào Hub bằng địa chỉ
Mở một địa chỉ mục Hub (`/#/parent/…`) khi Hub chưa mở (tải lại, link, Back vào Hub) SHALL hỏi cổng phụ huynh trước; đúng thì MUST mở đúng mục đó, đóng cổng thì MUST về Home (hoặc màn chọn người chơi) và thay URL bằng địa chỉ màn đó. Chuyển mục trong Hub đang mở MUST NOT hỏi lại cổng. Mục không có cho người chơi này (flag Coach tắt, chưa chọn hồ sơ) MUST mở "Overview" hoặc "Settings".

#### Scenario: Tải lại ở Backup
- **WHEN** bố đang ở mục Backup rồi tải lại trang
- **THEN** cổng hỏi một phép nhân; trả lời đúng thì mục Backup mở ra

#### Scenario: Đóng cổng
- **WHEN** Mây mở `/#/parent/backup` rồi đóng cổng
- **THEN** Home của Mây mở và URL là `/#/home`

#### Scenario: Back vào Hub
- **WHEN** bố mở Hub, bấm "Child home" rồi bấm Back của trình duyệt
- **THEN** cổng hỏi một phép nhân mới trước khi Hub mở lại
