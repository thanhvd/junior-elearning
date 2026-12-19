# display-settings Specification

## Purpose
Cho gia đình chỉnh cỡ chữ, chuyển động và âm hiệu ứng cho từng trình duyệt, áp dụng ngay cho toàn app và giữ qua lần tải lại, mà không đổi bài làm hay điểm.

## Requirements

### Requirement: Cỡ chữ
Mục "Settings" SHALL có "Text size" với "Normal" (mặc định), "Large", "Extra large". Lựa chọn MUST áp dụng ngay cho mọi màn, giữ qua tải lại, và MUST NOT làm mất nút chính hay gây cuộn ngang toàn trang ở khung 360 × 800.

#### Scenario: Extra large trên điện thoại
- **WHEN** chọn "Extra large" ở khung 360 × 800 rồi mở Garden, một chặng nghe và Check your work
- **THEN** chữ to hơn rõ rệt, các nút chính vẫn thấy và bấm được, trang không cuộn ngang

#### Scenario: Tải lại
- **WHEN** chọn "Large" rồi tải lại trang
- **THEN** cỡ chữ vẫn là "Large"

### Requirement: Giảm chuyển động
"Settings" SHALL có "Motion" với "Follow this device" (mặc định, theo `prefers-reduced-motion`) và "Reduce motion". Khi giảm chuyển động, mọi hoạt ảnh và chuyển tiếp MUST tắt; phản hồi và phần thưởng vẫn hiện bằng chữ và biểu tượng tĩnh.

#### Scenario: Chọn Reduce motion
- **WHEN** thiết bị không yêu cầu giảm chuyển động, bố mẹ chọn "Reduce motion" rồi mở My garden
- **THEN** luống không có hoạt ảnh và số hạt vẫn hiện

### Requirement: Âm hiệu ứng được nhớ
Nút loa ở đầu trang SHALL bật/tắt âm hiệu ứng và lựa chọn MUST được giữ qua tải lại; "Settings" MUST hiện cùng trạng thái đó. Tắt âm hiệu ứng MUST NOT tắt bài nghe hay giọng đọc mà bé tự bấm.

#### Scenario: Tắt âm rồi tải lại
- **WHEN** bấm nút loa để tắt rồi tải lại trang
- **THEN** nút loa vẫn ở trạng thái tắt

### Requirement: Cài đặt theo trình duyệt, không đổi dữ liệu học
Cài đặt hiển thị SHALL áp dụng cho mọi hồ sơ trên trình duyệt đó và MUST NOT thay đổi bản nháp, bản ghi, lượt ôn hay điểm. Khi không lưu được, cài đặt MUST vẫn áp dụng trong phiên.

#### Scenario: Bộ nhớ bị chặn
- **WHEN** localStorage ném lỗi và bố mẹ chọn "Large"
- **THEN** cỡ chữ đổi ngay trong phiên, cảnh báo không lưu được sẵn có hiện ra
