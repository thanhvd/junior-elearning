# Design

## Context

Sau `p4-quest-generator` và `p4-quest-play`:
- `itemEvents(records, tests)` → `{ itemId, at, attemptId, result: 'independent' | 'help' | 'none' }[]`, `seenIndex` (`src/evidence.ts`).
- Bản ghi chặng `mode: 'quest'` với `quest { questId, questNo, stage, snapshot }`; dòng có `id`; thẻ có `id` (thẻ ghép nối `+`, nhiệm vụ `LAB-k`).
- `stageContent(snapshot, stage, banks)` dựng nhóm/thẻ từ bản chụp (`src/quest.ts`).
- `Game` (`src/screens/games.tsx`) vẽ mọi kiểu nhóm theo `draft.answers`; `itemStatus`, `answerText` thuần; `Spoken` vẽ thẻ nói.
- Khóa `hk1:v1:{profileId}:review:{reviewId}` có trong hợp đồng nhưng chưa dùng.

## Goals / Non-Goals

**Goals:**
- Lịch, nhóm, hoa là hàm thuần nhận `now`; màn chỉ hiển thị.
- Ôn một thẻ dùng lại `Game`/`Spoken` với một nhóm một ý, không màn chơi mới.

**Non-Goals:**
- Lượt "Quick review" 5 thẻ tự ghép (PHASE-4 §6.1 ghi cho sản phẩm; bản review chỉ chọn từng thẻ; thêm khi gia đình cần).
- Đưa mục chỉ có trong lịch sử đề Phase 2 / luyện Phase 3 vào danh sách (D2).
- Gợi ý hai bước như Practice Garden (ôn là kiểm tra lại, một lần Check, giống bản review).

## Decisions

### D1. Bản ghi lượt ôn

```ts
interface ReviewRecord {
  schemaVersion: 1; reviewId: string; profileId: string
  sourceAttemptId: string; sourceStage: number; questNo: number; itemId: string
  kind: 'item' | 'card'; group: 'try-again' | 'memory-check' | 'finish-later'
  previous: 'wrong' | 'help' | 'practice' | 'blank' | 'skipped' | 'not-assessed' | 'right' | 'own'
  answer: string            // chữ câu trả lời (answerText) hoặc mức
  key?: string              // đáp án, để xem lại không cần nội dung
  outcome: 'independent' | 'help' | 'none'; rater?: 'parent'
  at: number; nextDue?: number; rewardId?: string
}
```

Ghi một lần ở `…:review:{reviewId}` (`reviewId = newId()`), không bao giờ ghi lại khóa đã có (kiểm `store.read` trước như `submit`). Lý do: khớp ví dụ PHASE-4 §8.3; bất biến như bản ghi lượt; chỉ chữ ngắn, không có nội dung đề.

### D2. Phạm vi danh sách: chỉ lịch sử Phase 4

`reviewQueue(questRecords, reviews, now)` chỉ nhận bản ghi `mode === 'quest'` và bản ghi ôn. Bộ sinh đề vẫn dùng bằng chứng từ mọi bản ghi. Lý do: PHASE-4 §6.2 "bản review chỉ đọc lịch sử của chính Phase 4"; mục chỉ có trong luyện tập đã có "Cards to practise" của Phase 3; mỗi thẻ ôn cần một chặng nguồn để mở lại và gắn hoa.

### D3. Lịch: `schedule(events)` trong `src/evidence.ts`

Duyệt sự kiện của một mục theo `at`: `help` → `streak = 0`; `independent` → `streak += 1`, `lastOwn = at`; `none` → bỏ qua. `due = lastOwn + [0, 24, 72, 168][min(streak, 3)] giờ` khi `streak > 0`. `mastered = streak >= 2`. Trả `{ streak, due?, mastered, latest: Result | null, latestAt }`. Lý do: bảng PHASE-4 §6.1; một hàm dùng cho danh sách và báo cáo (change sau).

### D4. Nhóm và thẻ: `reviewQueue` trong `src/review.ts`

- Mục = mọi `id` dòng/thẻ xuất hiện trong bản ghi quest (thẻ ghép giữ nguyên mã ghép làm một thẻ ôn; bằng chứng vẫn tách phần như `item-evidence`).
- Nguồn của thẻ = bản ghi quest mới nhất chứa mục (để mở lại kết quả và làm khóa hoa).
- Nhóm: `latest === 'help'` → Try again; `latest === 'independent'` và `now >= due` → Memory check; `latest === null` (chỉ có trống/Skipped/Not assessed) → Finish later; còn lại không hiện.
- Thứ tự: Try again theo `latestAt` mới trước (vừa nộp lên đầu); Memory check theo `due` cũ trước; Finish later theo chặng rồi thứ tự trong chặng.
- Lý do của "lý do": lấy trạng thái dòng/thẻ hoặc lượt ôn gần nhất (`wrong` → "Wrong answer", `help`, `practice`, `blank` → "Skipped", `skipped`, `not-assessed`; Memory check → "Memory check").

