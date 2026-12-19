# Proposal

## Why

`p4-quest-generator` tạo được bản chụp đề 7 chặng nhưng bé chưa chơi được. PHASE-4 §3, §8 yêu cầu một lần "Start quest" tạo một hành trình cố định cho đúng hồ sơ, chơi trong nhiều buổi theo thứ tự bất kỳ, mỗi chặng soát rồi chốt riêng, kết quả chặng không bao giờ bị ghi đè, và phần làm cùng bố mẹ (Try It Out, Speaking) có thể làm trước hoặc sau mà không tác động điểm thi (mốc 4.3–4.4).

Change thứ hai của Phase 4. Phụ thuộc `p4-quest-generator` (archive trước khi áp). Ước lượng 18–24 giờ.

## What Changes

- Lưu hành trình của hồ sơ: bản chụp đề, seed và số thứ tự hành trình ghi trước khi mở chặng đầu; mỗi hồ sơ nhiều nhất một hành trình đang làm; "New quest" chỉ khi đã chốt đủ 7 chặng.
- Màn bản đồ "Garden Quest": 7 điểm có số, tên, trạng thái bằng chữ và dấu; điểm đề xuất; thẻ tiếp tục ("Continue"); tổng English /43 chỉ khi chặng 1–4 đã chốt, Science /30 sau chặng 5, số mục đã đánh giá của chặng 6–7.
- Chơi chặng 1–5 bằng màn chặng, trình phát bài nghe, soát bài và hộp xác nhận sẵn có; không đồng hồ; nút "Map" lưu dở, "Finish stage" chốt; nộp thiếu ghi bỏ qua.
- Chơi chặng 6–7 bằng màn thẻ nói sẵn có, mặc định người đánh giá "Parent", năm trạng thái On my own / With help / Needs practice / Not assessed / Skip; chốt được khi còn thẻ chưa làm (thành Skipped).
- Mỗi chặng chốt thành một bản ghi bất biến chế độ `quest` mang mã hành trình, số chặng và phần bản chụp của chặng; chặng đã chốt chỉ mở để xem.
- Kết quả chặng: dùng màn kết quả và màn kết quả lượt thẻ sẵn có với tiêu đề "Garden Quest N · {chặng}", nút "Back to map", không "Try again"/"Play again".
- Garden có khối "Garden Quest"; My results có dòng chặng quest và bộ lọc "Quest".
- Đổi hồ sơ, tải lại, hai tab, nộp hai lần giữ đúng hồ sơ, chặng, câu, phiên bản nội dung.

## Capabilities

### New Capabilities
- `garden-quest`: hành trình 7 chặng của một hồ sơ: tạo và lưu, bản đồ, tiếp tục, chơi và chốt từng chặng, chặng làm cùng bố mẹ, tổng kết hành trình.

### Modified Capabilities
- `attempt-session`: màn Garden có khối "Garden Quest".
- `attempt-submission`: thêm bản ghi chặng Garden Quest.
- `results-history`: My results có dòng chặng quest và bộ lọc "Quest"; kết quả chặng quest có "Back to map" thay cho "Try again".
- `device-storage`: hợp đồng khóa nêu rõ bản nháp hành trình và bản nháp chặng; không đọc khóa prototype `littleExplorer:p4:v1:*`.

## Impact

- Mã: `src/quest.ts` (thêm hàm tạo/đọc hành trình, tổng kết thuần), `src/session.ts` (bản nháp chặng mang `quest`, người đánh giá mặc định Parent cho chặng 6–7), `src/attempts.ts` (bản ghi `mode: 'quest'`), `src/screens/Quest.tsx` (mới, bản đồ), `src/screens/Garden.tsx`, `src/screens/Results.tsx`, `src/screens/Practice.tsx` (nút "Finish stage", "Back to map"), `src/App.tsx`, `e2e/quest.spec.ts` (mới).
- Không thêm phụ thuộc. Khóa mới nằm trong hợp đồng sẵn có: `hk1:v1:{profileId}:draft:garden-quest`, `…:draft:quest-s{1..7}`, `…:attempt:{attemptId}`.
- Ngoài phạm vi: danh sách ôn, hoa (`p4-review-queue`); hạt, sticker, vườn, báo cáo (`p4-garden-report`); thao tác con trên web cho Try It Out.
