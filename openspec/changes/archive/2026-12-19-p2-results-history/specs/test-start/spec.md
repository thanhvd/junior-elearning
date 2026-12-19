# Spec Delta

## MODIFIED Requirements

### Requirement: Kiểm tra loa trước khi bắt đầu
Với đề có bài nghe, "Start test" SHALL bị khóa cho tới khi bé bấm "Test my sound", mẫu loa phát hết, và không bài nghe nào của đề báo lỗi tệp. Một bài nghe không trả lời gì trong 15 giây (iOS có thể không tải thông tin tệp) MUST NOT khóa "Start test" khi mẫu loa đã phát hết. Khi thành công, hộp MUST hiện "If you heard the voice, you’re ready." Khi thất bại, hộp MUST hiện "The sound didn’t play. Check your speakers, then try again." cùng "Try again" và "Back". Mẫu loa MUST NOT chứa câu nào của đề.

#### Scenario: Chưa kiểm tra loa (T04)
- **WHEN** Mây mở Get ready của Mock Test 1 và chưa bấm "Test my sound"
- **THEN** "Start test" bị khóa và chưa có bản nháp

#### Scenario: Kiểm tra thất bại (T04)
- **WHEN** tệp bài nghe Task 1 của Mock Test 1 trả lỗi và Mây bấm "Test my sound"
- **THEN** hộp hiện thông báo lỗi, "Try again" và "Back", "Start test" vẫn khóa và chưa có bản nháp

#### Scenario: Kiểm tra thành công (T04)
- **WHEN** mẫu loa phát hết và hai bài nghe tải được
- **THEN** "Start test" bấm được; bấm vào tạo bản nháp với thời điểm bắt đầu là lúc bấm

#### Scenario: Bài nghe không trả lời (iOS)
- **WHEN** tệp bài nghe Task 1 của Mock Test 1 không bao giờ trả lời, mẫu loa phát hết và đã qua 15 giây
- **THEN** hộp hiện "If you heard the voice, you’re ready." và "Start test" bấm được
