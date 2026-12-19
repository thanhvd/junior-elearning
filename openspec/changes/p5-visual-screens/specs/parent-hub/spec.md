# Spec Delta

## MODIFIED Requirements

### Requirement: Hỏi lại cổng
Cổng SHALL được hỏi lại mỗi lần mở Hub sau khi đã rời Hub, đổi người chơi hoặc tải lại trang.

#### Scenario: Rời Hub rồi vào lại
- **WHEN** bố mẹ mở Hub, bấm "Child home" rồi bấm "For parents"
- **THEN** cổng hỏi một phép nhân mới

### Requirement: Các mục của Hub
Parent Hub SHALL có thanh mục (bên trái trên màn ngang, phía trên trên màn dọc) và bảng nội dung của mục đang chọn; mục đang chọn MUST được đánh dấu bằng nền, vạch và `aria-current`, không chỉ bằng màu. Khi đã chọn hồ sơ, thanh mục MUST có "Overview", "Results", "Practice progress", "Quest report", "Review plan", "Settings", "About", Hub mở ở "Overview" và tên người chơi ở đầu bảng. Khi chưa chọn hồ sơ, thanh mục MUST chỉ có "Settings", "About" và Hub mở ở "Settings". Thanh mục MUST có "Child home" về Home (hoặc "Back" khi chưa chọn hồ sơ). Đổi mục MUST NOT hỏi lại cổng.

#### Scenario: Chưa chọn hồ sơ
- **WHEN** ở màn chào, bố mẹ qua cổng
- **THEN** Hub chỉ có các mục không cần hồ sơ, mở ở "Settings" và không hiện dữ liệu học của ai

#### Scenario: Đã chọn hồ sơ
- **WHEN** Mây đang chơi, bố mẹ qua cổng
- **THEN** Hub mở ở "Overview", đầu bảng ghi "Mây" và thanh mục có đủ bảy mục

#### Scenario: Đổi mục
- **WHEN** bố mẹ ở "Overview" rồi chọn "Review plan"
- **THEN** bảng hiện Review plan, mục "Review plan" có `aria-current="page"` và cổng không hỏi lại

### Requirement: Mục dùng lại màn sẵn có
"Results" SHALL hiện nội dung màn My results, "Practice progress" nội dung màn Progress của Practice Garden, "Quest report" nội dung Report, trong bảng của Hub; thanh mục của Hub là đường về nên ba mục này không có nút về riêng. Mở một dòng kết quả từ các mục này rồi bấm nút chính của kết quả MUST đưa lại đúng mục đó của Hub mà không hỏi lại cổng.

#### Scenario: Quest report
- **WHEN** bố mẹ mở "Quest report", chạm một dòng rồi bấm nút chính của kết quả
- **THEN** mục "Quest report" của Parent Hub hiện lại mà không hỏi lại cổng

#### Scenario: Results trong Hub
- **WHEN** bố mẹ mở mục "Results" của Mây
- **THEN** danh sách giống "My results" của Mây hiện trong bảng của Hub cùng bộ lọc, và thanh mục vẫn hiện
