# Spec Delta

## MODIFIED Requirements

### Requirement: Bản deploy mới có hiệu lực ngay
Tài liệu HTML gốc (`/` và `/index.html`), `/sw.js`, `/asset-manifest.json` và `/manifest.webmanifest` MUST được trả với `Cache-Control: no-cache`, và trang HTML MUST được lấy từ mạng trước bản lưu offline, để lần tải lại có mạng sau khi deploy luôn nhận bản mới.

#### Scenario: Tải lại sau deploy
- **WHEN** một bản build mới được deploy và thiết bị tải lại trang
- **THEN** trang tham chiếu các asset có hash của bản build mới

#### Scenario: Tải lại sau deploy khi đã cài offline
- **WHEN** thiết bị đã "Ready offline" với bản cũ, một bản mới được deploy và thiết bị tải lại trang khi có mạng
- **THEN** trang chạy bản mới; khi không có mạng, trang chạy bản đã lưu

## ADDED Requirements

### Requirement: Tệp PWA đúng kiểu
`/manifest.webmanifest` MUST được trả với `Content-Type: application/manifest+json`, `/sw.js` với kiểu JavaScript, và `/asset-manifest.json` với `application/json`; cả ba MUST có header chung (`X-Robots-Tag`).

#### Scenario: Kiểm tra sau deploy
- **WHEN** chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`
- **THEN** có các dòng PASS cho kiểu và `no-cache` của ba tệp trên, và lệnh kết thúc mã 0
