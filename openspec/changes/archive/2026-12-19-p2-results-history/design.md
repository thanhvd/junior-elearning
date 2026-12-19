# Design

## Context

Sau ba change trước: bản ghi (`AttemptRecord`) có `score.sections` (bản ghi Phase 1 cũ có `score.subjects`), `groups[].rows` (chữ lúc nộp, gồm `"{n}. {prompt}"` cho dạng mới), `mode`, `deadlineAt`, `reason`, `audioIssue`. `Results` hiển thị tổng, các phần (fallback `subjects`), từng chặng; `History` hiện "Round N" theo thứ tự `submittedAt` của mọi bản ghi; `listAttempts` không phân biệt bài. Nội dung có `title`, `notAssessed`, `section` từng nhóm, `image` từng ý.

## Goals / Non-Goals

**Goals:**
- Màn kết quả chỉ đọc bản ghi (P17 vẫn đúng), đủ thông tin cho phụ huynh mà không cần nội dung hiện tại.
- Một màn kết quả và một màn My results cho cả bốn bài.

**Non-Goals:**
- Không vẽ lại tranh lớn có đường nối/màu ở kết quả; chỉ tranh nhỏ của câu khi câu có tranh riêng.
- Không lọc lịch sử, không biểu đồ, không xuất dữ liệu (Phase 5).
- Không khóa `…:history` riêng: lịch sử vẫn dựng từ các bản ghi (D5 của Phase 1).

## Decisions

### D1. Bản chụp thêm vài trường chữ

```ts
interface AttemptRecord { …; title?: string; notAssessed?: string[]
  groups: { id; title; subject; section?: string; rows: (ReviewRow & { image?: string })[] }[] }
```

`buildRecord` chép `content.title`, `content.notAssessed`, `g.section`, và `item.image` (đường dẫn, không phải dữ liệu ảnh) cho dòng của ý có tranh riêng. Bản ghi cũ thiếu các trường này: tên bài = `'Discovery Garden'`, không có phần không chấm, không tranh. Thay thế: đọc tên bài và tranh từ nội dung hiện tại theo `testId`. Không chọn vì vi phạm "xem lại theo bản chụp" khi nội dung đổi phiên bản. Đường dẫn tranh có thể mất nếu một phiên bản sau xóa tệp: ảnh lỗi thì ẩn (`onError`), chữ vẫn đủ.

### D2. Màn kết quả

- Dòng đầu: đề thi thử `"{title} · Round N · {when}"`; Discovery Garden giữ `"Round N · {when}"` (phân biệt bằng `record.testId === 'discovery-garden'`, cùng nhánh với Stage).
- Tiêu đề: `reason === 'time-up'` → "Time’s up!"; đúng hết → "Great job! You got them all right!"; còn lại "Let’s check your answers!".
- Phần: Discovery Garden giữ một dòng "English 3/11 · Science 4/4". Đề thi thử: một dòng mỗi phần; đề English (mọi nhóm `subject === 'english'`) thêm `" · " + (10 * c / t).toFixed(1) + "/10"` và câu "Practice scores only."; rồi mỗi phần trong `notAssessed` một dòng "Speaking · Not assessed".
- Dòng phụ: `"{40 min | No timer} · Took {n} min"` với `n = ceil((submittedAt - startedAt) / 60000)` (chữ "Took" thêm khi làm: "40 min · 40 min" khó đọc với phụ huynh; "40 min" lấy từ `deadlineAt - startedAt` của bản ghi, không cứng); "Practice scores only." là một dòng riêng; `audioIssue` → "There was a sound problem. This is not a standard test result."
- Chi tiết: `<details>` cho mỗi chặng, `summary` = `"{i+1}. {title}"` + điểm chặng; mỗi dòng có tranh nhỏ (`<img alt="Picture for question n">`, 64 px), nhãn, câu trả lời, "Well done!" / "Answer · …" như Phase 1.
- Một hàm thuần `practiceScore(c, t)` để test làm tròn (31/38 → "8.2", 32/33 → "9.7", 8/10 → "8.0").

### D3. My results theo bài

`listAttempts(store, profileId)` giữ thứ tự mới nhất trước nhưng `round` đếm riêng theo `testId` (sắp tăng theo `submittedAt` trong từng `testId`). Dòng: tên bài + "Round N" ở dòng trên; ngày giờ, chế độ (chỉ đề thi thử), "Time’s up" khi hết giờ ở dòng dưới; điểm `"x/total"` bên phải. Thay thế: tab theo bài. Không chọn: vài chục lượt, một danh sách đọc đủ.

### D4. Nghiệm thu và phát hành

- `acceptance.md` trong change này: bảng T01–T24 của PHASE-2 §8, mỗi dòng ghi cách kiểm (tên test Vitest/Playwright hoặc "thủ công") và kết quả; các ca chưa chạy được bằng máy (iPhone, loa thật, thử với bé) ghi "chờ thủ công", không chặn archive.
- Rà lại quyết định công bố (design D9 của `p2-test-content`) trước khi deploy: `dist/content/` chỉ gồm thư mục của bốn bài và `sound-check.mp3`; không có `docs/`, PDF, DOCX hay MP3 không dùng; `robots.txt` và `X-Robots-Tag` vẫn có (`scripts/deploy.sh --check`).
- `CLAUDE.md`: dòng Status ghi Phase 2 đã có trong `src/` và dòng Privacy ghi đã rà lại với bốn track ở Phase 2.

### D5. "Test my sound" không chặn bé trên iOS

Rủi ro: Get ready đọc metadata từng track bằng `Audio` riêng `preload='metadata'`; iOS Safari có thể không bao giờ tải metadata cho phần tử không phát, kiểm tra thất bại sau 15 giây và đề English không bắt đầu được.

Chọn (thay đổi nhỏ nhất, giữ T04):
- `trackLength` gọi `probe.load()` ngay sau khi đặt `src`; Ready gọi trong cử chỉ chạm nên iOS được yêu cầu tải ngay.
- `trackLength` từ chối với `'error'` (tệp lỗi thật: sự kiện `error`) hoặc `'timeout'` (15 giây không trả lời). Get ready: mẫu loa phải phát hết như cũ; track `error` vẫn khóa "Start test" (T04 "tệp lỗi"); track `timeout` không khóa — bộ phát cả track đã có đường lỗi/"Try again" riêng và ghi `audioIssue`.

Thay thế: bỏ hẳn kiểm tra track (mất T04 "tệp lỗi"), hoặc chỉ dựa vào mẫu loa và kiểm track nền (phức tạp hơn). Chờ tối đa 15 giây vẫn còn khi iOS im lặng; chấp nhận vì sau `load()` trong cử chỉ ca này hiếm. Spec delta: `specs/test-start/spec.md`.

## Risks / Trade-offs

- [Nhánh `testId === 'discovery-garden'` thứ hai] → cùng điều kiện với Stage, xóa cùng lúc khi Phase 3 thay Discovery Garden.
- [`toFixed` làm tròn nhị phân] → các mẫu số 10, 33, 38 không gặp ca .x5 sai lệch với các tử số có thể có; có test cho cả ba mẫu số với mọi tử số.
- [Deploy công khai thêm khóa và MP3 Mock 1] → theo khuyến nghị đã ghi; nếu phụ huynh đổi ý, bật basic auth ở proxy không cần sửa mã.

## Migration Plan

Không đổi dữ liệu. Bản ghi cũ hiển thị bằng fallback (D1). Rollback: revert commit và chạy lại `scripts/deploy.sh` (dữ liệu trên thiết bị giữ nguyên vì cùng origin).
