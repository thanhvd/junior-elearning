# mock-oral-assessment Specification

## Purpose

Phần Speaking của mỗi bộ đề mới: 9 thẻ do phụ huynh nghe và chấm mức, lưu thành lượt riêng, không thu âm, không tính vào điểm và không ảnh hưởng luyện tập.

## Requirements

### Requirement: Lượt oral riêng do phụ huynh chấm
Phần Speaking SHALL là lượt riêng testId `mock-test-N-oral` gồm 9 thẻ O1–O9 với tiêu đề slot. Mỗi thẻ được chấm "On my own", "With help", "Needs practice" hoặc "Not assessed", hoặc "Skipped"; người chấm luôn là Parent. Lượt lưu sau mỗi lần chấm, mở lại đúng thẻ; lượt đã nộp bất biến.

#### Scenario: Chấm và mở lại (E08)
- **WHEN** phụ huynh chấm 4 thẻ, rời đi rồi mở "Continue" ở dòng Speaking
- **THEN** thẻ 5 mở ra, 4 mức đã chấm còn nguyên với "Rated by Parent"

### Requirement: Không lộ mẫu trước khi trả lời
Trong phần oral của bộ đề, câu mẫu SHALL ẩn cho tới khi thẻ đã được chấm; không có nút "Show an example". Rubric cho phụ huynh nằm trong "For grown-ups". Câu cá nhân MUST chấp nhận câu đúng ý khác mẫu.

#### Scenario: Thẻ About me
- **WHEN** mở thẻ O1 chưa chấm
- **THEN** không thấy câu mẫu; "For grown-ups" hiện tiêu chí nghe

### Requirement: Không micro, không điểm, không ảnh hưởng luyện tập
Phần oral MUST NOT lưu âm thanh hay lần nói: khi Coach dùng được, bé MAY nói với Coach (chỉ trong bộ nhớ, nghe lại lần gần nhất), không ghi `speak:` và không ghi kết quả AI vào lượt. Phần MUST NOT có điểm, MUST NOT tính vào Practice progress, My review list, Today plan, phần thưởng; chỉ chấm của phụ huynh quyết định kết quả.

#### Scenario: Practice progress không đổi
- **WHEN** nộp phần oral với 3 thẻ "Needs practice"
- **THEN** Practice progress và My review list không đổi

#### Scenario: Coach nghe mà không lưu
- **WHEN** bé có Coach bật nói ở thẻ O2 của Mock Test 3 rồi phụ huynh chấm "With help"
- **THEN** thẻ không hiện câu mẫu trước khi chấm, không có khoá `speak:` mới, và kết quả thẻ là "With help"

### Requirement: Kết quả oral và luyện tiếp
Kết quả phần oral SHALL hiện số thẻ theo từng mức, từng thẻ với mức và "Rated by Parent", và mỗi thẻ chưa "On my own" có lối tới bài Learn tương ứng.

#### Scenario: Luyện tiếp (M7.O9 → PC3)
- **WHEN** thẻ Materials được chấm "With help"
- **THEN** dòng đó có nút tới bài luyện Materials tương ứng
