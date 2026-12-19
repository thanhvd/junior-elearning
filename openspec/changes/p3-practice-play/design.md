# Design

## Context

Sau `p3-practice-banks`: `lessons` (59 bài), `roundsOf(lesson)`, `practiceRound(testId)` trả `PracticeRound extends Content` với `groups` là nhóm một ý của các thẻ đóng (`group.id = 'g:' + cardId`, `item.id = cardId`) và `cards` là mọi thẻ theo thứ tự; `ChoiceGroup.multi`/`passage` đã có kiểu và chấm.

Mã hiện có được dùng lại:

- `App.tsx`: `drafts` theo `testId`, `contentOf(id)`, `commit()` lưu mỗi thay đổi, `submit()`/`saveAgain()`/`retryUnsaved()`, `leavePlayer()` dừng âm và dọn trạng thái, cảnh báo `stale`/`ephemeral` của `store`.
- `session.ts`: `Draft`, `applyAction()` thuần (trả lại đúng đối tượng khi từ chối), `createDraft()`.
- `attempts.ts`: `submit()` ghi bản ghi trước rồi đánh dấu bản nháp, không ghi đè bản ghi có sẵn, báo `stale` khi tab khác đã nộp; `listAttempts()` đọc theo `profileId`.
- `games.tsx`: `Choice`, `Spell`, `Write` nhận `{ g, draft, act }` và dùng `draft.question` làm chỉ số ý.
- `scoring.ts`: `itemStatus()` cho biết một câu trả lời trống/đúng/sai.

## Goals / Non-Goals

**Goals:**
- Lượt luyện chạy bằng chính `Draft`, `applyAction`, `submit`, `buildRecord`, không có đường lưu thứ hai.
- Trạng thái thẻ (First try, Corrected, …) suy ra thuần từ dữ liệu đã lưu, có test.

**Non-Goals:**
- Giọng đọc, khung câu P6, khối "For grown-ups", phóng to tranh thẻ nói (`p3-speaking-voice`).
- Hạt giống, thống kê, "My review list", liên kết từ kết quả đề (`p3-progress-links`).
- Xáo thứ tự phương án hay thẻ (thứ tự tài liệu, xem `p3-practice-banks` D7).

## Decisions

### D1. Trạng thái luyện tập nằm trong `Draft`

```ts
interface Draft { /* như cũ */ practice?: PracticeState }
interface PracticeState {
  card: number                         // vị trí thẻ đang mở trong round.cards
  rater: 'self' | 'parent'
  log: Record<string, CardLog>         // theo cardId
  sourceAttemptId?: string             // p3-progress-links
}
type CardLog =
  | { checks: { given: string; ok: boolean }[]; skipped?: true }                       // thẻ đóng, tối đa 2 lần Check
  | { example?: true; level?: Level; rater?: 'self' | 'parent' }                        // thẻ nói
type Level = 'own' | 'help' | 'practice' | 'not-assessed' | 'skipped'
```

- Lựa chọn đang làm của thẻ đóng vẫn nằm trong `answers[group.id]` để `Choice`/`Spell`/`Write` dùng nguyên. `given` là chữ của câu trả lời lúc Check (phương án, từ đã ghép, mẫu đã điền) — cùng hàm tạo chữ dòng của `buildRecord`. `ok = itemStatus(...) === 'correct'` tính lúc Check (thuần theo câu trả lời và khóa của phiên bản đã đóng băng).
- `createDraft(profileId, round, now, parentAttemptId)` thêm `practice: { card: 0, rater: 'self', log: {} }` khi `round` là `PracticeRound`; `stageId`/`question` giữ cho kiểu nhưng không dùng.
- Thay thế: khóa lưu trữ riêng `practice:{…}`. Không chọn vì hợp đồng khóa chỉ cho `draft`/`attempt`, và `submit` đã lo thứ tự ghi, tab cũ, lỗi ghi.

### D2. Hành động thuần mới

