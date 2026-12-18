# interactions/match Specification

## Purpose

Cho bé nghe và nối tên với người trong tranh bằng hai lần chạm, như dạng "Listen and draw lines" của đề thi, không cần kéo thả chính xác và không lộ đúng sai trước khi nộp.

## Requirements

### Requirement: Chọn tên rồi chạm người
Màn Listen and Match SHALL hiển thị các thẻ tên, nút "Listen", tranh lớp học với các người có thể chọn (đánh chữ A–F) và một dòng trạng thái. Chọn một tên là lựa chọn tạm; chạm một người khi đang cầm tên MUST tạo cặp tên → người và hiện đường nối từ nhãn tên tới người đó.

#### Scenario: Nối Anna
- **WHEN** bé chạm thẻ "Anna" rồi chạm người F
- **THEN** đường nối có nhãn "Anna" tới người F hiện ra và bản nháp lưu cặp Anna → người F

#### Scenario: Chạm người khi chưa chọn tên
- **WHEN** bé chạm một người mà chưa cầm tên nào
- **THEN** dòng trạng thái hiện "Pick a name first." và bản nháp không đổi

### Requirement: Lựa chọn tạm không được lưu
Tên đang cầm SHALL chỉ tồn tại trên màn hình và MUST NOT được ghi vào bản nháp.

#### Scenario: Tải lại khi đang cầm tên
- **WHEN** bé chạm "Anna" nhưng chưa chạm người nào rồi tải lại trang
- **THEN** bản nháp không có cặp nào của Anna

### Requirement: Đổi người cho một tên
Khi một tên đã nối, chạm tên đó rồi chạm người khác SHALL chuyển đường nối sang người mới.

#### Scenario: Chuyển Anna sang người khác
- **WHEN** Anna đang nối người F, bé chạm "Anna" rồi chạm người D
- **THEN** chỉ còn một đường nối của Anna, tới người D

### Requirement: Một người chỉ nhận một tên
Khi người được chạm đã có tên khác, hệ thống SHALL giữ nguyên cặp cũ và hiển thị hướng dẫn nêu tên đang nối, ví dụ "Lucy is on this person. Use the rubber first."

#### Scenario: Dùng một người hai lần (P07)
- **WHEN** Lucy đang nối người D, bé chạm "Anna" rồi chạm người D
- **THEN** người D vẫn nối với Lucy và dòng trạng thái nêu tên Lucy

### Requirement: Xóa đường nối bằng rubber
Danh sách thẻ SHALL có thêm "Rubber". Cầm "Rubber" rồi chạm một người MUST xóa đường nối tới người đó.

#### Scenario: Xóa đường nối
- **WHEN** Anna nối người F, bé chạm "Rubber" rồi chạm người F
- **THEN** người F không còn đường nối và tiến độ của chặng giảm 1

### Requirement: Ví dụ và tên thừa
Cặp ví dụ Kim SHALL luôn hiển thị trên tranh với nhãn "Example" và không sửa được. Tên Dan MUST có thể nối như mọi tên khác.

#### Scenario: Ví dụ cố định
- **WHEN** mở Listen and Match
- **THEN** nhãn "Kim" có chữ "Example" hiển thị ở người ví dụ và người đó không phải vùng chạm

### Requirement: Không lộ đúng sai
Trước khi nộp, màn chơi SHALL không hiển thị đúng, sai hay gợi ý nào về đáp án.

#### Scenario: Nối sai người (P07)
- **WHEN** bé nối Anna với cô giáo
- **THEN** màn chơi hiển thị đường nối như mọi đường nối khác, không có màu hay chữ đúng/sai
