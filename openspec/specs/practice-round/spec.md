# practice-round Specification

## Purpose

Vòng luyện của Practice Garden: bé chọn bài và lượt, làm từng thẻ đóng với phản hồi hai bước hoặc thẻ nói có đánh giá, lưu dở theo lượt, chốt lượt một lần và xem lại kết quả lượt.

## Requirements

### Requirement: Màn Practice Garden
Màn Practice Garden SHALL có kicker "Practice Garden", lời chào "Hello, {tên}!", số hạt, nút "Progress", banner "Discovery Garden" mở màn Garden (kèm "x/15"), banner "Continue" khi có lượt luyện dở (mở lượt có `updatedAt` mới nhất tại thẻ đã dừng), ba tab Speaking, English, Science có icon (mặc định Speaking), khối "Try this first" của tab và các bài của tab chia theo nhóm chủ đề theo thứ tự danh mục, có chip nhảy tới từng nhóm.

#### Scenario: Tab English
- **WHEN** bé chọn tab English
- **THEN** màn hiện các nhóm Picture words, Say a sentence, Phonics, Workbook games với 15 bài, và thẻ E2 ghi "10 cards · 0/2 rounds done"

#### Scenario: Try this first
- **WHEN** bé mở tab Speaking, English rồi Science
- **THEN** khối "Try this first" lần lượt mời Describe the Picture (P6), Spell the word (E2), Animal or plant? (S1C) và nút "Play now" mở bài đó như chạm thẻ bài

#### Scenario: Tiếp tục lượt luyện gần nhất
- **WHEN** Mây có lượt dở của E8 (sửa lúc 9:00) và PW01 lượt 2 (sửa lúc 9:05) rồi bấm "Continue" ở banner
- **THEN** PW01 lượt 2 mở tại thẻ đã dừng

### Requirement: Thẻ bài của Practice Garden
Mỗi thẻ bài MUST có tranh bìa (bìa của thiết kế, hoặc tranh đầu tiên của bài, hoặc biểu tượng khi bài không có tranh), tên bài, "{n} cards · {x}/{y} rounds done" và "Continue" khi bài có lượt dở. Không bài nào bị khóa.

#### Scenario: Bài đã xong một lượt
- **WHEN** Mây đã chốt lượt 1 của E8 và mở tab English
- **THEN** thẻ E8 ghi "10 cards · 1/2 rounds done"

#### Scenario: Bìa bài
- **WHEN** bé mở tab Speaking
- **THEN** thẻ P3 dùng bìa của thiết kế (không phải tranh đầu tiên của bài), thẻ P1 dùng avatar cáo, và mọi bìa có `alt=""`

### Requirement: Chọn lượt
Chạm bài có một lượt SHALL mở thẳng lượt đó (tiếp tục bản nháp nếu có). Chạm bài nhiều lượt MUST mở hộp chọn lượt trên Practice Garden (tiêu đề là tên bài) liệt kê từng lượt theo khoảng thẻ ("Cards 1–6"), với nút "Continue" khi lượt có bản nháp, "Play again" khi lượt đã chốt ít nhất một lần, ngược lại "Start". Đóng hộp (nút "Close" hoặc Escape) MUST trả tiêu điểm về thẻ bài vừa chạm và không tạo lượt.

#### Scenario: Ba lượt Animals
- **WHEN** bé chạm bài PW01
- **THEN** hộp chọn lượt "Animals" hiện "Cards 1–6", "Cards 7–12", "Cards 13–19", mỗi dòng có "Start"

#### Scenario: Bài một lượt
- **WHEN** bé chạm bài E7 lần đầu
- **THEN** thẻ đầu tiên của E7 mở ra, không qua hộp chọn lượt

#### Scenario: Đóng hộp
- **WHEN** bé mở hộp chọn lượt của PW01 rồi bấm Escape
- **THEN** hộp đóng, tiêu điểm ở thẻ Animals và không có khóa bản nháp mới

### Requirement: Bản nháp theo lượt
Mỗi lượt SHALL có tối đa một bản nháp cho mỗi hồ sơ; một hồ sơ MUST có thể có nhiều lượt dở cùng lúc. Bản nháp MUST đóng băng `contentVersion`, danh sách thẻ và vị trí thẻ đang mở, và MUST được lưu ngay sau mỗi thao tác đã xác nhận: chọn hoặc bỏ chọn phương án, đặt hoặc gỡ thẻ chữ, gõ chữ, Check, Skip, mở mẫu, đánh giá, đổi người đánh giá, chuyển thẻ.

