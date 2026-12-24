# Spec Delta

## ADDED Requirements

### Requirement: Tải lại trang giữ người chơi của tab
Tải lại trang SHALL giữ người chơi đang chọn của tab đó mà không hỏi lại. Một tab mới hoặc lần mở app mới MUST hỏi "Who’s playing today?" như hiện nay. Tab chỉ nhớ `profileId` ngẫu nhiên trong bộ nhớ phiên của trình duyệt; giá trị này MUST NOT nằm trong localStorage, backup hay nhật ký kỹ thuật. Đổi người chơi hoặc về màn chọn người chơi MUST xóa người chơi đã nhớ của tab.

#### Scenario: Tải lại ở Home
- **WHEN** Nắng đang ở Home rồi tải lại trang
- **THEN** Home của Nắng mở lại, không hiện màn chọn người chơi

#### Scenario: Mở app lần mới
- **WHEN** hôm qua Nắng dùng app, hôm nay bố mở app trong tab mới
- **THEN** màn "Who’s playing today?" hiện ra

#### Scenario: Hồ sơ không còn trên máy
- **WHEN** tab nhớ một `profileId` không có trong danh sách hồ sơ rồi tải lại trang
- **THEN** màn chọn người chơi hiện ra
