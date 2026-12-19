# Proposal

## Why

Sau `p3-practice-play`, bé đã luyện được mọi thẻ, nhưng thẻ nói còn thiếu những gì làm cho luyện nói ở nhà dùng được: nghe câu hỏi khi bố mẹ không đọc được, khung câu cho tranh P6, phần nhắc cho người lớn (tiêu chí, lời dặn đặt vật, IPA), xem tranh lớn, và lối vào Parent Check từ phía Science. PHASE-3 §4.4 yêu cầu giọng đọc phát khi bấm, ưu tiên giọng en-GB **cục bộ**, thiếu giọng vẫn chơi được, và không gửi gì ra khỏi máy.

Tương ứng phần còn lại của mốc 3.3 (Speaking) và liên kết Parent Check của 3.5 (ước lượng 8–12 giờ). Phụ thuộc `p3-practice-play`.

## What Changes

- Giọng đọc bằng giọng tiếng Anh **cục bộ** của trình duyệt (ưu tiên en-GB, rồi giọng tiếng Anh cục bộ khác): "Listen to the question" trên mọi thẻ nói, "Listen" cho câu mẫu sau khi mở, "Listen" cho đáp án khi thẻ đóng đã xong. Không có giọng cục bộ → câu "Ask a grown-up to read this with you." và vẫn chơi tiếp. Không dùng giọng mạng, không đọc tên bé, không micro, không lưu gì về giọng nói.
- Giọng đọc dùng chung luật "một nguồn âm tại một thời điểm" và dừng theo ngữ cảnh của âm thanh hiện có (đổi thẻ, về Practice Garden, đổi hồ sơ, trang ẩn, hộp thoại mở).
- Khối "For grown-ups" (đóng mặc định) trên thẻ nói: tiêu chí quan sát, lời dặn của nguồn (P5W "Put a rubber on a table."), IPA của mục English. IPA cũng hiện cạnh câu mẫu.
- P6: khung câu "It’s … / They’re …", "There is … / There are …", "He’s … / She’s …" hiện cùng câu mẫu sau lần thử đầu; thẻ "Try with a new picture" dùng khung câu làm điều cần nghe.
- Tranh lớn: chạm tranh của thẻ (đóng hoặc nói) mở tranh lớn trong hộp thoại, đóng trả tiêu điểm về chỗ cũ.
- Lối vào Parent Check: tab Science có nút "Science talk" mở đúng bài PC1–PC3 (cùng bài của Speaking → Speak Like a Scientist, không tạo bản sao); kết quả lượt cuối của mỗi unit Science (S1E, S2E, S3G) có nút "Science talk" tới bài PC tương ứng.

## Capabilities

### New Capabilities
- `speech-prompts`: đọc câu hỏi, câu mẫu, đáp án bằng giọng cục bộ; chọn giọng; khi không có giọng; quyền riêng tư.
- `practice-support`: khối For grown-ups, IPA, khung câu P6, tranh lớn, lối vào Parent Check từ Science.

### Modified Capabilities
- `audio-playback`: luật một nguồn âm và dừng theo ngữ cảnh áp cho cả giọng đọc.

## Impact

- Mã: `src/audio.ts` (thêm `speak()`; `stopAudio()` ngắt cả giọng đọc), `src/screens/Practice.tsx` (nút nghe, For grown-ups, khung câu, tranh lớn, Science talk), `src/screens/Results.tsx` (nút Science talk trên kết quả lượt cuối unit), `src/ui/index.tsx` (hộp thoại tranh lớn dùng `Dialog` có sẵn), `src/styles.css`, `e2e/practice.spec.ts`.
- Không thêm phụ thuộc, không có tệp âm thanh mới, không thêm khóa lưu trữ.
- Ca nghiệm thu: QA02 (nghe lại không đổi đánh giá), QA08 (tranh lớn nhãn cây), QA09, QA15 phần nói.
- Ngoài phạm vi: bản thu đã duyệt (chưa có tệp nào được duyệt), tách đánh giá "hiểu khái niệm" và "hỗ trợ diễn đạt" cho câu Science (D4 của design), thống kê (`p3-progress-links`).
