# Tasks

Trước khi áp: Phase 1–3 đã archive (`openspec/changes/archive/2026-12-19-p3-*`). Change này không có màn hình; mọi kiểm bằng Vitest.

## 1. Mã ý trên dòng bản ghi (0,5 giờ)

- [ ] 1.1 Thêm `id?: string` vào `ReviewRow` và ghi `id` của ý trong `rows()` của `src/attempts.ts` (design D10); xác nhận `src/attempts.test.ts`: nộp Mock Test 1 → dòng đầu nhóm M1.R4 có `id` "M1.R4.01", dòng nhãn cây S.A3 có `id` "S.A3.01"; bản ghi cũ không có `id` vẫn qua `listAttempts` và test kết quả hiện có vẫn xanh

## 2. Bằng chứng theo mã ý (2–3 giờ)

- [ ] 2.1 Viết `src/evidence.ts`: `itemEvents(records, tests)` và `seenIndex(events)` (design D9: dòng đề theo `row.id` hoặc theo vị trí khi số ý khớp, thẻ luyện theo `outcome`, mã có `+` tách phần, sắp theo `submittedAt` rồi `attemptId`); xác nhận `src/evidence.test.ts`: trống/Skipped/Not assessed không làm mục thành đã thử và không xóa "yếu" trước đó; sai rồi First try ở lượt sau → không yếu, `at` là lượt sau; phương án nhiễu không có sự kiện; "P5M-02+P5W-03" With help → hai mục yếu; bản ghi Mock 2 không có `id` dòng → M2.R3.03 yếu theo vị trí; nhóm có số dòng khác số ý → bỏ qua, không lỗi; đảo thứ tự bản ghi → kết quả `toEqual`

## 3. Blueprint `mixed-v1` và kiểm chặn build (3–4 giờ)

- [ ] 3.1 Thêm kiểu blueprint, `QuestSnapshot` vào `src/content/types.ts` và viết `src/content/quest.json` theo design D1: 7 chặng, 24 nhóm/ô, nguồn theo spec "Nguồn của từng ô", 9 thẻ Speaking với bể, 8 nhiệm vụ LAB chép nguyên văn `prompt`/`example`/`title` từ mảng `lab` của `docs/PHASE-4.html` (đọc bằng script bỏ base64, không mở cả tệp) với nguồn booklet và bài Phase 3 (D8), tranh là ảnh `public/content/practice/*` đã có; xác nhận bằng test 3.2
- [ ] 3.2 Viết `checkQuest(blueprint, banks, fileExists)` trong `src/content/check.ts` và gọi trong `src/content/content.test.ts` (spec "Kiểm blueprint chặn build": nguồn tồn tại, đủ ứng viên sau khi loại ý thiếu khóa, tranh tồn tại, thẻ ghép không trùng trường đơn, tổng 90 = 73 + 17, dãy số ý đúng); xác nhận test: blueprint thật không lỗi; sửa tạm một nguồn thành "M2.R9" → lỗi nêu "M2.R9"; `take` của E5 thành 6 → lỗi thiếu ứng viên; `npm run build` đỏ khi có lỗi (chạy thử rồi hoàn tác)

## 4. Bộ sinh và dựng chặng (6–8 giờ)

- [ ] 4.1 Viết `src/quest.ts`: PRNG mulberry32, `buildQuest({ blueprint, banks, questNo, seed, seen, fileExists })` → `QuestSnapshot` hoặc ném `QuestError(slotId)` (design D2–D6: ô gộp hai đề, gói theo lẻ/chẵn, ưu tiên chưa thử → yếu → cũ → số rút, thứ tự nguồn, loại ý thiếu khóa/tài nguyên/đã dùng, không trùng đáp án trong ô, hỏi–đáp ba cặp bỏ tiền tố chữ cái); xác nhận `src/quest.test.ts`: lượt 1 có M1.L1+M1.L2, lượt 2 có M2.L1+M2.L2; ô ✓/✗ có thể chọn M2.R3.03 và M2.R3.05; hồ sơ đã thử E8-01…08 → ô is/are là E8-09, E8-10; mọi E8 đã thử, E8-03 yếu → ô có E8-03; ô chọn từ không bao giờ có cả M1.R1 "cook" và M2.R1 "cook"; hồ sơ đã đánh giá P4R-01 → Take turns là P4R-02 hoặc P4R-03; hai lần gọi cùng đầu vào → `toEqual`; `JSON.stringify(snapshot)` dưới 4 KB, không chứa "/content/", ".mp3" hay câu đề nào
- [ ] 4.2 Viết `stageContent(snapshot, stage, banks)` (design D7: chặng 1–5 thành `Content` `quest-s{k}` với `section` theo nhãn chặng, ý thẻ Phase 3 mang `options` riêng, Science giữ 8 nhóm gốc; chặng 6 thành 8 `OralCard` LAB; chặng 7 thành 9 `OralCard`, thẻ ghép nối `id` bằng "+", nối prompt/example/criterion, trường đơn lấy từ thẻ có trường); xác nhận test: điền theo khóa bằng `keyAnswers` → `score` cho Listening 10, Word Hunt 15, Sentence Lab 12, Story Time 6 (English 43) và Science 30; sai hết → 0 đúng, 73 sai; trống hết → 0 đúng, 73 trống; nhóm hỏi–đáp đặt một đáp án cho hai câu bị `applyAction` từ chối (`unique`); thẻ "One or many?" có cả hai mẫu; bản chụp có mã ý không còn → `{ error }` nêu mã đó

## 5. Kiểm đề và 100 bộ đầu vào (3–4 giờ)

- [ ] 5.1 Viết `validateQuest(snapshot, banks, fileExists)` (design D11: dùng `checkContent` cho từng chặng 1–5, thêm 7 chặng/24 nhóm/dãy số ý/90 mã khác nhau/73 khóa/17 mục có mẫu và tiêu chí/hai nhóm nghe cùng đề/một ngữ cảnh mỗi nhóm tranh hoặc đoạn văn/tệp tồn tại); xác nhận test: `fileExists` trả false cho `track-10.mp3` → lượt chẵn báo lỗi nêu nhóm nghe; xóa `key` của một ý hỏi–đáp trong bản sao dữ liệu → lỗi; bản chụp thiếu một nhóm → lỗi dãy số ý; bài E4 rỗng trong bản sao → `buildQuest` ném lỗi nêu ô `vowel`
- [ ] 5.2 Test 100 bộ trong `src/quest.test.ts`: seed 0–99 với `questNo` 1–100, cho bốn hồ sơ (chưa học; mọi ý đã thử độc lập; mọi ý đã thử, kỹ năng E8 yếu; mọi ý đã thử cùng thời điểm) → mọi bản chụp `validateQuest` rỗng và điền theo khóa cho 43/43, 30/30; khi lỗi, thông báo in seed, `questNo`, hồ sơ và `contentVersion`; xác nhận `npm test` xanh và tổng thời gian test tăng dưới 10 giây

## 6. Tài liệu (0,5 giờ)

- [ ] 6.1 Ghi một đoạn ngắn ở đầu `src/quest.ts` trỏ tới PHASE-4 §5 và design này; ghi trong `CLAUDE.md` mục Where things are dòng `src/content/quest.json` (blueprint Phase 4); xác nhận bằng đọc lại diff, `npm run build` xanh

## 7. Thủ công, không chặn

- [ ] 7.1 Phụ huynh đọc chữ 8 nhiệm vụ LAB-1…8 trong `src/content/quest.json` so với booklet S trang 4–16 (design D8); ghi chỉnh sửa (nếu có) để sửa JSON ở change sau
