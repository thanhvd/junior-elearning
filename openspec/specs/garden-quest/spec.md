# garden-quest Specification

## Purpose
Cho mỗi hồ sơ một hành trình Garden Quest 7 chặng cố định, chơi trong nhiều buổi theo thứ tự bất kỳ, chốt từng chặng một lần, và cho bố mẹ thấy tiến độ cùng điểm English/Science tách riêng mà không lộ khóa trước khi nộp.

## Requirements

### Requirement: Tạo hành trình
"Start quest" SHALL tạo một hành trình mới cho hồ sơ đang chọn: chọn seed một lần, số thứ tự bằng hành trình trước cộng 1 (lần đầu là 1), sinh và kiểm đề từ bằng chứng của chính hồ sơ đó, rồi lưu bản chụp trước khi mở bất kỳ chặng nào. Khi bộ sinh báo lỗi, hệ thống MUST NOT tạo hành trình và MUST hiện "We couldn’t make a new quest. Please ask a grown-up." kèm mã ô thiếu cho người lớn.

#### Scenario: Hành trình đầu tiên
- **WHEN** hồ sơ mới bấm "Start quest"
- **THEN** bản nháp hành trình được lưu với số thứ tự 1, chặng Listening dùng Mock 1, và bản đồ hiện 7 điểm "Not started"

#### Scenario: Bộ sinh lỗi
- **WHEN** bộ sinh trả lỗi ở ô `vowel`
- **THEN** không có bản nháp hành trình mới, màn hiện thông báo trên kèm "vowel", hành trình cũ (nếu có) giữ nguyên

### Requirement: Một hành trình đang làm mỗi hồ sơ
Mỗi hồ sơ SHALL có nhiều nhất một hành trình chưa chốt đủ 7 chặng. Khi có hành trình đó, nút chính MUST là "Continue" và MUST NOT có "New quest". "New quest" MUST chỉ hiện khi cả 7 chặng của hành trình gần nhất đã chốt.

#### Scenario: Đã chốt đủ
- **WHEN** Mây chốt chặng thứ bảy của hành trình 1
- **THEN** bản đồ hiện "Quest complete!" và nút "New quest"; bấm nút tạo hành trình 2 với Listening của Mock 2

#### Scenario: Còn chặng mở
- **WHEN** Mây đã chốt 6 chặng
- **THEN** bản đồ không có nút "New quest"

### Requirement: Đề cố định sau khi tạo
Mở lại, tải lại trang hoặc đổi người chơi SHALL dựng chặng từ bản chụp đã lưu, MUST NOT sinh lại đề từ lịch sử mới. Bản nháp và bản ghi MUST chỉ chứa mã, thứ tự và câu trả lời, không chứa chữ đề, tranh hay âm thanh.

#### Scenario: Lịch sử đổi sau khi tạo
- **WHEN** Mây tạo hành trình, nộp một lượt luyện E8 có thẻ mới, rồi tải lại trang
- **THEN** ô is/are của hành trình vẫn là hai thẻ đã có trong bản chụp

### Requirement: Bản đồ Garden Quest
Màn bản đồ SHALL hiện bản đồ minh hoạ với 7 điểm theo thứ tự đặt tại vị trí của thiết kế; mỗi điểm có icon chặng, số (hoặc dấu ✓ khi đã chốt), tên chặng và trạng thái bằng chữ: "Not started", "x/N answered" (chặng 1–5), "x/N done" (chặng 6–7) hoặc "Finished". Một điểm MUST được đánh dấu "Next" bằng vòng viền và chữ, không chỉ bằng màu. Chạm điểm chưa chốt MUST mở chặng đó; chạm điểm đã chốt MUST mở kết quả chặng; khi chưa có hành trình, các điểm MUST không bấm được.

#### Scenario: Thứ tự bất kỳ
- **WHEN** Mây mở chặng Science trước Listening và làm 4 ý
- **THEN** bản đồ ghi Science "4/30 answered", Listening "Not started"

#### Scenario: Điểm đã chốt
- **WHEN** Mây chạm điểm Listening đã "Finished"
- **THEN** kết quả chặng Listening mở ra, không có ô nào sửa được

