# Proposal

## Why

Bốn dạng tương tác (nối tên, tô màu, xếp chữ, gắn nhãn) là phần khó nhất trên màn hình cảm ứng: vùng chạm sát nhau, phóng to, xoay máy và âm thanh. Cần thử trên máy thật sớm, trước khi nhập đủ đề ở Phase 2, và các dạng này sẽ được dùng lại cho Mock 1, Mock 2 và Science.

Tương ứng task 1.6–1.7 trong `docs/PHASE-1.md` (ước lượng 7–10 giờ). Phụ thuộc `p1-foundation`.

## What Changes

- Trình phát audio dùng chung: một nguồn tại một thời điểm, phát nguyên MP3 từ `start` đến `end` của đoạn, chỉ phát khi bé bấm. Dừng khi đổi câu, đổi hồ sơ, ẩn trang, rời màn hoặc mở hộp thoại. Tải lỗi hoặc trình duyệt từ chối thì báo và cho thử lại, không đánh sai. Kiểm tra độ lệch tua MP3 trên iPad thật.
- PictureBoard: tranh nền + lớp SVG cùng khung, tọa độ theo tỉ lệ ảnh thật, thu phóng và cuộn bên trong khung tranh, giữ đúng vùng chạm sau khi xoay máy và đổi kích thước.
- Màn 04 Listen and Match: chọn tên rồi chạm người, hiện đường nối, đổi hoặc xóa. Một người chỉ nối với một tên; nếu đã dùng thì chỉ rõ để bé đổi. Ví dụ Kim cố định, Dan là tên thừa.
- Màn 05 Listen and Colour: bảng 6 màu, chạm xe để tô, xóa, tô lại. Xe ví dụ đỏ không đổi được. Xe trên cây là phương án nhiễu.
- Màn 06 Spell the Word: thẻ chữ có mã riêng, chạm để đặt, chạm chữ đã đặt để trả lại, Start over. Mỗi chữ vào ô được lưu ngay; chưa đủ 4 chữ thì là nháp, chưa tính đã trả lời.
- Màn 07 Label the Plant: chọn nhãn rồi chạm ô số, thay hoặc gỡ nhãn. Mỗi ô là một ý.
- Không hiện đúng/sai khi chưa nộp. Mọi thao tác dùng được bằng chạm, chuột, Enter/Space; không bắt buộc kéo thả. Câu hướng dẫn en-GB, mỗi câu một thao tác, ví dụ “Pick a colour. Then tap the right lorry.”

## Capabilities

### New Capabilities
- `audio-playback`: phát đoạn audio theo mốc thời gian, một nguồn duy nhất, dừng theo sự kiện, xử lý lỗi tải/phát.
- `picture-board`: tranh có vùng chạm theo tỉ lệ, thu phóng, đường nối và lớp màu bám đúng vật thể.
- `interactions/match`: nối tên với người theo cặp, ràng buộc một người một tên, ví dụ và tên thừa.
- `interactions/colour`: tô màu vật thể theo vật + màu, vật ví dụ khóa, phương án nhiễu.
- `interactions/spell`: xếp thẻ chữ thành từ, trả thẻ, chữ trùng, trạng thái nháp.
- `interactions/label`: gắn nhãn từ vào ô đánh số, thay và gỡ nhãn.

### Modified Capabilities
- (none) — ghi câu trả lời đi qua `attempt-session` của `p1-foundation`, không đổi yêu cầu của nó.

## Impact

- Mã mới: các component trong `src/` cho audio, PictureBoard và 4 màn chơi. Không thêm phụ thuộc.
- Ca nghiệm thu chính: P03 (dừng âm khi đổi hồ sơ), P04, P05, P06, P07, P08 (phần thao tác và xe ví dụ), P09, P10, P11 (phần thao tác), P18, P20.
- Ngoài phạm vi: chấm điểm, xem trước khi nộp, nộp, kết quả, lịch sử (`p1-scoring-history`). Phản hồi đúng/sai khi luyện thuộc Phase 3.
- Điều kiện xong: làm được đủ 15 ý trên iPad Safari và một điện thoại, không phát chồng âm, đường nối và màu không lệch khi phóng to hoặc xoay.
