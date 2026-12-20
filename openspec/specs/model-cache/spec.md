# model-cache Specification

## Purpose
Gói model Speaking Coach trên thiết bị (Phase 6): chỉ tải khi phụ huynh bấm "Download model", tiến độ theo byte của manifest, hủy và tiếp tục, kiểm SHA-256 trước khi lưu vào Cache Storage, Ready chỉ khi gói đủ và pipeline chạy thử được, gỡ chỉ xoá gói (không đụng localStorage), giữ gói cũ tới khi gói mới Ready.

## Requirements

### Requirement: Tải model theo nhu cầu
Model MUST chỉ được tải khi phụ huynh bấm "Download model" trong mục Local Speaking Coach; tải model MUST NOT xin quyền micro và MUST NOT xảy ra khi mở app.

#### Scenario: Mở app lần đầu
- **WHEN** gia đình mở app và chưa bấm Download model
- **THEN** không có request nào tới `/models/`

### Requirement: Tiến độ, hủy và tiếp tục
Khi tải, app MUST hiện số phần trăm theo byte của manifest (hoặc "Downloading speaking model…" khi chưa biết tổng), cho Cancel, và lần tải sau MUST tiếp tục từ các tệp đã kiểm.

#### Scenario: Hủy giữa chừng
- **WHEN** phụ huynh bấm Cancel ở 40%
- **THEN** trạng thái về "Not downloaded"; bấm Download lần nữa thì chỉ tải các tệp còn thiếu

### Requirement: Ready chỉ khi gói đủ và đã khởi tạo
Trạng thái Ready MUST chỉ hiện khi mọi tệp của model đã chọn và runtime có trong cache với SHA-256 đúng manifest và pipeline đã khởi tạo, chạy thử thành công; tệp sai hash MUST NOT được đưa vào cache.

#### Scenario: Thiếu chỗ
- **WHEN** dung lượng ước tính không đủ cho gói
- **THEN** app báo "Not enough space on this device." và không báo Ready

#### Scenario: Mất mạng khi đang tải
- **WHEN** mạng mất ở giữa lần tải
- **THEN** app báo lỗi rõ, cho tải lại, và không báo Ready

### Requirement: Gỡ model chỉ xoá gói
"Remove offline model" MUST chỉ xoá cache của gói model (và runtime/chunk Coach khi không model nào còn dùng), MUST NOT xoá hay đổi lịch sử, hồ sơ, cài đặt hay khóa nào trong localStorage.

#### Scenario: Gỡ rồi xem lịch sử
- **WHEN** phụ huynh gỡ model
- **THEN** lịch sử, kết quả Speaking và hồ sơ còn nguyên; trạng thái model là "Not downloaded"

### Requirement: Giữ gói cũ khi cập nhật
Khi revision model đổi, gói cũ đang dùng MUST được giữ tới khi gói mới Ready.

#### Scenario: Revision mới lỗi khi tải
- **WHEN** bản app mới dùng revision model khác và tải gói mới thất bại
- **THEN** gói cũ vẫn còn trong cache cho tới khi gói mới Ready
