# quest-generator Specification

## Purpose
Tạo đề tổng hợp Garden Quest 7 chặng từ một blueprint cố định và ngân hàng đã duyệt, tái hiện được từ seed, đủ dạng ở mỗi lượt, ưu tiên nội dung bé chưa gặp hoặc còn yếu, và không bao giờ phát hành một đề thiếu dạng.

## Requirements

### Requirement: Blueprint mixed-v1
Hệ thống SHALL có một blueprint `mixed-v1` khai báo 7 chặng theo thứ tự Listening, Word Hunt, Sentence Lab, Story Time, Science, Try It Out, Speaking với 24 nhóm. Số ý mỗi nhóm MUST là 5, 5 / 4, 2, 3, 3, 3 / 3, 2, 3, 2, 2 / 3, 3 / 3, 2, 4, 7, 4, 4, 4, 2 / 8 / 9. Mỗi nhóm MUST nêu nguồn ứng viên (task M1/M2, Science Mini Test, bài hoặc thẻ Phase 3) và cách chọn (giữ nguyên, chọn ý, chọn gói).

#### Scenario: Đếm cấu trúc
- **WHEN** đọc blueprint `mixed-v1`
- **THEN** có 7 chặng, 24 nhóm, tổng 90 mục, trong đó 73 ý tự chấm (43 English ở chặng 1–4, 30 Science ở chặng 5) và 17 mục đánh giá (8 nhiệm vụ, 9 thẻ nói)

### Requirement: Nguồn của từng ô
Các ô SHALL lấy ứng viên như sau: Listening = cả hai task nghe của một đề; Word Hunt = 4 từ M1.R1/M2.R1, 2 thẻ E1, 3 từ M1.R2/M2.R2, 3 từ M1.R4/M2.R4, 3 thẻ E4; Sentence Lab = 3 câu M1.R3/M2.R3, 2 thẻ E5, 3 cặp của M1.R6 hoặc M2.R5, 2 câu M1.R5, 2 thẻ E8; Story Time = 3 câu M1.R7 hoặc M2.R6, 3 thẻ E9; Science = 30 ý Science Mini Test giữ nguyên.

#### Scenario: Câu ✓/✗ đã chốt khóa
- **WHEN** bộ sinh dựng nhóm ứng viên cho ô ✓/✗
- **THEN** M2.R3.03 (✗) và M2.R3.05 (✓) có trong nhóm ứng viên như mọi câu khác

#### Scenario: Science giữ nguyên
- **WHEN** sinh bất kỳ đề nào
- **THEN** chặng Science có đúng 8 nhóm của Science Mini Test, cùng thứ tự, cùng 30 ý và cùng tranh nhãn cây

### Requirement: Gói theo lượt lẻ và chẵn
Với hành trình thứ n của một hồ sơ, Listening, ô hỏi–đáp và ô tranh lớn SHALL dùng Mock 1 khi n lẻ và Mock 2 khi n chẵn. Gói nghe MUST giữ nguyên MP3, tranh, ví dụ, vùng chạm, câu và thứ tự của đề gốc. Ba câu tranh lớn MUST cùng một tranh.

#### Scenario: Lượt 1 và lượt 2
- **WHEN** sinh hành trình 1 rồi hành trình 2 của cùng hồ sơ
- **THEN** hành trình 1 có M1.L1 và M1.L2, hành trình 2 có M2.L1 và M2.L2 (Track 07 và Track 10), mỗi nhóm đủ 5 ý

#### Scenario: Không trộn tranh
- **WHEN** hành trình chẵn chọn ba câu tranh lớn
- **THEN** cả ba đều thuộc M2.R6 với tranh nông trại, không có câu của M1.R7

### Requirement: Thứ tự ưu tiên khi chọn
Trong mỗi ô, bộ sinh SHALL chọn ứng viên theo: chưa thử trực tiếp trước, rồi yếu, rồi đã thử lâu nhất, rồi thứ tự giả ngẫu nhiên theo seed. Ý đã chọn MUST hiện theo thứ tự nguồn. Bộ sinh MUST NOT đọc lưu trữ hay đồng hồ; mọi đầu vào được truyền vào.

