# Tasks

## 1. Lượt có giờ trong bản nháp và bản ghi (1,5 giờ)

- [ ] 1.1 Thêm `mode`, `deadlineAt`, `audio` vào `Draft`, `createDraft(…, mode)`, `expired`, từ chối thao tác sau hạn và hành động `audio` theo design D1; xác nhận `session.test.ts`: timed → `deadlineAt = now + 2 400 000`, untimed và Discovery Garden không có `deadlineAt`; `set` ở `deadlineAt` trả nguyên bản nháp; `audio` hai lần với `error` → `errors = 2`, `done` giữ `true`, tiến độ không đổi
- [ ] 1.2 Thêm `reason` vào `submit` và `mode`, `deadlineAt`, `reason`, `audioIssue` vào bản ghi; xác nhận `attempts.test.ts`: `time-up` ghi `submittedAt = deadlineAt`; có `errors` → `audioIssue: true`; nộp tay rồi tự nộp cùng lượt → lần hai `stale`, một bản ghi (T18)

## 2. Get ready và kiểm tra loa (1,5–2 giờ)

- [ ] 2.1 Làm hộp Get ready theo design D3 (phần và số câu, No timer / 40 min, Test my sound kiểm tra mẫu loa + metadata mọi track, Try again / Back, Science chỉ Start test); `openTest` và "Try again" của đề mở Get ready; xác nhận e2e: T04 ba trường hợp (chưa kiểm tra → Start test khóa, chưa có khóa bản nháp; chặn `task-1.mp3` → thông báo lỗi, Try again, Back; thành công → Start test tạo bản nháp có `startedAt` ≈ lúc bấm), Science không có "40 min"/"Test my sound", bài dở mở thẳng không qua Get ready, Try again Mock 2 → Get ready → lượt mới có `parentAttemptId`

## 3. Đồng hồ và tự nộp (2 giờ)

- [ ] 3.1 Làm `expireDue` và các điểm gọi theo design D2, đồng hồ trên Stage ("mm:ss" / "No timer", "5 minutes left"), thời gian còn lại trên thẻ đề; xác nhận e2e với `page.clock`: §2 bước 8 / T16 (bắt đầu 40 min, Home, tua 15 s → đồng hồ giảm ≥ 15 s; tải lại → `deadlineAt` không đổi), No timer đóng 2 giờ không tự nộp, còn 4:59 → "5 minutes left" và không âm thanh
- [ ] 3.2 Xác nhận e2e T17 và T18: hết giờ khi hộp "Finish test?" mở → hộp đóng, màn kết quả, một bản ghi `reason: 'time-up'`; hết hạn khi đang ở hồ sơ Nắng → nộp khi đổi về Mây, Nắng không có bản ghi nào; đóng trang rồi mở trang mới sau hạn → một bản ghi với `submittedAt = deadlineAt`, thẻ Mock 1 không còn "Continue"; bấm Finish đúng lúc hết hạn → một khóa `attempt:*`, không bản nháp mới

## 4. Phát trọn bài (2–2,5 giờ)

- [ ] 4.1 Thêm `playTrack`, sự kiện `ended`, `audioTime`, `audioDuration` vào `audio.ts` và làm `TrackPlayer` theo design D4 (Play/Pause, thời gian, lưu vị trí 5 giây/khi dừng, Start again khi không giờ, Played khi có giờ, lỗi + Try again); Stage chỉ dừng đoạn theo câu khi đổi câu; xác nhận e2e (Chromium có cờ autoplay): §2 bước 2 và T03 (bốn bài nghe đúng tranh, tổng ≈ 4:31, 0:24, 4:33, 6:36), T05 (đổi câu 1 → 3 khi đang phát: `__audio` không dừng, `currentTime` không về 0; mở task 2: dừng, bản nháp có `audio[M1.L1].at` ≈ vị trí), DG P05/P06 vẫn qua
- [ ] 4.2 Xác nhận e2e chính sách nghe và lỗi: lượt 40 min, đặt `currentTime` gần cuối Task 2 Mock 1 rồi để hết → "Played" không bấm được, không "Start again"; lượt No timer → "Start again" phát lại từ 0; chặn MP3 giữa bài → "The recording didn’t play. Tap Try again.", `errors = 1`, câu trả lời không đổi, bỏ chặn và Try again phát tiếp từ vị trí đã lưu; T20 (Mây dừng Track 07 ở ≈ 1:00, Nắng ở ≈ 0:20, đổi qua lại mỗi người đúng vị trí; đổi hồ sơ khi đang phát thì dừng ngay)

## 5. Kiểm tra tích hợp

- [ ] 5.1 Chạy toàn bộ Vitest và e2e (Chromium + WebKit) gồm các e2e của Phase 1 và `p2-test-play`; đi trọn một lượt Mock Test 2 "40 min" có nghe (tua giờ) tới khi nộp; rà chữ mới là en-GB; `npm run build` qua; `npm run preview` phục vụ `/content/mock-test-1/task-1.mp3` với `Range` trả 206 (deploy làm một lần ở cuối `p2-results-history`)
- [ ] 5.2 **Thủ công, không chặn:** trên iPhone Safari: Test my sound, một lượt 40 min có nghe trọn Task 1 Mock 1 (Pause, đổi câu, đổi task, khóa màn hình rồi mở lại), một lượt No timer với Start again; trên máy tính: để một lượt 40 min hết giờ khi đã đóng tab rồi mở lại; ghi kết quả và thiết bị vào cuối tệp này
