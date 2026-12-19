# Design

## Context

Sau `p2-test-play`: App giữ `drafts` theo `testId`, `openTest(id)` tạo bản nháp ngay khi chưa có; Stage là khung chung; `submit(store, d, content, now)` khóa theo `attemptId` và luôn ghi bản ghi trước bản nháp; `finishing` ref chặn bấm đúp. `audio.ts` là một phần tử `Audio` toàn app chỉ phát đoạn `{start, end}` (bắt đầu muted trong cử chỉ rồi tua khi có metadata — cách đã chạy trên iPhone), trạng thái `idle | loading | playing | error`, tự dừng khi `visibilitychange` ẩn. `Dialog` mở thì gọi `stopAudio`. Stage gọi `stopAudio` khi đổi `[g.id, q]`. Nội dung đề có `timeLimitMin`, `soundCheck`, nhóm nghe có `audio.src`, không `clip`.

## Goals / Non-Goals

**Goals:**
- Giờ đúng tuyệt đối, tự nộp đúng một lần trong mọi đường (đang mở, hộp thoại, ẩn tab, đóng app, đổi hồ sơ).
- Một phần tử Audio cho cả đoạn theo câu (Discovery Garden) và phát trọn (đề thi thử).

**Non-Goals:**
- Không cho phụ huynh chủ động kết thúc lượt "Audio issue" hay chuyển lượt có giờ sang không giờ (PHASE-2 §5.3.5). Lượt có lỗi được đánh dấu tự động, bé/phụ huynh vẫn nộp bình thường; thêm khi thực tế cần.
- Không thanh tua, không tốc độ phát.
- Không đổi màn kết quả ngoài việc đi tới nó sau khi hết giờ (`p2-results-history` hiện "Time’s up!", chế độ, cờ âm thanh).

## Decisions

### D1. Bản nháp và hàm thuần

```ts
interface Draft { …; mode?: 'timed' | 'untimed'; deadlineAt?: number
  audio?: Record<string, { at: number; done?: boolean; errors?: number }> }   // theo groupId
```

- `createDraft(profileId, content, now, parentAttemptId, mode)`: `deadlineAt = now + timeLimitMin * 60_000` khi `mode === 'timed'`. Không có `mode` = không giờ (bản nháp cũ, Discovery Garden).
- `expired(d, now) = d.deadlineAt !== undefined && now >= d.deadlineAt`; `applyAction` trả nguyên bản nháp khi `expired` (thuần, `now` truyền vào).
- Hành động mới `{ type: 'audio'; groupId; at; done?; error? }`: ghi `at`, `done ||= done`, `errors += error ? 1 : 0`. Không làm đổi tiến độ.
- `submit(store, d, content, now, reason = 'finished')`: `reason === 'time-up'` → `submittedAt = d.deadlineAt`. Bản ghi thêm `mode`, `deadlineAt?`, `reason`, `audioIssue?: true` (khi có `errors > 0` ở bất kỳ nhóm nào). Không thêm đường nộp thứ hai.

### D2. Nhịp đồng hồ và tự nộp trong App

Một hàm `expireDue(now = Date.now())`: với mỗi bản nháp có giờ của hồ sơ đang chọn mà `expired`, đóng Dialog, `stopAudio()`, gọi `submit(…, 'time-up')`, bỏ khỏi `drafts`; nếu là bài đang mở thì mở màn kết quả của lượt đó. Gọi `expireDue` ở:

- `setInterval(expireDue, 1000)` khi hồ sơ có ít nhất một bản nháp có giờ (cũng là nhịp vẽ lại đồng hồ);
- `visibilitychange` khi trang hiện lại;
- cuối `enter(p)` (trước khi Garden hiện) và trong `openTest`;
- trong `act`: khi `applyAction` từ chối vì `expired`.

Đồng hồ trên Stage: `remaining = deadlineAt - Date.now()`, hiển thị `mm:ss`; `≤ 300 000` ms → lớp `.clock-low` và một vùng `aria-live="polite"` chỉ đổi nội dung một lần thành "5 minutes left". Thẻ đề ở Garden: "x/N answered · n min left".

Thay thế: Web Worker hoặc `setTimeout` tới đúng hạn. Không chọn vì trình duyệt vẫn hoãn bộ đếm khi trang ẩn; kiểm tra lúc hiện lại và lúc mở hồ sơ mới là điều bảo đảm, nhịp 1 giây chỉ để hiển thị.

### D3. Get ready

`Dialog` mới (trong `src/screens/Ready.tsx`): tên đề, dòng từng phần với số ý (`section` + đếm), rồi:

- Có `timeLimitMin`: hai nút `aria-pressed` "No timer" / "40 min", câu mô tả theo chế độ.
- Có `soundCheck`: nút "Test my sound" → `playClip(soundCheck, {start: 0, end: Infinity})` trong cử chỉ; song song với mỗi `audio.src` của đề tạo `new Audio()` `preload='metadata'`, đợi `loadedmetadata` (OK) hoặc `error` / 15 giây (lỗi). Thành công khi mẫu phát hết (trạng thái về `idle` sau `playing`, không `error`) và mọi track OK. "Start test" `disabled` tới khi thành công.
- Không có `soundCheck`: "Take your time. You can come back later." và "Start test" bật ngay.

"Start test" → `createDraft(…, mode)` rồi mở nhóm 1 câu 1. `openTest` mở Get ready khi chưa có bản nháp; "Try again" của đề cũng mở Get ready với `parentAttemptId`. Discovery Garden không đi qua Get ready.

### D4. Phát trọn bài trên cùng phần tử Audio

