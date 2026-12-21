# review-queue Specification

## Purpose
Cho bé và bố mẹ một danh sách ôn theo từng mục của Garden Quest: câu cần sửa, câu đến hạn nhớ lại và câu chưa làm, sửa từng thẻ với lượt ôn được ghi riêng, không bao giờ đổi điểm gốc, và thưởng hoa khi bé tự sửa được lỗi.

## Requirements

### Requirement: Nguồn của danh sách ôn
Danh sách ôn SHALL chỉ dựng từ bản ghi chặng Garden Quest đã chốt và bản ghi lượt ôn của hồ sơ đang chọn. Ý của chặng chưa chốt MUST NOT xuất hiện, để không lộ khóa trước khi nộp.

#### Scenario: Chặng chưa chốt
- **WHEN** Mây làm sai 2 ý ở Word Hunt nhưng chưa chốt chặng
- **THEN** "My review list" không có ý nào của Word Hunt

#### Scenario: Hồ sơ khác
- **WHEN** Mây có 3 mục Try again rồi đổi sang Nắng
- **THEN** danh sách ôn của Nắng trống

### Requirement: Ba nhóm của danh sách
Danh sách SHALL có ba nhóm theo kết quả được tính gần nhất của từng mục: "Try again" (sai, With help, Needs practice), "Memory check" (tự làm đúng và đã đến hạn tại thời điểm mở), "Finish later" (mục chỉ có kết quả trống, Skipped hoặc Not assessed). Mỗi mục MUST chỉ có một thẻ, theo kết quả mới nhất. Ý trống MUST NOT nằm trong "Try again".

#### Scenario: Sau khi nộp Science thiếu (PHASE-4 §2 bước 5)
- **WHEN** Mây chốt Science với ô 1 nhãn cây sai, 3 ô đúng và 26 ý trống, rồi mở "My review list"
- **THEN** "Try again" có đúng một thẻ Label the plant ô 1; 26 ý trống nằm ở "Finish later"; "Memory check" trống

#### Scenario: Chưa đến hạn (F11)
- **WHEN** một ý tự đúng lúc 18:10 ngày 19/12 và danh sách được mở lúc 18:09 ngày 20/12, rồi lúc 18:10 ngày 20/12
- **THEN** lần đầu ý đó không có trong "Memory check", lần sau có

#### Scenario: Thẻ nói
- **WHEN** Speaking chốt với thẻ 1 With help, thẻ 2 On my own, thẻ 3 Not assessed
- **THEN** "Try again" có thẻ 1, "Finish later" có thẻ 3, thẻ 2 chưa có trong "Memory check" cho tới khi đến hạn

### Requirement: Dòng của danh sách
Mỗi thẻ trong danh sách SHALL ghi loại bài, nguồn (mã tài liệu, trang/phần, câu), "Garden Quest N · {chặng}", lý do bằng chữ ("Wrong answer", "With help", "Needs practice", "Skipped", "Not assessed", "Memory check") và nút mở. Mỗi thẻ MUST có đường mở kết quả chặng nguồn ở chế độ chỉ đọc. Khi danh sách trống, màn MUST hiện "Nothing to review yet." cùng nút mở bản đồ và "Quick practice", không hiện phần trăm.

#### Scenario: Danh sách trống
- **WHEN** hồ sơ mới mở "My review list"
- **THEN** màn hiện "Nothing to review yet." và hai nút, không có con số phần trăm nào

### Requirement: Ôn một thẻ
Mở một thẻ ý tự chấm SHALL hiện đúng ý đó như trong đề nguồn (cùng tranh, phương án, chỗ trống, và với ý nghe là cùng tranh, vùng chạm và MP3 của gói) và chỉ chấm ý đó. Bé trả lời rồi bấm "Check" một lần; màn MUST hiện "Well done!" hoặc "Answer · …", lưu lượt ôn, rồi có nút "Back to my list". Không có gợi ý trước khi Check.

#### Scenario: Sửa nhãn cây (PHASE-4 §2 bước 5)
- **WHEN** Mây mở thẻ Label the plant ô 1, chọn "flower" rồi bấm "Check"
- **THEN** màn hiện "Well done!", một lượt ôn được lưu, và khi quay lại danh sách thẻ này không còn ở "Try again"