#### Scenario: Ưu tiên chưa gặp
- **WHEN** hồ sơ đã thử E8-01 đến E8-08 và chưa thử E8-09, E8-10
- **THEN** ô is/are chọn E8-09 và E8-10

#### Scenario: Ưu tiên yếu sau chưa gặp
- **WHEN** hồ sơ đã thử cả 10 thẻ E8, lần gần nhất của E8-03 sai, các thẻ khác đúng
- **THEN** ô is/are có E8-03

### Requirement: Không lặp trong một đề
Một đề SHALL có 90 mã mục khác nhau. Trong một ô mà mỗi ý có đáp án là từ riêng (xếp chữ, điền chữ, chọn từ với phương án riêng từng ý, ghép hỏi–đáp) MUST NOT có hai ý cùng đáp án sau khi bỏ "a"/"an" và không phân biệt hoa thường; ô dùng chung một danh sách phương án (✓/✗, YES/NO, Yes/No, a/e/u, is/are, chữ cái tranh) được lặp đáp án, nhưng mỗi ý vẫn có đúng một phương án là khóa. Câu ví dụ MUST NOT được chọn.

#### Scenario: Cùng từ ở hai đề
- **WHEN** ô chọn từ có ứng viên M1.R1 "cook" và M2.R1 "cook"
- **THEN** đề chỉ có nhiều nhất một trong hai

#### Scenario: Mỗi ý đúng một khóa qua 100 bộ đầu vào
- **WHEN** sinh đề với seed 0–99 cho bốn hồ sơ kiểm
- **THEN** mỗi ý chặng 2–4 có đúng một phương án bằng khóa, ô có đáp án riêng không lặp đáp án, và bản chụp không chứa chữ khóa nào

### Requirement: Ghép hỏi–đáp ba cặp
Ô hỏi–đáp SHALL lấy 3 cặp của cùng một task và tạo danh sách đáp án chỉ từ 3 đáp án của các cặp đó, theo thứ tự giả ngẫu nhiên theo seed, mỗi đáp án dùng một lần. Đáp án hiện không có chữ cái đầu của đề in ("C. "). Ba đáp án MUST khác nhau.

#### Scenario: Ba cặp Mock 1
- **WHEN** hành trình lẻ chọn 3 cặp M1.R6
- **THEN** nhóm có đúng 3 câu hỏi, 3 đáp án không có tiền tố chữ cái, và điền theo khóa cho 3/3

### Requirement: Try It Out và Speaking
Chặng Try It Out SHALL có 8 nhiệm vụ LAB-1 đến LAB-8 cố định, mỗi nhiệm vụ có tên, yêu cầu, mẫu cho bố mẹ, nguồn booklet và bài Phase 3 liên quan. Chặng Speaking SHALL có 9 thẻ theo thứ tự cố định: About me, Count and name the colour, First sounds, One or many?, Take turns, Look and speak, Living things, Sound, Materials; mỗi thẻ ghép từ một hoặc hai thẻ nói Phase 3 theo bể của thẻ đó.

#### Scenario: Thẻ hai yêu cầu
- **WHEN** sinh thẻ One or many?
- **THEN** thẻ gồm một thẻ P5M và một thẻ P5W, có cả hai yêu cầu và hai mẫu, mã thẻ ghép hai mã bằng "+"

#### Scenario: Luân phiên theo bằng chứng
- **WHEN** hồ sơ đã được đánh giá P4R-01 ở hành trình trước, chưa gặp P4R-02, P4R-03
- **THEN** thẻ Take turns của hành trình mới là P4R-02 hoặc P4R-03

### Requirement: Tái hiện từ đầu vào
Cùng blueprint, ngân hàng, số thứ tự hành trình, seed và chỉ mục bằng chứng SHALL cho cùng bản chụp (cùng mã ý, thứ tự, đáp án ghép). Hồ sơ có lịch sử khác MAY cho đề khác với cùng seed.

#### Scenario: Gọi hai lần
- **WHEN** gọi bộ sinh hai lần với cùng đầu vào
- **THEN** hai bản chụp bằng nhau từng trường

### Requirement: Bản chụp đề gọn
Bản chụp SHALL chỉ chứa mã blueprint, số thứ tự hành trình, seed, phiên bản nội dung ghép từ các nguồn, và theo từng chặng: mã nhóm, mã nguồn, mã ý theo thứ tự, thứ tự đáp án ghép, mã thẻ. Bản chụp MUST NOT chứa chữ đề, tranh, âm thanh hay khóa.

