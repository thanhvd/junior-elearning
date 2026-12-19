# Tasks

Trước khi áp: archive `p4-quest-generator`, `p4-quest-play`, `p4-review-queue` theo thứ tự.

## 1. Phần thưởng (thuần) và hiển thị (4–5 giờ)

- [ ] 1.1 Viết `src/rewards.ts` với `gardenOf(questRecords, reviews)` (design D1); xác nhận `src/rewards.test.ts`: Science 4 ô → 1 hạt luống 5; Story Time trắng → 0 hạt; Speaking một Not assessed + tám Skipped → 1 hạt; 7 chặng có làm → 7 hạt + 1 sticker; Story Time trắng → 6 hạt, không sticker; hai lượt ôn cùng `rewardId` → 1 hoa; gọi lại → cùng kết quả; `score` của bản ghi không đổi khi có/không có thưởng
- [ ] 1.2 `src/screens/MyGarden.tsx`, nút "My garden" và "Report" trên bản đồ, "+1 seed" trên kết quả chặng, "Quest complete!" + sticker trên bản đồ (D3); xác nhận `e2e/garden.spec.ts`: hồ sơ mới → bảy luống "0 seeds", "0 flowers", nút "Start quest"; chốt Science 4 ô → "+1 seed", luống Science 1; tải lại và mở lại kết quả ba lần → vẫn 1; chốt Story Time trắng → không "+1 seed"; `page.emulateMedia({ reducedMotion: 'reduce' })` → phần tử luống không có animation (`getComputedStyle(...).animationName === 'none'`); chạm luống Science khi hành trình đang làm → mở chặng Science (hoặc kết quả khi đã chốt); `localStorage` không có khóa `…:progress` hay khóa thưởng nào

## 2. Báo cáo cho bố mẹ (5–6 giờ)

- [ ] 2.1 Viết `src/report.ts` với `questReport(...)` (D2, ghi chú `ponytail:` về bộ đệm); xác nhận `src/report.test.ts`: 5 hành trình chốt Science → 4 dòng Quest 5…2; Science 3 đúng/1 sai/26 trống rồi tự sửa ô sai → Tried 4, Mastered 0, To review 0; Speaking toàn Not assessed/Skipped → không có `ownRatio`; dòng Quest 2 Science có cờ `review`, Quest 1 không; Listening trắng → "Game types tried" không có match/colour, "Items asked" không tăng; số "To review" bằng số thẻ Try again + Memory check của `reviewQueue` cùng `now`
- [ ] 2.2 `src/screens/Report.tsx` (D3): khối từng chặng, "Not finished yet", "Review · same questions", "Game types tried: x of 7", "Items asked: x of y", hồ sơ mới → "No quest results yet." và nút mở bản đồ; xác nhận `e2e/garden.spec.ts`: chốt Science và Speaking → Report có dòng Science "3/30" và Speaking "On my own …"; chạm dòng Science mở kết quả chặng nguồn với "Back to map"; Report không có chữ "%", không có chữ tiếng Việt ngoài tên người chơi

## 3. Nghiệm thu, tài liệu, phát hành (4–7 giờ)

- [ ] 3.1 E2e bố cục (F15): bản đồ, chặng Listening, My review list, My garden, Report ở viewport 360×740, 390×844, 768×1024, 1024×768 → không cuộn ngang (`scrollWidth <= clientWidth`), nút chính ≥ 48 px, điều khiển bằng bàn phím tới nút chính; xác nhận chạy trong `e2e/garden.spec.ts` (Chromium + WebKit)
- [ ] 3.2 E2e lưu trữ quest (F13): ghi chuỗi hỏng vào `…:draft:garden-quest` rồi tải lại → Garden hiện thông báo cách ly sẵn có, bản ghi chặng cũ vẫn mở được từ My results, không khóa nào bị xóa; xác nhận trong `e2e/garden.spec.ts`
- [ ] 3.3 Viết `acceptance.md` trong thư mục change này (D4): bảng §10.1 và F01–F16 của PHASE-4 với cách kiểm, test cụ thể và kết quả; ca thủ công ghi "chờ thủ công"; rà điều kiện chuyển Phase 5 ở PHASE-4 §10.4
- [ ] 3.4 Cập nhật `CLAUDE.md`: Status (Phase 4 Garden Quest có trong `src/`), Privacy (Phase 4 không thêm tranh/MP3, giữ public + `noindex`), Storage contract (khóa quest và review đã dùng); xác nhận bằng đọc lại diff
- [ ] 3.5 Chạy `npm test`, `npm run build`, toàn bộ e2e (Chromium + WebKit) xanh; `dist/` không chứa tệp nào ngoài `contentFiles` của các bài (không PDF, DOCX, MP3 không dùng, không tệp `docs/`, không khóa `littleExplorer:p4`)

## 4. Thủ công, không chặn

- [ ] 4.1 **Thủ công, không chặn** (deploy from the server: git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work): trên server công khai 15.235.167.42 (máy dev không có `proxy-net`) chạy `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work`; mở URL, kiểm `noindex` và `robots.txt` còn, Start quest chạy được
- [ ] 4.2 **Thủ công, không chặn:** thử cùng bé 5–10 phút trên iPhone Safari ở URL công khai (F16): bé tự chọn tên, mở một chặng, nghỉ rồi Continue; bố mẹ tìm được thẻ cần giúp trong My review list và nói được vì sao từ Report; ghi kết quả và điều chỉnh cho Phase 5 vào `acceptance.md`
- [ ] 4.3 **Thủ công, không chặn:** thử trên máy tính bảng dọc/ngang và điện thoại Android nếu có (F15 thiết bị thật), cùng một hồ sơ thử không phải của bé; ghi kết quả vào `acceptance.md`
