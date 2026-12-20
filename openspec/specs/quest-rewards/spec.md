# quest-rewards Specification

## Purpose
Thưởng nỗ lực và việc tự sửa lỗi trong Garden Quest bằng hạt, hoa và sticker tính lại được từ bản ghi, hiện trong một khu vườn bảy luống, không bao giờ ảnh hưởng điểm, không xếp hạng và không lấy lại.

## Requirements

### Requirement: Hạt cho chặng đã làm
Mỗi bản ghi chặng Garden Quest SHALL cho một hạt khi chặng có ít nhất một ý có câu trả lời hoặc một thẻ có mức khác Skipped (Not assessed tính là có tham gia). Chặng nộp trắng MUST NOT cho hạt. Mỗi cặp hành trình + chặng MUST cho nhiều nhất một hạt.

#### Scenario: Nộp Science 4 ô
- **WHEN** Mây chốt Science chỉ với 4 ô nhãn cây
- **THEN** kết quả chặng hiện "+1 seed" và vườn có 1 hạt ở luống Science

#### Scenario: Nộp trắng
- **WHEN** Mây chốt Story Time không trả lời ý nào
- **THEN** không có hạt mới và kết quả chặng không hiện "+1 seed"

#### Scenario: Speaking chỉ Not assessed
- **WHEN** Mây chốt Speaking với một thẻ Not assessed, tám thẻ Skipped
- **THEN** chặng có một hạt

### Requirement: Hoa và sticker
Số hoa SHALL bằng số mã thưởng hoa khác nhau trong các lượt ôn của hồ sơ. Một hành trình SHALL cho một sticker khi cả 7 chặng đã chốt và đều có hạt. Thiếu hạt ở một chặng MUST NOT chặn việc chốt hành trình hay tạo hành trình mới.

#### Scenario: Đủ bảy chặng có làm
- **WHEN** Mây chốt cả 7 chặng, mỗi chặng có ít nhất một mục
- **THEN** vườn có 7 hạt của hành trình đó và 1 sticker, bản đồ hiện "Quest complete!" cùng sticker

#### Scenario: Một chặng trắng
- **WHEN** Mây chốt 7 chặng nhưng Story Time trắng
- **THEN** có 6 hạt, không có sticker, và "New quest" vẫn bấm được

### Requirement: Tính lại, không cộng trùng
Hạt, hoa và sticker SHALL được tính mỗi lần từ bản ghi chặng và bản ghi lượt ôn, MUST NOT được lưu thành khóa riêng. Tải lại trang, mở lại kết quả, mở lịch sử hay mở hai tab MUST NOT làm tăng số.

#### Scenario: Tải lại sau khi chốt (F06)
- **WHEN** Mây chốt một chặng có làm, tải lại trang và mở lại kết quả chặng ba lần
- **THEN** vườn vẫn chỉ thêm đúng 1 hạt

### Requirement: Thưởng không đổi điểm
Phần thưởng MUST NOT ảnh hưởng điểm, trạng thái ý, thứ tự danh sách ôn hay việc mở chặng. Không có bảng xếp hạng, không mất hạt khi sai, không khóa chặng, không phạt khi nghỉ.

#### Scenario: Cùng câu trả lời, khác thưởng
- **WHEN** hai hồ sơ nộp cùng câu trả lời ở Science, một hồ sơ có 3 hoa, hồ sơ kia không có
- **THEN** hai kết quả Science có cùng điểm và cùng trạng thái từng ý

### Requirement: Màn My garden
Màn "My garden" SHALL hiện bảy luống theo bảy chặng với tên chặng và số hạt mỗi luống, tổng hoa và các sticker, bằng biểu tượng kèm chữ. Chạm một luống MUST mở chặng đó của hành trình đang làm (hoặc kết quả gần nhất của chặng khi hành trình đã xong). Hoạt ảnh MUST ngắn, bỏ qua được và tắt khi người dùng chọn giảm chuyển động. Màn MUST NOT so sánh với hồ sơ khác.

#### Scenario: Vườn trống
- **WHEN** hồ sơ mới mở "My garden"
- **THEN** bảy luống đều "0 seeds", "0 flowers", không sticker, và có nút "Start quest"

#### Scenario: Giảm chuyển động
- **WHEN** trình duyệt đặt `prefers-reduced-motion: reduce` và Mây vừa nhận hạt
- **THEN** vườn hiện số mới mà không có hoạt ảnh

### Requirement: Sticker Speaking dựng lại từ bản ghi
My garden MUST có sticker "Brave Speaker" (3 vòng Speaking đã xong có thẻ được nói), "Science Speaker" (đã nói ở PC1, PC2 và PC3) và "Picture Detective" (xong một vòng trò Picture Detective), dựng lại thuần từ bản ghi mỗi lần, không lưu; thử lại, Next hai lần, tab thứ hai hay khôi phục bản sao MUST NOT cho thêm sticker; sticker MUST NOT đổi seed, flower hay điểm.

#### Scenario: Thử lại nhiều lần
- **WHEN** bé nói lại cùng một thẻ năm lần trong một vòng
- **THEN** số vòng tính cho "Brave Speaker" chỉ tăng một
