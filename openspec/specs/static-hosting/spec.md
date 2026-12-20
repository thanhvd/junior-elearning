# static-hosting Specification

## Purpose

Phục vụ bản build tĩnh của app tại một URL HTTPS ổn định cho thiết bị gia đình, với chính sách cache, chặn lập chỉ mục và redeploy an toàn, mà không publish tài liệu nguồn.

## Requirements

### Requirement: URL ổn định qua HTTPS
App SHALL được phục vụ tại `https://junior-elearning.thanhvu.work/` với chứng chỉ hợp lệ. Truy cập bằng `http://` MUST được chuyển hướng sang `https://`.

#### Scenario: Mở trang chủ
- **WHEN** thiết bị mở `https://junior-elearning.thanhvu.work/`
- **THEN** trình duyệt nhận HTTP 200, chứng chỉ hợp lệ, và màn hình đầu của Little Explorer hiện ra

#### Scenario: Gõ địa chỉ http
- **WHEN** thiết bị mở `http://junior-elearning.thanhvu.work/`
- **THEN** máy chủ trả chuyển hướng 301 hoặc 308 sang địa chỉ `https://` tương ứng

### Requirement: Bản deploy mới có hiệu lực ngay
Tài liệu HTML gốc (`/` và `/index.html`), `/sw.js`, `/asset-manifest.json` và `/manifest.webmanifest` MUST được trả với `Cache-Control: no-cache`, và trang HTML MUST được lấy từ mạng trước bản lưu offline, để lần tải lại có mạng sau khi deploy luôn nhận bản mới.

#### Scenario: Tải lại sau deploy
- **WHEN** một bản build mới được deploy và thiết bị tải lại trang
- **THEN** trang tham chiếu các asset có hash của bản build mới

#### Scenario: Tải lại sau deploy khi đã cài offline
- **WHEN** thiết bị đã "Ready offline" với bản cũ, một bản mới được deploy và thiết bị tải lại trang khi có mạng
- **THEN** trang chạy bản mới; khi không có mạng, trang chạy bản đã lưu

### Requirement: Asset có hash được cache lâu dài
File trong `/assets/` (tên có hash nội dung) MUST được trả với `Cache-Control` có `max-age` ít nhất 1 năm và `immutable`.

#### Scenario: Tải file JS
- **WHEN** trình duyệt tải một file `/assets/*.js`
- **THEN** phản hồi có `Cache-Control` chứa `immutable` và `max-age=31536000`

### Requirement: Ảnh và âm thanh nội dung
File trong `/content/` MUST được trả với `Content-Type` đúng (ảnh, `audio/mpeg`) và được cache. MP3 MUST hỗ trợ range request để nút "Listen" phát được đoạn giữa bài.

#### Scenario: Phát đoạn giữa track
- **WHEN** trình duyệt yêu cầu `/content/discovery-garden/track-07.mp3` với header `Range: bytes=100000-`
- **THEN** máy chủ trả HTTP 206 với `Content-Type: audio/mpeg`

### Requirement: Không cho máy tìm kiếm lập chỉ mục
Mọi phản hồi MUST có header `X-Robots-Tag: noindex, nofollow`. `/robots.txt` MUST tồn tại và chặn mọi user-agent ở mọi đường dẫn.

#### Scenario: Bot đọc robots.txt
- **WHEN** gửi yêu cầu `GET /robots.txt`
- **THEN** nhận HTTP 200 với nội dung gồm `User-agent: *` và `Disallow: /`

#### Scenario: Header trên ảnh
- **WHEN** gửi yêu cầu một file trong `/content/`
- **THEN** phản hồi có `X-Robots-Tag: noindex, nofollow`

### Requirement: Chỉ publish bản build
Site MUST chỉ phục vụ những file do bản build tạo ra. Tài liệu nguồn (`docs/`, PDF, DOCX, các MP3 chưa được app dùng), mã nguồn, `.git` và file ẩn MUST NOT truy cập được.

#### Scenario: Thử đường dẫn tài liệu nguồn
- **WHEN** gửi yêu cầu `/docs/PLAN.md`, `/src/main.tsx` hoặc `/.git/config`
- **THEN** máy chủ trả HTTP 404

#### Scenario: Đường dẫn không tồn tại
- **WHEN** gửi yêu cầu một đường dẫn không có trong bản build
- **THEN** máy chủ trả HTTP 404, không trả `index.html`

