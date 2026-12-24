## ADDED Requirements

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
