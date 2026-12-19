# Spec Delta

## ADDED Requirements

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
