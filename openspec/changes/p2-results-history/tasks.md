# Tasks

## 1. Bản chụp và lịch sử theo bài (1–1,5 giờ)

- [ ] 1.1 Thêm `title`, `notAssessed`, `section` và `image` từng dòng vào `buildRecord` (design D1) và đếm `round` theo `testId` trong `listAttempts` (design D3); xác nhận `attempts.test.ts`: bản ghi Mock 2 có `title: 'Mock Test 2'`, `notAssessed: ['Speaking']`, dòng M2.R3.03 có `image` là đường dẫn `/content/mock-test-2/r3-3.jpg` và không có dữ liệu ảnh; DG → Mock 1 → Mock 1 cho round 1, 1, 2 và thứ tự mới nhất trước; bản ghi Phase 1 không có `title` vẫn được liệt kê
- [ ] 1.2 Viết `practiceScore(c, t)`; xác nhận Vitest với mọi tử số của mẫu số 10, 33, 38 khớp `Math.round(100 * c / t) / 10` hiển thị một chữ số (31/38 → "8.2", 32/33 → "9.7", 8/10 → "8.0")

## 2. Màn kết quả (1,5–2 giờ)

- [ ] 2.1 Đổi `Results` theo design D2 (dòng đầu, "Time’s up!", từng phần, quy đổi /10, "Practice scores only.", "Speaking · Not assessed", chế độ và số phút, ghi chú sự cố âm thanh, chặng đánh số, tranh nhỏ ẩn khi lỗi); xác nhận e2e: §5.2 Mock 1 (39/48, "Listening 8/10 · 8.0/10", "Reading & Writing 31/38 · 8.2/10"), Mock 2 (41/43, "9.7/10", "Speaking · Not assessed"), Science (24/30, ba phần, không có "/10"), T19 (✗ M2.R3.03 + ✓ M2.R3.05 → hai dòng "Well done!" có tranh, không có chữ chờ kiểm tra; đảo lại → hai dòng "Answer · …"), T24 (đúng hết, sai hết, trống hết, 20 đúng 10 sai 18 trống: tổng ba số đúng bằng 48), lượt hết giờ → "Time’s up!" và "40 min", lượt có `audioIssue` → câu ghi chú; P11, P17 và kịch bản 7/15 của Phase 1 vẫn qua
- [ ] 2.2 Xác nhận e2e T23: sửa `contentVersion` và chữ một dòng của bản ghi Mock 1 đã lưu, tải lại, mở lượt đó → hiện đúng chữ và điểm của bản ghi; xóa tạm một tranh trong bản ghi (đường dẫn sai) → dòng vẫn đủ chữ, không có ảnh vỡ

## 3. My results (0,5–1 giờ)

- [ ] 3.1 Đổi `History` theo design D3; xác nhận e2e: DG → Mock 1 40 min hết giờ → Mock 1 No timer cho ba dòng "Mock Test 1 · Round 2 … No timer", "Mock Test 1 · Round 1 … 40 min · Time’s up", "Discovery Garden · Round 1"; chạm dòng giữa mở đúng lượt; Nắng không thấy lượt của Mây (P03); hồ sơ mới thấy "No scores yet. Finish a round to see your score here."

## 4. Kiểm tra tích hợp, nghiệm thu và phát hành

- [ ] 4.1 Chạy toàn bộ Vitest và e2e (Chromium + WebKit), bố cục bốn khung hình 360 × 800, 390 × 844, 768 × 1024, 1366 × 768 cho Garden (khối Practice tests), Get ready, một ý mỗi dạng, Check, Results và My results (không cuộn ngang, nút chính thấy được); rà chữ toàn app là en-GB với hồ sơ "Minh Nguyệt" (P21, T22); `npm run build` qua và bản build không chứa `__audio`, "Dev: fill"
- [ ] 4.2 Viết `acceptance.md` theo design D4 (T01–T24 với cách kiểm và kết quả; ca thủ công ghi "chờ thủ công") và rà điều kiện chuyển Phase 3 ở PHASE-2 §9
- [ ] 4.3 Rà quyết định công bố (design D4): liệt kê `dist/content/` và so với danh sách tài nguyên mong đợi; chạy `scripts/deploy.sh` rồi `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`; kiểm tra thêm `/content/mock-test-1/task-1.mp3` trả 200 `audio/mpeg` và 206 với `Range`, `/docs/PLAN.md` trả 404; cập nhật `CLAUDE.md` (Status, Privacy) và ghi ngày deploy vào cuối tệp này
- [ ] 4.4 **Thủ công, không chặn:** trên iPhone Safari ở URL công khai: làm trọn Science, một lượt Mock 1 "40 min" có nghe, xem kết quả, mở từng chặng, My results, tải lại; cho bé tự làm ít nhất một task mỗi dạng (điều kiện chuyển Phase 3) và ghi chỗ bé dừng quá 10 giây; ghi kết quả vào `acceptance.md`
