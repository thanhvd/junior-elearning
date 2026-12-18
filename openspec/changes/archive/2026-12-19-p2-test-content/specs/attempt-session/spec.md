# Spec Delta

## MODIFIED Requirements

### Requirement: Hình dạng câu trả lời theo nhóm
Câu trả lời SHALL được lưu theo nhóm: Listen and Match là ánh xạ tên → mã người, Listen and Colour là ánh xạ mã xe → màu, Label the Plant là ánh xạ mã ô → mã nhãn, nhóm xếp thẻ là ánh xạ mã ý → danh sách mã thẻ theo thứ tự ô, nhóm chọn phương án là ánh xạ mã ý → phương án, nhóm gõ chữ là ánh xạ mã ý → chuỗi đã gõ. Mỗi người trong Listen and Match MUST gắn với tối đa một tên. Bản nháp Spell the Word kiểu cũ (một danh sách mã thẻ cho cả nhóm) MUST vẫn mở được với đúng các thẻ đã đặt.

#### Scenario: Thứ tự thẻ chữ được giữ
- **WHEN** bé đặt thẻ g rồi thẻ o và tải lại
- **THEN** bản nháp giữ đúng hai mã thẻ theo thứ tự g, o

#### Scenario: Bản nháp kiểu cũ
- **WHEN** thiết bị có bản nháp Discovery Garden lưu trước change này với thẻ g, o trong Spell the Word
- **THEN** mở lại Spell the Word vẫn thấy g, o ở hai ô đầu và các câu trả lời khác không đổi

#### Scenario: Câu trả lời theo mã ý
- **WHEN** bé chọn ✗ cho M2.R3.03 và gõ "oo" cho M1.R4.01
- **THEN** bản nháp lưu `M2.R3.03` → ✗ trong nhóm ✓/✗ và `M1.R4.01` → "oo" trong nhóm điền chữ
