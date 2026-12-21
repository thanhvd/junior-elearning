# data-backup Specification

## Purpose
Cho gia đình xuất hồ sơ và lịch sử học ra một tệp JSON, rồi khôi phục trên cùng hoặc máy khác sau khi xem trước, không bao giờ ghi đè hay trộn hồ sơ đang có.

## Requirements

### Requirement: Mục Backup trong Parent Hub
Parent Hub SHALL có mục "Backup" cả khi đã và chưa chọn hồ sơ. Mục MUST có "Export all family data" và "Restore from a file"; khi đã chọn hồ sơ, MUST có thêm "Export this player". Mục MUST hiện cảnh báo tiếng Anh rằng tệp có tên và lịch sử học, không được mã hoá và cần giữ ở nơi riêng tư.

#### Scenario: Máy mới chưa có hồ sơ
- **WHEN** màn chào chưa có hồ sơ nào, bố mẹ qua cổng
- **THEN** Hub có mục "Backup" với "Export all family data" và "Restore from a file", không có "Export this player"

### Requirement: Nội dung tệp sao lưu
Tệp SHALL có `format: "little-explorer-backup"`, `schemaVersion: 1`, `appVersion`, `exportedAt`, `scope` ("player" hoặc "family"), hồ sơ, và mọi bản nháp, bản ghi đã nộp, lượt ôn của các hồ sơ đó, cùng `checksum` SHA-256 của dữ liệu chuẩn hoá không gồm trường `checksum`. Tệp MUST NOT chứa tranh, âm thanh, base64, cài đặt, khóa cách ly hay dữ liệu của hồ sơ ngoài phạm vi.

#### Scenario: Xuất một bé
- **WHEN** có Mây và Nắng, bố mẹ chọn "Export this player" khi đang ở hồ sơ Mây
- **THEN** tệp có `scope: "player"`, đúng một hồ sơ Mây cùng mọi bản nháp, bản ghi, lượt ôn của Mây, và không có `profileId` của Nắng ở bất kỳ đâu

#### Scenario: Xuất cả gia đình có hai tên giống nhau (B02)
- **WHEN** có hai hồ sơ cùng tên "Mây" với mã khác nhau, bố mẹ chọn "Export all family data"
- **THEN** tệp có hai hồ sơ với hai mã, mỗi bản ghi nằm dưới đúng mã của nó

### Requirement: Tên tệp không có tên bé
Tệp tải về SHALL có tên `little-explorer-player-YYYY-MM-DD.json` hoặc `little-explorer-family-YYYY-MM-DD.json` theo ngày của thiết bị. Ứng dụng MUST NOT tự gửi tệp đi đâu.

#### Scenario: Tải tệp gia đình
- **WHEN** bố mẹ chọn "Export all family data" ngày 19/12/2026
- **THEN** trình duyệt tải `little-explorer-family-2026-12-19.json`

### Requirement: Kiểm tra trước khi xem trước
Khi chọn tệp, ứng dụng SHALL từ chối tệp lớn hơn 5 MB trước khi đọc, rồi từ chối tệp không phải JSON, sai `format`, `schemaVersion` khác 1, sai checksum, có mã hồ sơ hoặc mã bản ghi trùng lặp, có bản ghi mang `profileId` khác hồ sơ chứa nó, có liên kết `parentAttemptId`/`sourceAttemptId` trỏ sang hồ sơ khác, hoặc làm tổng số hồ sơ vượt 20. Khi từ chối, ứng dụng MUST hiện lý do ngắn bằng tiếng Anh, MUST NOT thay đổi dữ liệu hiện có và MUST NOT hiện nguyên văn chuỗi lạ trong tệp như mã HTML.

#### Scenario: Tệp hỏng, sai định dạng, phiên bản mới hơn, quá lớn (B03)
- **WHEN** lần lượt chọn tệp JSON cắt dở, tệp có `format` khác, tệp `schemaVersion: 2` và tệp 6 MB
- **THEN** mỗi lần hiện một lý do tiếng Anh ("This file is not a Little Explorer backup.", "This backup is from a newer version of the app.", "This file is too big."), và localStorage giống hệt trước khi chọn

#### Scenario: Tệp bị sửa tay
- **WHEN** một điểm số trong tệp bị sửa mà checksum giữ nguyên
- **THEN** ứng dụng hiện "This file has been changed or damaged." và không có bản xem trước

#### Scenario: Mã trùng trong chính tệp
- **WHEN** tệp có hai hồ sơ cùng mã
- **THEN** cả tệp bị từ chối, không hồ sơ nào được nhập

### Requirement: Bản xem trước
Tệp hợp lệ SHALL hiện bản xem trước: phạm vi, ngày xuất theo en-GB, phiên bản app, và mỗi hồ sơ với avatar, tên, số kết quả đã nộp, số bài dở, số lượt ôn, và "Will be added" hoặc "Will be added as a copy" kèm tên bản sao. Ứng dụng MUST NOT ghi gì cho tới khi bấm "Restore backup"; "Cancel", chọn tệp khác hoặc rời mục Backup MUST huỷ bản xem trước.

#### Scenario: Huỷ lần đầu
- **WHEN** chọn tệp hợp lệ rồi bấm "Cancel"
- **THEN** bản xem trước biến mất và localStorage giống hệt trước khi chọn

