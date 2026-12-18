# Tasks

## 1. Chấm điểm và tiến độ (1,5–2 giờ)

- [x] 1.1 Viết `src/scoring.ts` theo design D2 (`itemStatus`, `score` theo nhóm, theo môn và tổng); xác nhận `scoring.test.ts`: P07, P08 ba trường hợp (0 trống, 0 sai, 1 đúng), spell g-a-o-t sai và g-o trống, P11 Science 2/4, P13 15/15 · 0/15 với 15 trống · 7/15 với 8 trống và English 3/11, Dan và `in-tree` không đổi điểm, hai thứ tự hành động khác nhau cho cùng kết quả
- [x] 1.2 Cho `session.ts` dùng `itemStatus` cho `progress`, thêm `answered`, sửa `firstOpenQuestion`; cho bộ chuyển câu ở `Stage.tsx` đánh dấu theo `answered[i]`; xác nhận `session.test.ts` (Dan + `in-tree` → 0/5, chỉ làm câu 2 → `firstOpenQuestion` là 0), e2e: chỉ nối Lucy thì chỉ câu 2 có dấu đã làm, xóa màu xe trên cây không đổi tiến độ; sửa các test cũ dựa vào tiến độ của Dan hoặc `in-tree`; `npm test` và e2e hiện có đều qua

## 2. Lưu bản ghi kết quả (1,5–2 giờ)

- [x] 2.1 Thêm `key` và `length` vào `Backend`, thêm `store.keys(prefix)` gộp khóa thiết bị và bộ nhớ (design D5); xác nhận `storage.test.ts`: khóa ghi lỗi vẫn có trong `keys`, backend ném lỗi khi liệt kê thì chỉ trả khóa trong bộ nhớ, khóa ngoài `hk1:v1:` không xuất hiện
- [x] 2.2 Viết `src/attempts.ts` (bản ghi D3 với chữ từng dòng, `submit`, `saveAgain`, `listAttempts`, `isSubmitted`) và thêm `parentAttemptId?` vào `Draft`; xác nhận `attempts.test.ts`: nộp hai lần → một bản ghi; ghi lỗi → bản nháp trên thiết bị vẫn đang làm, `saveAgain` sau khi hết lỗi thì lưu và đánh dấu bản nháp; bản ghi đã có → `stale` và bản ghi không đổi; bản ghi có `profileId` khác bị bỏ; bản nháp đang làm có bản ghi → `isSubmitted`; chữ dòng "Question 2 · Skipped" / "Answer · Lucy · Teacher" và "Box 2 · stem" / "Answer · leaf"

## 3. Màn hình (2–3 giờ)

- [x] 3.1 Garden: nút chính Start / Continue / Review my answers, nút "Review my answers" phụ khi còn thiếu, nút "My results"; `enter()` bỏ bản nháp đã có bản ghi; Dialog "Check your answers" (số ý từng chặng, câu "Ready to see your score?" / "You skipped N questions. Tap a game to go back.", chạm chặng mở câu trống đầu, Finish khóa ngay, Back); xác nhận e2e: 7/15 hiện đúng bốn dòng và "You skipped 8 questions.", chạm Listen and Match mở câu 2, đủ 15 ý không tự nộp, mở Check không ghi khóa nào (P12)
- [x] 3.2 Màn Results theo spec `results-history` (Round N · ngày giờ en-GB, tiêu đề, x/15, English/Science, "N to practise · M skipped", từng chặng mở ra được, dấu + chữ cho từng dòng, Home, Continue / Try again, cảnh báo "Your score is not saved on this device yet." + "Save again"); xác nhận e2e kịch bản §1: 7/15, "English 3/11 · Science 4/4", "0 to practise · 8 skipped"; P11 hai ô có "Answer ·"; Try again tạo bản nháp mới có `parentAttemptId` và bản ghi cũ không đổi (P14)
- [x] 3.3 Màn My results (mới nhất trước, Round N, ngày giờ, x/15, chạm mở kết quả, trạng thái trống có nút về Garden); xác nhận e2e: hai lượt → "Round 2" ở trên; hồ sơ mới thấy "No scores yet. Finish a round to see your score here."; Nắng không thấy lượt của Mây (P03); mở lượt cũ khi đang có bản nháp dở thì nút chính là "Continue"

## 4. Độ bền khi nộp (1–1,5 giờ)

- [x] 4.1 Xác nhận e2e P14 (bấm Finish hai lần nhanh → một khóa `attempt:*`; tải lại → Garden có "Start", My results có một lượt), P16 (hai trang cùng hồ sơ, trang A nộp, trang B bấm Finish → B hiện "This page is out of date. Reload to keep going.", vẫn một bản ghi và không đổi), P15 (chặn `setItem` rồi nộp → kết quả hiện cùng cảnh báo và "Save again"; bỏ chặn, bấm "Save again" → cảnh báo biến mất và bản ghi có trên thiết bị)
- [x] 4.2 Xác nhận e2e P17: sửa `contentVersion` và chữ một dòng trong bản ghi đã lưu ở localStorage, tải lại, mở lượt đó → màn hiện đúng chữ và điểm trong bản ghi

## 5. Kiểm tra tích hợp và nghiệm thu

- [x] 5.1 Chạy e2e bố cục ở 360 × 800, 390 × 844, 768 × 1024, 1366 × 768 cho Check, Results, My results (không cuộn ngang trang, nút chính thấy được, tên dài không tràn) và rà chữ giao diện toàn ứng dụng theo P21 (en-GB, nhãn đọc màn hình, ngày giờ, tên có dấu); `npm run build` qua và bản build không chứa `__audio` hay "Dev: fill"
- [x] 5.2 Người dùng thử trên iPhone Safari qua LAN: làm kịch bản §1 của PHASE-1, nộp, mở từng chặng ở kết quả, Try again, My results, tải lại; ghi kết quả và thiết bị vào cuối tệp này
- [ ] 5.3 Người dùng cho bé chơi theo bốn điều cần quan sát ở PHASE-1 §1 và ghi lại chỗ bé dừng quá 10 giây vào cuối tệp này
- [ ] 5.4 Ghi kết quả P01–P21 (đạt / chưa đạt, cách kiểm: Vitest, Playwright hay thử tay) và rà danh sách PHASE-1 §8 vào `acceptance.md` trong thư mục change này

**Kết quả 5.2 (19/12/2026):** iPhone, Safari, qua LAN. Kịch bản §1, nộp, xem từng chặng, Try again, My results, tải lại: chạy ổn. Đạt.
