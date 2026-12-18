# Design

## Context

Đã có từ `p1-foundation` và `p1-interactions`: bản nháp `Draft` trong `session.ts` (câu trả lời theo nhóm: match `{tên→người}`, colour `{xe→màu}`, label `{ô→nhãn}`, spell `tileId[]`), store `hk1:v1:*` có revision, cách ly, chế độ chỉ trong bộ nhớ khi ghi lỗi và trạng thái `stale` khi tab khác đổi khóa đang theo dõi. Mỗi `Item` có `ref` trỏ vào khóa đáp án (tên, mã xe, mã ô); Spell chấm cả chuỗi. Mỗi `Spot` có `label` mô tả ("Girl writing on the board", "Lorry in the bag", "Box 2").

Hai chỗ lệch hiện có mà change này sửa luôn:

- `progress()` đếm số câu trả lời đã đặt (giới hạn bởi số ý), nên nối Dan hay tô xe trên cây cũng tăng tiến độ, trong khi phần chấm sẽ coi các ý đó là trống. Màn Check sẽ báo "đủ" mà kết quả lại báo "skipped".
- Bộ chuyển câu và `firstOpenQuestion` dùng số đếm làm chỉ số (`i < done`): làm câu 2 trước câu 1 thì câu 1 bị đánh dấu đã làm và thẻ chặng mở câu 2.

Store không có cách liệt kê khóa, nên danh sách lượt cần thêm khả năng này.

## Goals / Non-Goals

**Goals:**
- Một quy tắc "trống" duy nhất dùng cho tiến độ, bộ chuyển câu, màn Check và kết quả.
- Bản ghi đã nộp tự đủ để hiển thị lại, không cần nội dung hiện tại.
- Không thêm phụ thuộc, không thêm khóa lưu trữ ngoài hợp đồng.

**Non-Goals:**
- Không có khóa `…:progress` hay chỉ mục lịch sử riêng (xem D5).
- Không nâng cấp bản nháp khi `contentVersion` đổi giữa chừng (chưa có phiên bản thứ hai).
- Không vẽ lại tranh ở màn kết quả; chỉ dùng chữ.
- Không thang điểm 10, không phần thưởng, không lọc báo cáo.

## Decisions

### D1. Tệp

```
src/scoring.ts (+ .test.ts)    thuần: trạng thái từng ý, điểm theo môn
src/attempts.ts (+ .test.ts)   bản ghi kết quả: dựng, nộp, lưu lại, liệt kê, kiểm tra đã nộp
src/screens/Results.tsx        CheckAnswers (nội dung Dialog), Results, History
```

Sửa: `session.ts` (tiến độ theo `scoring`), `storage.ts` (`keys`), `App.tsx` (màn mới, nộp), `Garden.tsx` (nút), `Stage.tsx` (bộ chuyển câu), `styles.css`. Thay thế: gộp nộp/lịch sử vào `App.tsx`. Không chọn vì phần đó cần test Vitest với store giả, tách ra thì test được mà không cần React.

### D2. Trạng thái từng ý

`itemStatus(group, item, answer) → 'correct' | 'wrong' | 'blank'`:

| Dạng | Trống khi | Đúng khi |
|---|---|---|
| match | `answer[item.ref]` chưa có | `answer[ref] === key[ref]` |
| colour | `answer[item.ref]` chưa có | `answer[ref] === key[ref]` |
| label | `answer[item.ref]` chưa có | `answer[ref] === key[ref]` |
| spell | số thẻ `< key.length` | chữ của các thẻ ghép lại `=== key` |

Còn lại là sai. Câu trả lời không trùng `ref` của ý nào (Dan, `in-tree`) không được nhìn tới. Mã lạ (nội dung đã đổi) chỉ đơn giản là khác đáp án, không ném lỗi.

`score(content, answers)` trả về trạng thái theo từng nhóm, `{correct, wrong, blank, total}` và điểm theo `subject`. Không nhận `Date`, không nhận DOM.

`session.ts` dùng lại: `answered(g, a) = g.items.map(it => itemStatus(g, it, a) !== 'blank')`; `progress` = số `true`; bộ chuyển câu đánh dấu câu `i` theo `answered[i]`; `firstOpenQuestion` = chỉ số `false` đầu tiên (match/colour), còn lại 0. Thay thế: giữ `progress` cũ và để phần chấm tự tính trống. Không chọn vì hai con số sẽ lệch ngay trên màn Check.

