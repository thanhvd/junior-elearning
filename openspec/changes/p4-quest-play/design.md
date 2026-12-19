# Design

## Context

Sau `p4-quest-generator`: `buildQuest`, `stageContent`, `validateQuest` trong `src/quest.ts`; `itemEvents`/`seenIndex` trong `src/evidence.ts`; `QuestSnapshot` trong `types.ts`; dòng bản ghi có `id`.

Đã có từ Phase 1–3 (dùng lại, không viết song song):
- `Draft` một bản mỗi `{profileId, testId}` (`draftKey`), `createDraft`, `applyAction` thuần, `commit` ghi sau mỗi thao tác trong `App.tsx`.
- `Stage.tsx` (khung chặng, nút số câu, Back/Next, "All tasks"), `TrackPlayer` (mốc phát theo nhóm trong `draft.audio`), `CheckAnswers` (soát, "Finish", hộp xác nhận nêu số trống), `submit()` (ghi bản ghi trước bản nháp, chặn trùng, chặn tab cũ).
- `PracticeCard` + `Spoken` (thẻ nói: Show an example, 4 mức + Skip, người đánh giá Self/Parent), `buildRecord` → `cards[]`, `PracticeResults`.
- `Results`, `History` (bộ lọc), `listAttempts`.

## Goals / Non-Goals

**Goals:**
- Mỗi chặng là một "bài" bình thường với `testId` riêng → toàn bộ đường bản nháp/nộp/kết quả sẵn có chạy nguyên.
- Trạng thái hành trình (đã chốt chặng nào, xong chưa, điểm tổng) tính từ bản ghi, không lưu thêm.

**Non-Goals:**
- Danh sách ôn, hoa, hạt, sticker, báo cáo (change sau).
- Màn chuẩn bị/kiểm loa cho Listening (không có đồng hồ nên không cần chặn bắt đầu; `TrackPlayer` đã báo lỗi tải).
- Chặn chốt khi MP3 lỗi: giữ hành vi Phase 2 (bản ghi có `audioIssue`, kết quả ghi chú), vì chặng không tính giờ, bé có thể quay lại sau.

## Decisions

### D1. Lưu trữ: bản chụp ở `draft:garden-quest`, mỗi chặng một bản nháp `draft:quest-s{k}`

```ts
interface QuestDraft { questId: string; profileId: string; createdAt: number; snapshot: QuestSnapshot }
// Draft của chặng: thêm trường tùy chọn
interface Draft { /* … */ quest?: { questId: string; stage: number } }
```

- `questId = newId()`. Ghi `QuestDraft` trước khi mở chặng nào (PHASE-4 §8.3 bước 1).
- Chặng k có `testId = 'quest-s{k}'` nên `draftKey` cho `…:draft:quest-s{k}`. Bản nháp chặng mang `quest.questId`; khi `enter()` đọc, chỉ nhận bản nháp có `questId` trùng hành trình đang làm.
- Tạo hành trình mới ghi đè `draft:garden-quest` và các `draft:quest-s*` cũ — an toàn vì chỉ cho phép khi 7 chặng cũ đã có bản ghi (D3).
- Lý do: khớp hợp đồng khóa (`draft:{testId}`), không thêm loại khóa. Thay thế: một `Draft` cho cả hành trình — loại vì nộp từng chặng phải tạo bản ghi riêng và `submit()` đánh dấu cả bản nháp là đã nộp.

### D2. Bản ghi chặng

`buildRecord` nhận nội dung chặng có `quest` (`Content & { quest: { questId, questNo, stage, blueprintId, seed } }`) và ghi `mode: 'quest'`, `quest: { questId, questNo, stage, blueprintId, seed, snapshot: snapshot.stages[k-1] }`, `contentVersion` của bản chụp. Chặng 6–7 dùng nhánh `cards` sẵn có (`cardRows`) nhưng không gọi `cardRange`/`lessonId`. `progressOf` (Phase 3) đã lọc `mode === 'practice'` nên không lẫn.