#### Scenario: Chưa có hành trình
- **WHEN** hồ sơ mới mở bản đồ
- **THEN** bảy điểm ghi "Not started" và không bấm được, thẻ chặng tiếp theo ghi "Stage 1 of 7", "Listening" và có nút "Start quest"

### Requirement: Thẻ cạnh bản đồ và phần đầu màn
Cạnh bản đồ MUST có thẻ chặng tiếp theo (thẻ tiếp tục, có "Start quest" khi chưa có hành trình) và thẻ "My garden" ghi số hạt, hoa, sticker, có nút "See my garden" mở màn My garden và nút "My review list · {n}". Phần đầu màn MUST chỉ có "My results" và "Home"; "How to play" ở chân bản đồ mở hộp hướng dẫn; "Report" mở từ Parent Hub.

#### Scenario: Đầu bản đồ trên điện thoại
- **WHEN** Mây mở bản đồ ở khung 360 × 740
- **THEN** phần đầu màn có đúng hai nút "My results" và "Home", bảy điểm đều nằm trong bản đồ, mỗi điểm rộng và cao tối thiểu 48 px, và trang không cuộn ngang

#### Scenario: Thẻ My garden trên bản đồ
- **WHEN** Mây có 2 hạt, 1 hoa và 3 thẻ trong danh sách ôn
- **THEN** thẻ My garden ghi 2 Seeds, 1 Flowers, 0 Stickers và nút "My review list · 3" mở My review list

### Requirement: Thẻ tiếp tục
Bản đồ SHALL có thẻ tiếp tục ghi tên chặng sửa gần nhất còn mở cùng số đã làm, và nút "Continue" mở chặng đó tại vị trí đã lưu. Khi chặng đó vừa chốt, thẻ MUST gợi ý chặng còn mở đầu tiên theo thứ tự.

#### Scenario: Continue mở đúng câu
- **WHEN** Mây dừng ở câu 2 của Listening, về Map rồi bấm "Continue"
- **THEN** Listening mở ở câu 2, tên đã gắn ở câu 1 vẫn còn trên tranh

#### Scenario: Gợi ý sau khi chốt
- **WHEN** Mây chốt Word Hunt khi Listening chưa chốt
- **THEN** thẻ tiếp tục gợi ý Listening

### Requirement: Chơi chặng tự chấm
Chặng 1–5 SHALL dùng màn chặng, trình phát bài nghe, màn soát bài và hộp xác nhận của đề thi thử, không có đồng hồ và không có màn chuẩn bị. Màn soát bài MUST có nút "Finish stage"; nút "Map" MUST lưu và về bản đồ. Trong lúc làm, màn MUST NOT hiện đúng sai, đáp án hay điểm.

#### Scenario: Không đồng hồ
- **WHEN** Mây mở chặng Listening
- **THEN** màn không có đồng hồ đếm ngược và bài nghe chỉ phát khi bé bấm

#### Scenario: Đổi chặng giữa bài nghe (F01)
- **WHEN** Mây đang nghe Listening, mở Science, rồi mở Story Time, rồi quay lại Listening
- **THEN** mỗi chặng giữ đúng câu đã dừng, Listening tiếp tục từ mốc đã lưu và không lúc nào có hai âm thanh cùng phát

### Requirement: Chốt chặng
"Finish stage" SHALL mở hộp "Finish stage?" theo cùng mẫu với hộp "Finish test?" ("N questions left. Once you finish, you can’t change your answers."), rồi chốt chặng đúng một lần thành một bản ghi; ý trống ghi là bỏ qua và không phải sai. Hủy MUST giữ nguyên bài. Sau khi chốt, chặng MUST chỉ đọc; mọi thao tác ghi vào chặng đó MUST bị từ chối.

#### Scenario: Nộp thiếu Science
- **WHEN** Mây làm 4 ô nhãn cây (ô 1 sai) rồi bấm "Finish stage"
- **THEN** hộp "Finish stage?" ghi "26 questions left."; bấm "Finish" cho Science 3/30, 1 sai, 26 bỏ trống

#### Scenario: Nộp hai lần (F06)
- **WHEN** Mây bấm "Finish stage" hai lần thật nhanh rồi tải lại trang
- **THEN** chỉ có một bản ghi cho chặng đó và chặng hiện "Finished"

#### Scenario: Hủy nộp (F07)
- **WHEN** Mây bấm "Finish stage" rồi "Go back"
- **THEN** không có bản ghi mới và các ý đã làm vẫn còn

