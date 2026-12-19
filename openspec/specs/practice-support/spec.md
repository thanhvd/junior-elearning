# practice-support Specification

## Purpose

Những phần hỗ trợ quanh thẻ luyện tập: nhắc cho người lớn, IPA, khung câu tả tranh, tranh lớn và lối vào Parent Check từ phía Science.

## Requirements

### Requirement: Khối For grown-ups
Mỗi thẻ nói SHALL có nút "For grown-ups" mở hoặc đóng một khối gồm tiêu chí quan sát của thẻ và lời dặn của nguồn khi có. Khối MUST đóng khi mở thẻ, MUST NOT chứa câu mẫu, và mở khối MUST NOT tính là đã mở mẫu.

#### Scenario: Lời dặn đặt cục tẩy
- **WHEN** bố mẹ mở "For grown-ups" ở thẻ P5W-03
- **THEN** khối hiện "Put a rubber under a chair." và tiêu chí của thẻ, không hiện "It’s under a chair."

### Requirement: IPA của mục English
Thẻ nói dựng từ mục English có IPA SHALL hiện IPA nguyên văn cạnh câu mẫu sau khi mở mẫu. IPA MUST NOT dùng để chấm và MUST NOT hiện trước khi mở mẫu.

#### Scenario: IPA của throw
- **WHEN** bé mở mẫu ở thẻ EV1-01
- **THEN** câu mẫu "throw" có IPA "/θrəʊ/" bên cạnh

### Requirement: Khung câu tả tranh
Thẻ tả tranh P6 SHALL hiện khung câu "It’s … / They’re …", "There is … / There are …", "He’s … / She’s …" cùng câu mẫu khi bấm "Show an example". Thẻ "Try with a new picture" MUST dùng khung câu này làm điều cần nghe.

#### Scenario: Khung câu sau lần thử
- **WHEN** bé mở thẻ P6-02 rồi bấm "Show an example"
- **THEN** màn hiện "It’s a robot. It’s got two arms." và ba dòng khung câu; trước khi bấm, khung câu chưa hiện

### Requirement: Tranh lớn
Chạm tranh của một thẻ SHALL mở tranh đó cỡ lớn trong hộp thoại có nút "Close". Đóng hộp thoại MUST trả tiêu điểm về tranh vừa chạm và MUST NOT đổi câu trả lời. Mô tả ảnh của tranh lớn MUST giữ chữ trung tính như tranh nhỏ.

#### Scenario: Tranh cây trong Plant parts (QA08)
- **WHEN** bé mở thẻ S1D-02, chạm tranh cây, xoay màn hình rồi đóng
- **THEN** tranh lớn hiện đủ bốn số 1–4 đúng phần cây, đóng xong tiêu điểm về tranh và phương án đã chọn không đổi

### Requirement: Lối vào Parent Check từ Science
Tab Science SHALL có nút "Science talk" mở nhóm Speak Like a Scientist (PC1–PC3), là cùng các bài của tab Speaking. Màn kết quả lượt cuối của S1E, S2E và S3G MUST có nút "Science talk" mở bài PC1, PC2, PC3 tương ứng. Hai lối vào MUST dẫn tới cùng bài và cùng lượt, không tạo lượt hay bản ghi thứ hai.

#### Scenario: Từ Sound tới PC2
- **WHEN** bé chốt lượt S2E rồi bấm "Science talk"
- **THEN** bài PC2 mở; nếu bé đã có lượt PC2 dở từ tab Speaking thì chính lượt đó mở ra
