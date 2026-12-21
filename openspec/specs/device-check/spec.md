# device-check Specification

## Purpose
Cho bố mẹ một màn kiểm tra nhanh máy của bé trước kỳ ôn: lưu được không, màn hình, chuyển động, giọng tiếng Anh, loa và bốn bản nghe, mạng và offline, với giới hạn rõ ràng của từng kiểm tra tự động.

## Requirements

### Requirement: Mục Device check
Parent Hub SHALL có mục "Device check" cả khi đã và chưa chọn hồ sơ. Mỗi dòng kiểm tra MUST có tên, kết quả bằng chữ và một nhãn "Pass", "Check manually" hoặc "Needs attention" (chữ kèm biểu tượng, không chỉ màu). Màn MUST ghi rằng kiểm tra tự động không thay cho người nghe và nhìn.

#### Scenario: Mở từ màn chào
- **WHEN** chưa chọn hồ sơ, bố mẹ qua cổng và mở "Device check"
- **THEN** các dòng kiểm tra hiện ra và không có dữ liệu học của ai

### Requirement: Phiên bản app
Device check SHALL hiện phiên bản app và mã build của bản đang chạy.

#### Scenario: Đúng build
- **WHEN** mở Device check trên bản đã deploy
- **THEN** dòng "App version" ghi phiên bản trong `package.json` và mã build trùng với `asset-manifest.json` của bản đó

### Requirement: Kiểm tra bộ nhớ
Device check SHALL ghi, đọc lại rồi xoá một giá trị thử ở `hk1:v1:device-check` và ghi "Pass" khi đọc lại đúng, "Needs attention" kèm "This browser can’t save. Use a backup file." khi bị chặn. Màn MUST hiện dung lượng đã dùng và ước tính còn lại khi trình duyệt cho biết, ghi rõ đó là ước tính, và MUST NOT xoá khóa nào khác.

#### Scenario: Bộ nhớ bị chặn
- **WHEN** `localStorage.setItem` ném lỗi và mở Device check
- **THEN** dòng "Browser storage" là "Needs attention" và không có khóa nào bị xoá

### Requirement: Xin lưu bền
Device check SHALL có nút "Keep data on this device" xin trình duyệt lưu bền và hiện kết quả "Kept on this device" hoặc "The browser may still clear data. Keep a backup file.".

#### Scenario: Trình duyệt từ chối
- **WHEN** trình duyệt trả lời không cho lưu bền
- **THEN** màn hiện "The browser may still clear data. Keep a backup file."

### Requirement: Màn hình và chuyển động
Device check SHALL hiện kích thước khung nhìn (CSS px), ghi "Needs attention" khi chiều rộng dưới 360, và chế độ chuyển động đang áp dụng (theo thiết bị hoặc Settings).

#### Scenario: Màn rất hẹp
- **WHEN** khung nhìn rộng 320 px
- **THEN** dòng "Screen size" ghi "320 × …" và "Needs attention"

### Requirement: Giọng tiếng Anh
Device check SHALL đếm giọng tiếng Anh cục bộ (`en-*`), có nút "Try an English voice" đọc một câu mẫu, và khi không có giọng MUST ghi "No English voice. A grown-up can read the prompts." với nhãn "Check manually", không phải lỗi chặn.

#### Scenario: Không có giọng
- **WHEN** trình duyệt không có giọng `en-*` cục bộ
- **THEN** dòng "English voice" ghi "No English voice. A grown-up can read the prompts."

### Requirement: Loa và các bản nghe của đề
Device check SHALL có "Play a test sound" và một khối cho mỗi bản nghe của mọi đề có audio, nhóm theo đề (Mock Test 1, Mock Test 2, rồi Mock Test 3–7 thu gọn mặc định), mỗi khối có tranh của task và nút "Start", "Middle", "End"; metadata chỉ tải khi mở nhóm. Âm chỉ phát sau khi bấm; đổi màn hoặc rời Hub MUST dừng âm. Lỗi tải MUST hiện "This recording didn’t load." và được ghi vào nhật ký.

#### Scenario: Nghe đoạn giữa
- **WHEN** bố mẹ bấm "Middle" ở khối Mock Test 2 Task 2
- **THEN** bản nghe của sân chơi tô xe phát từ khoảng giữa và tranh sân chơi hiện cạnh đó

#### Scenario: Rời Hub khi đang phát
- **WHEN** một bản nghe đang phát và bố mẹ bấm "Parent Hub"
- **THEN** âm dừng

#### Scenario: Mười bốn bản nghe (E13)
- **WHEN** bố mẹ mở nhóm Mock Test 6 trong Device check
- **THEN** hai khối Task 1 và Task 2 của bộ 6 hiện với tranh riêng; tổng cộng 14 khối trên 7 đề, không âm nào chồng nhau

### Requirement: Mạng và offline
Device check SHALL hiện trạng thái mạng do trình duyệt báo (chỉ là tín hiệu) và trạng thái offline theo `offline-app`.

#### Scenario: Mất mạng
- **WHEN** trình duyệt báo offline
- **THEN** dòng "Connection" ghi "This device is offline." với nhãn "Check manually"

### Requirement: Dòng Speaking model
Khi feature flag bật, Device check MUST có dòng "Speaking model" ghi "Pass" khi gói model đã chọn Ready offline, "Check manually" khi chưa tải; khi flag tắt, dòng này MUST NOT hiện.

#### Scenario: Chưa tải model
- **WHEN** flag bật và chưa tải model
- **THEN** dòng "Speaking model" ghi "Check manually" và "Not downloaded"
