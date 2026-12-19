# Spec Delta

## ADDED Requirements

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
