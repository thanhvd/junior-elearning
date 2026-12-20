# device-storage Specification

## Purpose

Giữ hồ sơ và bài làm trên trình duyệt của thiết bị theo một hợp đồng khóa cố định, không bao giờ âm thầm mất hoặc ghi đè lịch sử, kể cả khi bộ nhớ bị chặn, đầy, hỏng hoặc có hai tab cùng mở.

## Requirements

### Requirement: Hợp đồng khóa lưu trữ
Hệ thống SHALL chỉ dùng các khóa `hk1:v1:profiles`, `hk1:v1:active`, `hk1:v1:{profileId}:draft:{testId}`, `hk1:v1:{profileId}:attempt:{attemptId}`, `hk1:v1:{profileId}:review:{reviewId}`, `hk1:v1:{profileId}:progress`, `hk1:v1:settings` (cài đặt hiển thị của trình duyệt, không có dữ liệu cá nhân), `hk1:v1:log` (nhật ký kỹ thuật, không có dữ liệu cá nhân), `hk1:v1:quarantine:{khóa}:{thời điểm}` (bản giữ của dữ liệu hỏng) và khóa thử `hk1:v1:device-check` (ghi rồi xoá ngay trong Device check).

#### Scenario: Không đọc dữ liệu nguyên mẫu
- **WHEN** trình duyệt còn khóa `littleExplorer:p1:v1:*`, `littleExplorer:p3:v1:*` hoặc `littleExplorer:p4:v1:*` từ nguyên mẫu
- **THEN** ứng dụng không đọc, không nhập và không xóa các khóa đó

#### Scenario: Bản nháp lượt luyện theo mã lượt
- **WHEN** Mây đang làm lượt 2 của PW01
- **THEN** bản nháp nằm ở `hk1:v1:{profileId}:draft:practice-PW01-r2`

#### Scenario: Khóa của Garden Quest
- **WHEN** Mây có hành trình đang làm và đang dở chặng Word Hunt
- **THEN** bản chụp hành trình nằm ở `hk1:v1:{profileId}:draft:garden-quest`, bản nháp chặng ở `hk1:v1:{profileId}:draft:quest-s2`, và không có khóa mới nào ngoài hợp đồng

#### Scenario: Cài đặt theo trình duyệt
- **WHEN** bố mẹ chọn cỡ chữ "Large"
- **THEN** giá trị nằm ở `hk1:v1:settings`, không nằm dưới khóa của hồ sơ nào, và đổi người chơi không đổi cỡ chữ

#### Scenario: Nhật ký và khóa thử
- **WHEN** chạy Device check rồi xem localStorage
- **THEN** có thể có `hk1:v1:log`, không còn `hk1:v1:device-check`, và không khóa nào ngoài hợp đồng

### Requirement: Dữ liệu hồ sơ chỉ từ khóa của hồ sơ
Dữ liệu của một hồ sơ MUST chỉ đọc từ các khóa mang `profileId` đó.

#### Scenario: Khóa theo mã hồ sơ, không theo tên
- **WHEN** hồ sơ "Mây" có bản nháp Discovery Garden
- **THEN** bản nháp nằm ở `hk1:v1:{profileId}:draft:discovery-garden` và tên "Mây" không xuất hiện trong bất kỳ khóa nào

### Requirement: Chỉ lưu dữ liệu gọn
Hệ thống MUST NOT lưu tranh, âm thanh, chuỗi base64, bản ghi âm hay nội dung đề vào localStorage. Chỉ lưu tên hiển thị, avatar, trạng thái và câu trả lời.

#### Scenario: Bản nháp chỉ chứa mã và câu trả lời
- **WHEN** đọc bản nháp sau khi làm đủ 15 ý
- **THEN** bản ghi chỉ chứa mã, mốc thời gian, vị trí, `contentVersion`, `revision` và giá trị câu trả lời, không có URL dữ liệu hay văn bản đề

### Requirement: Bản ghi có phiên bản và revision
Mỗi bản ghi SHALL mang số phiên bản định dạng và một `revision` tăng sau mỗi lần ghi thành công. Mỗi lần ghi MUST so `revision` đang lưu với `revision` mà trang đã đọc; nếu khác, lần ghi bị từ chối và trang chuyển sang trạng thái cần nạp lại.

