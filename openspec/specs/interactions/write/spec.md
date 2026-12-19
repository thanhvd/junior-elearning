# interactions/write Specification

## Purpose

Cho bé tự gõ chữ: điền chữ thiếu vào mẫu có chỗ trống và gõ một từ khi đề có ngân hàng từ, không tự sửa và không tự điền thay bé.

## Requirements

### Requirement: Điền chữ thiếu theo mẫu
Ý điền chữ SHALL hiện tranh, mẫu từ với chỗ trống (ví dụ "b _ _ t s"), câu "Type only the missing letters." và một ô nhập chỉ nhận chữ cái, tối đa bằng số chỗ trống. Mỗi chữ gõ MUST hiện ngay trong mẫu và được lưu ngay. Ý chỉ tính là đã làm khi đủ chữ.

#### Scenario: Gõ dở rồi tải lại (T10)
- **WHEN** bé gõ "o" cho `b__ts`, tải lại trang, chọn lại hồ sơ và mở lại ý
- **THEN** mẫu hiện "b o _ t s", ô nhập có "o" và ý chưa được đánh dấu đã làm

#### Scenario: Ký tự không phải chữ bị bỏ
- **WHEN** bé gõ "o-o!" cho `b__ts`
- **THEN** ô nhập giữ "oo" và mẫu hiện "b o o t s"

### Requirement: Gõ từ có ngân hàng từ
Ý gõ từ SHALL hiện tranh, ngân hàng từ của đề dưới dạng chữ để đọc (không bấm để điền), và một ô nhập tự do. Giá trị gõ MUST được lưu nguyên văn sau mỗi lần gõ. Ứng dụng MUST NOT tự điền khi chỉ còn một từ chưa dùng và MUST NOT sửa chính tả.

#### Scenario: Ngân hàng từ chỉ để đọc
- **WHEN** bé mở ý ghế của task vật liệu Science
- **THEN** màn hiện metal, glass, wood, fabric dưới dạng chữ và chạm vào các chữ đó không điền gì

#### Scenario: Không tự điền từ cuối
- **WHEN** bé đã gõ ba ý vật liệu và mở ý thứ tư
- **THEN** ô nhập của ý thứ tư trống

### Requirement: Bàn phím không che ô nhập
Khi ô nhập được chọn trên màn hình nhỏ, ô nhập và nút "Next" SHALL nằm trong vùng nhìn thấy. Ô nhập MUST tắt tự viết hoa, tự sửa và kiểm tra chính tả của trình duyệt, và MUST có nhãn đọc màn hình.

#### Scenario: Màn 360 × 800
- **WHEN** bé chạm ô nhập của một ý điền chữ ở khung 360 × 800
- **THEN** ô nhập cuộn vào vùng nhìn thấy và có nhãn "Missing letters"
