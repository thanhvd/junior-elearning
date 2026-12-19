# attempt-submission Specification

## Purpose

Cho bé xem lại trước khi nộp, nộp mỗi lượt đúng một lần thành một bản ghi không bao giờ đổi, giữ bài dở khi không lưu được, và làm lại bằng một lượt mới có liên kết về lượt cũ.

## Requirements

### Requirement: Màn Check your answers
Màn soát bài (tiêu đề "Check your work") SHALL liệt kê mọi chặng theo số thứ tự liên tục ("1. Listen and draw lines") với số ý đã làm trên tổng số ý, và một câu: "All done! Ready to finish?" khi đủ ý, hoặc "N left. Tap a task to go back." khi còn thiếu. Chạm một dòng MUST mở ý trống đầu tiên của chặng đó, hoặc ý đầu khi đã đủ. Màn MUST có nút "Finish test" và "Back", MUST NOT hiện đúng sai hay đáp án, và mở màn MUST dừng âm thanh.

#### Scenario: Xem trước khi còn thiếu
- **WHEN** bé đã làm 7/15 ý và bấm "Review my answers" ở Garden
- **THEN** màn hiện 1. Listen and Match 1/5, 2. Listen and Colour 1/5, 3. Spell the Word 1/1, 4. Label the Plant 4/4 và câu "8 left. Tap a task to go back."

#### Scenario: Quay lại một chặng
- **WHEN** bé chạm Listen and Match trên màn này
- **THEN** chặng Listen and Match mở ở câu đầu tiên còn trống

#### Scenario: Đủ ý không tự nộp
- **WHEN** bé làm đủ 15 ý
- **THEN** không có bản ghi kết quả nào được tạo cho tới khi bé xác nhận "Finish"

#### Scenario: Soát Mock Test 1
- **WHEN** bé đã làm 3 ý Mock Test 1 và mở "All tasks"
- **THEN** màn có 9 dòng đánh số 1–9, dòng đầu bắt đầu bằng "1. Listen and draw lines", và câu "45 left. Tap a task to go back."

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

### Requirement: Xác nhận trước khi nộp
Bấm "Finish test" SHALL mở hộp "Finish test?" với câu "N questions left. Once you finish, you can’t change your answers." (hoặc "All questions answered. Once you finish, you can’t change your answers."), nút "Finish" và "Go back". Chỉ "Finish" mới nộp. "Go back" MUST trở về màn soát bài mà không ghi gì.

#### Scenario: Mở hộp rồi hủy (T15)
- **WHEN** bé bấm "Finish test" rồi "Go back", sửa một ý, rồi đóng màn soát bài
- **THEN** chưa có bản ghi kết quả, không đáp án nào bị hé lộ, và ý vừa sửa được lưu

#### Scenario: Nộp Mock Test 1 với ba ý (§2 bước 5)
- **WHEN** bé chỉ nối Alice đúng người, tô cặp màu red và xếp đủ "duck", rồi "Finish test" → "Finish"
- **THEN** kết quả là 3/48 với 45 ý bỏ trống, Listening 2/10, Reading & Writing 1/38

### Requirement: Bản ghi có chế độ và lý do nộp
Bản ghi kết quả của đề thi thử SHALL lưu chế độ ("untimed" hoặc "timed"), `deadlineAt` khi có giờ, lý do nộp ("finished" khi bé bấm Finish, "time-up" khi hết giờ) và cờ sự cố âm thanh khi lượt có lỗi bài nghe. Khi lý do là "time-up", thời điểm nộp MUST bằng `deadlineAt`.

#### Scenario: Bản ghi khi hết giờ
- **WHEN** một lượt Mock Test 1 "40 min" hết giờ
- **THEN** bản ghi có chế độ "timed", lý do "time-up" và thời điểm nộp bằng `deadlineAt`

#### Scenario: Bản ghi có sự cố âm thanh
- **WHEN** lượt Mock Test 2 đã ghi một lỗi bài nghe và bé bấm Finish
- **THEN** bản ghi có lý do "finished" và cờ sự cố âm thanh

### Requirement: Bản ghi lượt luyện tập
Bản ghi của lượt luyện tập SHALL có đủ trường của bản ghi kết quả, chế độ `practice`, mã bài, số lượt, `sourceAttemptId` khi lượt được mở từ một kết quả đề, và bản chụp từng thẻ theo thứ tự: mã, lời nhắc, tranh (đường dẫn), câu trả lời lần đầu và lần cuối, đáp án hoặc câu mẫu, trạng thái, người đánh giá và đã mở mẫu hay chưa. Bản ghi MUST được ghi qua cùng đường nộp một lần, ghi bản ghi trước bản nháp.

#### Scenario: Bản chụp thẻ tự sửa
- **WHEN** bé chọn "is" cho E8-01, bấm Check, đổi thành "are", bấm Check, rồi chốt lượt
- **THEN** bản ghi có dòng E8-01 với lần đầu "is", lần cuối "are", đáp án "are", trạng thái Corrected

#### Scenario: Chốt hai lần (QA11)
- **WHEN** bé bấm "See my results" hai lần liên tiếp hoặc ở hai tab
- **THEN** chỉ có một bản ghi cho `attemptId` đó và tab kia hiện "This page is out of date. Reload to keep going."

### Requirement: Dòng kết quả mang mã ý
Mỗi dòng trong bản ghi kết quả mới SHALL mang mã ý của câu đó (`id`), cạnh nhãn, câu trả lời, đáp án và trạng thái. Bản ghi cũ không có mã MUST vẫn mở và hiện được như trước.

#### Scenario: Bản ghi Mock Test 1 mới
- **WHEN** bé nộp Mock Test 1
- **THEN** dòng đầu của nhóm M1.R4 có `id` "M1.R4.01"

#### Scenario: Bản ghi trước Phase 4
- **WHEN** mở kết quả một lượt Science Mini Test nộp trước khi có mã trên dòng
- **THEN** màn kết quả hiện đủ các dòng như trước, không lỗi

### Requirement: Bản ghi chặng Garden Quest
Chốt một chặng Garden Quest SHALL tạo một bản ghi qua cùng đường nộp một lần (ghi bản ghi trước bản nháp), có `attemptId` riêng, chế độ `quest`, mã hành trình, số thứ tự hành trình, số chặng, mã blueprint, seed, phần bản chụp của chặng và `contentVersion` của bản chụp. Chặng 1–5 MUST có dòng từng ý như bản ghi đề; chặng 6–7 MUST có bản chụp từng thẻ như bản ghi lượt luyện. Bản ghi MUST bất biến.

#### Scenario: Bản ghi chặng Science
- **WHEN** Mây chốt Science của hành trình 1 với 3 đúng, 1 sai, 26 trống
- **THEN** có một bản ghi chế độ `quest`, chặng 5, hành trình 1, điểm 3/30, 1 sai, 26 trống, dòng S.A3.01 có `id` "S.A3.01"

#### Scenario: Bản ghi chặng Speaking
- **WHEN** Mây chốt Speaking với thẻ "P5M-02+P5W-03" With help do Parent
- **THEN** bản ghi có dòng thẻ mã "P5M-02+P5W-03", trạng thái With help, người đánh giá Parent, và không có điểm