### D3. Bản ghi kết quả

```ts
interface AttemptRecord {
  attemptId: string; profileId: string; testId: string; contentVersion: string
  parentAttemptId?: string
  startedAt: number; submittedAt: number
  answers: Record<string, GroupAnswer>          // nguyên văn bản nháp
  score: { correct: number; wrong: number; blank: number; total: number;
           subjects: { english: { correct: number; total: number }; science: { ... } } }
  groups: { id: string; title: string; subject: string;
            rows: { label: string; given: string | null; answer: string; status: Status }[] }[]
}
```

`rows` là bản chụp chữ lúc nộp:

| Dạng | `label` | `given` / `answer` |
|---|---|---|
| match | "Question n" | "Anna · Girl writing on the board" (tên · `Spot.label` của người) |
| colour | "Question n" | "Blue · Lorry between the boy and the girl" |
| spell | "Question 1" | các chữ ghép lại, ví dụ "goat"; trống thì `null` |
| label | `Spot.label` ("Box 2") | từ của nhãn, ví dụ "leaf" |

Màn kết quả hiển thị `"{label} · {given ?? 'Skipped'}"`, rồi "Well done!" hoặc `"Answer · {answer}"`. Màn chỉ đọc `score` và `groups` của bản ghi, không gọi `score()` lại (P17). Kích thước khoảng 2 KB mỗi lượt, chỉ là chữ: không ảnh, không âm thanh, không cả bộ đề. `draft.parentAttemptId?: string` được thêm vào `Draft` để chuyển sang bản ghi.

### D4. Thứ tự nộp

`submit(store, draft, content, now)`:

1. `store.status().stale` → trả `'stale'`.
2. `store.read(attemptKey)` đã có → tab khác đã nộp: gọi `store.externalChange(PREFIX + draftKey)` để bật `stale`, trả `'stale'`. Đây là chỗ chặn ghi đè: `store.write` tự nó sẽ ghi đè khóa đã đọc được.
3. Dựng bản ghi, `store.write(attemptKey, record)`:
   - `'stale'` → không có gì được ghi, trả `'stale'`.
   - `'failed'` → bản ghi nằm trong bộ nhớ trang, **không** ghi bản nháp, trả `{record, saved: false}`.
   - `'ok'` → ghi bản nháp `{...draft, status: 'submitted', submittedAt}`, trả `{record, saved: true}`.

Bản nháp chỉ chuyển đã nộp sau khi bản ghi ghi được, nên khi lỗi thiết bị vẫn còn bản nháp đang làm. Nếu bản ghi ghi được mà bản nháp ghi lỗi, `isSubmitted(profileId, attemptId)` ở `enter()` coi bản nháp đó là đã nộp. Bản ghi là nguồn sự thật.

`saveAgain(record)` ghi lại bản ghi và, khi được, đánh dấu bản nháp. App giữ `unsaved` để hiện cảnh báo và nút "Save again". Trước khi tạo bản nháp mới (Start, Try again), App gọi `saveAgain` một lần nếu còn `unsaved`.

Nút "Finish" bị `disabled` bằng state ngay khi bấm. Khóa bản ghi là `attemptId` nên cùng một lượt không thể có hai bản ghi. Thay thế: ghi bản nháp trước để "giành" lượt. Không chọn vì khi ghi bản ghi lỗi, bản nháp đã bị đánh dấu nộp mà không có kết quả.

### D5. Lịch sử không cần chỉ mục

`store.keys(prefix)` trả về các khóa (bỏ `hk1:v1:`) bắt đầu bằng `prefix`, gộp khóa trên thiết bị (`backend.key(i)`, `backend.length`) và khóa trong bộ nhớ, bỏ trùng. Lỗi khi đọc thiết bị thì chỉ trả khóa trong bộ nhớ. `Backend` thêm `key` và `length`.

`listAttempts(store, profileId)` đọc `keys(`${profileId}:attempt:`)`, bỏ bản ghi rỗng hoặc bị cách ly, giữ bản ghi có `profileId` trùng, sắp xếp `submittedAt` tăng dần, gán `round = i + 1`, rồi đảo lại để hiển thị mới nhất trước.

Thay thế: khóa `…:progress` làm chỉ mục. Không chọn vì phải giữ khớp với bản ghi, phải dựng lại khi lệch, và không có lợi gì với vài chục lượt.

