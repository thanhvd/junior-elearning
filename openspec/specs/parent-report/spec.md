# parent-report Specification

## Purpose
Cho bố mẹ một màn Report đọc được trong vài phút: bé đã làm tới đâu trong Garden Quest, điểm từng chặng qua các hành trình gần đây, mục nào đã thành thạo hay cần ôn, và đi thẳng tới phiếu nguồn của từng con số.

## Requirements

### Requirement: Báo cáo theo chặng
Màn "Report" SHALL có một khối cho mỗi chặng, liệt kê tối đa bốn hành trình gần nhất đã chốt chặng đó, mới nhất trước, mỗi dòng ghi "Quest N", ngày và điểm "x/tổng" (chặng 1–5) hoặc "On my own {a}/{b} rated" kèm số Not assessed và Skipped (chặng 6–7). Chặng chưa chốt lần nào MUST ghi "Not finished yet", không ghi 0. Chạm một dòng MUST mở kết quả chặng nguồn ở chế độ chỉ đọc.

#### Scenario: Năm hành trình
- **WHEN** Mây đã chốt Science ở 5 hành trình
- **THEN** khối Science có 4 dòng Quest 5, 4, 3, 2 và chạm dòng Quest 3 mở kết quả Science của hành trình 3

#### Scenario: Speaking không chia khi chưa đánh giá
- **WHEN** Speaking của hành trình gần nhất có mọi thẻ Not assessed hoặc Skipped
- **THEN** dòng ghi "Speaking · Not assessed" kèm số Not assessed và Skipped, không có phép chia

### Requirement: Đã thử, thành thạo, cần ôn
Mỗi khối chặng SHALL ghi ba số tính từ lịch sử Garden Quest và lượt ôn: "Tried" (mục đã được hỏi trực tiếp và có kết quả được tính), "Mastered" (theo chuỗi tự làm), "To review" (đang ở Try again hoặc đến hạn Memory check). Mỗi số MUST khớp với danh sách ôn và bản ghi; mục chỉ có kết quả trống, Skipped hoặc Not assessed MUST NOT tính là "Tried".

#### Scenario: Sau khi sửa nhãn cây
- **WHEN** Science có 3 đúng, 1 sai, 26 trống và ô sai đã được tự sửa đúng
- **THEN** khối Science ghi "Tried 4", "Mastered 0", "To review 0"

### Requirement: Science lặp lại
Từ hành trình thứ hai, dòng Science SHALL có nhãn "Review · same questions" vì 30 ý giữ nguyên qua các hành trình.

#### Scenario: Hành trình 2
- **WHEN** Mây chốt Science ở hành trình 1 và 2
- **THEN** dòng Quest 2 có nhãn "Review · same questions", dòng Quest 1 không có

### Requirement: Thử đủ dạng và số mục đã hỏi
Report SHALL ghi "Game types tried: x of 7" (nối tên, tô màu, chọn, xếp chữ, điền chữ, gắn nhãn, thẻ đánh giá) chỉ tính dạng có ít nhất một ý trả lời thật hoặc thẻ được đánh giá, và riêng "Items asked: x of y" là số mục khác nhau đã được hỏi trực tiếp trên tổng số mục trong các bể của blueprint. Phương án nhiễu MUST NOT được tính. Report MUST NOT ghi "All topics reviewed" chỉ vì đã chốt đủ 7 chặng.

#### Scenario: Nộp trắng một dạng (F14)
- **WHEN** Mây chốt mọi chặng nhưng Listening trắng
- **THEN** "Game types tried" không tính nối tên và tô màu, và "Items asked" không tăng vì các ý của Listening

### Requirement: Mở Report và chữ hiển thị
Report SHALL mở từ mục "Quest report" của Parent Hub và hiện bằng tiếng Anh (en-GB), ngày theo thiết bị, không phần trăm khi chưa có dữ liệu. Khi hồ sơ chưa có chặng nào chốt, màn MUST hiện "No quest results yet." và nút về Parent Hub. Chạm một dòng mở kết quả chặng; nút chính của kết quả MUST đưa về Report.

#### Scenario: Hồ sơ mới
- **WHEN** hồ sơ mới mở "Quest report" trong Parent Hub
- **THEN** màn hiện "No quest results yet." và không có con số phần trăm nào
