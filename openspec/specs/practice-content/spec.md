# practice-content Specification

## Purpose

Ngân hàng học liệu E, P, S và danh mục bài luyện của Practice Garden: mỗi thẻ được dựng tất định từ một mẫu trên dữ liệu nguồn, có mã ổn định, nguồn, khóa hoặc câu mẫu, và được kiểm tra khi build.

## Requirements

### Requirement: Ba ngân hàng chép đúng nguồn
Ứng dụng SHALL có ba ngân hàng English (E), Speaking (P) và Science (S) với một `contentVersion` chung. Từ, cụm từ, câu hỏi, câu mẫu, đoạn đọc và dấu câu MUST giữ nguyên chữ in trong nguồn. Mỗi mục MUST có nguồn gồm mã tài liệu và vị trí; mục Science MUST ghi mục booklet dạng `S/U1C/p4`. Ngân hàng MUST NOT chứa nghĩa tiếng Việt, ảnh hay âm thanh nhúng.

#### Scenario: Mục English có IPA
- **WHEN** đọc mục `throw` của English trang 1
- **THEN** mục có chữ "throw", IPA "/θrəʊ/" nguyên văn, một tranh và nguồn E trang 1

#### Scenario: Ô Speaking cùng chữ khác nghĩa
- **WHEN** đọc ô `mouse` của nhóm Animals và ô `mouse` của nhóm School
- **THEN** đó là hai mục có mã khác nhau và tranh khác nhau

#### Scenario: Câu mẫu Speaking giữ nguyên văn
- **WHEN** đọc dòng "Is it a cow?" của phần Ask and answer
- **THEN** câu mẫu là "Yes, it is. / No, it isn’t." như trong nguồn

### Requirement: Danh mục bài theo ba khu vực
Danh mục SHALL có 59 bài: Speaking 27, English 15, Science 17, tổng 625 thẻ (Speaking 320, English 174, Science 131). Mỗi bài MUST có mã (P1…PC3, EV1…E9, S1A…S3G), khu vực, nhóm chủ đề, tên tiếng Anh và danh sách thẻ theo thứ tự tài liệu. Số thẻ từng bài MUST đúng bảng ma trận trong design.

#### Scenario: Ma trận số thẻ
- **WHEN** đếm thẻ của các bài PW01–PW12
- **THEN** số thẻ lần lượt là 19, 12, 7, 23, 30, 18, 18, 12, 18, 20, 15, 15, tổng 207

#### Scenario: Bài nghe nói của Science
- **WHEN** đếm thẻ của S1A, S2C, S3B và S3C
- **THEN** số thẻ là 12, 4, 9 và 7, trong đó thẻ cuối mỗi bài là thẻ nói "Say:" (`S1A-SAY`, `S2C-SAY`, `S3B-SAY`, `S3C-SAY`)

#### Scenario: Không có bài EM
- **WHEN** liệt kê bài English
- **THEN** danh mục có EV1–EV4, EA, EU, E1–E9 và không có bài EM

#### Scenario: Play together đủ năm lượt như thiết kế
- **WHEN** đếm thẻ của bài P4R
- **THEN** bài có 5 thẻ P4R-01…P4R-05; P4R-05 có lời nhắc "Ask a new question about an animal.", câu mẫu "Is it a cow? Yes, it is. / No, it isn’t." lấy từ hàng "Is it a cow?" của phần Ask and answer, nguồn P / 4 · Ask and answer / 2, và không có tranh

### Requirement: Thẻ dựng từ mẫu trên dữ liệu
Mỗi thẻ SHALL được sinh bởi một mẫu trong danh mục mẫu cố định từ các trường của ngân hàng. Lời nhắc, câu mẫu, gợi ý và lời giải thích MUST là chữ nguồn nguyên văn hoặc một câu mẫu cố định điền bằng trường dữ liệu. Thẻ MUST NOT khẳng định một chi tiết của tranh khi chi tiết đó không có trong dữ liệu. Cùng ngân hàng MUST cho cùng danh sách thẻ.

#### Scenario: Câu mẫu không bịa màu
- **WHEN** dựng thẻ P3 cho tranh con dê
- **THEN** câu mẫu là "It’s a goat." và không có câu nêu màu con dê

#### Scenario: Câu mẫu có màu khi nguồn có màu
- **WHEN** dựng thẻ P3 cho tranh cái ghế
- **THEN** câu mẫu là "It’s a chair. It’s blue." như ví dụ trong nguồn

#### Scenario: Thẻ chọn nguyên âm chỉ khi có tranh
- **WHEN** dựng bài EU từ mười từ short u/e
- **THEN** tám từ có tranh (cup, run, duck, stuck, egg, pen, hen, bed) thành thẻ chọn u/e, còn bug và fun thành thẻ nói vì thiếu tranh thì hai cách điền đều là từ thật

#### Scenario: Dựng lại cho cùng kết quả
- **WHEN** dựng danh mục hai lần từ cùng ngân hàng
- **THEN** hai lần có cùng mã, thứ tự, phương án và khóa của mọi thẻ

### Requirement: Mã và nguồn của thẻ
Mỗi thẻ SHALL có mã ổn định duy nhất trong toàn danh mục dạng `{lessonId}-{nn}` theo số trong nguồn, hoặc `{lessonId}-SAY` cho lời nhắc "Say:". Mã MUST NOT dựa trên vị trí trong mảng sau khi lọc. Mỗi thẻ MUST tham chiếu nguồn và mục ngân hàng đã sinh ra nó.

#### Scenario: E7 giữ số câu gốc
- **WHEN** liệt kê thẻ của E7
- **THEN** mã là E7-01, E7-02, E7-04, E7-05, E7-06, E7-07, E7-08 và không có E7-03