#### Scenario: Sai lại khi ôn
- **WHEN** Mây chọn "leaf" cho ô 1 rồi bấm "Check"
- **THEN** màn hiện "Answer · flower" và thẻ vẫn ở "Try again"

### Requirement: Ôn thẻ nói và nhiệm vụ
Mở một thẻ Speaking hoặc Try It Out trong danh sách SHALL hiện thẻ với "Show an example" và các mức "On my own", "With help", "Needs practice", "Not assessed" do bố mẹ chọn. Chọn một mức MUST lưu lượt ôn và quay lại danh sách.

#### Scenario: Bố mẹ đánh giá lại
- **WHEN** bố mở thẻ About me đang ở "Try again" và chọn "On my own"
- **THEN** một lượt ôn được lưu với On my own do Parent và thẻ rời "Try again"

### Requirement: Lượt ôn bất biến, điểm gốc giữ nguyên
Mỗi lần Check hoặc đánh giá trong danh sách ôn SHALL ghi một bản ghi lượt ôn mới, có mã riêng, mang mã bản ghi chặng nguồn, số chặng, mã ý, kết quả trước đó, câu trả lời, kết quả, thời điểm và hạn tới. Bản ghi lượt ôn MUST NOT bị ghi đè; bản ghi chặng nguồn MUST NOT thay đổi.

#### Scenario: Điểm gốc sau khi sửa (F10)
- **WHEN** Mây sửa đúng ô 1 nhãn cây rồi mở lại kết quả Science của hành trình
- **THEN** kết quả vẫn ghi 3/30 và ô 1 vẫn sai; chuỗi JSON của bản ghi chặng không đổi

#### Scenario: Ghi lỗi khi ôn
- **WHEN** trình duyệt từ chối ghi lúc bấm "Check"
- **THEN** màn báo "This browser can’t save your work." như các màn khác, kết quả vẫn hiện, và bản ghi chặng nguồn không bị đụng

### Requirement: Hoa cho lỗi tự sửa
Một lượt ôn SHALL cho một hoa khi mục đang ở "Try again" được tự sửa đúng (hoặc On my own) và chưa có hoa cho cùng bản ghi nguồn và cùng mã ý. Mã thưởng MUST là `flower:{mã bản ghi nguồn}:{mã ý}`. Lượt Memory check đúng MUST NOT cho hoa. Hoa MUST NOT ảnh hưởng điểm hay thứ tự danh sách.

#### Scenario: Sửa hai lần cùng một lỗi (F10)
- **WHEN** Mây sửa đúng ô 1, sau đó ô 1 sai lại trong Memory check rồi được sửa đúng lần nữa
- **THEN** cả hai lần chỉ có một hoa với mã `flower:{bản ghi Science}:S.A3.01`

#### Scenario: Memory check đúng
- **WHEN** Mây trả lời đúng một thẻ ở "Memory check"
- **THEN** lượt ôn không có mã thưởng và màn không hiện hoa mới

### Requirement: Thẻ Speaking cần ôn và cần kiểm
Thẻ Coach có kết quả cuối partial hoặc retry MUST vào My review list theo lịch 1–3–7 ngày của canonical id; thẻ uncertain hoặc parent-required chưa có xác nhận MUST vào danh sách "Needs a check" riêng trong Review plan; lỗi micro hay lỗi kỹ thuật MUST NOT vào danh sách nào; hủy hay Skip MUST NOT trừ gì.

#### Scenario: Partial
- **WHEN** PC1-03 có kết quả cuối partial
- **THEN** thẻ có trong My review list với ngày ôn kế tiếp

#### Scenario: Lỗi micro
- **WHEN** một thẻ chỉ có lần nói lỗi kỹ thuật
- **THEN** thẻ không có trong My review list hay "Needs a check"

### Requirement: Thẻ nói cần ôn dùng được Coach
Khi Coach dùng được, thẻ nói của My review list MUST mở bằng thẻ Coach; sau kết quả AI thẻ về khung chấm của người lớn. Lượt ôn vẫn chỉ ghi mức người lớn chấm; kết quả AI MUST NOT đổi lượt ôn, điểm gốc hay hoa.

#### Scenario: Ôn thẻ Speaking với Coach
- **WHEN** bé có Coach bật mở một thẻ Speaking trong My review list
- **THEN** thẻ hiện "Tap to speak"; sau "Next →" người lớn chấm và lượt ôn được lưu như trước
