# Spec Delta

## MODIFIED Requirements

### Requirement: Hợp đồng khóa lưu trữ
Hệ thống SHALL chỉ dùng các khóa `hk1:v1:profiles`, `hk1:v1:active`, `hk1:v1:{profileId}:draft:{testId}`, `hk1:v1:{profileId}:attempt:{attemptId}`, `hk1:v1:{profileId}:review:{reviewId}`, `hk1:v1:{profileId}:progress`, `hk1:v1:settings` (cài đặt hiển thị của trình duyệt, không có dữ liệu cá nhân), `hk1:v1:log` (nhật ký kỹ thuật, không có dữ liệu cá nhân), `hk1:v1:quarantine:{khóa}:{thời điểm}` (bản giữ của dữ liệu hỏng) và khóa thử `hk1:v1:device-check` (ghi rồi xoá ngay trong Device check). Dữ liệu của một hồ sơ MUST chỉ đọc từ các khóa mang `profileId` đó.

#### Scenario: Khóa theo mã hồ sơ, không theo tên
- **WHEN** hồ sơ "Mây" có bản nháp Discovery Garden
- **THEN** bản nháp nằm ở `hk1:v1:{profileId}:draft:discovery-garden` và tên "Mây" không xuất hiện trong bất kỳ khóa nào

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
