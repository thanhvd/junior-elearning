# Spec Delta

## MODIFIED Requirements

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
