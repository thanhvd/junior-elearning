# Nghiệm thu Phase 4 — §10.1 và F01–F16

Ngày 19/12/2026, blueprint `mixed-v1`, máy dev (macOS). Chạy: `npm test` (Vitest), `npx tsc -b`, `npm run build`, `npx playwright test` (Chromium desktop + WebKit iPad). Test của bốn change: `p4-quest-generator` (`src/quest.test.ts`, `src/content/content.test.ts`, `src/evidence.test.ts`), `p4-quest-play` (`e2e/quest.spec.ts`), `p4-review-queue` (`src/review.test.ts`, `e2e/review.spec.ts`), `p4-garden-report` (`src/rewards.test.ts`, `src/report.test.ts`, `e2e/garden.spec.ts`). Kết quả chạy cuối: xem "Lần chạy cuối".

## §10.1 Kiểm tra 100 bộ đề

| Điều kiện | Kết quả | Cách kiểm |
|---|---|---|
| Cấu trúc | Đạt | Vitest `quest.test.ts` "100 quests × 4 profiles … seed 0–99, quest 1–100" (hồ sơ chưa học, đã thử hết, E8 yếu, thử cùng lúc) qua `validateQuest`: 7 chặng, 24 nhóm, dãy `QUEST_SIZES`, 90 mục = 73 + 17; lỗi ghi seed, số lượt, `contentVersion`, tên hồ sơ. `content.test.ts` "passes every check: 7 stages, 24 groups, 90 = 73 + 17". |
| Nguồn | Đạt | `quest.test.ts` "uses Mock 1 listening on odd quests and Mock 2 on even quests, each group whole", "keeps the big picture and question–answer set to one test"; `validateQuest` kiểm tranh, vùng chạm, nhãn, khóa và "one picture or passage per group". |
| Chống trùng | Đạt | `validateQuest` "needs 90 different ids"; `quest.test.ts` "never asks the same answer twice in a slot: cook from M1.R1 and M2.R1"; ví dụ không vào bể (`checkContent`). |
| Đáp án | Đạt | `checkContent` trên từng chặng (khóa, khe, ô chữ); "makes three answers without letters, and never one answer for two questions"; 17 thẻ mở chỉ được đánh giá (`stageContent` "makes the rated cards"). |
| Tính điểm | Đạt | "scores 43/43 English and 30/30 Science from the key"; "all wrong: 0 right, 73 wrong; all blank: 0 right, 73 blank"; chưa chốt không có điểm: "shows English only once stages 1–4 are finished…", e2e `quest.spec.ts` "6.1 F05". |
| Tái hiện | Đạt | "gives the same snapshot for the same inputs, items in source order"; e2e "2.1: Start quest saves the snapshot first…" (lượt luyện sau khi tạo không đổi bản chụp đã lưu). |
| Khi thiếu học liệu | Đạt | `content.test.ts` "loses its listening track", "names a source that does not exist", "asks for more items than the pool has", "points a task at a missing picture"; `quest.test.ts` "stops an even quest when Track 10 is missing", "stops a quest whose question–answer item lost its key", "throws naming the vowel slot when E4 has no cards". Blueprint lỗi chặn build (`npm run build` chạy Vitest trước). |

## §10.2 Kiểm thử hành vi