### Requirement: Khôi phục không ghi đè
Khi bấm "Restore backup", hồ sơ có mã chưa có trên máy SHALL được thêm với nguyên mã; hồ sơ trùng mã với hồ sơ đang có MUST được thêm thành bản sao có mã mới, tên "{tên} (copy)" (rút gọn để vừa giới hạn tên), và mọi bản nháp, bản ghi, lượt ôn của bản sao mang mã mới. Hồ sơ, bản nháp, bản ghi và lượt ôn đang có MUST NOT thay đổi. Ứng dụng MUST NOT ghép hồ sơ theo tên hay theo thời gian cập nhật.

#### Scenario: Nhập trên máy trống (B01)
- **WHEN** xuất Mây (2 đề đã nộp, 1 lượt luyện dở, 3 lượt ôn, 2 hạt) rồi khôi phục trên trình duyệt trống
- **THEN** có hồ sơ Mây cùng mã, My results có đúng 2 lượt với cùng điểm và đáp án, lượt luyện mở đúng thẻ đã dừng, Review plan có 3 lượt ôn, My garden có 2 hạt

#### Scenario: Trùng mã (B04)
- **WHEN** khôi phục chính tệp vừa xuất của Mây trên cùng máy
- **THEN** bản xem trước ghi "Will be added as a copy: Mây (copy)"; sau khi xác nhận có hai hồ sơ, Mây gốc không đổi một byte nào, và làm bài ở bản sao không đổi Mây gốc

### Requirement: Khôi phục toàn vẹn hoặc không gì cả
Ứng dụng SHALL ghi mọi bản ghi của các hồ sơ nhập trước, rồi mới ghi danh sách hồ sơ. Nếu một lần ghi thất bại hoặc trang đã cũ do tab khác, ứng dụng MUST xoá đúng các khóa vừa ghi trong lần khôi phục đó, giữ nguyên dữ liệu cũ và báo "Restore failed. Your players are unchanged." Khi trình duyệt không lưu được, nút "Restore backup" MUST bị chặn với lý do.

#### Scenario: Hết chỗ giữa chừng
- **WHEN** localStorage ném lỗi ở lần ghi thứ năm của lần khôi phục
- **THEN** danh sách hồ sơ không đổi, không còn khóa nào của lần khôi phục đó, và thông báo lỗi hiện ra

#### Scenario: Đóng trang giữa chừng (B05)
- **WHEN** trang bị đóng sau khi ghi một phần bản ghi nhưng trước khi ghi danh sách hồ sơ, rồi mở lại
- **THEN** app mở bình thường với đúng các hồ sơ cũ

### Requirement: Đề tính giờ sau khi khôi phục
Bản nháp đề tính giờ được khôi phục SHALL giữ nguyên hạn nộp; nếu hạn đã qua, lượt được chốt đúng một lần ở mốc hết giờ khi mở hồ sơ, không cộng thêm thời gian.

#### Scenario: Khôi phục sau hạn
- **WHEN** khôi phục một tệp có Mock Test 1 "40 min" dở với hạn đã qua rồi chọn hồ sơ đó
- **THEN** My results có đúng một lượt Mock Test 1 "Time’s up" với thời điểm nộp bằng hạn, không có "Continue test"

### Requirement: Sao lưu khi không lưu được
Khi trình duyệt không lưu được, thông báo "This browser can’t save your work…" SHALL có nút "Save a backup file" tải tệp sao lưu cả gia đình từ dữ liệu đang giữ trong trang, gồm cả phần chưa lưu được.

#### Scenario: Bộ nhớ đầy (U08)
- **WHEN** mọi lần ghi localStorage ném lỗi, Mây làm 3 ý rồi bấm "Save a backup file"
- **THEN** tệp tải về có bản nháp với 3 ý đó và app không báo đã lưu vào trình duyệt

### Requirement: Backup mang dữ liệu Speaking
Tệp backup MUST dùng `schemaVersion: 2` và chứa bản ghi `speak:` (và `speak-text:` nếu đã lưu) của hồ sơ được xuất; MUST NOT chứa âm thanh, model, cài đặt `:coach` hay transcript thô; bộ đọc MUST chấp nhận tệp v1 và v2, MUST từ chối phiên bản lớn hơn với "This backup is from a newer version of the app.", và khi khôi phục bản sao MUST đổi nhất quán mọi id hồ sơ/vòng/lần nói, giữ id item nguồn.

#### Scenario: Khôi phục bản sao
- **WHEN** khôi phục một hồ sơ đã có trên máy
- **THEN** hồ sơ "(copy)" có id hồ sơ, vòng và lần nói mới, các liên kết giữa chúng còn đúng, báo cáo Speaking giống bản gốc

#### Scenario: Tệp tương lai
- **WHEN** mở tệp có `schemaVersion: 3`
- **THEN** app từ chối với lý do và không ghi gì

### Requirement: Sao lưu các phần của bộ đề mới
Tệp sao lưu SHALL mang bản nháp, lượt nộp English/Science và lượt oral của bộ đề mới cùng contentVersion. Khôi phục MUST chỉ thêm khoá mới, không ghi đè; tệp sao lưu tạo trước các bộ mới MUST vẫn khôi phục như cũ.

#### Scenario: Sao lưu rồi khôi phục (E11)
- **WHEN** xuất sao lưu hồ sơ có lượt `mock-test-3-oral` và bản nháp `mock-test-4-science` rồi khôi phục trên máy khác
- **THEN** lượt oral và bản nháp hiện đúng, mở bằng phiên bản lúc lưu
