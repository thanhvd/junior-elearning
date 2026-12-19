# Tasks

Change đầu của Phase 5; bốn phase trước đã archive. Ước lượng 14–20 giờ.

## 1. Cài đặt hiển thị (2–3 giờ)

- [ ] 1.1 Viết `src/settings.ts` (D6: đọc/ghi `settings` qua `store`, mặc định khi vắng hoặc hỏng, `applySettings` đặt `data-text`/`data-motion` trên `<html>`); xác nhận `src/settings.test.ts`: khóa vắng → `{ text: 'normal', motion: 'device', effects: true }`; giá trị lạ (`text: 'huge'`) → mặc định cho trường đó; ghi khi backend ném lỗi → trả cài đặt mới và `status().ephemeral === true`; khóa là `hk1:v1:settings`, không chứa `profileId`
- [ ] 1.2 CSS: `body { zoom }` theo `data-text` (1 / 1.15 / 1.3), thêm `html[data-motion="reduce"] *` vào quy tắc giảm chuyển động; nút loa ở đầu trang đọc/ghi `effects`; xác nhận bằng e2e ở nhóm 3 (task 3.3)

## 2. Today (5–7 giờ)

- [ ] 2.1 Viết `src/today.ts` với `todayOf` (D2, ghi chú `ponytail:` về tính lại mỗi render); xác nhận `src/today.test.ts`: đề tính giờ còn hạn + lượt luyện mới hơn → `primary.kind === 'test'` với `minutesLeft`; chỉ bài dở không giờ → `continue` của `updatedAt` mới nhất và `open` đủ mọi bài dở; 6 Try again + 1 Memory check → plan = 2 Try again cũ nhất + 1 lượt chưa gặp + 1 Memory check, không trùng `itemId`/`testId`; hồ sơ trống → một bước `practice-E5-r1` (một mình) / `practice-P1-r1` (cùng bố mẹ); `together: false` → không bước nào có thẻ oral hay thẻ ôn `card`; có bản ghi hôm nay + hàng đợi trống → `doneToday` và `plan = []`; bản ghi hôm qua + hàng đợi trống → không `doneToday`; trước/sau 24, 72, 168 giờ từ lần tự đúng → Memory check xuất hiện đúng lúc (I03); đổi `profileId` → không lẫn dữ liệu (đầu vào đã lọc theo hồ sơ, kiểm bằng gọi với hai bộ dữ liệu)
- [ ] 2.2 `src/screens/Today.tsx` + gắn vào đầu `Garden.tsx` (D1, D3): nút chính, "See all" (danh sách bài dở), "Today’s plan" với lý do từng bước, chip "On my own"/"With a grown-up", "All done for today! Pick anything you like.", nút "For parents"; `ReviewList` nhận `initial` để mở thẳng một thẻ; xác nhận `e2e/today.spec.ts` (Chromium + WebKit): hồ sơ mới → "Start today’s plan" mở lượt "Find the picture"; Mock Test 1 "40 min" dở → "Continue test" kèm "min left" mở đúng câu không qua Get ready; ghi `deadlineAt` quá hạn vào localStorage rồi vào lại → không có "Continue test", My results có đúng một lượt "Time’s up"; hai bài dở → "See all" có hai dòng; quest có ô sai → bước "Try again" mở thẻ ôn, điểm chặng không đổi; vào Garden không có `audio` nào đang phát (`paused === true` cho mọi phần tử audio, `speechSynthesis.speaking === false`)
- [ ] 2.3 Sửa locator e2e cũ trùng tên với nút mới của khối Today (`Continue`, `Start`, `For parents`) bằng `exact: true` hoặc phạm vi khối; xác nhận toàn bộ `npm run e2e` (Chromium + WebKit) xanh

## 3. Parent Hub (6–9 giờ)

- [ ] 3.1 Cổng và khung Hub (D4): `Dialog` "A quick grown-up check" với phép nhân ngẫu nhiên 3–9 và dòng "This is not a password.", `screen = 'hub'`, danh sách mục theo có/không hồ sơ, "Back to Garden"/"Back", hỏi lại cổng khi rời Hub, đổi người chơi, tải lại; "For parents" ở màn chào, màn chọn người chơi, khối Today, menu người chơi; About chứa năm đoạn của hộp thoại cũ; xác nhận `e2e/hub.spec.ts`: đọc hai số trong câu hỏi, nhập tích → Hub mở; nhập 7 → "That’s not right. Try again."; Escape đóng cổng không mở Hub; màn chào → Hub chỉ có "Settings", "About"; rời Hub rồi vào lại → hỏi phép nhân mới; Hub của "Minh Nguyệt" không có chữ tiếng Việt khác (regex dấu tiếng Việt sau khi bỏ tên)
- [ ] 3.2 Overview và Review plan (D4): Overview dùng `todayOf`, bài dở, 5 bản ghi gần nhất (mở được kết quả), hạt/hoa/sticker từ `gardenOf`; Review plan chỉ đọc từ `reviewQueue` + "Coming up" (`questItems` + `schedule`) + `progressOf().toPractise/notChecked`; xác nhận `e2e/hub.spec.ts`: hồ sơ mới → "No finished rounds yet." không có "%"; Mock Test 2 nộp + E8 dở → Overview có "Continue · Is or are?" và dòng Mock Test 2; quest có ô Science đúng hôm qua (ghi bản ghi với `submittedAt` lùi 25 giờ) → Review plan "Due today"; thẻ Not assessed và Skipped có nhãn riêng; Mock Test 1 dở có câu trả lời → không màn Hub nào chứa chữ của câu trả lời đó (I02)
- [ ] 3.3 Results, Practice progress, Quest report trong Hub (D4, D5): `History` thêm bộ lọc ngày và nút về Hub; `ProgressScreen`, `Report` về Hub; kết quả mở từ đó quay lại đúng màn qua `returnTo`; Settings (Text size, Motion, Sound effects); xác nhận `e2e/hub.spec.ts`: bản ghi E8 hôm nay + Mock Test 1 lùi 10 ngày → "Last 7 days" chỉ còn E8, thêm "Tests" → "Nothing here yet."; Quest report → chạm dòng → kết quả → nút chính về Report; "Large" rồi tải lại → `data-text="large"`; "Extra large" ở 360×800 → Garden, chặng Listen and Match, Check your work không cuộn ngang (`scrollWidth <= clientWidth`) và chạm được một vùng trên tranh; "Reduce motion" → luống My garden `animationName === 'none'`; tắt loa, tải lại → nút loa vẫn tắt
- [ ] 3.4 Bản đồ quest bỏ "My results" và "Report" (D7); xác nhận e2e quest/garden cũ cập nhật lối vào Report qua Hub và một ca mới: bản đồ ở 360×740 có đúng ba nút đầu màn, không cuộn ngang

## 4. Kết thúc change (1 giờ)

- [ ] 4.1 Cập nhật `CLAUDE.md` (Status: Today + Parent Hub; Storage contract: `hk1:v1:settings`); chạy `npm test`, `npm run build`, `npm run e2e` (Chromium + WebKit) đều xanh; xác nhận bằng output lệnh

## 5. Thủ công, không chặn

- [ ] 5.1 **Thủ công, không chặn:** trên iPhone/iPad thật, bé tự chọn hồ sơ và bấm nút chính của Today không cần chỉ (U01); bố mẹ qua cổng và giải thích được vì sao một bước được đề xuất (lý do bằng chữ); ghi vào `acceptance.md` của `p5-release-gate`
