# Proposal

## Why

Sau `p4-quest-play`, kết quả chặng cho biết câu nào sai hoặc cần giúp nhưng bé chưa có cách sửa đúng câu đó mà không làm lại cả đề, và chưa có lịch nhớ lại. PHASE-4 §6 yêu cầu "My review list" với ba nhóm (Try again, Memory check, Finish later), sửa từng thẻ, lịch 1–3–7 ngày tính từ lần tự làm gần nhất, nhãn Mastered theo bằng chứng độc lập, hoa cho lỗi được tự sửa, và điểm gốc không bao giờ đổi (mốc 4.5).

Change thứ ba của Phase 4. Phụ thuộc `p4-quest-generator`, `p4-quest-play` (archive theo thứ tự trước khi áp). Ước lượng 12–16 giờ.

## What Changes

- Lịch nhớ lại thuần từ bằng chứng: chuỗi tự làm, hạn kiểm tra sau 24/72/168 giờ, Mastered khi tự làm đúng lần 2 trở lên, về 0 khi cần giúp lại; thời điểm "bây giờ" do bên gọi truyền vào.
- Bản ghi lượt ôn bất biến ở `hk1:v1:{profileId}:review:{reviewId}`: lỗi nguồn, mục ôn, câu trả lời, kết quả, thời điểm, hạn tới, mã thưởng hoa; bằng chứng đọc thêm nguồn này.
- Màn "My review list" mở từ bản đồ: Try again (sai, With help, Needs practice), Memory check (tự đúng và đến hạn), Finish later (bỏ trống, Skipped, Not assessed); mỗi mục một thẻ với kết quả mới nhất, loại bài, nguồn, hành trình, lý do.
- Ôn một thẻ: hiện đúng ý như trong đề (cùng tranh, cùng phương án, cùng gói nghe) chỉ với ý đó, một lần "Check", hiện kết quả và đáp án, ghi lượt ôn, quay lại danh sách; thẻ nói/nhiệm vụ do bố mẹ đánh giá lại.
- Hoa: tự sửa đúng một lỗi (sai hoặc cần giúp) lần đầu cho một hoa, theo mã lỗi nguồn + mã ý; kiểm tra nhớ lại đúng không cho hoa.
- Mở được kết quả chặng nguồn (chỉ đọc) từ mỗi mục.

## Capabilities

### New Capabilities
- `review-queue`: danh sách ôn ba nhóm, ôn từng thẻ, bản ghi lượt ôn bất biến, hoa.

### Modified Capabilities
- `item-evidence`: thêm bằng chứng từ lượt ôn, chuỗi tự làm, hạn kiểm tra và Mastered (thêm yêu cầu, không đổi yêu cầu cũ).

## Impact

- Mã: `src/evidence.ts` (sự kiện từ lượt ôn, `schedule`), `src/review.ts` + `src/review.test.ts` (mới: `reviewQueue`, `reviewCard`, `buildReview`), `src/quest.ts` (dựng một nhóm của bản chụp chặng), `src/screens/Review.tsx` (mới), `src/screens/Quest.tsx` (nút "My review list"), `src/App.tsx`, `e2e/review.spec.ts` (mới, dùng `page.clock`).
- Không thêm phụ thuộc. Khóa `…:review:{reviewId}` đã có trong hợp đồng.
- Ngoài phạm vi: lượt "Quick review" 5 thẻ tự ghép, ôn mục chỉ có trong lịch sử Phase 2–3 (Phase 3 đã có "Cards to practise"), thông báo ngoài ứng dụng, đếm và hiển thị vườn (`p4-garden-report`).
