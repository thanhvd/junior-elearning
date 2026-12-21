# offline-app Specification

## Purpose
Cho app mở và chạy khi mất mạng sau khi gia đình chủ động lưu tài nguyên, chỉ báo sẵn sàng khi mọi tệp bắt buộc đã lưu và khớp hash, và nhận bản mới mà không chen ngang bài đang làm.

## Requirements

### Requirement: Thêm ra màn hình chính
Bản build SHALL có web app manifest (tên "Little Explorer", `start_url` "/", hiển thị standalone, biểu tượng 192 và 512 px) và biểu tượng cho iOS, để thêm được ra màn hình chính.

#### Scenario: Đọc manifest
- **WHEN** trình duyệt tải trang chủ của bản build
- **THEN** trang liên kết `/manifest.webmanifest` có `name` "Little Explorer", `display` "standalone" và hai biểu tượng PNG tồn tại

### Requirement: Danh sách tài nguyên có hash
Mỗi bản build SHALL sinh `/asset-manifest.json` gồm mã build và, cho mọi tệp của khung app và mọi tranh/MP3 dưới `/content/`, đường dẫn, kích thước và SHA-256. Build MUST thất bại nếu một tệp nội dung mà bài dùng không có trong bản build.

#### Scenario: Bốn bản nghe có trong danh sách
- **WHEN** đọc `/asset-manifest.json` của bản build
- **THEN** có bốn MP3 của đề và `sound-check.mp3`, mỗi tệp có `sha256` 64 ký tự hex và kích thước bằng tệp thật

### Requirement: Lưu để dùng offline
Device check SHALL có nút "Save for offline use" tải mọi tệp nội dung trong danh sách, kiểm SHA-256 từng tệp trước khi lưu, hiện tiến độ "Saving x of y", và bỏ qua tệp đã lưu đúng hash. Tệp sai hash MUST NOT được lưu và MUST làm kết quả là "Some files could not be saved. Try again later." App MUST NOT tự tải toàn bộ tranh/MP3 khi chưa bấm nút.

#### Scenario: Tệp sai hash
- **WHEN** một MP3 tải về có nội dung khác hash trong danh sách
- **THEN** tệp đó không được lưu, kết quả ghi "Some files could not be saved. Try again later." và nhật ký có một sự kiện lưu offline lỗi

### Requirement: Chỉ báo Ready offline khi đủ
Device check SHALL ghi "Ready offline" chỉ khi service worker đang điều khiển trang, khung app của đúng mã build đang chạy đã lưu đủ, và mọi tệp nội dung đã lưu với hash khớp danh sách hiện tại; nếu không MUST ghi "Not ready offline" kèm lý do ngắn. Khi trình duyệt không hỗ trợ service worker, MUST ghi "This browser can’t work offline." và không hứa chạy khi mất mạng.

#### Scenario: Sau khi lưu đủ
- **WHEN** bấm "Save for offline use" và mọi tệp lưu xong
- **THEN** dòng offline ghi "Ready offline"

#### Scenario: Bản mới đổi một tranh
- **WHEN** bản mới thay nội dung một tranh mà máy chưa lưu lại
- **THEN** dòng offline ghi "Not ready offline" cho tới khi bấm "Save for offline use" lần nữa

### Requirement: Chạy khi mất mạng
Sau "Ready offline", khi mất mạng và mở lại hay tải lại trang, app SHALL mở được, tiếp tục bài dở, hiện tranh và phát được MP3 kể cả từ giữa bài (yêu cầu theo khoảng byte).

#### Scenario: Mất mạng sau Ready offline (U07)
- **WHEN** thiết bị đã "Ready offline", mất mạng, tải lại trang và mở chặng nghe của Mock Test 1 đang dở
- **THEN** Garden và chặng mở ra, tranh hiện, bài nghe phát được từ vị trí đã lưu

### Requirement: Cập nhật không chen ngang
Bản mới SHALL chỉ có hiệu lực khi trang được tải lại hay mở lại; app MUST NOT tự tải lại trang, kể cả khi có bản mới, nên bài đang làm (kể cả đề tính giờ) không bị ngắt. Dữ liệu học trong localStorage MUST giữ nguyên qua cập nhật.

#### Scenario: Deploy trong lúc thi
- **WHEN** Mây đang làm Mock Test 1 "40 min" và một bản mới được deploy
- **THEN** trang đang mở không tự tải lại, Mây làm tiếp và nộp được; lần mở sau chạy bản mới với lượt đã nộp giữ nguyên

#### Scenario: Một tab duy nhất hoặc app màn hình chính
- **WHEN** thiết bị chỉ có một tab (hoặc app màn hình chính) đã "Ready offline" với bản cũ, một bản mới được deploy và trang được tải lại khi có mạng
- **THEN** trang chạy bản mới, service worker của bản mới điều khiển trang mà không chờ đóng tab và không tự tải lại, và khi mất mạng trang mở bản mới đã lưu

### Requirement: Không gửi dữ liệu
Service worker MUST chỉ xử lý yêu cầu GET cùng origin, MUST NOT gửi dữ liệu học hay nhật ký ra mạng, và MUST NOT lưu dữ liệu học vào Cache Storage.

#### Scenario: Yêu cầu khác origin
- **WHEN** trang yêu cầu một địa chỉ khác origin
- **THEN** service worker không chặn hay lưu yêu cầu đó

### Requirement: Gói Coach dùng offline
Khi phụ huynh đã tải model, service worker MUST trả các tệp `/models/` và `/assets/speaking/` từ Cache Storage khi không có mạng; bản app mới cài đặt MUST tự lưu chunk Coach của chính nó nếu máy đã có gói model; service worker MUST NOT xoá gói model.

#### Scenario: Mở lại offline
- **WHEN** model đã Ready, máy mất mạng và trang được tải lại
- **THEN** Coach nhận dạng được bằng gói đã lưu

#### Scenario: Deploy mới khi đã tải model
- **WHEN** một bản mới được deploy và thiết bị có mạng tải lại trang
- **THEN** chunk Coach của bản mới được lưu, gói model cũ vẫn dùng được

### Requirement: Ready offline tính cả Coach
Khi có hồ sơ bật Coach trên máy, trạng thái "Ready offline" MUST chỉ hiện khi gói model đã chọn, runtime WASM và chunk Coach cũng đã lưu và khớp SHA-256.

#### Scenario: Coach bật nhưng chưa tải model
- **WHEN** một hồ sơ bật Coach và model chưa tải
- **THEN** Device check không báo "Ready offline"

### Requirement: Bộ đề mới dùng được offline
"Save for offline use" SHALL lưu mọi tranh và MP3 của các bộ đề mới theo SHA-256 trong danh sách tài nguyên, không tải trước khi bố mẹ bấm. Sau khi lưu, mất mạng MUST vẫn mở trọn mọi phần và phát trọn track; bản build mới MUST NOT làm hỏng bản nháp cũ và MUST NOT tự tải lại trang.

#### Scenario: Thi khi mất mạng (E12)
- **WHEN** bố mẹ đã lưu offline, tắt mạng, rồi Mây làm `mock-test-5-english`
- **THEN** mọi tranh hiện và cả hai track phát trọn
