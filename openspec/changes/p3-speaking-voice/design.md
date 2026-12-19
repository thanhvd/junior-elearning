# Design

## Context

- `src/audio.ts` giữ một phần tử `Audio` cho cả app, trạng thái `idle | loading | playing | error`, `stopAudio()` được gọi ở mọi chỗ cần dừng (đổi chặng, `leavePlayer()`, trang ẩn, hộp thoại), `subscribeAudio()` cho nút nghe.
- Sau `p3-practice-play`: `src/screens/Practice.tsx` có khung thẻ, thẻ đóng, thẻ nói cơ bản ("Show an example", bốn mức, Self/Parent), `PracticeResults`. Thẻ nói có `prompt`, `example`, `ipa?`, `tip?`, `starters?`, `criterion` từ ngân hàng (`p3-practice-banks` D3).
- `Dialog` trong `src/ui/index.tsx` là hộp thoại dùng chung (Check your work, menu hồ sơ).
- Chưa có bản thu nào được duyệt cho Phase 3; bốn MP3 đề giữ đúng vai trò trong đề.

## Goals / Non-Goals

**Goals:**
- Một điểm dừng duy nhất cho MP3 và giọng đọc, để mọi luật dừng hiện có tự áp cho giọng đọc.
- Thẻ nói đủ dùng khi không có giọng (chữ luôn hiện).

**Non-Goals:**
- Bản thu đã duyệt (thêm khi có tệp; ưu tiên trên giọng đọc theo PHASE-3 §4.4).
- Tùy chỉnh tốc độ đọc, chọn giọng bằng tay.
- Tách hai mức "hiểu khái niệm" / "hỗ trợ diễn đạt" cho câu Science (D4).

## Decisions

### D1. Giọng đọc nằm trong `audio.ts`

```ts
export function speak(text: string): void   // gọi trong handler chạm
// stopAudio() thêm: speechSynthesis.cancel(); tăng mã lượt đọc để bỏ sự kiện của câu cũ
```

- Chọn giọng: `speechSynthesis.getVoices().filter(v => v.localService && /^en[-_]/i.test(v.lang))`, ưu tiên `/^en[-_]GB/i`, rồi giọng đầu tiên. Không có → trạng thái `error` với lý do `no-voice`. Lý do chỉ dùng `localService`: giọng mạng gửi chữ ra khỏi máy (CLAUDE.md: không gửi gì ra khỏi máy).
- Danh sách giọng có thể rỗng ở lần gọi đầu (Chrome nạp không đồng bộ): khi rỗng, chờ `voiceschanged` tối đa 1 giây rồi mới kết luận không có giọng.
- Chuẩn hóa chữ đọc: `' / '` → `'. Or, '`, `'___'` → `' … '`, bỏ dấu `•`. `rate = 0.85`, `lang` theo giọng đã chọn.
- Trạng thái dùng chung với MP3 (`audioState()`), nên nút "Listen" hiện "Stop" khi đang đọc và `speak()` gọi `stopAudio()` trước. Thay thế: module `speech.ts` riêng. Không chọn vì phải nối thêm lệnh dừng vào mọi chỗ đang gọi `stopAudio()`.
- Không bao giờ truyền tên người chơi vào `speak()`: chỉ truyền `prompt`, `example`, `answer` của thẻ.

### D2. Các nút nghe

| Nơi | Nhãn | Chữ đọc |
|---|---|---|
| Thẻ nói | "Listen to the question" | `prompt` |
| Sau "Show an example" | "Listen" | `example` (không đọc khung câu, không đọc IPA) |
| Thẻ đóng đã xong | "Listen" | đáp án (`explain` nếu là câu, ngược lại khóa) |

Đổi thẻ gọi `stopAudio()` (effect theo `practice.card`, như `Stage` dừng theo câu). Lỗi/không có giọng: dòng `role="alert"` "Ask a grown-up to read this with you." (PHASE-3 §4.4).

### D3. For grown-ups, IPA, khung câu, tranh lớn