| Hành động | Hiệu lực | Từ chối khi |
|---|---|---|
| `card {index}` | đổi `practice.card` | ngoài phạm vi |
| `check {cardId}` | thêm `{given, ok}` | câu trả lời trống, thẻ đã xong, đã 2 lần |
| `skip {cardId}` | `skipped: true` (thẻ đóng) hoặc `level: 'skipped'` (thẻ nói) | thẻ đã xong |
| `example {cardId}` | `example: true` | không phải thẻ nói |
| `rate {cardId, level}` | `level`, `rater` hiện tại | thẻ đã có mức |
| `rater {rater}` | đổi `practice.rater` | — |
| `toggle {groupId, key, value}` | bật/tắt phương án của ý `multi`, lưu chuỗi chuẩn theo thứ tự phương án (`p3-practice-banks` D6); tắt hết thì xóa khóa | phương án lạ |

`set`, `clear`, `type`, `place-tile`, `remove-tile`, `reset-tiles` bị từ chối khi thẻ của nhóm đã xong. Thẻ đã xong (`cardDone`):

```ts
outcome(card, log): 'first-try' | 'corrected' | 'answer-shown' | 'skipped' | Level | null
// đóng: skipped → 'skipped'; checks[0].ok → 'first-try'; checks[1]?.ok → 'corrected'; checks.length === 2 → 'answer-shown'; else null
// nói: log.level ?? null
```

`outcome` là hàm thuần trong `session.ts`, dùng cho màn chơi, nút chốt, bản ghi và (sau này) thống kê.

### D3. Chốt lượt dùng `submit()`

- Nút "See my results" chỉ hiện khi mọi thẻ có `outcome`; `App.finish()` hiện có gọi `submit(store, d, round)`.
- `buildRecord()` khi `d.practice` có: `mode: 'practice'`, `lessonId`, `round`, `sourceAttemptId?`, và `cards: CardRow[]`:

```ts
interface CardRow { id; kind: 'closed' | 'oral'; prompt: string; image?: string
  first?: string; final?: string; answer: string /* khóa hoặc câu mẫu */; explain?: string
  outcome: Outcome; rater?: 'self' | 'parent'; example?: boolean }
```

  `score`/`groups` vẫn tính như cũ từ `answers` (điểm cuối của thẻ đóng) để `listAttempts` và kiểu không đổi; màn luyện tập không hiển thị điểm.
- `AttemptRecord.mode` thêm `'practice'`. Bản ghi cũ không có `cards` → nhánh hiện tại.

### D4. Màn hình

- `src/screens/Practice.tsx` (mới): `PracticeGarden` (tab, nhóm chủ đề, thẻ bài, banner Continue), `RoundPicker`, `PracticeCard` (khung thẻ, thẻ đóng bọc `Game`, thẻ nói), `PracticeResults`. Một tệp vì bốn màn dùng chung kiểu và hàm nhỏ; tách khi quá dài.
- `App.tsx`: `Screen` thêm `'practice' | 'rounds' | 'card'`; `contentOf(id) = tests.find(...) ?? practiceRound(id)`; `enter()` đọc thêm mọi khóa `{pid}:draft:practice-` (qua `store.keys`), bỏ qua bản nháp có `testId` không dựng được lượt hoặc có `cardId` không còn trong lượt (bản nháp nằm yên trên thiết bị, bị thay khi bé bắt đầu lượt đó lần nữa); Continue chọn `updatedAt` lớn nhất. `Results` hiển thị `PracticeResults` khi bản ghi có `cards`.
- `Garden.tsx`: khối "Practice Garden" (nút "Quick practice", nút "Continue" khi có lượt dở).
- `games.tsx`: `Choice` thêm nhánh `multi` (dùng `toggle`, câu "Choose two.") và hiện `passage`; cả ba màn nhận `locked` để tắt mọi nút khi thẻ đã xong. Không đổi hành vi đề thi.
- Thẻ đóng: vùng phản hồi `aria-live="polite"`; khi đổi thẻ, tiêu điểm vào tiêu đề thẻ (`tabIndex=-1`). Nút Check/Skip/Next ≥ 48 px.
- Thẻ nói (bản cơ bản): tranh (một hoặc hai tranh có nhãn A/B), chữ lớn (`big`), ô màu (`swatch`, có nhãn đọc màn hình "A colour patch" để không lộ tên màu), lời nhắc, "Show an example", bốn mức + Skip, nút "Self"/"Parent" (`aria-pressed`).
- Chữ hiển thị (en-GB): "Practice Garden", "Quick practice", "Cards 1–6", "Start", "Continue", "Play again", "Check", "Skip", "Next", "Not yet.", "Well done!", "You fixed it!", "The answer is …", "Show an example", "On my own", "With help", "Needs practice", "Not assessed", "See my results", "Review the cards", "Rated by Self/Parent".

