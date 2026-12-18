# interactions/spell Specification

## Purpose

Cho bé xếp các thẻ chữ thành từ theo tranh bằng cách chạm, tự sửa từng chữ, và tiếp tục đúng chỗ sau khi nghỉ.

## Requirements

### Requirement: Chạm thẻ để xếp chữ
Màn Spell the Word SHALL hiển thị tranh, một hàng ô trống bằng số chữ của đáp án và các thẻ chữ rời. Chạm một thẻ MUST đặt chữ vào ô trống đầu tiên; thẻ đã dùng hiển thị là đã dùng và không bấm được.

#### Scenario: Xếp g rồi o
- **WHEN** bé chạm thẻ g rồi thẻ o
- **THEN** hai ô đầu là g, o, hai thẻ đó không bấm được, và bản nháp lưu đúng thứ tự g, o

### Requirement: Trả chữ về
Chạm một chữ trong hàng ô SHALL trả thẻ đó về hàng thẻ và dồn các chữ phía sau lên. Nút "Start over" MUST trả mọi thẻ về.

#### Scenario: Gỡ chữ giữa rồi xếp lại (P10)
- **WHEN** bé xếp g, a, o, chạm chữ a trong hàng ô để gỡ (hàng ô thành g, o), rồi chạm thẻ a và thẻ t
- **THEN** hàng ô là g, o, a, t, mỗi thẻ chỉ dùng một lần và chặng được tính đã làm

#### Scenario: Start over
- **WHEN** bé đã xếp 3 chữ và bấm "Start over"
- **THEN** mọi ô trống, mọi thẻ bấm được và tiến độ chặng là 0/1

### Requirement: Xếp dở được giữ
Mỗi chữ đặt vào hoặc gỡ ra SHALL được lưu ngay. Khi chưa đủ chữ, chặng MUST hiển thị là chưa làm.

#### Scenario: Tải lại khi đang xếp (P04)
- **WHEN** bé xếp g, o, tải lại, chọn lại hồ sơ và mở Spell the Word
- **THEN** hai ô đầu vẫn là g, o và Garden ghi Spell the Word 0/1