#### Scenario: Không có chữ đề
- **WHEN** tuần tự hóa một bản chụp thành JSON
- **THEN** chuỗi không chứa câu đề, URL tranh, MP3 hay chuỗi base64, và dưới 4 KB

### Requirement: Dựng nội dung từ bản chụp
Từ bản chụp, hệ thống SHALL dựng lại từng chặng: chặng 1–5 thành nhóm chấm được bằng kiểu nhóm sẵn có (mỗi nhóm thuộc mục "Listening", "Word Hunt", "Sentence Lab", "Story Time" hoặc "Science"), chặng 6–7 thành thẻ đánh giá. Dựng lại MUST NOT phụ thuộc bằng chứng hiện tại. Thiếu một mã trong ngân hàng hiện tại MUST trả lỗi nêu mã đó, không thay câu khác.

#### Scenario: Điền theo khóa
- **WHEN** dựng chặng 1–5 của một bản chụp và điền mọi ý theo khóa
- **THEN** chấm được English 43/43 (Listening 10, Word Hunt 15, Sentence Lab 12, Story Time 6) và Science 30/30

#### Scenario: Sai hết và trống hết
- **WHEN** chấm chặng 1–5 với mọi ý sai, rồi với mọi ý trống
- **THEN** cả hai cho 0 đúng, lần đầu 73 sai 0 trống, lần sau 0 sai 73 trống

#### Scenario: Mã không còn
- **WHEN** dựng một bản chụp có mã ý không còn trong ngân hàng
- **THEN** kết quả là lỗi nêu mã đó và không có nhóm nào được thay bằng câu khác

### Requirement: Thiếu ứng viên thì không tạo đề
Khi một ô không đủ ứng viên hợp lệ (thiếu khóa, thiếu tranh hoặc âm thanh, là ví dụ, đã dùng trong đề), bộ sinh SHALL dừng và trả lỗi nêu mã ô. Bộ sinh MUST NOT trả về đề rút bớt dạng hay bớt ý.

#### Scenario: Thiếu MP3
- **WHEN** kiểm đề với Track 10 coi như không tồn tại
- **THEN** đề chẵn báo lỗi nêu nhóm nghe và tệp thiếu

#### Scenario: Bể E4 rỗng
- **WHEN** chạy bộ sinh với bài E4 không còn thẻ
- **THEN** bộ sinh trả lỗi nêu ô nguyên âm của Word Hunt, không có bản chụp

### Requirement: Kiểm đề đã sinh
Mỗi bản chụp SHALL qua bộ kiểm: 7 chặng, 24 nhóm, đúng dãy số ý, 90 mã khác nhau, 73 ý có khóa hợp lệ (chữ xếp đủ ô, đúng số khe, mỗi đáp án ghép dùng một cách), 17 mục có mẫu và tiêu chí, hai nhóm nghe cùng đề, mỗi nhóm tranh hoặc đoạn văn một ngữ cảnh, mọi tranh và MP3 tồn tại.

#### Scenario: 100 bộ đầu vào
- **WHEN** chạy bộ sinh với seed 0–99 và số thứ tự 1–100, cho hồ sơ chưa học, đã thấy toàn bộ, chỉ sai một kỹ năng và nhiều mục cùng hạn
- **THEN** mọi bản chụp qua bộ kiểm không lỗi và điền theo khóa cho 43/43 và 30/30

### Requirement: Kiểm blueprint chặn build
Kiểm tra nội dung trước build SHALL kiểm blueprint: mọi nguồn tồn tại, mỗi ô có ít nhất số ứng viên cần chọn sau khi loại ví dụ và ý thiếu khóa, mỗi nhiệm vụ và thẻ có tranh tồn tại, các thẻ ghép đôi không cùng đặt một trường đơn (chữ lớn, màu, mẹo). Có lỗi MUST làm build thất bại.

#### Scenario: Nguồn sai tên
- **WHEN** blueprint trỏ tới task "M2.R9"
- **THEN** kiểm tra báo lỗi nêu "M2.R9" và `npm run build` dừng
