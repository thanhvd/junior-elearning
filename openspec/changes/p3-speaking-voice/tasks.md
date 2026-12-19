# Tasks

## 1. Giọng đọc (2,5–3,5 giờ)

- [ ] 1.1 Thêm `speak()` vào `src/audio.ts` và để `stopAudio()` ngắt cả giọng đọc (design D1: chỉ giọng `localService` tiếng Anh, ưu tiên en-GB, chờ `voiceschanged` tối đa 1 giây, chuẩn hóa "/" và "___", mã lượt đọc bỏ sự kiện cũ); xác nhận bằng Vitest với `speechSynthesis` giả: chọn en-GB khi có cả en-US và en-GB cục bộ; chỉ giọng mạng → `error`; `stopAudio()` gọi `cancel()`; sự kiện `end` của câu cũ không đổi trạng thái của câu mới; "Yes, I can. / No, I can’t." đọc thành hai câu
- [ ] 1.2 Nút "Listen to the question" trên thẻ nói, "Listen" cho câu mẫu đã mở và cho đáp án của thẻ đóng đã xong, dừng khi đổi thẻ, câu nhắc "Ask a grown-up to read this with you." (design D2); xác nhận `e2e/practice.spec.ts` với `speechSynthesis` giả qua `addInitScript`: nghe câu hỏi ba lần ở P6-01 rồi "On my own" → thẻ ghi On my own, chưa mở mẫu (QA02); E8-01 chưa Check không có nút đọc đáp án; máy không có giọng → câu nhắc hiện, vẫn sang thẻ sau được (QA09); lỗi giữa câu → câu nhắc, không đọc tiếp; đổi thẻ và đổi hồ sơ khi đang đọc → `cancel()` được gọi, không đọc tiếp (QA09); bấm nghe liên tục không chồng giọng; không có yêu cầu quyền micro và không có request mạng mới khi đọc

## 2. Hỗ trợ trên thẻ (2,5–3,5 giờ)

- [ ] 2.1 Khối "For grown-ups" (tip + tiêu chí), IPA cạnh câu mẫu, khung câu P6 trong khối mẫu (design D3); xác nhận e2e: P5W-03 mở khối thấy "Put a rubber under a chair.", không thấy "It’s under a chair."; mở khối không làm thẻ ghi đã mở mẫu; EV1-01 sau khi mở mẫu có "/θrəʊ/", trước đó không có; P6-02 trước khi mở mẫu không có khung câu, sau khi mở có "It’s a robot. It’s got two arms." và ba dòng khung câu; P6-05 "Try with a new picture" dùng khung câu làm điều cần nghe
- [ ] 2.2 Tranh lớn cho mọi thẻ có tranh (design D3); xác nhận e2e: S1D-02 chạm tranh → hộp thoại có tranh với `alt` trung tính, đặt viewport ngang rồi dọc, đóng → tiêu điểm về nút tranh, lựa chọn không đổi (QA08); giọng đang đọc thì mở tranh lớn dừng giọng

## 3. Lối vào Parent Check (1,5–2 giờ)

- [ ] 3.1 Nút "Science talk" ở tab Science và trên kết quả lượt cuối của S1E, S2E, S3G (design D4); xác nhận e2e: tab Science → "Science talk" hiện nhóm Speak Like a Scientist ở tab Speaking; có lượt PC2 dở từ tab Speaking, chốt S2E → "Science talk" mở chính lượt PC2 đó (cùng `attemptId`); không có bản nháp thứ hai trong localStorage

## 4. Kiểm tra tích hợp

- [ ] 4.1 Chạy `npm run build` và toàn bộ e2e (Chromium + WebKit); một lượt PW01, một lượt P6, một lượt PC1 tới kết quả với giọng giả en-GB và với "không có giọng"
- [ ] 4.2 **Thủ công, không chặn:** trên iPhone Safari và máy tính bảng thật: nghe câu hỏi/câu mẫu với giọng en-GB của máy (và khi chưa tải giọng), đổi hồ sơ lúc đang đọc, xem tranh lớn khi xoay màn hình; cho bé thử một lượt Speaking 5 thẻ và ghi bé có phân biệt "Listen" với "Listen to the question" không (QA15 phần nói); ghi kết quả vào cuối tệp này
