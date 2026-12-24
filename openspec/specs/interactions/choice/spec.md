# interactions/choice Specification

## Purpose

Cho bé trả lời các ý một lựa chọn (chọn từ, ✓/✗, YES/NO theo tranh, nối hỏi–đáp, L/N, A/P, Yes/No, Loud/Quiet, tính chất) bằng một lần chạm, với tranh hoặc câu của ý luôn hiện cùng phương án.

## Requirements

### Requirement: Một ý mỗi màn với tranh và phương án
Mỗi ý SHALL hiện trên một màn: tranh của ý hoặc tranh chung của task, câu của ý (nếu có), và các phương án là nút chạm có chữ. Chạm một phương án MUST chọn nó và lưu ngay; phương án đang chọn MUST được đánh dấu bằng ký hiệu và trạng thái nhấn, không chỉ bằng màu. Ký hiệu ✓ và ✗ MUST có nhãn đọc màn hình "Tick" và "Cross".

#### Scenario: Chọn ✗ ở M2.R3.03
- **WHEN** bé mở câu 3 task ✓/✗ của Mock Test 2 và chạm ✗
- **THEN** ✗ được đánh dấu đã chọn, bộ chuyển câu đánh dấu câu 3 đã làm và bản nháp lưu ✗ cho M2.R3.03

#### Scenario: Tranh chung giữ nguyên trong cả task (T13)
- **WHEN** bé đi từ câu 1 tới câu 5 task YES/NO của Mock Test 1
- **THEN** mọi câu đều hiện tranh bãi biển, phóng to được, và không câu nào hiện tranh nông trại

### Requirement: Đổi và xóa lựa chọn
Chạm phương án khác SHALL thay lựa chọn. Nút "Clear" MUST xóa lựa chọn của ý đang mở và tiến độ giảm một ý. Đổi lựa chọn MUST NOT hiện đúng sai.

#### Scenario: Đổi rồi xóa
- **WHEN** bé chọn ✓, đổi sang ✗, rồi bấm "Clear"
- **THEN** ý không còn lựa chọn và không có thông báo đúng sai nào

### Requirement: Nối hỏi–đáp mỗi đáp án một lần
Trong task nối hỏi–đáp, phương án đang dùng ở câu khác SHALL hiện "Used in question n". Chạm phương án đó MUST NOT đổi bản nháp; màn MUST báo "That answer is in question n." và có nút "Go to question n". Phương án của ví dụ MUST hiện trong dòng ví dụ và MUST NOT chọn được.

#### Scenario: Đáp án đã dùng (T12)
- **WHEN** ở M2.R5 bé đã chọn "There are four." cho câu 3, rồi ở câu 1 chạm "There are four."
- **THEN** câu 1 không đổi, màn báo "That answer is in question 3." và nút "Go to question 3" mở câu 3

#### Scenario: Ví dụ khóa
- **WHEN** bé mở task nối hỏi–đáp của Mock Test 2
- **THEN** dòng ví dụ là "Are you planting seeds? → Yes, I am!" và "Yes, I am!" không có trong các nút phương án

### Requirement: Chọn nhiều phương án
Ý chọn nhiều SHALL cho chạm để bật hoặc tắt từng phương án; mỗi phương án đang chọn MUST có ký hiệu và trạng thái nhấn. Màn MUST ghi "Choose two." (theo số phần của khóa) và lưu ngay sau mỗi lần chạm.

#### Scenario: Bật rồi tắt
- **WHEN** bé chạm radio, chạm drum, rồi chạm drum lần nữa ở S2C-01
- **THEN** chỉ radio đang được chọn và bản nháp lưu "radio"

### Requirement: Đoạn đọc dùng chung
Nhóm có đoạn đọc SHALL hiện đoạn đọc trên mọi câu của nhóm, cùng câu của ý và các phương án, để bé đọc lại mà không rời màn.

#### Scenario: Đọc On the farm
- **WHEN** bé mở E9-01 rồi E9-02
- **THEN** cả hai màn đều hiện trọn đoạn *On the farm* cùng câu của ý và hai phương án Yes, No

### Requirement: Phương án là tranh
Một ý SHALL có thể có phương án là tranh thay cho chữ. Mỗi phương án tranh MUST là một nút chạm ít nhất 48 px, có nhãn đọc màn hình "Picture n" (n theo thứ tự hiện), MUST NOT có chữ hay mô tả nêu tên vật trong tranh, và khi được chọn MUST có ký hiệu cùng trạng thái nhấn, không chỉ bằng màu. Chạm phương án tranh MUST chọn nó và lưu ngay như phương án chữ.

#### Scenario: Chọn tranh thứ ba
- **WHEN** ở thẻ "Listen and find" bé chạm tranh thứ ba
- **THEN** tranh thứ ba có ký hiệu đã chọn và trạng thái nhấn, bản nháp lưu phương án đó, và nhãn đọc màn hình của nó là "Picture 3"

### Requirement: Câu đọc to của ý
Một ý SHALL có thể có câu đọc to: màn hiện nút "Listen" đọc câu đó bằng giọng máy của thiết bị, và chữ của câu MUST NOT hiện trên màn trước khi ý được chấm. Không có giọng máy thì nút MUST không chặn việc trả lời.

#### Scenario: Nghe rồi chọn
- **WHEN** bé chạm "Listen" ở thẻ "Listen and find" của `U3A-glass`
- **THEN** thiết bị đọc "glass" và chữ "glass" không hiện cho tới khi thẻ xong
