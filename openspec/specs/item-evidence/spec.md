# item-evidence Specification

## Purpose
Cho biết với từng mã ý hoặc mã thẻ, hồ sơ đã được hỏi trực tiếp lúc nào và kết quả mới nhất có cần giúp không, tính lại hoàn toàn từ bản ghi đã nộp để bộ sinh đề và lịch ôn dùng chung.

## Requirements

### Requirement: Tính lại từ bản ghi đã nộp
Bằng chứng SHALL được tính mỗi lần từ bản ghi đã nộp của đúng một hồ sơ (đề, lượt luyện, và các loại bản ghi sau này) và MUST NOT được lưu thành khóa riêng. Kết quả MUST không phụ thuộc thứ tự đọc bản ghi.

#### Scenario: Đảo thứ tự bản ghi
- **WHEN** tính bằng chứng từ cùng danh sách bản ghi theo hai thứ tự khác nhau
- **THEN** hai kết quả bằng nhau

### Requirement: Ba loại kết quả
Mỗi lần một mục được hỏi SHALL được xếp thành "independent" (ý đúng, thẻ đóng First try, thẻ nói On my own), "needs help" (ý sai, Corrected, Answer shown, With help, Needs practice) hoặc "not counted" (trống, Skipped, Not assessed). "Not counted" MUST NOT làm mục thành đã thử và MUST NOT đổi kết quả trước đó.

#### Scenario: Nộp trống
- **WHEN** bé nộp Mock Test 1 bỏ trống M1.R4.02
- **THEN** M1.R4.02 vẫn là chưa thử

#### Scenario: Chưa đánh giá sau lần sai
- **WHEN** P5W-03 được đánh giá With help, lần sau Not assessed
- **THEN** P5W-03 vẫn là đã thử và còn yếu

### Requirement: Chỉ hỏi trực tiếp mới tính
Bằng chứng SHALL chỉ ghi cho mục được hỏi trực tiếp. Một từ chỉ xuất hiện làm phương án nhiễu MUST NOT tạo bằng chứng. Thẻ nói ghép hai thẻ ghi bằng chứng cho từng thẻ thành phần với cùng kết quả.

#### Scenario: Phương án nhiễu
- **WHEN** bé trả lời đúng một câu chọn "a goat" với phương án "a dress"
- **THEN** chỉ ý đó có bằng chứng, không có bằng chứng nào cho "a dress"

#### Scenario: Thẻ ghép With help
- **WHEN** thẻ "P5M-02+P5W-03" được đánh giá With help
- **THEN** cả P5M-02 và P5W-03 có lần gần nhất là "needs help"

### Requirement: Lần gần nhất và trạng thái yếu
Với mỗi mục đã thử, bằng chứng SHALL cho thời điểm nộp của lần hỏi gần nhất được tính và cho biết mục có yếu không: yếu khi kết quả được tính gần nhất là "needs help".

#### Scenario: Sai rồi đúng
- **WHEN** E8-03 sai ở lượt ngày 19/12 rồi First try ở lượt ngày 20/12
- **THEN** E8-03 không yếu và lần gần nhất là ngày 20/12

### Requirement: Mã ý của bản ghi cũ
Với bản ghi đề không có mã ý trên dòng, bằng chứng SHALL lấy mã theo vị trí trong nhóm cùng mã của nội dung hiện tại khi số dòng bằng số ý; nếu không khớp, nhóm đó MUST bị bỏ qua và bản ghi không bị sửa.

#### Scenario: Bản ghi Phase 2
- **WHEN** có bản ghi Mock Test 2 nộp trước Phase 4 với dòng 3 của M2.R3 sai
- **THEN** M2.R3.03 là đã thử và yếu

### Requirement: Bằng chứng từ lượt ôn
Bản ghi lượt ôn đã lưu của hồ sơ SHALL là một nguồn bằng chứng cùng loại với bản ghi đã nộp: "independent" khi tự đúng hoặc bố mẹ chọn On my own, "needs help" khi sai, With help hoặc Needs practice, "not counted" khi Not assessed.

#### Scenario: Sửa đúng trong danh sách ôn
- **WHEN** S.A3.01 sai ở chặng Science rồi bé chọn "flower" và Check đúng trong danh sách ôn
- **THEN** lần gần nhất của S.A3.01 là lượt ôn đó và S.A3.01 không còn yếu

### Requirement: Chuỗi tự làm và hạn kiểm tra
Với mỗi mục, chuỗi tự làm SHALL bằng số kết quả "independent" liên tiếp tính từ kết quả "needs help" gần nhất (bỏ qua "not counted"). Hạn kiểm tra tới MUST là thời điểm của kết quả "independent" gần nhất cộng 24 giờ khi chuỗi là 1, 72 giờ khi chuỗi là 2, 168 giờ khi chuỗi từ 3. Chuỗi 0 MUST NOT có hạn. Thời điểm hiện tại MUST do bên gọi truyền vào.

#### Scenario: Ví dụ học lại (PHASE-4 §6.2)
- **WHEN** S.A3.01 sai lúc 18:00 ngày 19/12, tự sửa đúng lúc 18:10 ngày 19/12, đúng lại lúc 19:00 ngày 20/12, rồi sai lúc 19:00 ngày 23/12
- **THEN** sau 18:10 ngày 19/12 hạn là 18:10 ngày 20/12; sau 19:00 ngày 20/12 hạn là 19:00 ngày 23/12; sau lần sai ngày 23/12 chuỗi về 0 và không có hạn

#### Scenario: Bỏ qua không đổi lịch
- **WHEN** mục có chuỗi 1 và hạn 18:10 ngày 20/12, rồi được nộp trống ở hành trình sau
- **THEN** chuỗi vẫn 1 và hạn vẫn 18:10 ngày 20/12

### Requirement: Mastered
Một mục SHALL là Mastered khi chuỗi tự làm từ 2 trở lên. Kết quả "needs help" sau đó MUST bỏ nhãn này. Đã thấy hoặc đã hoàn thành đề MUST NOT tự làm mục thành Mastered.

#### Scenario: Hai lần tự đúng
- **WHEN** E8-03 tự đúng ở chặng Sentence Lab rồi tự đúng lần nữa ở lượt Memory check
- **THEN** E8-03 là Mastered; nếu lần sau sai thì không còn Mastered

### Requirement: Bằng chứng do AI kiểm tách riêng
Lần nói verified với scope answer và không mở ví dụ trước MUST được tính là bằng chứng loại "Answer checked by AI", tách khỏi đánh giá của người lớn; MUST NOT được đổi thành "On my own" hay "With help"; kết quả chưa kiểm được MUST NOT tạo bằng chứng thành thạo.

#### Scenario: Practice progress
- **WHEN** bé có 3 thẻ AI verified và chưa có đánh giá người lớn
- **THEN** Practice progress không tăng "On my own · Parent" hay "On my own · Self"; số "Answer checked by AI" là 3

### Requirement: Lượt Word Garden không là bằng chứng ý
Lượt Play và Check của Word Garden SHALL NOT tạo bằng chứng ý, trạng thái yếu, chuỗi tự làm hay Mastered cho bất kỳ mã ý nào, kể cả khi mã thẻ chứa mã mục của ngân hàng Science.

#### Scenario: Check Word Garden không đổi bằng chứng
- **WHEN** bé nộp một lượt Check Word Garden có thẻ của `U1C-stem`
- **THEN** bằng chứng của `U1C-stem` giống hệt trước lượt đó