#### Scenario: Ghi thành công tăng revision
- **WHEN** ghi bản nháp có `revision` 4 và bộ nhớ vẫn đang giữ `revision` 4
- **THEN** bản ghi được lưu với `revision` 5

#### Scenario: Ghi đè bị chặn khi dữ liệu đã cũ
- **WHEN** trang đã đọc `revision` 4 nhưng bộ nhớ đang giữ `revision` 5
- **THEN** lần ghi không xảy ra và trang hiển thị thông báo yêu cầu tải lại

### Requirement: Đồng bộ giữa các tab
Khi một tab khác thay đổi khóa của hồ sơ đang chọn, hệ thống SHALL hiển thị thông báo tiếng Anh dễ thấy, ví dụ "This page is out of date. Reload to keep going.", và MUST chặn mọi lần sửa cho đến khi nạp lại.

#### Scenario: Hai tab cùng hồ sơ (P16, phần không ghi đè)
- **WHEN** tab A và tab B cùng mở Mây, tab B lưu một câu trả lời
- **THEN** tab A hiển thị thông báo cần tải lại và thao tác tiếp theo ở tab A không ghi đè dữ liệu của tab B

### Requirement: Lỗi ghi không làm mất bài
Khi localStorage bị chặn, đầy hoặc ghi lỗi, hệ thống SHALL giữ dữ liệu trong bộ nhớ của trang, cho chơi tiếp trong phiên và hiển thị cảnh báo tiếng Anh dễ thấy. Hệ thống MUST NOT báo đã lưu khi chưa ghi được và MUST NOT tự xóa dữ liệu cũ để lấy chỗ.

#### Scenario: Bộ nhớ bị chặn hoặc đầy (P15)
- **WHEN** mọi lần ghi localStorage đều ném lỗi và bé tiếp tục làm bài
- **THEN** câu trả lời vẫn hiển thị trong phiên, cảnh báo "This browser can’t save your work. Keep this page open." luôn hiện và không có khóa nào bị xóa

### Requirement: Cô lập dữ liệu hỏng
Khi một bản ghi không đọc được hoặc có phiên bản định dạng không hỗ trợ, hệ thống SHALL giữ nguyên dữ liệu gốc dưới một khóa cách ly, bỏ qua bản ghi đó và tiếp tục mở các bản ghi hợp lệ khác.

#### Scenario: Bản nháp hỏng
- **WHEN** khóa bản nháp của Mây chứa JSON hỏng
- **THEN** chuỗi gốc được giữ ở khóa cách ly, Garden của Mây mở được với nút "Start" và hồ sơ Nắng không bị ảnh hưởng

#### Scenario: Danh sách hồ sơ hỏng
- **WHEN** `hk1:v1:profiles` không đọc được
- **THEN** chuỗi gốc được giữ ở khóa cách ly, ứng dụng hiển thị màn chào và cảnh báo không mở được danh sách người chơi cũ

### Requirement: Khóa cài đặt Coach theo hồ sơ
Cài đặt Speaking Coach của một hồ sơ MUST nằm ở `hk1:v1:{profileId}:coach` (bật/tắt, model đã chọn, lưu chữ nói an toàn, thời điểm đồng ý), không chứa tên hay dữ liệu giọng, và MUST NOT nằm trong tệp backup.

#### Scenario: Xuất backup
- **WHEN** phụ huynh xuất backup của một hồ sơ đã bật Coach
- **THEN** tệp không có khóa `:coach`

### Requirement: Khóa dữ liệu Speaking
Dữ liệu Speaking của hồ sơ MUST nằm ở `hk1:v1:{profileId}:speak:{attemptId}` (một lần nói, ghi một lần, không ghi đè), `…:draft:speak-{roundId}` (vòng dở) và `…:speak-text:{attemptId}` (chữ an toàn khi phụ huynh bật); MUST NOT chứa âm thanh, embedding giọng, transcript thô hay tên bé; `removeItem` MUST chỉ dùng thêm cho khóa `speak-text:` khi phụ huynh bấm "Clear saved speaking text".

#### Scenario: Sau một vòng Coach
- **WHEN** bé xong một vòng Coach với "Save speaking text" tắt
- **THEN** localStorage có bản ghi `speak:` và bản ghi vòng, không có `speak-text:`, không có dữ liệu âm thanh