### D5. Dựng thẻ ôn: `reviewCard(record, itemId, banks)`

- Ý tự chấm: lấy nhóm của bản chụp chặng chứa `itemId` (`record.quest.snapshot.groups`), dựng nhóm bằng hàm dựng một nhóm tách ra từ `stageContent` (`questGroup(groupSnap, banks)`), rồi giữ `items: [ý đó]`. Nhóm nghe/nhãn giữ nguyên tranh, vùng chạm, MP3 (gói không tách); chỉ ý đó được chấm vì `score`/`itemStatus` chạy theo `items`. Ý hỏi–đáp giữ 3 đáp án của đề. Lý do: bé thấy đúng câu đã làm; tái dùng `Game` qua một `Draft` tạm trong trang (không lưu) và `applyAction` sẵn có.
- Thẻ nói/nhiệm vụ: lấy `OralCard` từ `stageContent(…, 6|7)` theo mã thẻ.
- Không dựng được (nội dung đổi) → thẻ hiện "This card has changed." và không mở.

### D6. Check và hoa: `buildReview(card, answer, queueRow, reviews, now)`

- `outcome` từ `itemStatus` (`correct` → independent, `wrong` → help) hoặc mức của bố mẹ.
- `rewardId = flower:{sourceAttemptId}:{itemId}` khi `row.group === 'try-again'`, `outcome === 'independent'` và chưa có lượt ôn nào cùng `rewardId`. Lý do: PHASE-4 §7.1 "theo lỗi nguồn và itemId, chỉ một lần".
- `nextDue` = `schedule` sau khi thêm sự kiện mới.
- Màn sau Check: "Well done!" / "Answer · {key}", "You grew a flower!" khi có `rewardId`, "Next check · {ngày giờ en-GB}" khi có `nextDue`, nút "Back to my list" và "See the quest result".

### D7. Màn `src/screens/Review.tsx`

Ba khối có tiêu đề (Try again, Memory check, Finish later) với số mục; dòng theo spec; trạng thái bằng chữ. Mở từ nút "My review list" trên bản đồ. Ôn ý dùng `Game` với `locked` sau khi Check; ôn thẻ nói dùng `Spoken` với người đánh giá cố định Parent và không có Skip.

### D8. Kiểm thời gian bằng đồng hồ mô phỏng

Vitest truyền `now`; Playwright dùng `page.clock.install()`/`fastForward()` — không đổi giờ hệ thống của máy (PHASE-4 §9).

## Risks / Trade-offs

- [Memory check dài sau một hành trình (mọi ý đúng đều có hạn sau 24 giờ)] → bé chọn từng thẻ; không bắt làm hết; báo cáo hiện số đến hạn. Thêm "Quick review" 5 thẻ nếu gia đình thấy dài.
- [Nhiều tab cùng ôn một thẻ] → mỗi lượt ôn có mã riêng nên không ghi đè; hoa có thể trùng `rewardId` ở hai tab → khi đếm hoa (change sau) dùng tập `rewardId` duy nhất.
- [Ý nghe ôn lại phải phát cả MP3] → giữ gói nguyên (CLAUDE.md); `TrackPlayer` cho tua tới đoạn cần nghe.

## Implementation decisions

- Quest records keep only their own stage of the snapshot, so `reviewCard` rebuilds a one-stage snapshot (`stages: [record.quest.snapshot]`, record `contentVersion`) for `stageContent` / `questGroup`.
- The answer text and key of a Check come from `buildRecord(draft, card.content)` on the one-item group (same frozen-text rules as records), not new code.
- Map games show every spot, so the item card names the checked spot: "Box n" for labels, "Question n · {name}" for match; colour targets are not named (their label gives the answer away), the recording says which one.
- After a parent rating the list opens again with "Saved · {level}" (+ flower / next check) in a status line; items show the result on the card with "Back to my list".
- The header Map button is hidden on the empty list so "Nothing to review yet." has exactly the two buttons (Map, Quick practice).
- `newQuest` takes the profile's review records too, so a fix in the review list counts as evidence for the next quest.
- Verify fix: a card's source is the newest quest record with a counted result for the item (the newest holding it when there is none), so a later blank does not move "Wrong answer", "See the quest result" or the flower key to a record where the item was skipped. `schedule` sorts its events itself.
