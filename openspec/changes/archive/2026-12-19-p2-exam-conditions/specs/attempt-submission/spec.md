# Spec Delta

## ADDED Requirements

### Requirement: Bản ghi có chế độ và lý do nộp
Bản ghi kết quả của đề thi thử SHALL lưu chế độ ("untimed" hoặc "timed"), `deadlineAt` khi có giờ, lý do nộp ("finished" khi bé bấm Finish, "time-up" khi hết giờ) và cờ sự cố âm thanh khi lượt có lỗi bài nghe. Khi lý do là "time-up", thời điểm nộp MUST bằng `deadlineAt`.

#### Scenario: Bản ghi khi hết giờ
- **WHEN** một lượt Mock Test 1 "40 min" hết giờ
- **THEN** bản ghi có chế độ "timed", lý do "time-up" và thời điểm nộp bằng `deadlineAt`

#### Scenario: Bản ghi có sự cố âm thanh
- **WHEN** lượt Mock Test 2 đã ghi một lỗi bài nghe và bé bấm Finish
- **THEN** bản ghi có lý do "finished" và cờ sự cố âm thanh