`audio.ts` thêm:
- `playTrack(src, from)` = `playClip(src, { start: from, end: Infinity })` (dùng lại cách bắt đầu muted rồi tua trên iOS);
- sự kiện `ended` → về `idle` và đặt cờ `endedSrc = src` (`audioEnded(src)`);
- `audioTime()` trả `currentTime`, `audioDuration()` trả `duration` khi đã có metadata.

`TrackPlayer` (trong `games.tsx`) hiện cho nhóm có `audio` mà các ý không có `clip`:
- "Play" / "Pause" (`Pause` = `stopAudio()`), "m:ss / m:ss" vẽ lại mỗi `timeupdate` qua `subscribeAudio`.
- Lưu vị trí: khi trạng thái rời `playing` mà track là của nhóm này (Pause, Dialog, ẩn tab, đổi hồ sơ, đổi nhóm) và mỗi 5 giây khi đang phát → `act({type:'audio', groupId, at: audioTime(), done: audioEnded(src)})`.
- Không giờ: thêm "Start again" (`playTrack(src, 0)`). Có giờ: không "Start again"; `done && !errors` → nút "Played" `disabled`.
- Lỗi (`error`): `act({…, error: true})`, chữ "The recording didn’t play. Tap Try again.", nút "Try again" = `playTrack(src, at)` (cả khi có giờ).

Stage: `useEffect(() => stopAudio, [g.id, hasClips(g) ? q : 0])` để chỉ đoạn theo câu dừng khi đổi câu.

Thay thế: `<audio controls>` như nguyên mẫu. Không chọn vì có thanh tua (phá chính sách nghe một lượt), thêm phần tử Audio thứ hai và giao diện khác nhau giữa trình duyệt.

### D5. Kiểm thử

- Vitest: `createDraft` timed/untimed (`deadlineAt = now + 2 400 000`); `applyAction` sau hạn trả nguyên bản nháp; hành động `audio` cộng `errors`, giữ `done`; `submit(…, 'time-up')` ghi `submittedAt = deadlineAt`, `mode`, `reason`, `audioIssue`; gọi `submit` lần hai cho cùng lượt → `stale`.
- Playwright `e2e/exam.spec.ts` dùng `page.clock` (cài đặt đồng hồ giả của Playwright) để tua giờ: T04 (chưa kiểm tra, chặn MP3 → lỗi, thành công → Start test), §2 bước 2 (tranh đường phố, ví dụ Nick, tổng 4:31), bước 8 và T16 (tua 15 s, tải lại, đồng hồ giảm, `deadlineAt` giữ nguyên), T17 (tua qua hạn khi hộp xác nhận mở; khi ở hồ sơ Nắng; khi trang đóng — mở trang mới cùng context sau hạn), T18 (bấm Finish khi tua đến hạn → một khóa `attempt:*`), năm phút cuối, T05 (đổi câu không dừng `window.__audio`, đổi task dừng và lưu vị trí), T20 vị trí phát hai hồ sơ, nghe một lượt (tua `currentTime` tới cuối → "Played") và No timer "Start again", lỗi giữa bài (chặn MP3 sau khi phát → thông báo, `errors` trong bản nháp, Try again phát tiếp).

### D6. Quyết định khi làm (apply)

- Hộp thoại dùng chung vẫn gọi `stopAudio()` khi mở, cả khi đang thi: mở "Check your work" hay menu hồ sơ thì bài nghe trọn dừng và lưu vị trí, đồng hồ vẫn chạy (đúng mục "mở hộp thoại thì dừng" của proposal).
- Bấm Finish khi đã qua hạn đi qua `expireDue` (lý do "time-up", `submittedAt = deadlineAt`), không phải "finished".
- Chạm thẻ đề có lượt vừa hết hạn mở màn kết quả của lượt đó, không mở Get ready.
- Mọi bản ghi mới đều có `mode` (Discovery Garden và Science là "untimed") và `reason`.
- `trackLength(src)` (đọc metadata, có cache, lỗi thì thử lại lần sau) dùng chung cho Test my sound và tổng thời lượng trên `TrackPlayer`; tổng làm tròn giây (Task 2 = 23,95 s → 0:24), vị trí làm tròn xuống.
- "Start again" chỉ hiện khi vị trí đã > 0; đồng hồ không hiện ở Discovery Garden.
- Ca e2e "lỗi giữa bài" phát sự kiện `error` giả lên `__audio` sau khi chặn MP3, vì Chromium đã đệm cả tệp nên chặn mạng không tự sinh lỗi; đường lỗi thật đã có ở T04 và P06.

## Risks / Trade-offs

- [iOS Safari chặn phát khi không trong cử chỉ] → mọi `playTrack` đều từ nút bấm; mẫu loa dùng chính cơ chế phát của bài thi nên kiểm tra loa thật sự kiểm tra đường phát.
- [Lưu vị trí khi đổi hồ sơ] → `leavePlayer` gọi `stopAudio()` trước khi xóa trạng thái hồ sơ; người nghe của `TrackPlayer` ghi vị trí đồng bộ trong lúc đó. Có e2e T20.
- [Đồng hồ máy bị chỉnh] → hạn nộp theo giờ máy; chấp nhận cho dùng trong gia đình.
- [Track 10 dài 6:36, tệp 6 MB] → `preload='metadata'` khi kiểm tra; range request đã có ở nginx.
- [Pause trong lượt có giờ] → cho tạm dừng/phát tiếp vì không tạo thêm lần nghe; đồng hồ vẫn chạy.

## Migration Plan

Bản nháp cũ không có `mode`/`deadlineAt`/`audio` → không giờ, vị trí 0. Bản ghi cũ không có `mode`/`reason` → hiển thị như không giờ. Rollback: revert commit; bản nháp có giờ còn dở sẽ thành không giờ ở bản cũ (không mất câu trả lời).