#### Scenario: Thoát giữa chừng rồi mở lại (QA05)
- **WHEN** bé đặt g, l, a, s, s vào E2-05 (`glasses`), bấm "Home", tải lại trang, chọn lại hồ sơ và mở lại lượt
- **THEN** năm thẻ chữ vẫn ở đúng thứ tự, mỗi thẻ chỉ dùng một lần và hai chữ s là hai thẻ khác nhau

#### Scenario: Hai hồ sơ, hai nháp mỗi người (QA10)
- **WHEN** Mây và Nắng mỗi người có lượt dở của E8 và PW01, tải lại rồi mở từng lượt
- **THEN** mỗi lượt mở đúng câu trả lời của chính hồ sơ đó và không hồ sơ nào thấy bản nháp hay lịch sử của người kia

### Requirement: Khung màn thẻ
Mỗi thẻ SHALL hiện trên một màn với dòng đầu "{tên bài} · Card {vị trí}/{số thẻ}", nút "Home" lưu và về Practice Garden, một câu hướng dẫn, tranh trước nội dung trên màn dọc và tranh bên trái trên màn ngang. Khi đổi thẻ, tiêu điểm MUST chuyển tới nội dung thẻ mới và phản hồi MUST được đọc qua vùng thông báo.

#### Scenario: Vị trí thẻ khác số đã xong
- **WHEN** bé đã xong thẻ 1 và đang ở thẻ 2 của lượt 5 thẻ
- **THEN** dòng đầu ghi "Card 2/5" và Practice Garden ghi lượt này "1 of 5 cards done"

### Requirement: Phản hồi hai bước cho thẻ đóng
Thẻ đóng SHALL có nút "Check", chỉ bật khi câu trả lời đủ (theo quy tắc trống của phần chấm). Lần Check đầu đúng MUST ghi First try và hiện "Well done!" cùng lời giải thích. Lần đầu sai MUST giữ câu trả lời, hiện "Not yet." cùng một gợi ý và cho sửa. Lần hai đúng MUST ghi Corrected và hiện "You fixed it!" cùng lời giải thích. Lần hai sai MUST ghi Answer shown, hiện "The answer is …" cùng lời giải thích. Thay đổi trước khi bấm Check MUST NOT tính là một lần thử.

#### Scenario: Sai rồi sửa (QA06)
- **WHEN** bé chọn "is" cho "The children ___ playing.", bấm Check, đổi thành "are" và bấm Check
- **THEN** lần đầu hiện "Not yet." với gợi ý, lần hai hiện "You fixed it!" và "The children are playing.", thẻ ghi Corrected với lần đầu "is"

#### Scenario: Sai hai lần (QA06)
- **WHEN** bé bấm Check hai lần với câu trả lời sai ở E1-01
- **THEN** thẻ ghi Answer shown và hiện "The answer is knee." cùng "The other three are actions."

#### Scenario: Chưa đủ chữ
- **WHEN** bé mới đặt 4 trong 7 thẻ chữ của E2-05
- **THEN** nút "Check" bị tắt

#### Scenario: Chọn nhiều thiếu một vật (QA07)
- **WHEN** bé chỉ chọn radio ở S2C-01 và bấm Check, rồi chọn thêm mobile phone và bấm Check
- **THEN** lần đầu là "Not yet.", lần hai là "You fixed it!" và thẻ ghi Corrected

### Requirement: Bỏ qua thẻ
Mỗi thẻ chưa xong SHALL có nút "Skip". Bỏ qua MUST ghi Skipped, giữ câu trả lời lần đầu nếu đã Check, và chuyển sang thẻ sau. Thẻ đã xong (First try, Corrected, Answer shown, Skipped hoặc đã đánh giá) MUST chỉ đọc: chạm phương án, thẻ chữ hay ô gõ MUST NOT đổi bản nháp.

#### Scenario: Bỏ qua sau lần sai
- **WHEN** bé bấm Check với câu sai ở E8-02 rồi bấm Skip
- **THEN** thẻ ghi Skipped và bản nháp vẫn giữ câu trả lời lần đầu

#### Scenario: Thẻ đã xong không sửa được
- **WHEN** bé quay lại thẻ E8-01 đã ghi First try và chạm "is"
- **THEN** lựa chọn và trạng thái của thẻ không đổi

### Requirement: Thẻ nói
Thẻ nói SHALL hiện tranh (hoặc chữ lớn, ô màu), lời nhắc và nút "Show an example". Câu mẫu MUST ẩn cho tới khi bấm nút này; mở mẫu MUST được ghi lại và MUST NOT tự đổi mức đánh giá. Thẻ MUST có bốn nút "On my own", "With help", "Needs practice", "Not assessed" và "Skip"; chạm một nút MUST lưu mức cùng người đánh giá rồi chuyển sang thẻ sau.

