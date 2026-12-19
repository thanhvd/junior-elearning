# Tasks

Trước khi áp: archive `p4-quest-generator`. E2e không đoán được seed: test đọc bản chụp từ `localStorage` (`…:draft:garden-quest`) và tra khóa trong `src/content/*.json` như `e2e/progress.spec.ts` đang làm; không thêm tham số seed cho trang.

## 1. Hành trình và bản ghi chặng (thuần) (4–5 giờ)

- [x] 1.1 Thêm `QuestDraft`, `Draft.quest?`, hàm `newQuest(profileId, records, seed, now)` và `questStatus(questDraft, records, drafts)` vào `src/quest.ts` (design D1, D3, D4: số thứ tự tiếp theo, chặng đã chốt theo bản ghi, English chỉ khi 1–4 chốt, Science khi 5 chốt, số thẻ đã đánh giá, chặng "Next"); xác nhận `src/quest.test.ts`: hồ sơ mới → `questNo` 1 và Listening là M1; có bản ghi 7 chặng của hành trình 1 → `complete` và hành trình mới số 2 dùng M2; chốt 3 chặng English → không có `english`; chốt Science 25 đúng trước mọi chặng → `science` 25/30; `next` là chặng dở sửa gần nhất, nếu không có thì chặng mở đầu tiên; bản ghi của hồ sơ khác hoặc `questId` khác không được tính
- [x] 1.2 `buildRecord` ghi `mode: 'quest'` và `quest { questId, questNo, stage, blueprintId, seed, snapshot }` cho nội dung chặng; chặng 6–7 dùng nhánh thẻ không gọi `cardRange` (design D2); `createDraft` đặt `rater: 'parent'` khi nội dung có `quest`; xác nhận `src/attempts.test.ts`: chốt Science 3 đúng/1 sai/26 trống → bản ghi chế độ `quest`, chặng 5, 3/30, 1 sai, 26 trống, dòng S.A3.01 có `id`; chốt Speaking có thẻ "P5M-02+P5W-03" With help → dòng thẻ đúng mã, không có điểm; `submit` hai lần → một bản ghi; `progressOf` không đếm bản ghi `quest`; bản nháp chặng đã `submitted` → `applyAction` trả về nguyên bản nháp

## 2. Bản đồ và vào chặng (5–6 giờ)

- [x] 2.1 `src/screens/Quest.tsx` và nối trong `src/App.tsx` (design D4, D5, D7, D8): "Start quest" tạo hành trình (lỗi bộ sinh → thông báo kèm mã ô, không ghi gì), `contentOf('quest-s{k}')` dựng từ bản chụp, 7 điểm với trạng thái chữ và "Next", thẻ tiếp tục, tổng kết, "New quest" chỉ khi đủ 7 chặng, "My results", về Garden; `enter()` đọc `draft:garden-quest` và `draft:quest-s*` cùng `questId`; khối "Garden Quest" trên Garden; xác nhận `e2e/quest.spec.ts`: hồ sơ mới → Garden có "Start quest" → bản đồ 7 điểm "Not started", `localStorage` có `…:draft:garden-quest` trước khi mở chặng và không chứa "/content/" hay câu đề; mở Science trước Listening, làm 4 ý → Science "4/30 answered"; tải lại → bản đồ và chặng như cũ; nộp một lượt E8 rồi tải lại → bản chụp không đổi (so chuỗi JSON)
- [x] 2.2 Chặng có mã không còn trong nội dung → điểm hiện "This stage can’t open right now." và không mở (spec "Nội dung đã đổi"); xác nhận test Vitest cho `questStatus`/`stageContent` với bản chụp sửa tay có mã E4 không tồn tại, và e2e: sửa `localStorage` cho một mã giả rồi tải lại → điểm Word Hunt hiện thông báo, các điểm khác mở được

- [x] 2.3 Không khóa (design D9): hành trình có chặng không mở được → bản đồ có "Start a new quest"; bản ghi cũ giữ nguyên, bản chụp và bản nháp dở được chép sang khóa mang `questId` cũ, không xóa; xác nhận e2e: sửa mã E4 giả → "Start a new quest" → hành trình 2, khóa `draft:garden-quest-{id}` và `draft:quest-s5-{id}` còn các ô đã làm

