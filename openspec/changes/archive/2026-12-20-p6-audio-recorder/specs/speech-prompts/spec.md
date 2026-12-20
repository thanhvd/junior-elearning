# Spec Delta

## ADDED Requirements

### Requirement: Không đọc khi đang thu
App MUST dừng mọi giọng đọc (`speechSynthesis`), MP3 và phát lại trước khi bắt đầu thu, và MUST NOT bắt đầu đọc trong lúc đang thu.

#### Scenario: Đang đọc câu hỏi thì chạm nói
- **WHEN** giọng đọc câu hỏi đang phát và bé chạm "Tap to speak"
- **THEN** giọng đọc dừng trước khi micro bắt đầu thu

#### Scenario: Chạm nghe câu hỏi khi micro đang mở
- **WHEN** micro đang mở (kể cả khi quyền còn chờ) và có lệnh đọc câu hỏi, phát MP3 hay "Hear myself"
- **THEN** không âm nào bắt đầu cho tới khi bản thu kết thúc hoặc bị hủy
