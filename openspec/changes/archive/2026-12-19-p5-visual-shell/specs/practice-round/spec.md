# Spec Delta

## MODIFIED Requirements

### Requirement: Màn Practice Garden
Màn Practice Garden SHALL có kicker "Practice Garden", lời chào "Hello, {tên}!", số hạt, nút "Progress", banner "Discovery Garden" mở màn Garden (kèm "x/15"), banner "Continue" khi có lượt luyện dở (mở lượt có `updatedAt` mới nhất tại thẻ đã dừng), ba tab Speaking, English, Science có icon (mặc định Speaking), khối "Try this first" của tab và các bài của tab chia theo nhóm chủ đề theo thứ tự danh mục, có chip nhảy tới từng nhóm. Mỗi thẻ bài MUST có tranh bìa (bìa của thiết kế, hoặc tranh đầu tiên của bài, hoặc biểu tượng khi bài không có tranh), tên bài, "{n} cards · {x}/{y} rounds done" và "Continue" khi bài có lượt dở. Không bài nào bị khóa.

#### Scenario: Tab English
- **WHEN** bé chọn tab English
- **THEN** màn hiện các nhóm Picture words, Say a sentence, Phonics, Workbook games với 15 bài, và thẻ E2 ghi "10 cards · 0/2 rounds done"

#### Scenario: Bài đã xong một lượt
- **WHEN** Mây đã chốt lượt 1 của E8 và mở tab English
- **THEN** thẻ E8 ghi "10 cards · 1/2 rounds done"

#### Scenario: Try this first
- **WHEN** bé mở tab Speaking, English rồi Science
- **THEN** khối "Try this first" lần lượt mời Describe the Picture (P6), Spell the word (E2), Animal or plant? (S1C) và nút "Play now" mở bài đó như chạm thẻ bài

#### Scenario: Tiếp tục lượt luyện gần nhất
- **WHEN** Mây có lượt dở của E8 (sửa lúc 9:00) và PW01 lượt 2 (sửa lúc 9:05) rồi bấm "Continue" ở banner
- **THEN** PW01 lượt 2 mở tại thẻ đã dừng

#### Scenario: Bìa bài
- **WHEN** bé mở tab Speaking
- **THEN** thẻ P3 dùng bìa của thiết kế (không phải tranh đầu tiên của bài), thẻ P1 dùng avatar cáo, và mọi bìa có `alt=""`