### Requirement: Build lỗi không làm hỏng site đang chạy
Quy trình deploy MUST chạy test, kiểm tra kiểu và build trước; chỉ khi tất cả thành công mới thay nội dung đang phục vụ. Build hoặc test lỗi MUST để nguyên bản đang chạy.

#### Scenario: Test đỏ
- **WHEN** chạy lệnh deploy trong lúc có một test Vitest đang lỗi
- **THEN** lệnh kết thúc với mã lỗi khác 0 và site vẫn phục vụ đúng bản trước đó

### Requirement: Dữ liệu trên thiết bị được giữ qua các lần deploy
Origin của site MUST giữ nguyên (cùng scheme, host, không cổng) giữa các lần deploy để profile và lịch sử trong localStorage vẫn còn.

#### Scenario: Deploy bản mới
- **WHEN** bé đã có profile và một bài đã nộp, rồi một bản build mới được deploy
- **THEN** sau khi tải lại, profile và bài đã nộp vẫn hiện như trước

### Requirement: Tệp PWA đúng kiểu
`/manifest.webmanifest` MUST được trả với `Content-Type: application/manifest+json`, `/sw.js` với kiểu JavaScript, và `/asset-manifest.json` với `application/json`; cả ba MUST có header chung (`X-Robots-Tag`).

#### Scenario: Kiểm tra sau deploy
- **WHEN** chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`
- **THEN** có các dòng PASS cho kiểu và `no-cache` của ba tệp trên, và lệnh kết thúc mã 0

### Requirement: Chính sách nội dung của bản build
Trang HTML của bản build MUST mang Content-Security-Policy chỉ cho phép script, style, ảnh, âm thanh, manifest, worker và kết nối từ cùng origin (ảnh và âm thanh thêm `data:` và `blob:`), style nội tuyến được phép (giao diện đặt style qua thuộc tính), không cho script inline hay từ nguồn ngoài, `object-src 'none'` và `base-uri 'none'`. App MUST chạy đủ mọi màn dưới chính sách này.

#### Scenario: Script từ nguồn ngoài bị chặn
- **WHEN** bản build chạy và một script từ origin khác được chèn vào trang
- **THEN** trình duyệt chặn script đó và báo vi phạm CSP

#### Scenario: Các màn chạy dưới CSP
- **WHEN** chạy bản build qua `vite preview` và đi qua chọn hồ sơ, một chặng nghe, Parent Hub, Backup, Device check
- **THEN** không có vi phạm CSP nào trong console

#### Scenario: Kiểm tra sau deploy
- **WHEN** chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`
- **THEN** có dòng PASS cho thẻ Content-Security-Policy của trang chủ

### Requirement: Quay về bản trước không mất dữ liệu
Quy trình phát hành SHALL cho phép deploy lại một commit trước đó trên cùng origin. Bản trước MUST đọc được dữ liệu do bản mới ghi khi định dạng bản ghi và `schemaVersion` của tệp sao lưu không đổi; quy trình MUST NOT xoá localStorage hay Cache Storage của thiết bị.

#### Scenario: Rollback sau một bản lỗi
- **WHEN** bản 1.0.1 bị dừng và server deploy lại commit của bản 1.0.0
- **THEN** sau khi tải lại có mạng, thiết bị chạy bản 1.0.0, hồ sơ, bài dở và kết quả đã nộp vẫn mở được

### Requirement: Tệp model đúng kiểu và cache bất biến
Tệp dưới `/models/` MUST được trả với `Cache-Control: public, max-age=31536000, immutable`, `.wasm` là `application/wasm`, `.onnx` là `application/octet-stream`, kèm header chung.

#### Scenario: Kiểm tra sau deploy
- **WHEN** chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`
- **THEN** có dòng PASS cho kiểu và cache của một tệp `.onnx` và tệp `.wasm` runtime

### Requirement: Quyền micro và CSP tối thiểu
Mọi phản hồi MUST có `Permissions-Policy: microphone=(self), camera=(), geolocation=()`; CSP của trang MUST NOT được nới cho Coach, và chính sách cho phép biên dịch WASM (`'wasm-unsafe-eval'`) MUST chỉ gắn với script worker dưới `/assets/speaking/`, trừ khi thử trên thiết bị thật chứng minh cần thêm vào trang (ghi lại lý do).

#### Scenario: Header sau deploy
- **WHEN** chạy kiểm tra deploy
- **THEN** trang chủ có Permissions-Policy với `microphone=(self)`, CSP của trang vẫn có `script-src 'self';`, và một chunk `/assets/speaking/` có CSP chứa `'wasm-unsafe-eval'`
