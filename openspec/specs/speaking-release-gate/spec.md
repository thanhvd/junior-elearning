# speaking-release-gate Specification

## Purpose

Tiêu chí nghiệm thu và phát hành Local Speaking Coach (PHASE-6 §11, §12): mỗi ca có bằng chứng thật, không gửi gì ra ngoài trong cả luồng, tài nguyên được dọn sau nhiều thẻ, cohort tự chấm chỉ theo số đo và ngưỡng cố định, rollout bằng flag với consent theo hồ sơ Off và rollback bằng tắt flag, không bao giờ xoá localStorage. Bằng chứng: `openspec/changes/archive/2026-12-20-p6-verification-pilot/acceptance.md`.

## Requirements

### Requirement: Nghiệm thu có bằng chứng
Trước khi Speaking Coach được bật cho một hồ sơ gia đình, mỗi ca A01–D07 của PHASE-6 §11.2 và mỗi chỉ tiêu §11.1 MUST có trong `acceptance.md` với revision, thiết bị, model/runtime, fixture, expected, actual, trạng thái và evidence; MUST NOT ghi Pass cho ca chưa chạy; kết quả trên fixture tổng hợp MUST được ghi riêng và MUST NOT thay số đo giọng thật.

#### Scenario: Ca chưa chạy
- **WHEN** một ca thủ công chưa được thực hiện
- **THEN** trạng thái là "Not run", không phải "Pass"

### Requirement: Không gửi gì ra ngoài trong cả luồng
Trong toàn bộ luồng từ mở app, bật Coach, tải model, một vòng thẻ, báo cáo đến backup, mọi request MUST cùng origin, không request nào mang âm thanh, chữ đã nghe, profileId hay tên bé; localStorage và tệp backup MUST NOT có âm thanh hay transcript thô khi chưa bật lưu chữ.

#### Scenario: Kiểm mạng tự động
- **WHEN** chạy `e2e/coach-release.spec.ts`
- **THEN** danh sách request chỉ có URL cùng origin và không có body chứa dữ liệu bé

### Requirement: Tài nguyên được dọn sau 20 thẻ
Sau 20 thẻ liên tiếp, đổi model, tắt Coach hay mất cache model giữa chừng, app MUST NOT còn track micro đang chạy, MUST NOT có quá một worker, MUST revoke mọi object URL và MUST giữ nguyên dữ liệu học.

#### Scenario: Tắt Coach giữa vòng
- **WHEN** phụ huynh tắt Coach ở thẻ 12
- **THEN** micro và worker dừng, bản ghi 11 thẻ trước còn nguyên

### Requirement: Rollout bằng flag, rollback không xoá dữ liệu
Feature flag app MUST bật trước với consent mọi hồ sơ vẫn tắt; Coach chỉ được bật cho một hồ sơ sau consent và kiểm thử; rollback MUST là tắt flag hoặc bỏ cohort tự chấm, MUST NOT xoá localStorage, và dữ liệu Speaking đã ghi MUST còn đọc được khi bật lại.

#### Scenario: Rollback
- **WHEN** flag được tắt bằng một commit
- **THEN** sau deploy không còn CTA AI, Phase 1–5 như cũ, và bật lại thì báo cáo Speaking hiện như trước

### Requirement: Cohort tự chấm theo số đo
Một họ câu MUST chỉ được tự chấm verified/partial khi đạt precision ≥ 95%, coverage ≥ 80% và 0 verified trên im lặng/ồn trên tập held-out; `retry` MUST chỉ bật khi false rejection ≤ 5%; họ không đạt MUST trả uncertain hoặc manual; ngưỡng MUST NOT bị hạ để qua nghiệm thu.

#### Scenario: Họ không đạt
- **WHEN** họ "picture-facts" có precision 88% trên giọng thật
- **THEN** họ đó không có cohort và thẻ P6 trả "I couldn't check that." hoặc Parent check
