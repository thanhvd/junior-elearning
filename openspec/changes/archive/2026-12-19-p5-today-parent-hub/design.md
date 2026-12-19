# Design

## Context

- `App.tsx` giữ toàn bộ điều hướng bằng `screen` (chuỗi) và `menu` (hộp thoại); vào hồ sơ là `enter(p)` → `screen = 'garden'`, nạp mọi bản nháp vào `drafts` (đề, lượt luyện, chặng quest) và gọi `expireDue()`.
- Hàm thuần có sẵn: `reviewQueue`/`questItems` (`src/review.ts`), `schedule`/`itemEvents` (`src/evidence.ts`), `progressOf` (`src/progress.ts`, có `toPractise`, `notChecked`), `gardenOf` (`src/rewards.ts`), `questReport` (`src/report.ts`), `questStatus` (`src/quest.ts`), `lessonRounds`/`allRounds` (`src/content/practice.ts`), `totalProgress`/`totalItems` (`src/session.ts`).
- Màn sẵn có dùng lại: `History` (`Results.tsx`, bộ lọc loại bài), `ProgressScreen` (`Practice.tsx`), `Report`, `ReviewList` (trạng thái `open` nội bộ).
- `reviewQueue['try-again']` sắp mới nhất trước; Today cần cũ nhất trước nên tự sắp lại.
- CSS dùng px khắp nơi (`styles.css`), nên đổi `font-size` gốc không phóng to được giao diện. `prefers-reduced-motion` đã tắt mọi `animation`/`transition`.
- Nút loa (`effects`) là state của trang, mất khi tải lại.

## Goals / Non-Goals

**Goals:**
- Một hàm thuần `todayOf` quyết định nút chính và kế hoạch; màn chỉ hiển thị. Kiểm bằng Vitest với dữ liệu giả (không DOM).
- Hub dùng lại màn sẵn có; chỉ hai màn mới (Overview, Review plan) và hai màn khung (Today block, Hub).
- Không đổi khóa dữ liệu học, không đổi bản ghi.

**Non-Goals:**
- Lượt "kế hoạch" gộp thẻ từ nhiều bài thành một bản ghi mới (cần kiểu bản nháp/bản ghi mới, chấm mới). Kế hoạch là danh sách lối vào hoạt động sẵn có.
- Lưu kế hoạch theo ngày (tick từng bước). Bước tự biến mất khi bằng chứng mới làm nó hết điều kiện.
- Skills theo nhóm Listening/Vocabulary/Grammar… của PHASE-5 §5.3 và Coverage theo E/P/S/M1/M2: Practice progress (ba khu vực) và Quest report đã trả lời phần lớn; thêm khi gia đình thấy thiếu trong tuần thử.
- Family trial trong app, bản in, dữ liệu mẫu.

## Decisions

### D1. Today là khối đầu của màn Garden, không phải màn mới

Màn chính vẫn là `screen = 'garden'`; `Garden.tsx` thêm `<Today/>` (vùng `role="region"` tên "Today") phía trên các khối cũ. Lý do: mọi e2e và spec Phase 1–4 vào "Garden" sau "Let’s go!"; giữ màn giúp không phải viết lại 10 helper e2e và hàng chục kịch bản. Thay thế: màn Today riêng với các ô Learn/Quest/Tests — đúng prototype hơn nhưng đổi điều hướng của mọi phase; không chọn.

### D2. `todayOf(input) → Today` trong `src/today.ts`

```ts
input: { drafts: Draft[]; records: AttemptRecord[]; reviews: ReviewRecord[]; lessons: Lesson[]; titleOf(testId): string; now: number; together: boolean }
→ { primary: Step | null; open: Step[] /* mọi bài dở, mới nhất trước */; plan: Step[]; doneToday: boolean }
Step = { kind: 'test' | 'continue' | 'review' | 'round'; testId?: string; review?: { group; itemId }; label: string; reason: string; minutesLeft?: number }
```

