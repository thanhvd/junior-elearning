# Design

## Context

Sau ba change trước: bản ghi chặng `mode: 'quest'` (`quest { questId, questNo, stage, snapshot }`, dòng có `id`, thẻ có `outcome`), `questStatus` (`src/quest.ts`), bản ghi lượt ôn `…:review:{reviewId}` có `rewardId`, `schedule` và `reviewQueue` (`src/evidence.ts`, `src/review.ts`), màn bản đồ `Quest.tsx`, `Results`/`PracticeResults` với "Back to map". Phase 3 đã có mẫu "+1 seed" (`seededAttempts` trong `progressOf`) và màn Progress.

## Goals / Non-Goals

**Goals:**
- Hai hàm thuần `gardenOf` và `questReport`; màn chỉ hiển thị.
- Mỗi con số trên màn truy được về bản ghi (chạm mở kết quả nguồn).

**Non-Goals:**
- Lưu khóa `progress` (như Phase 3 D1: tính lại đủ nhanh với vài trăm bản ghi).
- Gộp hạt Practice Garden vào vườn quest: hai hệ hạt giữ riêng (Practice Garden đã hiện "{n} seeds"); lý do: mã thưởng khác nhau, gộp làm số trên hai màn không khớp nhau.
- Bộ lọc nâng cao, danh sách mục chưa gặp, sticker có hình riêng theo chủ đề (Phase 5 nếu gia đình cần).

## Decisions

### D1. `gardenOf(questRecords, reviews)` trong `src/rewards.ts`

```ts
→ { beds: Record<1|2|3|4|5|6|7, number>; seeds: number; flowers: number; stickers: { questId: string; questNo: number }[]; seeded: Set<string> /* attemptId */ }
```

- Hạt: bản ghi quest có dòng `status !== 'blank'` hoặc thẻ `outcome !== 'skipped'`. Một bản ghi = một cặp `questId + stage` (bảo đảm bởi `submit` một lần), nên không cần khóa riêng; vẫn gom theo `${questId}:${stage}` để hai bản ghi lạ cùng chặng (dữ liệu hỏng) không cho hai hạt.
- Hoa: `new Set(reviews.map(r => r.rewardId).filter(Boolean)).size` (xử lý trùng giữa hai tab, xem rủi ro của `p4-review-queue`).
- Sticker: hành trình có đủ 7 chặng trong `seeded`.
- Lý do: PHASE-4 §7.1 "có thể tính lại từ dữ liệu đã chốt"; giống `progressOf.seededAttempts`.

### D2. `questReport(questRecords, reviews, now, blueprint)` trong `src/report.ts`

- Theo chặng: bản ghi quest của chặng sắp `questNo` giảm, lấy 4; dòng = `{ questNo, attemptId, submittedAt, score | cards tally, review: stage === 5 && questNo > 1 }`.
- Tried/Mastered/To review: sự kiện quest + lượt ôn (`itemEvents` đã đọc cả hai), `schedule` theo mục; mục thuộc chặng của bản ghi quest mới nhất chứa nó; "To review" = mục ở Try again hoặc Memory check của `reviewQueue(…, now)` (cùng hàm, nên số khớp danh sách).
- "Game types tried": kiểu nhóm của dòng có `status !== 'blank'` (kiểu lấy từ nhóm bản chụp qua `questGroup`, hoặc ghi sẵn `type` vào nhóm bản ghi nếu đơn giản hơn khi áp), cộng "thẻ đánh giá" khi có thẻ outcome thuộc own/help/practice/not-assessed.
- "Items asked": mục khác nhau có kết quả được tính / tổng mục trong các bể của blueprint (đếm bằng hàm mở rộng bể đã có ở `p4-quest-generator`).
- Lý do: tái dùng `schedule`/`reviewQueue`, không có công thức thứ hai.

### D3. Màn

