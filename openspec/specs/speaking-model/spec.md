# speaking-model Specification

## Purpose
Gói model Speaking Coach (Whisper tiny.en/base.en q8 + runtime ONNX Runtime Web) được pin theo revision và SHA-256, tải khi build vào `/models/` cùng origin, có giấy phép kèm theo, nằm trong ngân sách tải PHASE-6 §2.3, ngoài app shell, cùng chính sách thiết bị có phiên bản (PHASE-6 mốc 6.1).

## Requirements

### Requirement: Gói model được pin và kiểm hash
Mỗi tệp model và runtime WASM mà app dùng MUST được liệt kê trong `speaking-models.lock.json` với model id, revision là SHA commit, đường dẫn, kích thước và SHA-256; build MUST dừng khi một tệp thiếu hoặc sai SHA-256, và MUST NOT commit tệp model vào git.

#### Scenario: Tệp sai hash
- **WHEN** một tệp trong `public/models/` bị sửa và chạy `npm run build`
- **THEN** script tải lại tệp theo revision pin; nếu không tải được, build thoát mã khác 0 và nêu tên tệp

#### Scenario: Có đủ tệp, không mạng
- **WHEN** `public/models/` có đủ tệp đúng hash và máy không có mạng
- **THEN** `npm run build` thành công

### Requirement: Tài nguyên model cùng origin
Model, tokenizer, cấu hình và runtime WASM MUST được phục vụ dưới `/models/` của chính site; app và harness MUST NOT yêu cầu tài nguyên từ huggingface.co hay CDN khi chạy.

#### Scenario: Harness benchmark
- **WHEN** harness nạp model và nhận dạng các fixture
- **THEN** mọi yêu cầu mạng đều cùng origin

### Requirement: Giấy phép được kiểm
Mỗi dependency và model dùng cho Speaking Coach MUST có giấy phép được ghi trong `licences.md` ở đúng phiên bản/revision pin, và tệp giấy phép của model MUST đi kèm gói trong `dist/models/`.

#### Scenario: Gói build
- **WHEN** `npm run build` xong
- **THEN** mỗi thư mục model trong `dist/models/` có tệp giấy phép

### Requirement: Ngân sách tải
Tổng byte model nhẹ cộng runtime MUST ≤ 120 MiB và model đầy đủ cộng runtime MUST ≤ 250 MiB, tính từ lock.

#### Scenario: Kiểm manifest
- **WHEN** chạy test của `modelManifest`
- **THEN** tổng byte mỗi gói nằm trong ngân sách

### Requirement: Chính sách thiết bị có phiên bản
`src/speaking/policy.json` MUST có `policyVersion` và chính sách theo lớp thiết bị (model đề xuất, thứ tự backend, timeout, `autoEligible`); lớp chưa đạt mục tiêu benchmark MUST có `autoEligible: false` (tự chấm tắt) nhưng vẫn cho thu, nghe lại và đánh giá của người lớn. `autoEligible: true` chỉ là điều kiện cần (lớp đạt tốc độ), không bao giờ đủ: phán định tự động MUST cần thêm rubric đã duyệt và một mục `cohorts` đã hiệu chỉnh (model + kiểu rubric + thiết bị).

#### Scenario: Lớp thiết bị chưa đạt
- **WHEN** một lớp thiết bị có `autoEligible: false`
- **THEN** Coach trên lớp đó không đưa ra phán định tự động

#### Scenario: Lớp đạt tốc độ nhưng chưa có cohort
- **WHEN** một lớp thiết bị có `autoEligible: true` và `cohorts` rỗng
- **THEN** Coach trên lớp đó không đưa ra phán định tự động (Needs a check hoặc Parent check)

### Requirement: Model không thuộc app shell
`asset-manifest.json` MUST liệt kê tệp dưới `/models/` trong nhóm `speaking` riêng, không trong `shell`, để service worker không tải trước model khi cài.

#### Scenario: Sau build
- **WHEN** `npm run build` xong
- **THEN** `shell` của `dist/asset-manifest.json` không có URL bắt đầu bằng `/models/` và `speaking` có đủ tệp của lock kèm SHA-256