- Nút chính theo spec `today-plan`. "Đề tính giờ đang chạy" = draft có `deadlineAt > now`; draft quá hạn đã được `expireDue()` chốt trước khi render (gọi sẵn trong `enter`).
- Kế hoạch: Try again = `reviewQueue(...)['try-again']` sắp `latestAt` tăng dần, lấy 2; còn chỗ thì thêm lượt luyện chứa thẻ trong `progressOf(...).toPractise` (cũ nhất trước, ánh xạ thẻ → lượt qua `lessonRounds`). Lượt chưa gặp = lượt đầu tiên (thứ tự danh mục) chưa có bản ghi nộp, cùng khu vực với bước sửa đầu (mặc định English). Memory check = `['memory-check'][0]`. Bước nói (chỉ `together`) = thẻ oral đầu tiên của Finish later, nếu không có thì lượt Speaking chưa gặp đầu tiên. Bù: thêm lượt chưa gặp rồi Memory check kế tiếp. Khử trùng theo `itemId` và `testId` của lượt.
- "On my own" loại lượt có thẻ `kind === 'oral'` và thẻ ôn `kind === 'card'`. Lý do: thẻ nói và Try It Out cần người lớn nghe/đánh giá (PHASE-5 §4.2).
- `doneToday` = có bản ghi `submittedAt` hoặc lượt ôn `at` ≥ nửa đêm theo giờ máy, và không còn Try again/Memory check; khi đó `plan = []`.
- Chưa có dữ liệu: `E5` lượt 1 (một mình, 5 thẻ đóng) hoặc `P1` lượt 1 (cùng bố mẹ). Lý do: PHASE-5 §4.1 bước 5 ("Picture words" hoặc Speaking ngắn); E5 là "Find the picture" toàn thẻ đóng.
- `together` là state của trang (mặc định `false`), không lưu. Lý do: chế độ theo từng buổi; lưu thì bé có thể kẹt ở chế độ cần người lớn.

### D3. Mở bước kế hoạch bằng hàm sẵn có

`continue`/`test` → `openStage` hoặc `openRound` hoặc `openQuestStage` theo loại bản nháp; `round` → `openRound(testId)`; `review` → `screen = 'review'` với `ReviewList` nhận prop mới `initial?: { group, itemId }` để mở thẳng thẻ đó (nút về của thẻ đưa lại Garden khi mở từ Today). Không thêm luồng ghi mới.

### D4. Parent Hub là một `screen = 'hub'` có mục con

- State trang: `hubUnlocked: boolean` (đặt `false` khi `leavePlayer`, khi rời Hub về Garden/màn chào, và mặc định khi tải lại), `hubSection: null | 'overview' | 'results' | 'progress' | 'report' | 'plan' | 'settings' | 'about'`.
- Cổng: `Dialog` "A quick grown-up check", `a × b` với `a, b ∈ 3..9` (`crypto.getRandomValues`), ô `inputmode="numeric"`. Lý do chọn phép nhân thay cho "3 + 4" của prototype: bé lớp 1 cộng được trong phạm vi 20 nhưng chưa học nhân, nên cổng chặn bấm nhầm tốt hơn mà người lớn vẫn trả lời nhanh.
- Danh sách mục là các nút `.person` lớn (≥ 48 px), một mục một màn, nút "Parent Hub" để về — hợp màn hẹp hơn thanh tab 8 mục của prototype.
- "Results" → `History` (thêm prop `onHome` về Hub), "Practice progress" → `ProgressScreen`, "Quest report" → `Report`. Kết quả mở từ ba màn này về lại màn đó qua state `returnTo` (thay cho cờ `fromList` hiện có: `'map' | 'review' | 'report' | 'history'`).
- Overview: màn mới nhỏ, gọi `todayOf` (dòng "Next" + lý do), `open` (bài dở), `listAttempts(...).slice(0, 5)`, `gardenOf(...)` (hạt, hoa, sticker). Điểm đề hiện theo `score.sections` như màn kết quả (dùng lại hàm định dạng của `Results.tsx`).
- Review plan: màn mới chỉ đọc từ `reviewQueue` (Try again, Memory check đến hạn, Finish later) + "Coming up": mục của `questItems` có `schedule(...).due > now` (sắp tăng dần) + `progressOf(...).toPractise`/`notChecked`. Ngày dùng `Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })`.
- About: chuyển nguyên năm đoạn của hộp thoại "For parents" hiện tại.
- "For parents" khi đã chọn hồ sơ: nút ghost cuối khối Today và một dòng trong menu người chơi. Đầu trang giữ hai nút (loa, hồ sơ) để không chật ở 360 px.

