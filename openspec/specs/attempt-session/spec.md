# attempt-session Specification

## Purpose

Quản lý một lượt làm bài đang dở của mỗi hồ sơ: bắt đầu, di chuyển giữa chặng và câu, ghi câu trả lời đã xác nhận, tính tiến độ và mở lại đúng chỗ sau khi nghỉ, đổi hồ sơ hoặc tải lại trang.

## Requirements

### Requirement: Một bản nháp mỗi hồ sơ mỗi bài
Mỗi hồ sơ SHALL có tối đa một lượt đang làm cho mỗi `testId`. Lượt MUST có `attemptId` ngẫu nhiên, `profileId`, `testId`, `contentVersion`, `status`, `startedAt`, `updatedAt`, `stageId`, vị trí câu và `revision`.

#### Scenario: Bắt đầu lượt mới
- **WHEN** Mây chưa có bản nháp và bấm "Start" ở Garden
- **THEN** một lượt mới với trạng thái đang làm được lưu và chặng 1 câu 1 mở ra

#### Scenario: Tải lại không tạo lượt mới
- **WHEN** Mây đang có bản nháp và tải lại trang
- **THEN** `attemptId` của bản nháp không đổi

### Requirement: Màn Garden
Màn Garden (Discovery Garden) SHALL mở từ banner "Discovery Garden" của Practice Garden và hiển thị lời chào "Hi, {tên}!", nút "My results", thanh tiến độ "x/15", nút chính và bốn thẻ chặng, mỗi thẻ có icon, tên, môn và số ý đã làm. Nút chính MUST là "Start" khi chưa có bản nháp, "Continue" khi có bản nháp chưa đủ 15 ý, và "Review my answers" khi bản nháp đủ 15 ý. Khi bản nháp chưa đủ 15 ý, Garden MUST có thêm một nút "Review my answers" phụ.

#### Scenario: Garden lần đầu
- **WHEN** hồ sơ mới mở Learn rồi "Discovery Garden"
- **THEN** tiến độ là 0/15, nút chính là "Start" và bốn thẻ chặng đều ghi 0 ý đã làm

#### Scenario: Continue mở đúng chỗ
- **WHEN** Mây đã dừng ở chặng Spell the Word và bấm "Continue"
- **THEN** chặng Spell the Word mở tại vị trí đã lưu

#### Scenario: Thẻ chặng mở câu trống đầu tiên
- **WHEN** Mây đã làm câu 1 và 2 của Listen and Match rồi chạm thẻ chặng này
- **THEN** câu 3 của Listen and Match mở ra

#### Scenario: Câu trống nằm trước câu đã làm
- **WHEN** Mây chỉ làm câu 2 của Listen and Match rồi chạm thẻ chặng này
- **THEN** câu 1 của Listen and Match mở ra

#### Scenario: Đủ 15 ý
- **WHEN** bản nháp của Mây có đủ 15 ý
- **THEN** nút chính là "Review my answers" và mở màn Check your work

#### Scenario: Icon thẻ chặng không lộ đáp án
- **WHEN** màn Garden hiện bốn thẻ chặng
- **THEN** icon của mỗi thẻ ẩn khỏi trình đọc màn hình và tên truy cập của thẻ gồm tên chặng, môn và số ý đã làm

### Requirement: Home và các màn bắt đầu
Sau khi chọn hồ sơ, Home (đặc tả ở `app-shell`) MUST mở ra; ở các spec khác, "vào Garden" hay "về Garden" chỉ Home, còn tiến độ "x/15", nút "Start"/"Continue"/"Review my answers" và thẻ chặng chỉ màn Garden này. Khối Today ở Home (`app-shell`, `today-plan`); thẻ đề ở màn chọn đề (`app-shell`); Garden Quest ở bản đồ (`garden-quest`); lượt luyện dở ở Practice Garden (`practice-round`).

