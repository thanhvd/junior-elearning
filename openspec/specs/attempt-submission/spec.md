# attempt-submission Specification

## Purpose

Cho bé xem lại trước khi nộp, nộp mỗi lượt đúng một lần thành một bản ghi không bao giờ đổi, giữ bài dở khi không lưu được, và làm lại bằng một lượt mới có liên kết về lượt cũ.

## Requirements

### Requirement: Màn Check your answers
Màn "Check your answers" SHALL liệt kê bốn chặng với số ý đã làm trên tổng số ý, và một câu: "Ready to see your score?" khi đủ 15 ý, hoặc "You skipped N questions. Tap a game to go back." khi còn thiếu. Màn MUST có nút "Finish" và "Back", MUST NOT hiện đúng sai hay đáp án, và mở màn MUST dừng âm thanh.

#### Scenario: Xem trước khi còn thiếu
- **WHEN** bé đã làm 7/15 ý và bấm "Review my answers" ở Garden
- **THEN** màn hiện Listen and Match 1/5, Listen and Colour 1/5, Spell the Word 1/1, Label the Plant 4/4 và câu "You skipped 8 questions. Tap a game to go back."

#### Scenario: Quay lại một chặng
- **WHEN** bé chạm Listen and Match trên màn này
- **THEN** chặng Listen and Match mở ở câu đầu tiên còn trống

#### Scenario: Đủ ý không tự nộp
- **WHEN** bé làm đủ 15 ý
- **THEN** không có bản ghi kết quả nào được tạo cho tới khi bé bấm "Finish"

### Requirement: Xem trước không tạo kết quả
Mở hoặc đóng màn "Check your answers" SHALL không ghi gì vào lưu trữ. Khi nộp, kết quả MUST dùng câu trả lời cuối cùng của bản nháp.

#### Scenario: Xem trước rồi sửa (P12)
- **WHEN** bé mở "Check your answers", bấm "Back", đổi ô 2 từ stem thành leaf rồi mới bấm "Finish"
- **THEN** trước khi bấm "Finish" chưa có bản ghi kết quả, và kết quả ghi ô 2 là leaf

### Requirement: Nộp đúng một lần
Mỗi `attemptId` SHALL có nhiều nhất một bản ghi kết quả, lưu ở `hk1:v1:{profileId}:attempt:{attemptId}`. Bấm "Finish" MUST khóa nút ngay. Mọi lần nộp tiếp theo cho cùng `attemptId` MUST NOT tạo bản ghi mới hay ghi đè bản ghi đã có.

#### Scenario: Bấm Finish hai lần thật nhanh (P14)
- **WHEN** bé bấm "Finish" hai lần liên tiếp
- **THEN** chỉ có một bản ghi kết quả và "My results" có đúng một lượt

### Requirement: Bản ghi kết quả bất biến
Bản ghi kết quả SHALL chứa `attemptId`, `profileId`, `testId`, `contentVersion`, `parentAttemptId` khi có, `startedAt`, `submittedAt`, câu trả lời, trạng thái từng ý, điểm và bản chụp chữ của từng câu, câu trả lời và đáp án lúc nộp. Sau khi lưu được, bản ghi MUST NOT bị sửa. Bản nháp của lượt đó MUST chuyển sang đã nộp và chỉ đọc.

#### Scenario: Tải lại sau khi nộp (P14)
- **WHEN** bé nộp, tải lại trang và chọn lại hồ sơ
- **THEN** Garden có nút "Start", lượt đã nộp không mở lại để sửa và bản ghi kết quả giữ nguyên

### Requirement: Ghi bản ghi trước bản nháp
Khi nộp, hệ thống SHALL ghi bản ghi kết quả trước, rồi mới đánh dấu bản nháp là đã nộp. Khi mở hồ sơ, bản nháp đang làm mà `attemptId` đã có bản ghi kết quả MUST được coi là đã nộp.

#### Scenario: Bản nháp chưa kịp đánh dấu
- **WHEN** thiết bị có bản ghi kết quả cho `attemptId` X nhưng bản nháp X vẫn ghi đang làm
- **THEN** Garden có nút "Start" và "My results" có lượt X

### Requirement: Lỗi ghi khi nộp
Khi không ghi được bản ghi kết quả, hệ thống SHALL vẫn hiện kết quả trong trang, kèm cảnh báo "Your score is not saved on this device yet." và nút "Save again". Bản nháp trên thiết bị MUST vẫn ở trạng thái đang làm cho tới khi ghi được. Hệ thống MUST NOT báo đã lưu khi chưa ghi được.

#### Scenario: Bộ nhớ đầy khi nộp (P15)
- **WHEN** mọi lần ghi đều lỗi và bé bấm "Finish"
- **THEN** kết quả hiện ra cùng cảnh báo và nút "Save again", "My results" trong phiên này có lượt đó, và sau khi tải lại bản nháp vẫn còn câu trả lời đã lưu trước đó

#### Scenario: Lưu lại thành công
- **WHEN** bộ nhớ ghi được trở lại và bé bấm "Save again"
- **THEN** bản ghi kết quả được lưu, bản nháp chuyển sang đã nộp và cảnh báo biến mất

### Requirement: Không nộp trùng giữa các tab
Khi một tab khác đã nộp hoặc đổi bản nháp của hồ sơ, bấm "Finish" SHALL không tạo bản ghi và MUST hiện thông báo "This page is out of date. Reload to keep going.".

#### Scenario: Hai tab cùng hồ sơ (P16)
- **WHEN** tab A và tab B cùng mở bản nháp của Mây, tab A nộp, rồi tab B bấm "Finish"
- **THEN** chỉ có một bản ghi kết quả, bản ghi đó không bị đổi và tab B hiện thông báo cần tải lại

### Requirement: Làm lại tạo lượt mới
Bấm "Try again" ở màn kết quả SHALL tạo một bản nháp mới với `attemptId` mới và `parentAttemptId` là lượt đang xem, rồi mở chặng 1. Bản ghi của lượt cũ MUST giữ nguyên.

#### Scenario: Try again (P14)
- **WHEN** bé xem kết quả lượt X và bấm "Try again"
- **THEN** bản nháp mới có `attemptId` khác X, `parentAttemptId` là X, tiến độ 0/15 và bản ghi X không đổi