### Requirement: Chặng làm cùng bố mẹ
Chặng Try It Out (8 nhiệm vụ) và Speaking (9 thẻ) SHALL dùng màn thẻ nói: lời nhắc, tranh, "Show an example", và các mức "On my own", "With help", "Needs practice", "Not assessed", "Skip", người đánh giá mặc định "Parent". Chặng MUST chốt được bất cứ lúc nào qua "Finish stage" với xác nhận; thẻ chưa làm khi chốt MUST thành Skipped. Hai chặng này MUST NOT có điểm.

#### Scenario: Chốt Speaking một phần
- **WHEN** câu 1 With help, câu 2 On my own, câu 3 Not assessed, rồi "Finish stage"
- **THEN** kết quả chặng ghi 2 rated, 1 not assessed, 6 skipped, không có điểm /9 hay /10

#### Scenario: Thẻ hai yêu cầu
- **WHEN** Mây mở thẻ "One or many?"
- **THEN** thẻ hiện cả yêu cầu số nhiều và yêu cầu vị trí, một bộ nút đánh giá

### Requirement: Tổng kết hành trình
Bản đồ SHALL hiện "English x/43" chỉ khi chặng 1–4 đều đã chốt và "Science x/30" chỉ khi chặng 5 đã chốt; trước đó MUST hiện tiến độ chốt ("2 of 4 English stages finished"), không hiện 0. Try It Out và Speaking MUST hiện "{n}/8 rated", "{n}/9 rated". Hành trình MUST NOT có điểm tổng /90.

#### Scenario: Chốt 4 chặng English trừ một (F05)
- **WHEN** Mây chốt Listening, Word Hunt, Sentence Lab, chưa chốt Story Time và Science
- **THEN** bản đồ hiện "3 of 4 English stages finished", không có "English x/43" và không có "Science 0/30"

#### Scenario: Chốt ngược thứ tự
- **WHEN** Mây chốt Science trước mọi chặng khác với 25 ý đúng
- **THEN** bản đồ hiện "Science 25/30"

### Requirement: Riêng từng hồ sơ
Hành trình, bản nháp chặng và kết quả chặng SHALL chỉ đọc và ghi dưới khóa của hồ sơ đang chọn. Đổi người chơi MUST dừng âm thanh, giữ bài dở của người trước và mở dữ liệu của người sau.

#### Scenario: Hai hồ sơ trùng tên (F12)
- **WHEN** hai hồ sơ "Mây" khác avatar, mỗi hồ sơ tạo một hành trình rồi tải lại trang
- **THEN** mỗi hồ sơ thấy bản đồ, chặng dở và kết quả của riêng mình

#### Scenario: Đổi người khi đang xếp chữ
- **WHEN** Mây đang xếp dở một từ ở Word Hunt, đổi sang Nắng rồi đổi lại Mây
- **THEN** Nắng chưa có hành trình; Mây "Continue" thấy đúng các ô chữ đã đặt

### Requirement: Nội dung đã đổi
Khi bản chụp có mã không còn trong nội dung hiện tại, điểm chặng tương ứng SHALL hiện "This stage can’t open right now." và MUST NOT mở chặng với câu thay thế. Chặng đã chốt vẫn xem được từ bản ghi.

#### Scenario: Mã bị xóa khỏi ngân hàng
- **WHEN** bản chụp có một thẻ E4 không còn trong nội dung
- **THEN** điểm Word Hunt hiện thông báo trên, các chặng khác vẫn mở được

### Requirement: Thẻ Speaking của chặng dùng được Coach
Khi Coach dùng được, 9 thẻ Speaking của chặng Garden Quest MAY được nói với Coach, đổi tay/AI giữa các thẻ; kết quả AI MUST NOT đổi điểm chặng, seed, mẫu số 43 English + 30 Science, 8 Try It Out hay 9 thẻ Speaking, và đánh giá "Rated by Parent" vẫn là đánh giá của người lớn.

#### Scenario: Chặng Speaking với Coach
- **WHEN** bé làm chặng 7 với Coach và AI ghi 5 thẻ Verified
- **THEN** bản ghi chặng có kết quả AI riêng cho từng thẻ, seed và điểm chặng như khi không có Coach