#### Scenario: Mẫu ẩn trước khi bấm (QA02)
- **WHEN** bé mở thẻ P6-02 (robot)
- **THEN** màn không chứa chữ "It’s a robot." cho tới khi bấm "Show an example"

#### Scenario: Mở mẫu rồi đánh giá
- **WHEN** bé bấm "Show an example" ở P6-01 rồi chọn "On my own"
- **THEN** thẻ ghi On my own, đã mở mẫu, và thẻ P6-02 mở ra

### Requirement: Người đánh giá
Màn thẻ nói SHALL có một nút đổi người đánh giá giữa "Self" và "Parent" (mặc định "Self"). Lựa chọn MUST giữ cho cả lượt và MUST được ghi cùng từng mức đánh giá.

#### Scenario: Đổi sang Parent
- **WHEN** bé bấm "Self" để đổi thành "Parent" rồi chọn "With help" ở thẻ robot
- **THEN** thẻ robot ghi With help do Parent và thẻ sau vẫn hiện "Parent"

### Requirement: Chốt lượt một lần
Khi mọi thẻ của lượt đã xong, nút chính ở thẻ cuối SHALL là "See my results"; bấm nút MUST khóa ngay và chốt lượt đúng một lần. Lượt chưa xong hết thẻ MUST NOT chốt được. Sau khi chốt, bản nháp của lượt MUST chỉ đọc và lượt mở lại bằng "Play again".

#### Scenario: Bỏ qua cả lượt
- **WHEN** bé bấm Skip ở mọi thẻ của lượt rồi bấm "See my results"
- **THEN** lượt được chốt, mọi thẻ ghi Skipped và không có trạng thái nào là sai

### Requirement: Kết quả lượt luyện
Màn kết quả lượt SHALL hiện tên bài và khoảng thẻ, số thẻ theo từng trạng thái (First try, Corrected, Answer shown, Skipped cho thẻ đóng; On my own, With help, Needs practice, Not assessed, Skipped cho thẻ nói), dòng "On my own {a}/{b} rated" với b là số thẻ nói có một trong ba mức đầu (khi b = 0 ghi "Speaking · Not assessed"), và danh sách "Review the cards" từ bản chụp. Màn MUST NOT hiện điểm phát âm hay điểm trên 10.

#### Scenario: Năm thẻ nói (QA03)
- **WHEN** lượt có 2 On my own, 1 With help, 1 Not assessed và 1 Skipped
- **THEN** màn ghi "On my own 2/3 rated" và mỗi trạng thái có số 2, 1, 0, 1, 1

#### Scenario: Không ai đánh giá (QA04)
- **WHEN** mọi thẻ nói của lượt là Not assessed hoặc Skipped
- **THEN** màn ghi "Speaking · Not assessed" và không có phép chia nào hiện ra

#### Scenario: Mở một thẻ đã xem lại
- **WHEN** bé mở thẻ robot trong "Review the cards"
- **THEN** dòng có tranh nhỏ, câu mẫu "It’s a robot. It’s got two arms.", "With help" và "Rated by Parent"

### Requirement: Chơi lại tạo lượt mới
"Play again" SHALL tạo bản nháp mới với `attemptId` mới và `parentAttemptId` là lượt vừa xem. Bản ghi cũ MUST giữ nguyên và mở lại MUST hiện đúng bản chụp cũ.

#### Scenario: Chơi lại E8 lượt 1
- **WHEN** bé bấm "Play again" ở kết quả lượt 1 của E8
- **THEN** một lượt mới của E8 thẻ 1–5 mở ở thẻ 1, và kết quả lượt cũ trong My results không đổi

### Requirement: Hai chế độ cho deck Speaking
Khi Coach dùng được cho người chơi, mỗi deck Speaking của Practice Garden MUST có "Speak with Little Explorer" (vòng đó trong thẻ Coach) và "Speak together" (vòng Phase 3 không đổi); khi Coach không dùng được, deck MUST giống trước Phase 6.

#### Scenario: Coach tắt
- **WHEN** hồ sơ chưa bật Coach
- **THEN** deck Speaking chỉ có luồng Phase 3, không có nút AI

#### Scenario: Speak Like a Scientist
- **WHEN** bé mở "Speak with AI" ở bài PC1 từ Science
- **THEN** thẻ dùng cùng item PC1-01…05 và kết quả chỉ được ghi một lần
