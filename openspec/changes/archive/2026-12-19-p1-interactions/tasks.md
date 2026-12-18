# Tasks

## 1. Nội dung và hàm vị trí (0,5–1 giờ)

- [x] 1.1 Thêm `tag?: Point` cho người trong nhóm match (types + JSON, giá trị nguyên mẫu ox/800, oy/500), tăng `contentVersion` lên `2026-12-19.2`, và cho `checkContent` kiểm tra `tag` trong 0..1; xác nhận `content.test.ts` có ca `tag` ngoài tranh làm test thất bại
- [x] 1.2 Viết `src/board.ts` với `minBoardWidth(points, aspect)` và chữ cái A–F; xác nhận `board.test.ts`: tranh lớp học cần ≤ 300 px, tranh xe cần > 300 px, mọi cặp vùng chạm ở chiều rộng trả về cách nhau ≥ 56 px

## 2. Trình phát audio (1,5–2 giờ)

- [x] 2.1 Viết `src/audio.ts` theo design D2 (một phần tử, phát muted rồi tua khi chưa có metadata, dừng ở `end`, trạng thái idle/loading/playing/error, `subscribe`, `stopAudio`, dừng khi `visibilitychange`, gắn `window.__audio` khi dev); xác nhận `tsc -b` qua
- [x] 2.2 Làm `ListenButton` ("Listen · n" / "Stop" / "Loading…", thông báo "The sound didn’t play. Tap Listen to try again.") và gọi `stopAudio` ở cleanup của Stage khi đổi câu/chặng/rời màn, ở `leavePlayer`, và khi `Dialog` mở; thêm cờ autoplay cho Chromium trong `playwright.config.ts`; xác nhận e2e Chromium: phát câu 2 nằm trong 79,9–99,2 s rồi tự dừng (P05 phần đoạn), bấm liên tục rồi đổi sang câu 3 chỉ có một nguồn phát (P05), đổi hồ sơ khi đang phát thì dừng (P03), chặn MP3 thì hiện thông báo và bản nháp không đổi (P06)

## 3. PictureBoard (1,5–2 giờ)

- [x] 3.1 Làm `src/ui/PictureBoard.tsx` theo design D3: khung cuộn, chiều rộng `max(100%, --min) × --zoom`, nút vùng chạm theo phần trăm, lớp SVG theo tỉ lệ ảnh, nút "Zoom in"/"Zoom out", ví dụ không bấm được; xác nhận e2e: ở 360 × 800 tranh xe không có hai vùng chạm chồng nhau và trang không cuộn ngang (P20 phần tranh)
- [x] 3.2 Xác nhận e2e P09: tâm mỗi vùng chạm trùng tỉ lệ nội dung (sai lệch ≤ 2 px) ở 390 × 844, sau khi xoay sang 844 × 390 và sau khi Zoom in

## 4. Listen and Match (1–1,5 giờ)

- [x] 4.1 Làm thành phần `Options` dùng chung (thẻ chọn có `aria-pressed`, "Rubber", dòng trạng thái `aria-live`) và trò Match theo design D4–D6: thẻ tên, người A–F, đường nối từ `tag`, nhãn "Kim · Example"; xác nhận e2e: nối Anna → F lưu đúng cặp, chạm người khi chưa chọn tên hiện "Pick a name first.", đổi Anna sang D chỉ còn một đường, Rubber xóa đường và tiến độ giảm
- [x] 4.2 Xác nhận e2e P07 (người đã có Lucy thì giữ nguyên và nêu tên Lucy; nối sai không hiện đúng/sai) và lựa chọn tạm không được lưu (chọn Anna, tải lại, bản nháp không có Anna)

## 5. Listen and Colour (0,5–1 giờ)

- [x] 5.1 Làm trò Colour theo design D5–D7: bảng 6 màu có chữ, xe tô hiển thị màu + tên màu, xe ví dụ red tĩnh; xác nhận e2e: tô xe 1 Blue lưu đúng, chưa chọn màu hiện "Pick a colour first.", tô lại thay màu, Rubber xóa, chạm đúp giữ màu, xe ví dụ không phải nút, xe trên cây tô được (P08 phần thao tác)

## 6. Spell the Word (0,5 giờ)

- [x] 6.1 Làm trò Spell theo design D8; xác nhận e2e P10 (g, a, o → gỡ a → thêm a, t thành g, o, a, t; mỗi thẻ dùng một lần; chặng 1/1), Start over về 0/1, và P04 (xếp g, o, tải lại, chọn lại hồ sơ, hai ô đầu vẫn là g, o, Garden ghi 0/1)

## 7. Label the Plant (0,5 giờ)

- [x] 7.1 Làm trò Label: bốn thẻ từ, bốn ô số trên tranh hiển thị số + từ đã đặt, thay từ, Rubber gỡ, một từ đặt được ở nhiều ô; xác nhận e2e: chưa chọn từ hiện "Pick a word first.", P11 phần thao tác (flower, stem, leaf, roots → 4/4, không báo đúng sai), Rubber ô 3 → 3/4

## 8. Kiểm tra tích hợp

- [x] 8.1 Bỏ ô "The game goes here." khỏi Stage; chạy e2e làm trọn 15 ý chỉ bằng thao tác giao diện (không dùng `?dev`) trên Chromium và WebKit, kiểm tra Garden 15/15, P18 bằng bàn phím cho một trò có tranh, và `npm run build` qua
- [x] 8.2 Thử trên iPhone Safari qua LAN: nghe đúng đoạn câu 1 và câu 5 của cả hai bài nghe, nối/tô/xếp/gắn nhãn mỗi trò một lần, phóng to và xoay máy; ghi kết quả và thiết bị vào cuối tệp này

**Kết quả 8.2 (19/12/2026):** iPhone, Safari, qua LAN. Nghe đúng đoạn, bốn trò, phóng to và xoay máy chạy ổn. Đạt.
