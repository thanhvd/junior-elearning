# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Xác nhận trước khi nộp
Bấm "Finish test" SHALL mở hộp "Finish test?" với câu "N questions left. Once you finish, you can’t change your answers." (hoặc "All questions answered. Once you finish, you can’t change your answers."), nút "Finish" và "Go back". Chỉ "Finish" mới nộp. "Go back" MUST trở về màn soát bài mà không ghi gì.

#### Scenario: Mở hộp rồi hủy (T15)
- **WHEN** bé bấm "Finish test" rồi "Go back", sửa một ý, rồi đóng màn soát bài
- **THEN** chưa có bản ghi kết quả, không đáp án nào bị hé lộ, và ý vừa sửa được lưu

#### Scenario: Nộp Mock Test 1 với ba ý (§2 bước 5)
- **WHEN** bé chỉ nối Alice đúng người, tô cặp màu red và xếp đủ "duck", rồi "Finish test" → "Finish"
- **THEN** kết quả là 3/48 với 45 ý bỏ trống, Listening 2/10, Reading & Writing 1/38
