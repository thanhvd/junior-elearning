# mock-pack-release-gate Specification

## Purpose

Điều kiện và thủ tục để các bộ đề Mock Test 3–7 rời nhánh riêng vào bản phát hành công khai: kiểm tự động, cổng nội dung và pilot, ký quyền dữ liệu công khai, merge có owner duyệt và rollback.

## Requirements

### Requirement: Chỉ phát hành bộ đã duyệt đủ
Một bộ đề SHALL chỉ hiện trong danh mục khi mọi ý và thẻ đã duyệt, có hai gói nghe mới hợp lệ, kiểm C01–C11 và E01–E15 pass, review media và pilot đã ký. Bộ thiếu bất kỳ điều kiện nào MUST ở trạng thái nội bộ/hold và MUST NOT được gắn "Finished" hay phát hành.

#### Scenario: Bộ thiếu pilot
- **WHEN** bộ 6 chưa có chữ ký review media
- **THEN** bộ 6 không hiện trong khu "New mock tests" của bản phát hành

### Requirement: Ký quyền dữ liệu công khai trước khi merge
Trước khi nhánh bộ đề vào `main`, owner SHALL ký danh sách mọi tệp mới vào bản build (tranh, MP3 với giọng và giấy phép, JSON có khoá) và xác nhận không có tệp nào từ `docs/`. Chưa ký MUST NOT merge.

#### Scenario: Chưa ký
- **WHEN** acceptance.md chưa có chữ ký quyền công bố
- **THEN** bước merge vào `main` không được thực hiện

### Requirement: Merge có duyệt, kiểm live và quay lại được
Việc đưa bộ đề vào `main` SHALL là merge nhánh (không force-push, không bỏ hook) sau khi owner duyệt và `release-check` pass, rồi kiểm bản live khớp bản build. Lỗi sau deploy MUST quay lại bản trước theo quy trình deploy sẵn có mà không xoá dữ liệu trên thiết bị.

#### Scenario: Quay lại
- **WHEN** bản live sau merge có lỗi chặn
- **THEN** quy trình rollback của `deploy/README.md` đưa site về bản trước và bản nháp, lượt làm của bé còn nguyên
