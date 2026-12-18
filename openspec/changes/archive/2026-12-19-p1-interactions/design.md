# Design

## Context

`p1-foundation` đã có: nội dung `discovery-garden.json` (vùng chạm theo tỉ lệ, clip `{start,end}`, đáp án theo cặp), reducer `session.ts` với action `set` / `clear` / `place-tile` / `remove-tile` / `reset-tiles` / `go`, khung màn chặng `Stage.tsx` có ô trống "The game goes here." và công cụ dev `?dev`. Động cơ và phạm vi: `proposal.md`. Yêu cầu: `specs/`.

Đo trên tranh thật: ở khung 360 px, tranh rộng khoảng 283 px. Hai xe "in the bag" và "on the wall" cách nhau 0,138 chiều rộng tranh (khoảng 39 px), cô giáo và bạn nhìn vào cặp cách nhau 0,159 (khoảng 45 px), nên nút 48 px sẽ chồng nhau. Với khoảng hở 8 px, tranh lớp học cần khoảng 352 px và tranh xe khoảng 406 px: cả hai cuộn ngang nhẹ trên điện thoại dọc, vừa khung trên máy tính bảng (tranh rộng khoảng 660 px).

## Goals / Non-Goals

**Goals:**
- Bốn trò dùng chung một PictureBoard, một cách "cầm rồi chạm", một trình phát audio.
- Không sửa hợp đồng `attempt-session` hay `content-catalog`: mọi câu trả lời vẫn đi qua action có sẵn.

**Non-Goals:**
- Không kéo thả, không vẽ tự do, không hiệu ứng âm thanh khi chạm (nút bật/tắt hiệu ứng vẫn chưa có tác dụng).
- Không phản hồi đúng/sai, không chấm điểm (thuộc `p1-scoring-history`).
- Không cắt MP3, không service worker.

## Decisions

### D1. Tệp

```
src/audio.ts                 trình phát dùng chung (singleton) + subscribe trạng thái
src/board.ts (+ .test.ts)    hàm thuần: chiều rộng tối thiểu của tranh, chữ cái A–F
src/ui/PictureBoard.tsx      tranh + nút vùng chạm + lớp SVG + Zoom
src/screens/games.tsx        Match, Colour, Spell, Label, Options (thẻ + Rubber + dòng trạng thái), ListenButton
```

`Stage.tsx` thay ô trống bằng trò tương ứng theo `group.type`. Thay thế: mỗi trò một tệp. Bốn trò dùng chung Options và PictureBoard, gộp một tệp dễ đọc hơn khi mỗi trò chỉ vài chục dòng.

### D2. Audio: một phần tử, tua trong MP3 gốc

Một `HTMLAudioElement` duy nhất cho cả ứng dụng. `play(src, clip)`:

1. Dừng đoạn đang phát (nếu có).
2. Nếu `src` khác hoặc chưa có metadata: gán `src`, `muted = true`, gọi `play()` ngay trong sự kiện bấm (giữ quyền phát của iOS), khi `loadedmetadata` thì đặt `currentTime = start`, khi `seeked` thì `muted = false`.
3. Nếu đã có metadata: đặt `currentTime = start` rồi `play()`.
4. `timeupdate`: khi `currentTime ≥ end` thì `pause()`.
5. `error` hoặc `play()` bị từ chối → trạng thái `error`.

Trạng thái `idle | loading | playing | error` được phát qua `subscribe` cho nút Listen. `stopAudio()` được gọi ở: cleanup effect của Stage khi đổi `stageId`/`question` hoặc rời màn, `leavePlayer` trong App, mount của `Dialog`, và `visibilitychange` khi `document.hidden`.

Thay thế: 10 tệp MP3 đã cắt sẵn. Chính xác hơn nhưng Phase 2 phải phát nguyên track và quy tắc "gói nghe nguyên vẹn" đã chốt dùng MP3 gốc. Thay thế: Web Audio `AudioBuffer`. Phải tải và giải mã cả 4–6 MB trước khi phát, tốn bộ nhớ trên điện thoại.

### D3. PictureBoard: phần trăm cho nút, SVG cho đường và màu

```
.frame  (overflow: auto)                       <- cuộn ngang chỉ ở đây
  .board (position: relative;
          width: calc(max(100%, var(--min)) * var(--zoom)))
    <img width=100%>
    <svg viewBox="0 0 1000 H" pointer-events:none>   đường nối, nhãn tên, nhãn Example
    <button style="left: x%; top: y%">          mỗi vùng chạm, 48x48, căn giữa bằng translate
```

- Nút đặt bằng `left/top` phần trăm nên bám tranh khi đổi kích thước, xoay máy và phóng to mà không cần đo lại. Không dùng ResizeObserver.
- `H = 1000 × naturalHeight / naturalWidth`, đọc lúc ảnh `load`; SVG chỉ vẽ sau khi biết tỉ lệ.
- `--min = minBoardWidth(spots, aspect)` px: với mọi cặp vùng chạm bấm được, khoảng cách tâm theo đơn vị chiều rộng `d = √(dx² + (dy/aspect)²)`, lấy `56 / min(d)` (48 px + 8 px khoảng hở). Hàm thuần trong `board.ts`.
- `--zoom` là 1 hoặc 2 theo nút "Zoom in" / "Zoom out".

