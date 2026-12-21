# speaking-coach Specification

## Purpose
Khu Speaking Coach của Phase 6 theo `docs/PHASE-6.html`: Speaking home và các trò, thẻ Coach (Ready → Requesting → Listening → Checking → Feedback) với một hành động chính mỗi trạng thái, phản hồi và hỗ trợ, đường ra cho mọi lỗi, tóm tắt vòng, lưu và tiếp tục, Coach preview, và không có kết quả giả trong bản build.

## Requirements

### Requirement: Khu Speaking Coach theo PHASE-6.html
Khi Coach dùng được cho người chơi (flag app bật, hồ sơ đã bật, model Ready, trình duyệt hỗ trợ), app MUST có khu Speaking Coach với thanh nav "Speaking · Play · For parents · Setup" và Speaking home gồm các phần tử H01–H12 của `design-inventory.md`; "For parents" và "Setup" MUST đi qua cổng phụ huynh.

#### Scenario: Mở khu Coach
- **WHEN** bé có Coach bật mở Speaking home
- **THEN** màn có đủ phần tử H01–H12 (tiêu đề "Let’s talk, {name}!", "⚙ Speaking setup", khối "Continue speaking", ô Picture Detective, Colours & Numbers, Repeat After Me, Little Scientist, Speaking Challenge, Talk to Me, và lối tới cả 27 deck) và so ảnh `p6-home` chỉ khác prototype ở các lệch đã duyệt

#### Scenario: For parents
- **WHEN** bé bấm "For parents"
- **THEN** cổng phụ huynh hiện trước khi mở báo cáo

### Requirement: Một hành động chính mỗi trạng thái thẻ
Thẻ Coach MUST đi theo máy trạng thái Ready → Requesting → Listening → Checking → Feedback (và các cạnh hủy/lỗi của PHASE-6 §5.2), mỗi trạng thái có đúng các phần tử P01–P44 của inventory cho chế độ thật; "Skip card" MUST tắt khi đang nghe hoặc đang kiểm; không đọc câu hỏi khi đang thu; không đếm giờ khi bé chưa chạm nói.

#### Scenario: Vòng chính
- **WHEN** bé chạm "Tap to speak", nói "It's red." rồi bấm "Done speaking" ở P2C-01
- **THEN** thẻ hiện "Checking your answer…", rồi Feedback với tag "★ Verified", "Great job!", "I heard" và chữ đã nghe, "Try again" và "Next →"

#### Scenario: Hủy khi đang nghe
- **WHEN** bé bấm "Cancel" khi đang thu
- **THEN** micro dừng, thẻ về Ready và không có gì được lưu

### Requirement: Phản hồi và hỗ trợ
Feedback MUST dùng lời từ catalog English, hiện "I heard …" chỉ ở thẻ an toàn có chữ thật, cho "Hear myself", "Show an example"/"Hide example" với "Listen to the example", "Try again", và "Next →" trừ khi lỗi âm thanh; mở ví dụ trước lần đạt MUST ghi `hintBeforeAttempt`, mở sau lần đạt MUST NOT đổi kết quả đã đạt; sau 3 lần tự động liên tiếp chưa đạt, phản hồi MUST gợi ý nghe mẫu hoặc nói cùng người lớn mà không khóa thử lại.

#### Scenario: Ví dụ sau khi đạt
- **WHEN** bé đạt Verified rồi mở "Show an example"
- **THEN** kết quả vẫn là Verified không hỗ trợ

#### Scenario: Lỗi âm thanh
- **WHEN** bản thu im lặng
- **THEN** Feedback "Audio issue" với "Let's speak again." và "Move a little closer to the microphone.", không có "Next →", có "Speak together"

### Requirement: Mọi lỗi có đường ra
Khi micro bị từ chối, không có micro, model thiếu hay lỗi, thiếu bộ nhớ, trình duyệt không hỗ trợ hay không có giọng English cục bộ, thẻ MUST hiện thông báo English tương ứng của PHASE-6 §3.4 và nút "Speak together" hoặc quay lại; không bao giờ tính là sai.

#### Scenario: Từ chối quyền
- **WHEN** trình duyệt từ chối quyền micro
- **THEN** thẻ hiện "Microphone is off." và "Ask a grown-up to allow the microphone." với "Try again" và "Speak together"

### Requirement: Tóm tắt vòng
Khi xong thẻ cuối, app MUST hiện "Round finished" với "Well done, {name}! 🌱", ba ô "Verified by AI", "To practise", "Needs a check", dòng "AI-verified answers: {v} of {a} checked · {s} skipped. Pronunciation: Not available in this version.", và các nút "Play again", "Review my cards", "Home"; mẫu số MUST chỉ gồm thẻ AI kết luận được, lỗi micro MUST NOT vào mẫu số.

#### Scenario: Ví dụ §6.3
- **WHEN** vòng 5 thẻ có 2 verified, 1 partial, 1 uncertain, 1 skipped
- **THEN** tóm tắt ghi 2, 1, 1 và "2 of 3 checked · 1 skipped"

### Requirement: Lưu và tiếp tục
Mỗi lần nói có kết quả MUST được ghi một lần tại `…:speak:{attemptId}`; vòng dở MUST được lưu sau mỗi hành động xác nhận; "Save & exit" MUST lưu kết quả ở Feedback (hoặc hủy lần thu đang chạy) rồi về Speaking home; mở lại MUST về Ready của thẻ đang làm, không khôi phục âm; lỗi lưu MUST hiện "Not saved. Ask a grown-up to free some space or export a backup." và không báo đã lưu.

#### Scenario: Save & exit rồi quay lại
- **WHEN** bé làm 2 thẻ, bấm "Save & exit" rồi mở "Continue speaking"
- **THEN** vòng tiếp ở thẻ 3, trạng thái Ready

### Requirement: Coach preview
App MUST có Coach preview (mở từ Setup) dựng lại `docs/PHASE-6.html` nguyên văn, gồm thanh báo "Design preview", footer, chọn người chơi demo, "Review controls" với "Example response" và chữ "simulated"; preview MUST NOT gọi micro, tải model hay ghi localStorage.

#### Scenario: Một vòng preview
- **WHEN** phụ huynh chơi một vòng preview với các kết quả mô phỏng
- **THEN** mọi chữ của prototype có trên màn tương ứng, không có yêu cầu quyền micro, không request `/models/` và localStorage không đổi

### Requirement: Không có kết quả giả trong luồng thật
Bản build production MUST NOT có seam thay ASR hay bảng chọn kết quả mô phỏng ngoài Coach preview.

#### Scenario: Kiểm bản build
- **WHEN** tìm `__coachFakeAsr` trong `dist/`
- **THEN** không có kết quả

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