| ID | Kết quả | Cách kiểm |
|---|---|---|
| F01 | Đạt | e2e `quest.spec.ts` "3.2 F01: moving between stages while listening never plays two sounds and keeps each place". |
| F02 | Đạt (tự động) · thiết bị thật chờ thủ công | Chặng quest dùng cùng `PictureBoard` với Phase 1–2: e2e `interactions.spec.ts` "targets stay on their people after rotating and zooming (P09)", "one person keeps one name… (P07)", "Listen and Colour: … example locked". |
| F03 | Đạt | Vitest `scoring.test.ts` "keeps the dash of T-shirt fixed, and two t tiles are the same (T09)"; e2e `practice.spec.ts` "a half-spelt word with two s tiles comes back after reload (QA05)"; `interactions.spec.ts` "Spell the Word: take out a middle letter…"; e2e `quest.spec.ts` "3.2 F12 … switching keeps the letters placed". |
| F04 | Đạt | e2e `interactions.spec.ts` "one person keeps one name (P07)"; `tests.spec.ts` "T12: an answer used in another question is not taken"; Vitest "never one answer for two questions". |
| F05 | Đạt | e2e `quest.spec.ts` "6.1 F05": English chỉ hiện /43 khi đủ 4 chặng, không có "Science 0/30" khi chưa làm; bản đồ ghi "Science not finished", "Speaking not finished". Report ghi "Not finished yet", không ghi 0 (`garden.spec.ts` 2.2). |
| F06 | Đạt | e2e `quest.spec.ts` "3.1, 4.1, 5.1" (bấm Finish hai lần → một bản ghi, tải lại, không sửa được); `garden.spec.ts` 1.2: tải lại và mở lại kết quả ba lần → luống Science vẫn "1 seed"; Vitest `rewards.test.ts` "one seed per quest and stage, even with two records of it; called again → same result". |
| F07 | Đạt | `quest.spec.ts` "3.1, 4.1, 5.1": "26 questions left.", "Go back" không lưu bản ghi; `garden.spec.ts` 1.2: Story Time nộp trắng → không "+1 seed", luống "0 seeds"; `rewards.test.ts` "Story Time left blank → no seed". |
| F08 | Đạt (tự động) · thiết bị thật chờ thủ công | `interactions.spec.ts` "a missing sound file shows a message and changes nothing (P06)"; `practice.spec.ts` "no local voice …: ask a grown-up, keep playing (QA09)"; `exam.spec.ts` "a timed round never loses unheard audio…". Chặng quest không đồng hồ (`quest.spec.ts` "3.1: Listening has no clock"). |
| F09 | Đạt | `review.test.ts` "Speaking With help / On my own / Not assessed → Try again card 1, Finish later card 3"; `evidence.test.ts` "blank, Skipped and Not assessed never make an item seen…"; `report.test.ts` "Speaking all Not assessed or Skipped → no ownRatio, the two counts apart". |
| F10 | Đạt | `review.test.ts` "Memory check right → no flower; wrong there, then fixed again → still one flower (F10)", "never changes the source record"; e2e `review.spec.ts` 3.1 (điểm giữ 3/30, xem lại kết quả nguồn); `rewards.test.ts` "two reviews with the same reward id (two tabs) → 1 flower". |
| F11 | Đạt | `review.test.ts` "right on its own → Memory check from +24:00, not at +23:59 (F11)"; `evidence.test.ts` "PHASE-4 §6.2…", "streak 3 and more → +168 hours"; e2e `review.spec.ts` 3.2 (đồng hồ giả +24 h, +72 h, sai lại về Try again). |
| F12 | Đạt | e2e `quest.spec.ts` "3.2 F12: two players called Mây keep their own quests…" (cả sau tải lại); vườn và Report chỉ đọc bản ghi của người chơi đang vào (`listAttempts` theo `profileId`, review theo khóa `{profileId}:review:`). |
| F13 | Đạt phần lưu · nhập/khôi phục JSON thuộc Phase 5 | e2e `garden.spec.ts` "3.2 F13": bản nháp `draft:garden-quest` hỏng → cách ly, thông báo "We couldn’t open some saved work. It has been kept safe.", kết quả chặng cũ mở được từ My results, không khóa nào mất, hạt vẫn tính; "3.2 F13: a damaged stage record is kept aside once…" (bản ghi chặng hỏng → cách ly đúng một bản sao, My garden và Report vẫn mở; trước bản sửa ở verify, mỗi lần render chép thêm một bản và app báo "Something went wrong."; Vitest `storage.test.ts` "moves unreadable data aside…" đọc lại không chép thêm); `foundation.spec.ts` "P15 keeps playing when the browser refuses to save", "a damaged saved draft is kept aside…"; `practice.spec.ts` "two taps or two tabs make one record (QA11)". Đầy bộ nhớ/không ghi được: cảnh báo sẵn có (`ephemeral`). |
| F14 | Đạt | `evidence.test.ts` "only items asked directly get events: never the distractors"; `report.test.ts` "Listening left blank (F14): no match or colour in Game types tried, Items asked does not grow"; Report tách "Game types tried: x of 7" với "Items asked: x of y", không có "All topics reviewed". |
| F15 | Đạt (tự động) · thiết bị thật chờ thủ công | e2e `garden.spec.ts` "3.1 F15": bản đồ, chặng Listening, My review list, My garden, Report ở 360×740, 390×844, 768×1024, 1024×768 (Chromium + WebKit) → không cuộn ngang, mọi nút ≥ 48 px, Tab tới nút chính; không chữ tiếng Việt (`noVietnamese` trong `quest.spec.ts`, `review.spec.ts`, `garden.spec.ts`). Ảnh 390×844 và 1280 px của My garden và Report từ `npm run preview` đã xem. |
| F16 | Chờ thủ công | Task 4.2 (iPhone Safari, URL công khai). |

