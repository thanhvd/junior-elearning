# Spec Delta

## ADDED Requirements

### Requirement: Liên kết luyện tập của bộ đề mới
Mỗi nhóm English, Science và mỗi thẻ oral của bộ đề mới SHALL có ít nhất một bài Learn thật liên kết; liên kết cũ không đổi. Kết quả thi MUST NOT đánh dấu thẻ luyện là đã thuộc và lối luyện MUST chỉ hiện sau khi nộp.

#### Scenario: Lỗi R4 (E10)
- **WHEN** Mây sai một ý M3.R4 rồi bấm "Practise this skill" ở kết quả
- **THEN** bài luyện chữ thiếu (E3/E4) mở ra; quay lại kết quả thấy điểm không đổi

#### Scenario: Thiếu liên kết
- **WHEN** một nhóm của bộ mới không có liên kết
- **THEN** kiểm tra liên kết thất bại nêu mã nhóm