- "For grown-ups": nút `aria-expanded`, khối gồm `tip` (nếu có) rồi `criterion`. Trạng thái mở/đóng là trạng thái màn hình, không lưu vào bản nháp (không phải thao tác của bé).
- IPA: hiện cạnh `example` trong khối mẫu (chỉ sau khi mở mẫu).
- Khung câu: `starters` (chỉ P6) hiện trong khối mẫu, dưới câu mẫu. Thay thế: nút "Sentence starters" riêng trước khi mở mẫu. Không chọn vì PHASE-3 §4.1 đặt khung câu "sau lần thử đầu", và lần thử đầu kết thúc khi bé mở mẫu để so sánh.
- Tranh lớn: tranh trong khung thẻ là `button` bọc `img` (`aria-label` "Show a bigger picture"), mở `Dialog` với `img` cùng `alt` trung tính; `Dialog` mở thì `stopAudio()` (luật hiện có); đóng trả tiêu điểm về nút tranh. Áp cho cả thẻ đóng và thẻ nói. Với tranh có vùng (S1D), dùng ảnh gốc có số in sẵn nên vị trí số không đổi khi xoay.

### D4. Parent Check

- Nút "Science talk" ở tab Science chuyển sang tab Speaking và cuộn tới nhóm "Speak Like a Scientist" (cùng các thẻ bài PC1–PC3). Kết quả lượt cuối của S1E/S2E/S3G (lượt có số lớn nhất của bài) có nút "Science talk" mở thẳng PC1/PC2/PC3 bằng cùng hàm mở bài của Practice Garden, nên lượt dở được tiếp tục, không tạo bản nháp thứ hai.
- Một mức đánh giá cho mỗi câu Science (không tách "hiểu khái niệm" và "diễn đạt" như PHASE-3 §6.2 gợi ý). Lý do: thêm một trục đánh giá làm đổi bản ghi và thống kê mà chưa có nơi đọc; tiêu chí trong "For grown-ups" đã nhắc không trừ vì câu ngắn. Thêm ở Phase 4 nếu báo cáo kỹ năng cần.

### Quyết định khi làm

- Thẻ đóng đọc `explain` khi nó là một câu (chữ hoa đầu, dấu câu cuối) có chứa đáp án; ngược lại đọc khóa (vd. S1B đọc "Living", E5 đọc "f").
- Không lưu lý do `no-voice` riêng: không giọng, lỗi và bị ngắt cùng hiện một câu nhắc, nên trạng thái `error` là đủ.
- Chờ `voiceschanged` chỉ ở lần đầu; đã chờ một lần mà vẫn rỗng thì các lần sau báo ngay, bé không phải chờ 1 giây mỗi thẻ.
- Dấu `•`/`·` đọc thành dấu phẩy (ngắt ngắn) thay vì bỏ hẳn, để "Girl • horse" không bị đọc liền.
- Tranh lớn ở thẻ đóng chỉ bật khi màn truyền `alt` (chỉ Practice truyền), nên tranh của đề Phase 2 không đổi.
- Nút "Show an example" biến mất → tiêu điểm về tiêu đề thẻ (cùng luật với Skip/đánh giá).
- Nút "Science talk" ở kết quả nằm trên `PracticeResults` (trong `Practice.tsx`), không phải `Results.tsx`, vì kết quả lượt luyện tập hiển thị ở đó.

## Risks / Trade-offs

- [iOS Safari chỉ có giọng en-GB khi người dùng đã tải] → câu nhắc người lớn đọc; chữ luôn hiện. Kiểm trên iPhone ở task thủ công.
- [`getVoices()` khác nhau giữa trình duyệt] → e2e giả lập `speechSynthesis` (có en-GB cục bộ, chỉ giọng mạng, rỗng, lỗi giữa câu) bằng `page.addInitScript`; máy thật kiểm thủ công.
- [Giọng đọc chậm/nhanh không hợp bé] → `rate` một hằng số; đổi khi thử cùng bé.

## Migration Plan

Không đổi dữ liệu hay khóa lưu trữ. Rollback: revert commit.
