# today-plan Specification

## Purpose
Cho bé một điểm vào duy nhất: khối Today chọn đúng một việc nên làm tiếp và một kế hoạch ngắn 5 bước, tính lại từ bài dở, bản ghi đã nộp và lượt ôn, không tự mở bài và không gây áp lực chuỗi ngày.

## Requirements

### Requirement: Một nút chính theo thứ tự ưu tiên
Khối "Today" SHALL có đúng một nút chính, chọn theo thứ tự: (1) đề tính giờ đang chạy chưa hết hạn → "Continue test" kèm tên đề và số phút còn lại; (2) bài dở khác (đề không giờ, Discovery Garden, lượt luyện, chặng quest) có `updatedAt` mới nhất → "Continue" kèm tên bài và tiến độ; (3) kế hoạch hôm nay còn bước → "Start today’s plan"; (4) không còn gì → "All done for today!" và không có nút chính.

#### Scenario: Đề tính giờ được ưu tiên
- **WHEN** Mây có Mock Test 1 "40 min" còn 25 phút và một lượt E8 dở sửa sau đó
- **THEN** nút chính là "Continue test" ghi "Mock Test 1 · 25 min left" và mở đề tại câu đã dừng, không qua màn Get ready

#### Scenario: Bài dở gần nhất
- **WHEN** Mây có Discovery Garden dở (9:00) và PW01 lượt 2 dở (9:05), không có đề tính giờ
- **THEN** nút chính là "Continue" ghi tên PW01 lượt 2 và mở thẻ đã dừng

#### Scenario: Đề hết hạn khi vắng mặt
- **WHEN** Mây vào lại sau khi hạn 40 phút của Mock Test 1 đã qua
- **THEN** đề được chốt đúng một lần ở mốc hết giờ trước khi khối Today hiện, và nút chính không phải "Continue test"

### Requirement: Xem mọi bài dở
Khi có từ hai bài dở trở lên, khối Today SHALL có nút "See all" liệt kê mọi bài dở của hồ sơ, mỗi dòng có tên và tiến độ, chạm mở đúng chỗ đã dừng. Chọn bài khác MUST NOT hủy hay sửa bản nháp nào.

#### Scenario: Ba bài dở
- **WHEN** Mây có Mock Test 2, E8 và chặng Word Hunt đang dở rồi bấm "See all"
- **THEN** ba dòng hiện ra; mở Mock Test 2 rồi quay lại, hai bản nháp còn lại không đổi

### Requirement: Kế hoạch ngắn từ bằng chứng
Khối Today SHALL hiện "Today’s plan" gồm tối đa 5 bước theo thứ tự: tối đa 2 bước cần sửa (thẻ Try again của danh sách ôn, cũ nhất trước, rồi lượt luyện chứa thẻ cần luyện), 1 lượt chưa gặp, 1 thẻ Memory check đến hạn, và 1 lượt nói khi chơi cùng bố mẹ; thiếu nhóm nào thì bù bằng lượt chưa gặp rồi mục đến hạn khác. Mỗi bước MUST ghi lý do bằng chữ (ví dụ "Try again · Wrong answer") và mở hoạt động sẵn có. Kế hoạch MUST NOT lặp một mục hay một lượt.

#### Scenario: Năm lỗi trở lên
- **WHEN** Mây có 6 thẻ Try again và 1 thẻ Memory check đến hạn
- **THEN** kế hoạch có 2 bước Try again cũ nhất, 1 lượt chưa gặp, 1 bước Memory check, không bước nào trùng mục

#### Scenario: Chạm bước Try again
- **WHEN** Mây chạm bước "Try again · Wrong answer" của ô Science
- **THEN** thẻ ôn của đúng ô đó mở ra như trong My review list, điểm quest gốc không đổi

### Requirement: Kế hoạch khi chưa có dữ liệu
Khi hồ sơ chưa có bản ghi đã nộp, lượt ôn hay bài dở, kế hoạch SHALL có đúng một bước: lượt đầu của "Find the picture" khi chơi một mình, hoặc lượt đầu của "About Me" khi chơi cùng bố mẹ, và nút chính là "Start today’s plan".

#### Scenario: Hồ sơ mới
- **WHEN** hồ sơ mới vào Garden
- **THEN** khối Today có nút "Start today’s plan" và một bước "Find the picture"

### Requirement: Tự chơi hoặc cùng bố mẹ
Khối Today SHALL có lựa chọn "On my own" (mặc định) và "With a grown-up". Khi "On my own", kế hoạch MUST NOT có lượt chứa thẻ nói hay thẻ cần người lớn đánh giá. Lựa chọn MUST chỉ đổi kế hoạch, không đổi bản ghi hay điểm.

#### Scenario: Đổi chế độ
- **WHEN** Mây có thẻ nói P6-02 ở Finish later và chuyển sang "With a grown-up"
- **THEN** kế hoạch có thêm một bước nói ở cuối; chuyển lại "On my own" thì bước đó biến mất

### Requirement: Xong việc hôm nay
Khi hồ sơ đã có ít nhất một bản ghi hoặc lượt ôn trong ngày (theo giờ thiết bị) và không còn thẻ Try again hay Memory check đến hạn, khối Today SHALL hiện "All done for today! Pick anything you like." và không có nút chính. Ứng dụng MUST NOT đếm hay hiện chuỗi ngày liên tục.

#### Scenario: Xong một lượt, không còn gì cần sửa
- **WHEN** Mây chốt lượt E5 hôm nay và danh sách ôn trống
- **THEN** khối Today ghi "All done for today! Pick anything you like." và các khối bên dưới vẫn mở được

### Requirement: Không tự mở, không phát âm thanh
Khối Today MUST NOT tự mở bài, tự phát âm thanh hay giọng đọc khi vào màn, và SHALL được tính lại khi vào Garden, đổi người chơi, chốt một lượt hoặc trang hiện lại.

#### Scenario: Vào Garden
- **WHEN** Mây chọn hồ sơ và Garden hiện ra
- **THEN** không có âm thanh nào phát và không màn bài nào tự mở

### Requirement: Riêng từng hồ sơ
Khối Today SHALL chỉ dùng dữ liệu của hồ sơ đang chọn.

#### Scenario: Đổi người chơi
- **WHEN** Mây có đề tính giờ đang chạy, đổi sang Nắng là hồ sơ mới
- **THEN** khối Today của Nắng có "Start today’s plan", không nhắc tới đề của Mây

### Requirement: CTA Speaking từ phiên thật
Khi Coach dùng được, Today/Home MUST hiện "Continue speaking" khi có vòng Coach dở và "Review speaking" khi có thẻ Coach cần ôn (partial, retry, uncertain); khi flag hay consent tắt, MUST NOT hiện CTA AI nào.

#### Scenario: Có vòng dở
- **WHEN** bé đã Save & exit giữa vòng Coach
- **THEN** Today có "Continue speaking" mở đúng vòng đó