### D5. Bộ lọc ngày của Results

`History` thêm nhóm chip thứ hai "All time / Last 7 days / Today" (state trang, mặc định "All time"); điều kiện `submittedAt ≥ startOfDay(now)` hoặc `≥ startOfDay(now) − 6 ngày`. Kết hợp AND với bộ lọc loại bài sẵn có. Lý do: PHASE-5 §5.2 lọc theo khoảng ngày; nguồn/kỹ năng đã có qua bộ lọc loại bài (Tests/Speaking/English/Science/Quest) nên không thêm trục thứ ba.

### D6. Cài đặt hiển thị: `src/settings.ts`, khóa `hk1:v1:settings`

```ts
interface Settings { text: 'normal' | 'large' | 'xlarge'; motion: 'device' | 'reduce'; effects: boolean }
```

- Đọc/ghi qua `store` sẵn có (revision, lỗi ghi → giữ trong phiên). Áp dụng: `document.documentElement.dataset.text`/`.motion`.
- Cỡ chữ bằng CSS `zoom` trên `body` (1 / 1.15 / 1.3). Lý do: CSS dùng px, `zoom` phóng đều chữ, nút và tranh mà không phải đổi hàng trăm giá trị sang rem; `zoom` đã chuẩn hoá và chạy trên Chrome, Safari, Firefox hiện hành. Thay thế: đổi sang rem — đúng hơn về lý thuyết nhưng đụng toàn bộ stylesheet.
- Giảm chuyển động: thêm selector `html[data-motion="reduce"] *` vào quy tắc `prefers-reduced-motion` sẵn có.
- `effects` thay cho state trang hiện tại; nút loa đọc/ghi cài đặt.

### D7. Bản đồ quest gọn lại

`QuestMap` bỏ `onHistory`, `onReport`; còn "My review list", "My garden", "Garden". Lý do: 5 nút xuống dòng trên điện thoại; Report là màn cho người lớn nên vào qua Hub, My results vẫn có ở Garden.

### Quyết định khi làm (apply)

- `todayOf` nhận `describe(d) → { title, progress }` thay cho `titleOf(testId)`: tiến độ cần nội dung của bản nháp, hàm vẫn thuần (test truyền hàm giả).
- Bù chỗ trống của kế hoạch tính trên 4 chỗ (2 sửa + 1 mới + 1 Memory check), thêm 1 chỗ nói khi "With a grown-up"; bước nói luôn cuối. "On my own" vì thế tối đa 4 bước.
- Lượt chưa gặp bỏ qua cả lượt đang có bản nháp (đã ở "See all"); khu vực của bước sửa đầu đứng trước, sau đó các khu vực khác.
- Không có state `hubUnlocked`: cổng chỉ mở được từ màn của bé (Garden, màn chào, chọn người chơi, menu người chơi), nên mỗi lần "For parents" đều hỏi; `inHub` chỉ quyết định nút về của My results / Progress / kết quả (về Hub hay về Garden) và tắt khi một màn của bé hiện ra.
- Kết quả mở từ Overview / Review plan cũng dùng `returnTo` ("Back to Overview", "Back to Review plan") cho chặng quest; nút "Home" của kết quả về Hub khi đang ở Hub.
- Report bỏ nút lớn "Open the map" khi trống; chỉ còn nút "Parent Hub" ở đầu (spec parent-report).
- `zoom` nhân cả đơn vị `vw`/`svh`: chiều rộng `dialog`, `.profile` và `min-height` của `body` chia lại cho `--z` để không tràn ngang ở Extra large.

