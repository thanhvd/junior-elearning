# visual-theme Specification

## Purpose
Giữ giao diện app đúng bản thiết kế đã duyệt (prototype PHASE-1..5): phản hồi khi trỏ và nhấn, nền tranh trang trí, nhắc nhanh dạng toast, đồng thời giữ các quy tắc trợ năng và không lộ đáp án.

## Requirements

### Requirement: Phản hồi khi trỏ và nhấn
Mọi nút đang bấm được SHALL nhấc lên 2 px khi con trỏ ở trên và lún xuống khi đang nhấn, chuyển trong khoảng 150 ms. Nút chính (`Let’s go!`, `Start`, `Next`, `Start test`…) MUST thu ngắn bóng đáy khi nhấn. Ô chọn, thẻ bài và nút phụ dạng phẳng MUST đổi nền khi con trỏ ở trên. Nút bị vô hiệu MUST NOT dịch chuyển.

#### Scenario: Di chuột lên nút chính
- **WHEN** con trỏ đặt lên "Let’s go!" ở màn chào
- **THEN** nút dịch lên 2 px, sáng hơn một chút, và trở lại khi con trỏ rời đi

#### Scenario: Nhấn giữ nút chính
- **WHEN** bé nhấn giữ "Let’s go!"
- **THEN** nút dịch xuống 2 px và bóng đáy còn 2 px

#### Scenario: Nút vô hiệu
- **WHEN** con trỏ đặt lên một nút đang vô hiệu
- **THEN** nút không dịch chuyển và giữ độ mờ

### Requirement: Trạng thái chọn hiện bằng hình và chữ
Nút câu đang mở SHALL có nền đậm chữ trắng; nút câu đã làm MUST có nền xanh nhạt kèm ký hiệu như spec `attempt-session` yêu cầu; ô chọn đang chọn và chấm hotspot đã chọn MUST có viền hoặc vòng nổi rõ. Trạng thái MUST NOT chỉ dựa vào màu.

#### Scenario: Câu đang mở
- **WHEN** Mây đang ở câu 2 của Listen and Match
- **THEN** nút "2" có nền đậm chữ trắng và tên truy cập của nút cho biết đây là câu hiện tại

### Requirement: Giảm chuyển động tắt dịch chuyển
Khi thiết bị yêu cầu giảm chuyển động hoặc Settings chọn "Reduce motion", nút SHALL NOT dịch chuyển hay phóng to khi trỏ/nhấn và mọi transition MUST tắt; đổi nền, viền và bóng vẫn hiện tức thì.

#### Scenario: Reduce motion
- **WHEN** Settings đặt "Reduce motion" và con trỏ đặt lên "Start"
- **THEN** nút không dịch chuyển và không có transition

### Requirement: Nền tranh trang trí
Màn chơi SHALL có nền tranh cố định phía sau nội dung (trời, mây, chim, đồi, cây, lối đi, hoa theo prototype PHASE-1..4); Home và Parent Hub dùng nền của PHASE-5 (trời, mặt trời, mây, đồi). Nền MUST ẩn khỏi trình đọc màn hình, không nhận tiêu điểm và không chặn chạm.

#### Scenario: Nền không chặn chạm
- **WHEN** bé chạm vào vùng nền trống cạnh thẻ
- **THEN** không có gì xảy ra và nút gần nhất vẫn bấm được bình thường

#### Scenario: Nền ẩn với trình đọc màn hình
- **WHEN** công cụ trợ năng đọc cây truy cập của màn chào
- **THEN** không có nút, ảnh hay chữ nào thuộc nền tranh

### Requirement: Tranh trang trí không lộ đáp án
Tranh và icon trang trí SHALL có `alt=""` hoặc `aria-hidden="true"` và MUST NOT chứa chữ hay hình là đáp án của một câu hỏi.

#### Scenario: Icon trò Spell the Word
- **WHEN** thẻ trò Spell the Word hiện icon khối chữ
- **THEN** icon ẩn khỏi trình đọc màn hình và không chứa từ cần ghép

### Requirement: Nhắc nhanh dạng toast
Lời nhắc ngắn khi bé thao tác thiếu bước (ví dụ "Pick a name first.") SHALL hiện trong một ô nổi ở đáy màn, được đọc qua vùng thông báo lịch sự, và tự ẩn; chữ của lời nhắc giữ như hiện có.

#### Scenario: Chưa chọn tên
- **WHEN** bé chạm một chấm trên tranh Listen and Match khi chưa chọn tên
- **THEN** ô nổi "Pick a name first." hiện ở đáy màn và trình đọc màn hình đọc câu đó

### Requirement: Kích thước chạm sau khi đổi kiểu
Mọi nút SHALL giữ vùng chạm tối thiểu 48 × 48 px ở khung 390 × 844 và 1280 × 900 sau khi áp kiểu mới, kể cả điểm trên bản đồ, ô màu và chấm hotspot.

#### Scenario: Quét kích thước
- **WHEN** công cụ kiểm tra đo mọi nút hiển thị ở màn chào, Home và một chặng nghe ở khung 390 × 844
- **THEN** không nút nào nhỏ hơn 48 × 48 px

### Requirement: Giao diện Coach theo PHASE-6.html
Các màn Speaking Coach MUST dùng token, thành phần và trạng thái tương tác của `docs/PHASE-6.html` (lớp `.p6`): nút gốc 48 px bo 16, hover sáng .97 và nâng 1 px, nhấn hạ 1 px, focus viền 3 px `#3473d1`, `.primary` gradient xanh, sóng `.wave` và spinner, bố cục hai cột và các breakpoint 850/470 px; giảm chuyển động (hệ điều hành hoặc cài đặt app) MUST tắt animation và transition.

#### Scenario: Probe trạng thái
- **WHEN** chạy `npm run compare -- p6-ready --probe`
- **THEN** style của `.primary`, `.secondary`, `.plain`, `.option` ở rest/hover/active khớp prototype

#### Scenario: Giảm chuyển động
- **WHEN** cài đặt Motion là "reduce" và bé đang thu
- **THEN** sóng không chuyển động