#### Scenario: Thẻ xếp chữ trỏ về mục từ
- **WHEN** đọc thẻ E2-05 (`glasses`)
- **THEN** thẻ có bảy thẻ chữ theo thứ tự in trên đề (s g a l e s s), ba chữ s có mã riêng, tranh là tranh của mục từ `glasses` trong ngân hàng

#### Scenario: Chữ lặp đổi chỗ vẫn đúng (QA05)
- **WHEN** bé xếp ba chữ s của E2-05 theo bất kỳ thứ tự nào giữa chúng
- **THEN** ý được chấm đúng vì chấm so chữ ghép được, không so mã thẻ chữ

#### Scenario: Bài in không có phương án thì là thẻ nói
- **WHEN** nguồn chỉ in chỗ trống, không in phương án (S2E-05 "He can move ___ to the radio.")
- **THEN** thẻ là thẻ nói có câu mẫu là khung in điền khóa đã chốt ("He can move closer to the radio."), không có phương án nhiễu tự chọn

### Requirement: Thẻ đóng có khóa, gợi ý và giải thích
Mỗi thẻ đóng SHALL có đúng một khóa (với chọn nhiều: đúng một tập khóa), một gợi ý dùng sau lần sai đầu và một lời giải thích dùng khi thẻ xong. Khóa của E1–E9 MUST đúng bảng PHASE-3 §5.2 và khóa S1B–S3G MUST đúng bảng PHASE-3 §6.1. Ví dụ in trên nguồn MUST NOT là thẻ và MUST NOT được chọn làm phương án.

#### Scenario: Khóa Is or are
- **WHEN** đọc khóa mười thẻ E8
- **THEN** khóa là are, is, is, are, are, is, is, are, is, are

#### Scenario: Giải thích đọc hiểu là câu trong đoạn
- **WHEN** đọc lời giải thích của thẻ E9-04 "Ben feeds the hens."
- **THEN** khóa là No và lời giải thích là câu "Lucy feeds the hens." của đoạn *On the farm*

#### Scenario: Ví dụ Loud or quiet không tính
- **WHEN** đọc bài S2D
- **THEN** bài có dòng ví dụ drill → Loud, quiet reading → Quiet, có 7 thẻ (6 chọn, 1 nói) và không thẻ nào là drill hay quiet reading

### Requirement: Thẻ nói có câu mẫu và tiêu chí
Mỗi thẻ nói SHALL có lời nhắc cho bé, câu mẫu (hoặc danh sách điều cần nghe) và tiêu chí quan sát cho người lớn. Câu Parent Check MUST giữ nguyên câu trang 20; điều cần nghe của nó MUST được dựng từ các mục ngân hàng Science được tham chiếu.

#### Scenario: Parent Check bộ phận hút nước
- **WHEN** đọc thẻ PC1-05 "Which part takes in water?"
- **THEN** điều cần nghe là "roots — Take in water from the soil." lấy từ bảng Remember U1C

#### Scenario: Thẻ từ Science
- **WHEN** đọc thẻ S3A-19
- **THEN** lời nhắc hỏi nghĩa của "transparent" và câu mẫu là "You can see through it."

### Requirement: Chia lượt tất định
Bài có n thẻ SHALL có ceil(n/8) lượt; ranh giới lượt thứ i là floor(i·n/k) theo thứ tự thẻ của bài. Mỗi lượt MUST có mã `practice-{lessonId}-r{số lượt}` và dựng được thành một bộ nội dung riêng mang `contentVersion` của ngân hàng.

#### Scenario: Chia 19 con vật
- **WHEN** chia bài PW01 (19 thẻ)
- **THEN** có ba lượt 6, 6 và 7 thẻ: `practice-PW01-r1`, `practice-PW01-r2`, `practice-PW01-r3`

#### Scenario: Bài ngắn một lượt
- **WHEN** chia bài E7 (7 thẻ)
- **THEN** có đúng một lượt gồm cả bảy thẻ

#### Scenario: Tổng số lượt
- **WHEN** chia mọi bài
- **THEN** tổng có 103 lượt

### Requirement: Đối chiếu độ phủ theo mục nguồn
Build SHALL đối chiếu ngân hàng với danh sách mục nguồn của phụ lục PLAN §7 theo từng mục (77 mục E, 207 ô P, 47 mục S, 79 ý E trang 5–8, 15 câu Parent Check, 4 lời nhắc "Say:") và MUST thất bại khi thiếu một mục, thừa một mục, trùng một mục, hoặc có mục ngân hàng không thẻ nào dùng.

#### Scenario: Thiếu một mục dù tổng đúng
- **WHEN** ngân hàng Speaking bỏ ô `donkey` nhưng chép `duck` hai lần
- **THEN** build dừng và nêu `donkey` thiếu, `duck` trùng

#### Scenario: Mục không được dùng
- **WHEN** ngân hàng Science có một mục Remember không thẻ nào tham chiếu
- **THEN** build dừng và nêu mã mục đó

### Requirement: Tranh luyện tập không lộ đáp án
Tranh của thẻ SHALL là tệp tĩnh; tệp mới của Phase 3 MUST có tên theo mã, không chứa từ đáp án (tệp trùng byte đã có từ Phase 1–2 được dùng lại theo đường dẫn cũ). Mô tả ảnh MUST là chữ trung tính theo vị trí thẻ, không nêu tên vật. Ngân hàng MUST NOT chứa tranh có logo trường hoặc chữ tiếng Việt.

#### Scenario: Tên tệp tranh
- **WHEN** đọc đường dẫn tranh của thẻ PW01-02 (`bird`)
- **THEN** tên tệp chứa mã thẻ hoặc mã mục, không chứa chữ "bird"