- `MyGarden.tsx`: lưới 7 luống (tên chặng + "{n} seeds" + biểu tượng mầm), "{n} flowers", sticker "Quest N"; nút luống ≥ 48 px mở chặng của hành trình đang làm hoặc kết quả gần nhất; CSS `@media (prefers-reduced-motion: reduce)` tắt hoạt ảnh nảy mầm (≤ 600 ms, chạy một lần khi số tăng).
- `Report.tsx`: khối từng chặng theo D2; dòng là nút mở kết quả nguồn qua `showRound(attemptId)` sẵn có.
- `Quest.tsx`: thêm "My garden", "Report"; khi `complete` và có sticker: "Quest complete!" + sticker.
- Kết quả chặng: "+1 seed" khi `seeded.has(attemptId)`, theo mẫu Phase 3.

### D4. Nghiệm thu

`acceptance.md` trong thư mục change: bảng §10.1 (7 điều kiện) và F01–F16 với cách kiểm (Vitest/Playwright/thủ công), tên test cụ thể từ bốn change và kết quả; F13 trỏ test lưu trữ sẵn có của Phase 1–2 cộng một ca quest (bản nháp hành trình hỏng → được cách ly, Garden báo, bản ghi chặng còn nguyên); F15 dùng viewport 360/390/768/1024 trong Playwright; F16 thủ công.

### D5. Quyền riêng tư và phát hành

Phase 4 không thêm tranh hay MP3; `dist/` chỉ thêm JSON blueprint trong bundle JS. Ghi vào `CLAUDE.md` mục Privacy: quyết định public + `noindex` giữ nguyên sau Phase 4. Deploy thủ công từ server công khai (máy dev không có `proxy-net`).

## Risks / Trade-offs

- [Báo cáo chậm khi nhiều bản ghi] → tính một lần khi mở màn; `ponytail:` ghi chú ở `questReport` nêu ngưỡng và cách thêm bộ đệm theo số bản ghi nếu đo thấy chậm.
- [Số "Items asked" lớn dần chậm vì bể nhỏ lặp] → đây là số thật; không suy ra "All topics reviewed".
- [Bé thấy sticker thiếu vì một chặng trắng] → bản đồ ghi chặng nào chưa có hạt, không khóa, không phạt.

## Quyết định khi áp

- Lối vào "My garden" có cả ở màn Garden chính (cạnh nút quest) và bản đồ, để hồ sơ mới mở được vườn trống với nút "Start quest" (spec) mà không cần tạo hành trình trước.
- Màn My garden không có nút "Map" riêng: nút chính dùng cùng nhãn với Garden ("Start quest" / "Continue quest" / "New quest"); chạm luống khi không có hành trình đang làm mở kết quả gần nhất của chặng, nếu chưa có thì như nút chính.
- "Items asked" lấy tổng bể từ hàm mới `questPool()` trong `src/quest.ts` (chuyển từ `quest.test.ts` ra, thêm 8 nhiệm vụ Try It Out); `quest.test.ts` dùng lại hàm này.
- Tried / Mastered / To review dùng `questItems()` tách ra từ `reviewQueue` (`src/review.ts`), nên cùng nguồn, cùng khóa mục (thẻ ghép Speaking đếm là một mục) với My review list; "Items asked" tách thẻ ghép theo `+` để so với bể.
- "Game types tried" lấy kiểu nhóm qua `questGroup` từ bản chụp trong bản ghi (không ghi thêm `type` vào bản ghi); thẻ Not assessed tính là "Rated cards" theo D2.
- Hoạt ảnh mầm 500 ms chạy khi mở màn (không cần nhớ số cũ, vì không lưu gì); `prefers-reduced-motion` tắt mọi `animation` toàn trang (trước đây chỉ tắt `transition`; ngoài vườn chưa có hoạt ảnh nào khác).
- F13: thêm một thông báo chung "We couldn’t open some saved work. It has been kept safe." khi có khóa bị cách ly ngoài danh sách người chơi (trước chỉ có thông báo cho `profiles`).
- Khoảng trống UX: mở "See the quest result" từ My review list → nút chính của kết quả là "Back to my list" và quay về danh sách; từ Report và bản đồ vẫn "Back to map" (theo task 2.2).
- Bản đồ khi xong hành trình mà thiếu hạt: ghi "A sticker needs a seed in every stage. No seed this time: …" (rủi ro trong design), không khóa, "New quest" vẫn bấm được.
