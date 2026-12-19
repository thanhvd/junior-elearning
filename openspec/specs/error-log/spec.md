# error-log Specification

## Purpose
Giữ trên thiết bị một nhật ký kỹ thuật ngắn để gia đình và người phát triển truy lỗi sau buổi thử, không chứa dữ liệu cá nhân và không bao giờ gửi ra ngoài.

## Requirements

### Requirement: Sự kiện được ghi
Khi nhật ký bật, app SHALL ghi một sự kiện cho: lỗi làm màn "Something went wrong.", lỗi script hoặc promise không bắt, bản nghe hoặc tranh không tải được, dữ liệu hỏng bị cách ly, lần ghi bộ nhớ thất bại đầu tiên của phiên, và lỗi lưu offline. Mỗi sự kiện MUST chỉ gồm thời điểm, phiên bản app, tên màn, mã lỗi và mã an toàn (đường dẫn tài nguyên hoặc loại bản ghi).

#### Scenario: Bản nghe hỏng
- **WHEN** một MP3 trả 404 khi bấm "Listen"
- **THEN** nhật ký có sự kiện `audio-error` với đường dẫn MP3 đó và tên màn

### Requirement: Không dữ liệu cá nhân
Nhật ký MUST NOT chứa tên người chơi, `profileId`, câu trả lời, nội dung bản sao lưu hay chữ người dùng nhập.

#### Scenario: Bản nháp hỏng của Mây
- **WHEN** bản nháp hỏng của Mây bị cách ly
- **THEN** sự kiện `damaged-data` ghi loại "draft", không có "Mây" hay mã hồ sơ

### Requirement: Giới hạn 50 sự kiện
Nhật ký SHALL giữ tối đa 50 sự kiện mới nhất ở `hk1:v1:log`; sự kiện cũ nhất bị bỏ khi đầy. Ghi nhật ký thất bại MUST NOT làm hỏng thao tác đang làm hay làm trang báo "out of date".

#### Scenario: Sự kiện thứ 51
- **WHEN** đã có 50 sự kiện và một lỗi mới xảy ra
- **THEN** nhật ký vẫn có 50 sự kiện, sự kiện cũ nhất đã bỏ

#### Scenario: Hai tab cùng ghi
- **WHEN** tab B ghi một sự kiện vào nhật ký khi tab A đang mở
- **THEN** tab A không hiện thông báo "This page is out of date."

### Requirement: Xem, copy, xoá, tắt
Device check SHALL liệt kê nhật ký mới nhất trước (giờ en-GB, màn, mã lỗi) với "Copy log" (chép văn bản vào bộ nhớ tạm) và "Clear log" (xoá chỉ nhật ký). Settings MUST có "Technical log" bật (mặc định) hoặc tắt; khi tắt, không sự kiện mới nào được ghi. App MUST NOT gửi nhật ký đi đâu.

#### Scenario: Xoá nhật ký
- **WHEN** bấm "Clear log"
- **THEN** danh sách trống và mọi khóa khác trong localStorage không đổi

#### Scenario: Tắt nhật ký
- **WHEN** tắt "Technical log" rồi một tranh không tải được
- **THEN** nhật ký không có sự kiện mới
