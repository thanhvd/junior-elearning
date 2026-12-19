# Tasks

Trước khi áp: archive `p4-quest-generator`, rồi `p4-quest-play`.

## 1. Lịch và bằng chứng từ lượt ôn (2–3 giờ)

- [ ] 1.1 Thêm kiểu `ReviewRecord` (design D1) và cho `itemEvents` đọc thêm bản ghi ôn; viết `schedule(events)` trong `src/evidence.ts` (D3); xác nhận `src/evidence.test.ts`: chuỗi ví dụ PHASE-4 §6.2 (sai 19/12 18:00, đúng 18:10, đúng 20/12 19:00, sai 23/12 19:00) cho hạn 20/12 18:10, rồi 23/12 19:00, rồi không có hạn và chuỗi 0; Not assessed/trống không đổi chuỗi và hạn; chuỗi 3 → +168 giờ; Mastered ở chuỗi 2, mất khi sai lại

## 2. Danh sách và thẻ ôn (thuần) (3–4 giờ)

- [ ] 2.1 Viết `src/review.ts`: `reviewQueue(questRecords, reviews, now)` (D2, D4) và `reviewCard(record, itemId, banks)` (D5; tách `questGroup` khỏi `stageContent` trong `src/quest.ts`, không nhân đôi logic dựng); xác nhận `src/review.test.ts`: Science ô 1 sai, 3 đúng, 26 trống → Try again 1 thẻ S.A3.01, Finish later 26, Memory check trống; mở lúc +23:59 và +24:00 → chỉ lần sau có Memory check (F11); Speaking With help / On my own / Not assessed → Try again thẻ 1, Finish later thẻ 3; mục có hai lần sai ở hai hành trình → một thẻ với nguồn là bản ghi mới nhất; chỉ bản ghi `quest` được dùng, bản ghi đề và luyện bị bỏ qua; `reviewCard` cho ý nghe giữ MP3, tranh và vùng chạm của gói, `items` chỉ một ý; ý hỏi–đáp có 3 đáp án như trong đề
- [ ] 2.2 Viết `buildReview(...)` (D6); xác nhận test: Try again đúng → `rewardId` "flower:{nguồn}:S.A3.01", `nextDue` +24 giờ; Try again sai → không `rewardId`, `outcome` help; sửa đúng lần hai cùng nguồn → không `rewardId`; Memory check đúng → không `rewardId`; `score` của bản ghi nguồn không đổi (so JSON trước/sau)

## 3. Màn My review list (4–5 giờ)

- [ ] 3.1 `src/screens/Review.tsx` + nút "My review list" trên bản đồ + nối `App.tsx` (D7): ba khối, dòng có loại bài, nguồn, "Garden Quest N · {chặng}", lý do, nút mở, "See the quest result"; danh sách trống → "Nothing to review yet." với nút Map và "Quick practice"; ôn ý: `Game` một ý, "Check" một lần, "Well done!"/"Answer · …", "You grew a flower!", "Next check · …", "Back to my list"; ôn thẻ: `Spoken` Parent, lưu khi chọn mức; ghi lượt ôn chỉ bằng khóa mới, không ghi đè; xác nhận `e2e/review.spec.ts` theo kịch bản PHASE-4 §2 bước 4–5: Science chỉ làm 4 ô nhãn (ô 1 "leaf") → chốt → "My review list" có một thẻ Label the plant ở Try again → chọn "flower" → Check → "Well done!" và "You grew a flower!" → quay lại, Try again trống; kết quả Science vẫn 3/30; chặng Word Hunt dở có ý sai không xuất hiện; hồ sơ khác có danh sách trống
- [ ] 3.2 Đồng hồ mô phỏng (D8): xác nhận `e2e/review.spec.ts` với `page.clock`: sau khi sửa, tua +23 giờ 59 phút → Memory check không có thẻ; tua thêm 1 phút → có; trả lời đúng → không có hoa, "Next check" sau 72 giờ; trả lời sai ở lần sau → thẻ về Try again và sửa đúng không thêm hoa (F10, F11); bố mẹ đánh giá thẻ About me On my own → thẻ rời Try again
- [ ] 3.3 Kiểm chạy được bằng bàn phím và chữ trạng thái (không chỉ màu) trên màn danh sách và thẻ ôn; xác nhận e2e: Tab tới thẻ đầu, Enter mở, Check bằng bàn phím; mọi chữ trên màn là tiếng Anh

## 4. Tích hợp (0,5–1 giờ)

- [ ] 4.1 Chạy `npm test`, `npm run build`, toàn bộ e2e (Chromium + WebKit) xanh; cập nhật `CLAUDE.md` (Storage contract: `…:review:{reviewId}` đã dùng cho lượt ôn Phase 4); xác nhận bằng đọc lại diff