### Quyết định khi verify

- **`hk1:v1:settings` không qua kiểm tra revision** (sửa lỗi tìm thấy khi verify). Trước đó cài đặt đi qua `store` như dữ liệu học: bố mẹ đổi cỡ chữ ở tab khác → sự kiện `storage` → tab của bé "This page is out of date" và mọi lần lưu câu trả lời bị chặn giữa bài thi. Cài đặt là sở thích của trình duyệt, không có gì để mất khi ghi đè, nên `storage.ts` giữ một tập khóa "last write wins" (`LOOSE`, hiện chỉ có `settings`; nhật ký lỗi của `p5-device-offline` nên vào đây): ghi không so revision và vẫn ghi được khi trang đã cũ; sự kiện `storage` của khóa này chỉ bỏ bản trong bộ nhớ, không đánh dấu cũ; `App` đọc lại và áp dụng ngay. Lỗi ghi vẫn giữ trong phiên + cảnh báo như cũ. Thay thế: ghi thẳng `localStorage` ngoài `store` — mất đường "giữ trong phiên khi không lưu được" sẵn có. E2e: hai tab, tab bố mẹ đổi "Large" và tắt âm, tab bé đổi ngay, không có thông báo cũ, câu trả lời vẫn lưu.
- Kết quả mở từ Overview / Review plan (mọi loại bản ghi, không chỉ chặng quest) có nút chính "Back to Overview" / "Back to Review plan", để từ Hub không bấm nhầm "Try again"/"Play again" mà bắt đầu một lượt mới cho bé.
- Ô trả lời của cổng được focus sau `showModal` (`data-autofocus` trong `Dialog`): gõ số rồi Enter là xong bằng bàn phím.
- `overflow-wrap: normal` chỉ cho `.action` (nút chính), không cho mọi `button`: ở Extra large 360 px, nút bài của Practice Garden và điểm của bản đồ quest có từ dài nên đẩy trang cuộn ngang. Nút danh sách giữ `anywhere` của `body`. E2e quét Practice Garden và bản đồ ở Extra large, và mọi vùng chạm của tranh Listen and Colour và Mock Test 1 task 1 (`elementFromPoint` giữa vùng = chính vùng đó).
- "Last 7 days" lùi 6 ngày theo lịch (`setDate`) rồi về nửa đêm giờ máy, không trừ 6 × 24 giờ, để không lệch khi đổi giờ mùa hè.

## Risks / Trade-offs

- [Locator e2e cũ trùng tên với nút mới ("Continue", "For parents")] → khối Today là `region` tên "Today"; e2e cũ dùng `getByRole('button', { name: 'Continue' })` có thể khớp hai nút: sửa các locator đó bằng `exact: true` hoặc phạm vi khối, ghi trong task.
- [`zoom` làm lệch toạ độ chạm trên tranh] → vùng chạm là nút DOM theo tỉ lệ, không tính toạ độ con trỏ; e2e chạm một vùng của chặng nghe ở "Extra large" trên Chromium và WebKit.
- [Kế hoạch thay đổi sau mỗi bước làm bé bối rối] → chỉ bước đã xong biến mất, thứ tự các bước còn lại giữ nguyên quy tắc; nút chính luôn là bước đầu.
- [`todayOf` gọi `progressOf` + `reviewQueue` mỗi lần render] → vài trăm bản ghi, vài ms (cùng ghi chú `ponytail:` như `progressOf`); tính một lần mỗi render của Garden.
- [Cổng không bảo vệ dữ liệu] → About ghi rõ "Choosing a player is not a password." và hộp thoại cổng ghi "This is not a password."

## Migration Plan

Không có dữ liệu cần chuyển. Khóa `hk1:v1:settings` vắng → giá trị mặc định. Rollback: deploy commit trước; khóa settings bị bỏ qua.
