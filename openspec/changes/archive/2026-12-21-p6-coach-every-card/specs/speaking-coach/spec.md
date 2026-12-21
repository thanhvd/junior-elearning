## ADDED Requirements

### Requirement: Thẻ Coach trong mọi vòng có thẻ nói
Khi Coach dùng được cho người chơi, mỗi thẻ nói chưa xong của vòng Practice (Speaking, English, Science), chặng 7 Garden Quest, phần Speaking Mock Test 3–7 và My review list MUST mở bằng thẻ Coach trong vòng (mẫu A4), với "Speak with Little Explorer" để quay lại sau khi về khung chấm tay. Khi Coach không dùng được, thẻ MUST giống trước, có "No recording".

#### Scenario: Thẻ nói English với Coach
- **WHEN** bé có Coach bật mở vòng EV1 thẻ 1
- **THEN** thẻ hiện "Tap to speak"; sau kết quả AI thẻ về khung Phase 3 để chấm, có nút "Speak with Little Explorer"

#### Scenario: Coach tắt
- **WHEN** hồ sơ chưa bật Coach và mở vòng EV1
- **THEN** thẻ tự chấm hiện "No recording" và không có "Tap to speak"

#### Scenario: Vòng trộn thẻ đóng
- **WHEN** bé mở vòng S2C có thẻ đóng và thẻ nói
- **THEN** thẻ đóng giữ khung Phase 3; danh sách "Your cards" của thẻ Coach chỉ có các thẻ nói

### Requirement: Thẻ ngoài rubric luôn chờ người lớn
Thẻ nói không có rubric đã duyệt trong 320 item (English, Science, Mock Test 3–7) MUST được đánh giá `manual` ("Parent check"): MUST NOT gửi bản ghi vào nhận dạng, MUST NOT cho kết luận tự động hay lưu chữ nói; bé vẫn nghe lại được lần nói gần nhất.

#### Scenario: Thẻ Science
- **WHEN** bé nói ở thẻ S1A-01 rồi bấm "Done speaking"
- **THEN** phản hồi là "Parent check" với "Hear myself", không có "I heard"

### Requirement: Câu hỏi tên thật không bao giờ qua nhận dạng
Thẻ hỏi tên thật (P1-01, hoặc thẻ có bank P1-01 như M3.O1) MUST NOT hiện "Tap to speak" ở bất kỳ đâu; chỉ có "Speak together" / chấm tay như hiện nay.

#### Scenario: M3.O1
- **WHEN** bé có Coach bật mở thẻ About me của Mock Test 3
- **THEN** thẻ không có "Tap to speak"