### D5. Mô tả tranh không lộ đáp án

Tranh của thẻ dùng `alt` "Picture for card n" (như "Picture for question n" của Phase 2). Ô màu không có chữ tên màu. `example` chỉ được đưa vào DOM sau khi bấm "Show an example"; lời giải thích và đáp án chỉ vào DOM khi thẻ có `outcome` hoặc sau lần sai đầu (gợi ý). Test e2e kiểm bằng `page.content()` không chứa câu mẫu.

### D6. Bản nháp không thuộc lượt nào

Khi `contentVersion` của bản nháp khác ngân hàng hiện tại mà mọi `cardId` trong `log` vẫn còn: mở bình thường, bản ghi dùng phiên bản hiện tại (như `buildRecord` của Phase 2). Nếu thiếu `cardId`: không hiện Continue cho lượt đó. Lý do: không xóa gì, không chấm lại bản ghi cũ; trường hợp này chỉ xảy ra khi sửa ngân hàng.

## Risks / Trade-offs

- [`Draft` mang hai kiểu điều hướng (`stageId` và `practice.card`)] → `practice` có mặt thì màn đề không mở bản nháp đó (`testId` bắt đầu `practice-`); test kiểm `applyAction({type:'go'})` không đổi bản nháp luyện tập.
- [Nhiều bản nháp luyện tập làm `enter()` đọc nhiều khóa] → tối đa 103 khóa nhỏ; đọc một lần khi vào hồ sơ.
- [Nút "Skip" làm bé bỏ qua nhanh] → không phạt, không khóa; số Skipped hiện rõ trên kết quả cho bố mẹ.
- [`given` của thẻ `write` gõ bằng bàn phím máy] → giống M1.R4/M2.R4 đã thử trên iPhone ở Phase 2.

## Migration Plan

Không đổi khóa lưu trữ. `Draft.practice` và `AttemptRecord.cards`/`mode: 'practice'` là trường mới tùy chọn; bản nháp, bản ghi Phase 1–2 không đổi. Rollback: revert commit; bản nháp/bản ghi luyện tập đã lưu bị bản cũ bỏ qua (`practiceRound` không tồn tại → `contentOf` không tìm thấy; `listAttempts` vẫn liệt kê bản ghi nhưng màn kết quả cũ không đọc `cards` — chấp nhận).

## Quyết định khi apply

- Bản ghi lượt luyện lưu thêm `cardRange: [a, b]` (hàm `cardRange(round)` trong `practice.ts`) để My results và màn kết quả ghi "Cards a–b" mà không cần đọc danh mục hiện tại.
- Người đánh giá là hai nút "Self" / "Parent" (`aria-pressed`) trong nhóm "Who is rating?", không phải một nút đảo chữ.
- Thẻ đã xong: nút bị `disabled`, ô gõ `readOnly`; bảo đảm thật nằm ở `applyAction` (từ chối khi thẻ xong).
- Thẻ đóng không có `prompt` hiện `group.title` (câu in trong sách) dưới câu hướng dẫn khi hai câu khác nhau (S2C, E1, E2 cần câu hỏi gốc).
- Thẻ đóng bị Skip hiện "Skipped." + "The answer is …" + lời giải thích (thẻ đã có trạng thái, đúng D5); thẻ nói đã xong hiện câu mẫu.
- `Game` nhận `alt` để tranh thẻ ghi "Picture for card n".
- "Next" ở thẻ cuối nhảy tới thẻ đầu tiên chưa xong; "See my results" hiện ở bất kỳ thẻ nào khi mọi thẻ đã xong.
- "Play again" ở màn chọn lượt gắn `parentAttemptId` với lượt đã chốt gần nhất của lượt đó; ở màn kết quả gắn với lượt đang xem. Nút Home của màn kết quả lượt luyện về Practice Garden.
- Tên màn chơi thẻ trong `App` là `'play'` (không dùng `'card'` vì `<main className>` sẽ trùng lớp `.card`).