## 3. Chơi và chốt chặng 1–5 (3–4 giờ)

- [x] 3.1 Mở chặng không qua `Ready`, không đồng hồ; nút "Map" về bản đồ; `CheckAnswers` nhận nhãn "Finish stage" và hộp "Finish stage?"; sau chốt mở kết quả chặng (design D5); xác nhận `e2e/quest.spec.ts`: Listening không có đồng hồ; chọn tên rồi chạm người ở câu 1, Next, Map, Continue → câu 2, tên câu 1 còn trên tranh; Science làm 4 ô nhãn (ô 1 sai) → "Finish stage" → "26 questions left." → Finish → 3/30, 1 sai, 26 bỏ trống; "Finish stage" → "Go back" → không có bản ghi; bấm Finish hai lần + tải lại → một bản ghi, điểm "Finished"; chạm điểm đã chốt mở kết quả, không sửa được (F06, F07)
- [x] 3.2 Đổi chặng khi đang nghe (F01) và đổi hồ sơ (F12): xác nhận e2e: phát Listening, mở Science, mở Story Time, quay lại Listening → đúng câu đã dừng, chỉ một phần tử audio đang phát (`page.evaluate` đếm `audio` không `paused`); hai hồ sơ trùng tên "Mây" khác avatar mỗi bên một hành trình → sau tải lại mỗi bên thấy bản đồ riêng; Mây xếp dở một từ ở Word Hunt, đổi sang Nắng (chưa có hành trình), đổi lại → các ô chữ còn nguyên

## 4. Chặng làm cùng bố mẹ 6–7 (3–4 giờ)

- [x] 4.1 `PracticeCard` có nút "Finish stage" khi nội dung có `quest`, hộp xác nhận "N not done. They will be skipped." rồi `submit()`; người đánh giá mặc định "Parent" (design D6); xác nhận e2e: Speaking câu 1 "Show an example" + With help, câu 2 On my own, câu 3 Not assessed, "Finish stage" → kết quả "On my own 1/2 rated", Not assessed 1, Skipped 6, không có "/9" hay "/10"; thẻ "One or many?" hiện cả hai yêu cầu và một bộ nút; Try It Out nhiệm vụ 5 hiện tranh và mẫu "Wood · block and spoon…" chỉ sau "Show an example"

## 5. Kết quả và My results (2–3 giờ)

- [x] 5.1 `Results`/`PracticeResults` cho bản ghi `quest`: tiêu đề "Garden Quest N · {chặng}", "Back to map", không "Try again"/"Play again"/"Practise this skill"; `History` có bộ lọc "Quest" và dòng "Garden Quest N · {chặng}" với "x/tổng" hoặc "{n}/9 rated" (design D7); xác nhận e2e: sau 4.1 và 3.1, My results → "Quest" chỉ còn hai dòng quest; mở dòng Science → "Back to map" mở bản đồ; bộ lọc "Tests" không có dòng quest; kết quả và My results không có chữ tiếng Việt nào ngoài tên người chơi

## 6. Tổng kết và tích hợp (1–2 giờ)

- [x] 6.1 E2e tổng kết (F05): chốt Listening, Word Hunt, Sentence Lab (điền theo khóa đọc từ bản chụp) → bản đồ "3 of 4 English stages finished", không "English x/43", không "Science 0/30"; chốt Story Time → "English 43/43"; chốt Science, Try It Out, Speaking (để trống) → "Quest complete!", "New quest" → hành trình 2 có Listening Mock 2 (Track 07); chạy `npm test`, `npm run build`, toàn bộ e2e (Chromium + WebKit) xanh
- [x] 6.2 Cập nhật `CLAUDE.md` mục Status (Phase 4 quest chơi được) và Storage contract (`draft:garden-quest`, `draft:quest-s{k}`); xác nhận bằng đọc lại diff