### D6. Màn và điều hướng

```
Garden --Review my answers--> [Dialog Check] --Finish--> Results
  |  \--My results--> History --row--> Results
  \<------------- Home --------------------/
Results --Try again--> Stage (bản nháp mới, parentAttemptId)
Results --Continue---> Stage (bản nháp dở)
[Dialog Check] --chạm chặng--> Stage tại firstOpenQuestion
```

- Check là `Dialog` (giống nguyên mẫu), nên mở Check sẽ dừng âm thanh nhờ `stopAudio` khi mount có sẵn. Dialog chỉ đọc bản nháp, không ghi.
- `Screen` thêm `'results' | 'history'`. App giữ `viewing: { record, round }`.
- Nút chính ở Garden: `Start` / `Continue` / `Review my answers` theo D2; nút "Review my answers" phụ khi `0 < progress < 15`; nút "My results" ở cạnh lời chào.
- Ngày giờ: `toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'}) + ', ' + toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})` → "19 Dec 2026, 14:05". Ghép hai phần để không phụ thuộc cách mỗi trình duyệt nối ngày với giờ.
- Trạng thái từng dòng: biểu tượng `check` + "Well done!" hoặc biểu tượng khác + "Answer · …", để không chỉ dựa vào màu.

### D7. Kiểm thử

- Vitest `scoring.test.ts`: P07, P08 (ba trường hợp), P10 (sai thứ tự, xếp dở), P11, P13 (15/15, 0/15, 7/15), Dan và `in-tree` không đổi điểm, thứ tự hành động khác cho cùng kết quả.
- Vitest `attempts.test.ts` với backend giả: nộp hai lần → một bản ghi; ghi lỗi → bản nháp trên thiết bị vẫn đang làm và `saveAgain` sửa được; bản ghi đã có → `stale`, bản ghi không đổi; bản ghi có `profileId` khác bị bỏ qua; bản nháp đang làm có bản ghi → coi là đã nộp.
- Playwright `e2e/results.spec.ts`: kịch bản §1 qua giao diện (7/15, 8 skipped, Try again, My results 2 dòng), 15/15, P11, P12, P14 (bấm đúp, tải lại), P16 (hai trang cùng context), P17 (sửa chữ trong bản ghi đã lưu rồi mở lại), P15 (chặn `setItem` rồi nộp), bốn khung hình cho màn Check, kết quả, My results.

## Risks / Trade-offs

- [Quota cho phép ghi bản nháp nhỏ nhưng không đủ cho bản ghi khoảng 2 KB] → bé bấm Start khi còn `unsaved` có thể ghi đè bản nháp cũ trên thiết bị và mất lượt chưa lưu sau khi tải lại. Giảm: thử `saveAgain` trước khi tạo bản nháp mới; cảnh báo "not saved" và thông báo chế độ tạm luôn hiện.
- [Hai tab nộp trong cùng một khoảnh khắc] → localStorage đồng bộ trong một tab nhưng không khóa giữa các tab. Bước 2 của D4 bắt gần hết. Khe hở còn lại là hai tab ghi cùng một khóa với cùng `attemptId` và cùng câu trả lời, nên kết quả vẫn như nhau. Chấp nhận.
- [Đổi quy tắc tiến độ] → các test e2e/Vitest cũ dựa vào Dan hoặc `in-tree` để tăng tiến độ phải sửa. Các bản nháp đã lưu không cần chuyển đổi vì hình dạng câu trả lời giữ nguyên.
- [Bản chụp chữ dùng `Spot.label`] → nếu sau này nhãn mô tả lộ đáp án trên màn chơi thì không sao, vì nhãn chỉ hiện sau khi nộp. Vùng chạm vẫn dùng "Person A–F".
- [Số "Round N" tính theo thứ tự `submittedAt`] → đồng hồ máy bị chỉnh lùi có thể đảo thứ tự. Chấp nhận cho dùng trong gia đình.

## Migration Plan

Không cần chuyển dữ liệu: bản nháp cũ không có `parentAttemptId` (tùy chọn) và vẫn đọc được. Chưa có bản ghi kết quả nào trên thiết bị. Không đổi `contentVersion`. Muốn quay lại thì chỉ cần revert commit: các khóa `…:attempt:*` đã tạo sẽ bị bỏ qua, không gây lỗi.