#### Scenario: Mở đề lần đầu
- **WHEN** Mây chạm Mock Test 1 ở màn chọn đề khi chưa có bài dở rồi bấm "Start test" ở hộp Get ready
- **THEN** một bản nháp mới của `mock-test-1` được lưu và task 1 câu 1 mở ra

#### Scenario: Dở cả ba đề (T20)
- **WHEN** Mây đã làm 3 ý Mock Test 1, 2 ý Mock Test 2 và 4 ý Science rồi về màn chọn đề
- **THEN** ba thẻ ghi "3/48 answered", "2/43 answered", "4/30 answered", mỗi thẻ có "Continue" mở đúng chỗ đã dừng của đề đó

#### Scenario: Lối vào Practice Garden
- **WHEN** hồ sơ mới vào Home và bấm "Learn"
- **THEN** màn Practice Garden mở ở tab Speaking và không có banner "Continue"

#### Scenario: Tiếp tục lượt luyện gần nhất
- **WHEN** Mây có lượt dở của E8 (sửa lúc 9:00) và PW01 lượt 2 (sửa lúc 9:05) rồi bấm "Continue" ở banner của Practice Garden
- **THEN** PW01 lượt 2 mở tại thẻ đã dừng

#### Scenario: Khối Garden Quest
- **WHEN** hồ sơ mới bấm ô "Garden Quest" ở Home
- **THEN** bản đồ có nút "Start quest"; sau khi tạo hành trình và chốt Science, bản đồ ghi "1 / 7 stages" và thẻ chặng tiếp theo có "Continue"

#### Scenario: Khối Today đứng đầu
- **WHEN** Mây vào Home
- **THEN** thẻ Today là phần đầu tiên của màn, phía trên ba ô hoạt động, và Discovery Garden, Garden Quest, Practice Garden, Practice tests vẫn mở được qua ba ô với đủ nút như trước

### Requirement: Khung màn chặng
Mỗi màn chặng SHALL có dòng đầu (Discovery Garden: "Game n of 4 · môn"; đề thi thử: "tên đề · phần · Task n" theo số task in trên đề), tiến độ của cả bài, tên chặng, một câu hướng dẫn, dòng ví dụ khi đề có, bộ chuyển câu khi chặng có nhiều câu, nút "Back", "All tasks", "Next" và "Home". Câu đã có câu trả lời MUST được đánh dấu bằng ký hiệu và chữ, không chỉ bằng màu.

#### Scenario: Về Garden giữ bài
- **WHEN** Mây đang ở câu 3 Listen and Match và bấm "Home"
- **THEN** bản nháp được lưu và Garden hiển thị đúng tiến độ hiện tại

#### Scenario: Dòng đầu theo đề in
- **WHEN** bé mở task ✓/✗ của Mock Test 2
- **THEN** dòng đầu là "Mock Test 2 · Reading & Writing · Task 3" và tiến độ là "x/43"

#### Scenario: Back ở câu đầu của task
- **WHEN** bé ở câu 1 task 3 của Mock Test 1 và bấm "Back"
- **THEN** câu cuối của task 2 mở ra

### Requirement: Nút cuối của chặng và của bài
"Next" ở câu cuối của chặng là "Next task"; ở câu cuối của bài, nút MUST là "Check my work" và mở màn soát bài, không tự nộp. Màn MUST NOT hiện đúng sai, gợi ý hay bản dịch.

#### Scenario: Câu cuối của bài
- **WHEN** bé ở câu 5 task cuối của Science Mini Test và bấm "Check my work"
- **THEN** màn soát bài mở ra và chưa có bản ghi kết quả nào

### Requirement: Ghi sau mỗi thao tác đã xác nhận
Hệ thống SHALL lưu bản nháp ngay sau mỗi thao tác đã xác nhận (đặt, đổi hoặc xóa một câu trả lời, đặt hoặc gỡ một thẻ chữ), khi đổi câu, đổi chặng, về Garden và trước khi đổi hồ sơ. Một lựa chọn tạm chưa đặt lên tranh, như chọn tên hoặc màu, MUST NOT được lưu.