Thay thế: chỉ có nút Zoom như nguyên mẫu. Ở 360 px bé vẫn có thể chạm nhầm khi chưa phóng to; tự tính chiều rộng tối thiểu loại bỏ trường hợp đó.

### D4. Nhãn tên và đường nối

Thêm trường tùy chọn `tag: Point` cho mỗi người trong nhóm match, lấy từ nguyên mẫu (`ox/800`, `oy/500`): hai người gần trên cùng ở mép trên, bốn người còn lại ở mép dưới, cách nhau đủ để nhãn không chồng. Đường nối đi từ `tag` tới `at`. `checkContent` kiểm tra `tag` trong 0..1. Đây là dữ liệu hiển thị, không đổi yêu cầu của `content-catalog`. Ví dụ Kim vẽ nhãn "Kim · Example" ngay tại người ví dụ, không có đường nối.

### D5. "Cầm rồi chạm" dùng chung

Mỗi trò giữ `picked: string | 'rubber' | null` trong state cục bộ (không vào reducer nên không bao giờ được lưu). Chạm vùng:

| picked | Vùng trống | Vùng đã có |
|---|---|---|
| null | "Pick a … first." | "Pick a … first." |
| giá trị | `set` | `set` (thay), trừ match khi người đã thuộc tên khác → hướng dẫn |
| rubber | không làm gì | `clear` |

`picked` giữ nguyên sau khi đặt (chạm đúp không đổi gì). Dòng trạng thái `aria-live="polite"` nêu "You picked Anna." hoặc hướng dẫn. Với match, `clear` theo người: tìm tên đang nối tới người đó rồi `clear` tên đó.

### D6. Nhãn hỗ trợ đọc màn hình không lộ đáp án

Nhãn trong nội dung (ví dụ "Lorry in the bag") mô tả đúng điều bài nghe hỏi nên không dùng trên vùng chạm khi đang làm. Vùng chạm dùng "Person A"… "Person F", "Lorry 1"… "Lorry 6", "Box 1"… "Box 4", kèm phần đã đặt ("Person F, Anna", "Lorry 4, Blue"). Nhãn mô tả để dành cho màn kết quả ở `p1-scoring-history`.

### D7. Hiển thị màu

Nút xe đã tô có nền là màu đó và nhãn tên màu ngay dưới nút. Xe ví dụ là chấm red tĩnh, nhãn "Example", không phải nút. Ô màu trong bảng có cả chấm màu và chữ.

### D8. Spell

Hàng ô là nút: ô có chữ → `remove-tile` (reducer đã dồn chữ sau lên, đúng nguyên mẫu), ô trống bị vô hiệu. Hàng thẻ: thẻ đã dùng bị vô hiệu. "Start over" → `reset-tiles`.

### D9. Kiểm thử

- Vitest: `board.ts` (chiều rộng tối thiểu cho hai tranh thật, chữ cái A–F), `checkContent` với `tag`.
- Playwright Chromium thêm `--autoplay-policy=no-user-gesture-required`. Ở chế độ dev, `audio.ts` gắn phần tử vào `window.__audio` để test đọc `paused` và `currentTime`. Kiểm tra audio chỉ chạy trên Chromium; WebKit kiểm tra thao tác.
- Lỗi tải: `page.route('**/*.mp3', r => r.abort())`.

## Risks / Trade-offs

- [Safari iOS tua MP3 lệch vài trăm ms] → Khoảng nghỉ giữa các đoạn khoảng 3 giây nên lệch nhỏ không phát lẫn câu khác. Kiểm tra trên iPhone thật ở task cuối.
- [`timeupdate` chỉ bắn khoảng 4 lần mỗi giây nên có thể phát quá `end` tới ~0,25 s] → Chấp nhận; nằm trong khoảng nghỉ.
- [iOS có thể không tải metadata trước lần bấm đầu] → Cách phát `muted` rồi tua ở D2. Lần đầu bé có thể nghe chậm khoảng 1 giây.
- [MP3 4–6 MB trên mạng di động] → Trình duyệt tải theo Range khi tua; host tĩnh phổ biến đều hỗ trợ. Xem lại ở Phase 5 khi làm offline.
- [Tranh rộng hơn khung trên điện thoại buộc bé cuộn ngang] → Chỉ xảy ra với tranh xe ở khung hẹp; khung tranh có viền và bóng cuộn để thấy còn phần bên phải.

## Migration Plan

Không đổi khóa lưu trữ hay hình dạng câu trả lời. Bản nháp của `p1-foundation` mở tiếp được. Trường `tag` là tùy chọn, `contentVersion` tăng lên `2026-12-19.2` vì nội dung hiển thị đổi.
