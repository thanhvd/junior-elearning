# speech-prompts Specification

## Purpose

Đọc to câu hỏi, câu mẫu và đáp án của thẻ luyện tập bằng giọng tiếng Anh cục bộ của trình duyệt, khi bé bấm, không gửi gì ra khỏi máy và vẫn dùng được khi máy không có giọng.

## Requirements

### Requirement: Nút nghe trên thẻ
Mỗi thẻ nói SHALL có nút "Listen to the question" đọc lời nhắc của thẻ. Sau khi mở mẫu, câu mẫu MUST có nút "Listen". Thẻ đóng đã xong MUST có nút "Listen" đọc đáp án. Giọng đọc MUST chỉ bắt đầu khi bé bấm, không tự đọc khi mở thẻ. Nghe lại MUST NOT đổi câu trả lời, mức đánh giá hay trạng thái đã mở mẫu.

#### Scenario: Nghe câu hỏi ba lần (QA02)
- **WHEN** bé bấm "Listen to the question" ba lần ở P6-01 rồi chọn "On my own"
- **THEN** thẻ ghi On my own, chưa mở mẫu, và câu mẫu chưa từng được đọc

#### Scenario: Không đọc trước đáp án
- **WHEN** bé mở thẻ E8-01 chưa Check
- **THEN** thẻ không có nút đọc đáp án

### Requirement: Chọn giọng cục bộ
Hệ thống SHALL chỉ dùng giọng tiếng Anh chạy trên máy (không dùng giọng qua mạng): ưu tiên giọng en-GB, rồi một giọng tiếng Anh cục bộ khác. Câu được đọc MUST là chữ của thẻ; dấu "/" giữa hai câu trả lời MUST được đọc thành hai câu, chỗ trống "___" MUST được đọc là khoảng ngắt.

#### Scenario: Máy có cả en-US và en-GB cục bộ
- **WHEN** máy có giọng en-US và en-GB cục bộ và bé bấm "Listen to the question"
- **THEN** giọng en-GB được dùng

#### Scenario: Chỉ có giọng mạng
- **WHEN** máy chỉ có giọng tiếng Anh qua mạng
- **THEN** hệ thống coi như không có giọng

### Requirement: Không có giọng vẫn chơi được
Khi không có giọng cục bộ, giọng báo lỗi hoặc bị ngắt giữa chừng, hệ thống SHALL hiện "Ask a grown-up to read this with you." gần nút nghe và MUST giữ nguyên thẻ, câu trả lời và mức đánh giá. Chữ của câu hỏi và câu mẫu MUST luôn hiện để người lớn đọc.

#### Scenario: Máy không có giọng (QA09)
- **WHEN** trình duyệt không có giọng tiếng Anh cục bộ và bé bấm "Listen to the question"
- **THEN** màn hiện "Ask a grown-up to read this with you." và bé vẫn chọn được mức để sang thẻ sau

#### Scenario: Lỗi giữa câu
- **WHEN** giọng báo lỗi khi đang đọc
- **THEN** màn hiện câu nhắc trên, không có giọng nào tiếp tục và kết quả thẻ không đổi

### Requirement: Giọng đọc không thu, không gửi, không lưu
Hệ thống SHALL NOT xin quyền micro, thu âm, gửi chữ hay âm thanh ra khỏi máy, hay lưu bất kỳ dữ liệu giọng nói nào. Hệ thống MUST NOT đọc tên người chơi.

#### Scenario: Không xin quyền micro
- **WHEN** bé dùng mọi nút nghe của một lượt Speaking
- **THEN** trình duyệt không hiện yêu cầu quyền micro và không có yêu cầu mạng nào được tạo ra bởi việc đọc

### Requirement: Không đọc khi đang thu
App MUST dừng mọi giọng đọc (`speechSynthesis`), MP3 và phát lại trước khi bắt đầu thu, và MUST NOT bắt đầu đọc trong lúc đang thu.

#### Scenario: Đang đọc câu hỏi thì chạm nói
- **WHEN** giọng đọc câu hỏi đang phát và bé chạm "Tap to speak"
- **THEN** giọng đọc dừng trước khi micro bắt đầu thu

#### Scenario: Chạm nghe câu hỏi khi micro đang mở
- **WHEN** micro đang mở (kể cả khi quyền còn chờ) và có lệnh đọc câu hỏi, phát MP3 hay "Hear myself"
- **THEN** không âm nào bắt đầu cho tới khi bản thu kết thúc hoặc bị hủy
