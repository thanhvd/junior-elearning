# interactions/spell Specification

## Purpose

Cho bé xếp các thẻ chữ thành từ theo tranh bằng cách chạm, tự sửa từng chữ, và tiếp tục đúng chỗ sau khi nghỉ.

## Requirements

### Requirement: Chạm thẻ để xếp chữ
Mỗi ý xếp thẻ SHALL hiện tranh (nếu có), một hàng ô bằng số thẻ của ý và các thẻ rời. Ký tự không phải chữ của đáp án, như dấu gạch của `T-shirt`, MUST hiện sẵn trong hàng ô và không phải thẻ. Ở task xếp câu, thẻ là cụm từ và hàng ô hiện câu đang ghép. Chạm một thẻ MUST đặt nó vào ô trống đầu tiên; thẻ đã dùng hiển thị là đã dùng và không bấm được. Task có nhiều ý dùng bộ chuyển câu, mỗi ý một màn.

#### Scenario: Xếp g rồi o
- **WHEN** bé chạm thẻ g rồi thẻ o
- **THEN** hai ô đầu là g, o, hai thẻ đó không bấm được, và bản nháp lưu đúng thứ tự g, o

#### Scenario: Dấu gạch của T-shirt (T09)
- **WHEN** bé mở M1.R2.02
- **THEN** hàng có 7 ô với dấu gạch cố định ở ô thứ hai và 6 thẻ T, r, t, s, h, i

#### Scenario: Xếp cụm từ (T11)
- **WHEN** ở M1.R5.04 bé chạm Can, you, throw, a ball?
- **THEN** hàng ô hiện "Can you throw a ball?" và "a ball?" là một thẻ duy nhất

### Requirement: Trả chữ về
Chạm một thẻ trong hàng ô SHALL trả thẻ đó về hàng thẻ và dồn các thẻ phía sau lên. Nút "Start over" MUST trả mọi thẻ của ý đang mở về.

#### Scenario: Gỡ chữ giữa rồi xếp lại (P10)
- **WHEN** bé xếp g, a, o, chạm chữ a trong hàng ô để gỡ (hàng ô thành g, o), rồi chạm thẻ a và thẻ t
- **THEN** hàng ô là g, o, a, t, mỗi thẻ chỉ dùng một lần và chặng được tính đã làm

#### Scenario: Start over
- **WHEN** bé đã xếp 3 chữ và bấm "Start over"
- **THEN** mọi ô trống, mọi thẻ bấm được và tiến độ chặng là 0/1

#### Scenario: Gỡ thẻ lặp (T09)
- **WHEN** ở ý `tent` bé xếp t, e, n, t, gỡ thẻ t đầu tiên rồi chạm lại thẻ t vừa trả về
- **THEN** hàng ô là e, n, t, t, không mất và không nhân đôi thẻ nào

### Requirement: Xếp dở được giữ
Mỗi thẻ đặt vào hoặc gỡ ra SHALL được lưu ngay. Khi chưa đặt hết thẻ của ý, ý MUST hiển thị là chưa làm.

#### Scenario: Tải lại khi đang xếp (P04)
- **WHEN** bé xếp g, o, tải lại, chọn lại hồ sơ và mở Spell the Word
- **THEN** hai ô đầu vẫn là g, o và Garden ghi Spell the Word 0/1

#### Scenario: Đổi hồ sơ khi đang xếp (§2 bước 4)
- **WHEN** Mây xếp d, u ở M1.R2.01, về Garden, tạo hồ sơ Nắng, rồi đổi lại Mây và chọn Continue trên Mock Test 1
- **THEN** Nắng không thấy bài dở của Mây, và M1.R2.01 của Mây vẫn có d, u