### D3. Trạng thái hành trình tính từ bản ghi

```ts
function questStatus(qd: QuestDraft, records: AttemptRecord[]) // thuần
  → { stages: { stage; record?: AttemptRecord }[]; complete: boolean; english?: Tally; science?: Tally; rated: { lab: number; talk: number }; next: number }
```

- Chặng đã chốt = có bản ghi `mode === 'quest'` cùng `questId` và `stage`. `complete` = đủ 7.
- `english` chỉ khi chặng 1–4 đều có bản ghi (cộng `score.correct/total`), `science` khi chặng 5 có. `rated` = số thẻ outcome thuộc own/help/practice.
- `next` (điểm "Next" và gợi ý thẻ tiếp tục) = chặng chưa chốt có bản nháp `updatedAt` mới nhất; nếu không có, chặng chưa chốt đầu tiên.
- `questNo` cho hành trình mới = `qd.snapshot.questNo + 1`, hoặc `max(record.quest.questNo) + 1` khi không còn `QuestDraft`, hoặc 1.
- Lý do: "progress rebuildable from attempts"; không có cờ "completed" để lệch với bản ghi.

### D4. Tạo hành trình (trong `App`, phần thuần ở `quest.ts`)

1. `seen = seenIndex(itemEvents(listAttempts(...).map(r => r.record), tests))`.
2. `seed = crypto.getRandomValues(new Uint32Array(1))[0]`.
3. `buildQuest(...)` → `validateQuest(...)`; lỗi → thông báo spec, dừng.
4. `store.write(draft:garden-quest)`; ghi thất bại → thông báo "can’t save" sẵn có, không mở chặng.

### D5. Chơi chặng 1–5

- `contentOf(testId)` trong `App`: `quest-s{k}` → `stageContent(activeQuest.snapshot, k, banks)` (nhớ theo `questId`), rồi gắn `quest { questId, questNo, stage, blueprintId, seed }` vào nội dung để `buildRecord` nhận ra (D2). Lỗi → điểm bản đồ hiện "This stage can’t open right now."
- Mở chặng: không qua `Ready`, `createDraft(profileId, content)` không `mode` (không đồng hồ) rồi thêm `quest`. `Stage` nhận `onGarden` = về bản đồ (nhãn nút "Map"), `onCheck` = `CheckAnswers` với nhãn nút "Finish stage" (prop nhãn mới, mặc định "Finish test").
- Chốt: `finish()` sẵn có → `submit()`; sau đó mở kết quả chặng (D7).
- `applyAction` không cần khóa riêng cho chặng đã chốt: bản nháp chuyển `status: 'submitted'` (đường `markDraft` sẵn có) và `applyAction` từ chối mọi thao tác khi không `in-progress`.

### D6. Chơi chặng 6–7

- Nội dung chặng là `PracticeRound`-giống: `{ testId, title, contentVersion, groups: [], cards: OralCard[], quest }`. `createDraft` đã tạo `practice` khi có `cards`; với `quest` đặt `rater: 'parent'`.
- `PracticeCard` thêm nút "Finish stage" (chỉ khi `quest`) mở hộp xác nhận "N not done. They will be skipped." → `submit()`; thẻ chưa có mức thành Skipped qua `cardRows` sẵn có. Nút "See my results" ở thẻ cuối giữ nguyên.
- Lý do: tái dùng toàn bộ `Spoken` (mẫu ẩn, 5 trạng thái, người đánh giá) thay vì màn mới.

### D7. Màn

