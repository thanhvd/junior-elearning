# Spec Delta

## MODIFIED Requirements

### Requirement: Lối vào cho phụ huynh
Màn chào và màn chọn người chơi SHALL có nút "For parents"; khi đã chọn hồ sơ, nút này MUST có ở đầu trang của mọi màn và trong menu người chơi. Nút MUST mở cổng phụ huynh rồi Parent Hub (đặc tả ở `parent-hub`). Mục "About" của Hub MUST giải thích bằng tiếng Anh cách dùng, nơi lưu dữ liệu và việc chọn hồ sơ không phải là mật khẩu.

#### Scenario: Mở hướng dẫn phụ huynh
- **WHEN** chưa chọn hồ sơ, bấm "For parents", trả lời đúng cổng rồi mở "About"
- **THEN** đoạn tiếng Anh về cách dùng, nơi lưu dữ liệu và "Choosing a player is not a password." hiện ra, và cổng đóng được bằng nút "Close" hoặc phím Escape mà không mở Hub

#### Scenario: Từ menu người chơi
- **WHEN** Mây đang ở Home, bấm tên ở đầu trang rồi chọn "For parents"
- **THEN** cổng phụ huynh mở ra

#### Scenario: Từ đầu trang khi đang chơi
- **WHEN** Mây đang ở bản đồ Garden Quest và bấm "For parents" ở đầu trang
- **THEN** cổng phụ huynh mở ra
