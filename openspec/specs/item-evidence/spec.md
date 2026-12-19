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
