# Spec Delta

## ADDED Requirements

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