#### Scenario: Lựa chọn tạm không được lưu
- **WHEN** bé chọn tên Anna nhưng chưa chạm người nào rồi tải lại trang
- **THEN** bản nháp không có thay đổi nào từ lựa chọn đó

#### Scenario: Câu trả lời đã đặt được giữ sau tải lại
- **WHEN** bé nối Anna với một người rồi tải lại trang
- **THEN** cặp nối đó vẫn còn trong bản nháp

### Requirement: Hình dạng câu trả lời theo nhóm
Câu trả lời SHALL được lưu theo nhóm: Listen and Match là ánh xạ tên → mã người, Listen and Colour là ánh xạ mã xe → màu, Label the Plant là ánh xạ mã ô → mã nhãn, nhóm xếp thẻ là ánh xạ mã ý → danh sách mã thẻ theo thứ tự ô, nhóm chọn phương án là ánh xạ mã ý → phương án, nhóm gõ chữ là ánh xạ mã ý → chuỗi đã gõ. Mỗi người trong Listen and Match MUST gắn với tối đa một tên. Bản nháp Spell the Word kiểu cũ (một danh sách mã thẻ cho cả nhóm) MUST vẫn mở được với đúng các thẻ đã đặt.

#### Scenario: Thứ tự thẻ chữ được giữ
- **WHEN** bé đặt thẻ g rồi thẻ o và tải lại
- **THEN** bản nháp giữ đúng hai mã thẻ theo thứ tự g, o

#### Scenario: Bản nháp kiểu cũ
- **WHEN** thiết bị có bản nháp Discovery Garden lưu trước change này với thẻ g, o trong Spell the Word
- **THEN** mở lại Spell the Word vẫn thấy g, o ở hai ô đầu và các câu trả lời khác không đổi

#### Scenario: Câu trả lời theo mã ý
- **WHEN** bé chọn ✗ cho M2.R3.03 và gõ "oo" cho M1.R4.01
- **THEN** bản nháp lưu `M2.R3.03` → ✗ trong nhóm ✓/✗ và `M1.R4.01` → "oo" trong nhóm điền chữ

### Requirement: Tính tiến độ
Tiến độ SHALL là số ý không trống theo đúng quy tắc trống của phần chấm điểm, độc lập với đúng sai. Câu trả lời không thuộc ý nào, như nối tên Dan hay tô xe trên cây, MUST NOT làm tăng tiến độ. Bộ chuyển câu MUST đánh dấu đã làm cho từng câu theo đúng ý của câu đó.

#### Scenario: Xếp dở chưa tính (P04)
- **WHEN** bé đặt g, o vào Spell the Word, tải lại và chọn lại hồ sơ
- **THEN** hai thẻ g, o còn nguyên và tiến độ của chặng là 0/1

#### Scenario: Tiến độ theo kịch bản review
- **WHEN** bé làm câu 1 Listen and Match, câu 1 Listen and Colour, xếp đủ 4 chữ và gắn đủ 4 nhãn
- **THEN** Garden hiển thị 7/15

#### Scenario: Câu trả lời ngoài đáp án không tính
- **WHEN** bé chỉ nối Dan với một người và chỉ tô xe trên cây
- **THEN** Listen and Match và Listen and Colour đều là 0/5

#### Scenario: Đánh dấu đúng câu đã làm
- **WHEN** bé chỉ nối Lucy, tên của câu 2 Listen and Match
- **THEN** bộ chuyển câu chỉ đánh dấu câu 2 là đã làm

### Requirement: Chỉ sửa khi lượt đang làm
Hệ thống SHALL chỉ cho ghi câu trả lời vào lượt có trạng thái đang làm. Lượt ở trạng thái khác MUST chỉ đọc.

#### Scenario: Lượt không còn ở trạng thái đang làm
- **WHEN** một thao tác ghi nhắm tới lượt không ở trạng thái đang làm
- **THEN** thao tác bị từ chối và dữ liệu lượt không đổi