## Ca thủ công (chờ thủ công)

- Deploy (task 4.1): deploy from the server: `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work`; kiểm `noindex`, `robots.txt`, Start quest.
- Thử cùng bé 5–10 phút trên iPhone Safari (task 4.2, F16): ghi kết quả và điều chỉnh cho Phase 5 vào đây.
- Máy tính bảng dọc/ngang, Android nếu có (task 4.3, F15 thiết bị thật), cùng một hồ sơ thử.
- Duyệt độc lập khóa, bối cảnh, nội dung tương đương giữa hai nguồn (PHASE-4 §10.3 dòng cuối).

## Điều kiện chuyển Phase 5 (PHASE-4 §10.4)

- Bảng độ phủ không thiếu mục bắt buộc chưa giải thích: blueprint chặn build nếu thiếu nguồn (`checkQuest`); "Items asked: x of y" trên Report đếm theo `questPool()`.
- Bộ kiểm sinh đề và các ca bắt buộc tự động đều đạt (hai bảng trên). Ca thủ công còn chờ, không chặn.
- Không lỗi mất hoặc lẫn hồ sơ: F06, F12, F13 đạt.
- Không lộ đáp án trước khi nộp: bản chụp chỉ lưu id (`quest.test.ts` "stores ids only…", e2e 2.1); My review list không hiện chặng chưa chốt (`review.spec.ts` 3.1).
- Bố mẹ truy được từng lỗi đến nguồn: dòng My review list ghi nguồn và mở kết quả chặng nguồn ("Back to my list"); dòng Report mở kết quả chặng nguồn.
- Bàn giao: blueprint `src/content/quest.json` (`mixed-v1`), ngân hàng Phase 2–3, bộ seed 0–99 trong `quest.test.ts`, lịch sử thử không tên thật (bản ghi giả trong `src/quest-fixtures.ts`, `review.test.ts`), bảng này. Danh sách điều chỉnh sau buổi học cùng bé: chờ task 4.2.

## Lần chạy cuối

`npm test`: 15 tệp, 275 test đạt (có `rewards.test.ts` 8, `report.test.ts` 6) · `npx tsc -b`: sạch · `npm run build`: đạt; `dist/` chỉ có `index.html`, `robots.txt`, `assets/`, `content/` (test `ships only files some content or practice round uses`; không PDF, DOCX, MP3 thừa, không tệp `docs/`, không khóa `littleExplorer:p4`) · `npx playwright test`: 285 đạt, 11 bỏ qua (có sẵn từ trước), Chromium + WebKit; `e2e/garden.spec.ts` 5 test × 2 trình duyệt đạt.

Sau verify (sửa cách ly lặp trong `src/storage.ts`): `npm test` 275 đạt · `npx tsc -b` sạch · `npm run build` đạt · `npx playwright test` 287 đạt, 11 bỏ qua; `e2e/garden.spec.ts` 6 test × 2 trình duyệt.