- `src/screens/Quest.tsx`: danh sách có thứ tự 7 điểm (nút ≥ 48 px, số, tên, trạng thái chữ, dấu ✓ cho "Finished", viền + chữ "Next"), thẻ tiếp tục, tổng kết (D3), nút "Start quest"/"Continue"/"New quest", "My results", "Garden". Màn lớn: lưới hai cột (bản đồ | thẻ tiếp tục); điện thoại: một cột (CSS grid, không JS).
- Garden: khối "Garden Quest" theo spec `attempt-session`.
- `Results`/`PracticeResults`: khi `record.mode === 'quest'` → tiêu đề "Garden Quest N · {chặng}", nút chính "Back to map", ẩn "Try again"/"Play again"/"Practise this skill".
- `History`: bộ lọc "Quest"; dòng quest dùng `record.quest.questNo` thay cho "Round N".

### D8. Đổi hồ sơ, tab, tải lại

Giữ cơ chế sẵn có: `leavePlayer` dừng âm thanh, bản nháp đã ghi sau mỗi thao tác; `enter()` thêm đọc `draft:garden-quest` và `draft:quest-s*` của hồ sơ; `store` báo trang cũ khi tab khác ghi (`stale`). Không thêm cơ chế mới.

### D9. Không khóa người dùng khi hành trình hỏng (quyết định của điều phối)

Kế hoạch gốc: mã trong bản chụp biến mất → điểm chặng hiện "This stage can’t open right now." và không được tạo hành trình mới khi còn hành trình mở — gia đình sẽ kẹt. Vì vậy: khi `validateQuest` (hoặc `stageContent` của một chặng) báo lỗi, bản đồ hiện thêm "Start a new quest". Bản ghi chặng đã chốt của hành trình cũ giữ nguyên trong lịch sử; bản chụp và bản nháp chặng dở của nó được chép sang `draft:garden-quest-{questId}` và `draft:quest-s{k}-{questId}` (vẫn dạng `draft:{testId}`, ứng dụng không đọc lại) trước khi ghi hành trình mới — không xóa gì. Số thứ tự hành trình mới = max(hành trình bỏ dở, bản ghi) + 1.

### Quyết định nhỏ khi áp

- Trong trình duyệt `fileExists = () => true` cho `buildQuest`/`validateQuest`: mọi tranh/MP3 đã được `content.test.ts` kiểm trước mỗi lần build.
- Ghi `draft:garden-quest` trả `'failed'` (trình duyệt không cho lưu): vẫn giữ hành trình trong trang kèm thông báo "can’t save" sẵn có (theo CLAUDE.md: cảnh báo, giữ trong bộ nhớ); chỉ dừng khi `'stale'`.
- "Start quest"/"New quest" ở Garden tạo hành trình rồi mở bản đồ ngay; "Continue quest" chỉ mở bản đồ.
- Tiêu đề thẻ chặng 6–7 lấy `title` của nhiệm vụ/thẻ trong blueprint ("Sort the objects", "One or many?"); kicker "Garden Quest N · {chặng} · Card i/n".
- Kết quả chặng English của quest không hiện điểm quy đổi "/10" và "Practice scores only." (chỉ x/tổng, tổng English /43 ở bản đồ).
- E2e lấy khóa chặng 2–4 (trộn ngân hàng đề và Phase 3) bằng `keyAnswers(questStage(...))` import động trên dev server; chặng 1 và 5 vẫn tra từ JSON.

## Risks / Trade-offs

- [Hai tab cùng tạo hành trình] → ghi `draft:garden-quest` đi qua kiểm revision của `store`; tab chậm thấy "This page is out of date".
- [Bản nháp chặng của hành trình cũ còn trên máy nếu tạo mới thất bại giữa chừng] → `enter()` bỏ qua bản nháp có `questId` khác; ghi `QuestDraft` mới trước, bản nháp chặng tạo khi mở chặng.
- [Chặng 6–7 dài với trẻ] → làm từng thẻ, Map lưu dở, chốt bất kỳ lúc nào; thẻ chưa làm là Skipped, không phải sai.
- [Nhóm Word Hunt gộp M1/M2 dùng tiêu đề của M1] → hai đề cùng dạng và chỉ dẫn; e2e kiểm tiêu đề hiện đúng.
