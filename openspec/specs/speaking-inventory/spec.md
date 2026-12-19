# speaking-inventory Specification

## Purpose
Danh sách máy đọc được của mọi item Speaking thật (27 deck, 320 item so với baseline PHASE-6 §4.1), mỗi item có chính sách đánh giá rõ (mặc định `manual`), cùng feature flag Speaking Coach cấp app (mặc định Off) và contract tương thích với dữ liệu, backup Phase 1–5 (PHASE-6 mốc 6.0).

## Requirements

### Requirement: Danh sách item Speaking thật
App MUST dựng được danh sách mọi item Speaking của 27 deck (P1, P2C, P2N, P2T, PW01–PW12, P3, P4, P4R, P5B, P5M, P5W, P5D, P6, PC1–PC3) từ dữ liệu nội dung hiện có, mỗi item có `itemId` duy nhất, deck, `sourceRef` và cờ có nằm trong 9 thẻ Speaking của Garden Quest hay không, và MUST báo chênh lệch so với baseline 320 thẻ của PHASE-6 §4.1 theo từng deck.

#### Scenario: Đối chiếu baseline
- **WHEN** chạy test inventory trên nội dung hiện tại
- **THEN** tổng là 320, PW có 207 ô theo 12 deck, PC có 15 câu, P4R có 5 thẻ và danh sách chênh lệch rỗng

#### Scenario: Deck lệch baseline
- **WHEN** một deck có số item khác bảng §4.1 (ví dụ P4R chỉ có 4)
- **THEN** danh sách chênh lệch có đúng deck đó với số baseline và số thật

#### Scenario: Item trùng
- **WHEN** hai item có cùng `itemId`
- **THEN** kiểm tra báo lỗi có mã và tên item

### Requirement: Mọi item có chính sách đánh giá
Mỗi item trong inventory MUST có chính sách đánh giá rõ ràng; item chưa có rubric đã duyệt MUST là `manual` (không tự chấm).

#### Scenario: Item chưa có rubric
- **WHEN** một item không có rubric đã duyệt
- **THEN** chính sách của nó là `mode: 'manual'`, `status: 'draft'`

### Requirement: Feature flag cấp app
App MUST có một feature flag Speaking Coach trong `src/speaking/policy.json`, mặc định Off; khi Off, mọi màn, luồng, bản ghi và mẫu số Phase 1–5 MUST giống baseline và app MUST NOT gọi `getUserMedia`.

#### Scenario: Flag Off
- **WHEN** flag Off và bé làm một vòng nói trong Practice Garden, một chặng Garden Quest và mở Parent Hub
- **THEN** giao diện như trước Phase 6, localStorage không có khóa `:speak:` hay `:coach`, và không có yêu cầu quyền micro

### Requirement: Backup cũ vẫn đọc được
Tệp backup tạo trước Phase 6 MUST qua kiểm tra và khôi phục như trước.

#### Scenario: Fixture baseline
- **WHEN** mở `e2e/fixtures/p6-baseline-backup.json` bằng bộ đọc backup hiện hành
- **THEN** tệp hợp lệ và số hồ sơ, bản ghi giữ nguyên
