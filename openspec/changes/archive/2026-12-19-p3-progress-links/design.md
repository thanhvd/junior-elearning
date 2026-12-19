# Design

## Context

Sau ba change trước: bản ghi lượt luyện (`AttemptRecord` có `mode: 'practice'`, `lessonId`, `round`, `sourceAttemptId?`, `cards: CardRow[]` với `outcome`, `rater`), `listAttempts(store, profileId)` đọc mọi bản ghi của hồ sơ, `outcome()` thuần trong `session.ts`, `lessons` và `practiceRound()` trong `src/content/practice.ts`, màn `Practice.tsx` (Practice Garden, chọn lượt, thẻ, kết quả lượt), `Results.tsx` (kết quả đề và My results). Kết quả đề có `groups[].rows[].status` (`correct | wrong | blank`) theo bản chụp lúc nộp. Hợp đồng khóa có `hk1:v1:{profileId}:progress` nhưng chưa dùng.

**Thứ tự archive:** change này sửa requirement "Màn My results" mà `p3-practice-play` cũng sửa; delta ở đây đã chứa câu của `p3-practice-play`. Archive `p3-practice-banks` → `p3-practice-play` → `p3-speaking-voice` trước khi áp và archive change này.

## Goals / Non-Goals

**Goals:**
- Một hàm thuần `progressOf(records, lessons)` cho mọi số liệu; màn chỉ hiển thị.
- Liên kết đề → bài luyện là dữ liệu, có kiểm tra build.

**Non-Goals:**
- Lưu `progress` (D1), "Mastered", lịch ôn, vườn có hoa (Phase 4), xuất/nhập (Phase 5).
- Dựng lượt luyện từ chính các ý sai của đề (hàng đợi ôn của Phase 4). Phase 3 chỉ mở bài cùng kỹ năng.

## Decisions

### D1. Không lưu khóa `progress`

`progressOf` chạy mỗi lần mở Practice Garden/Progress từ `listAttempts`. Tối đa vài trăm bản ghi nhỏ đã nằm trong bộ nhớ của `store` sau lần đọc đầu. Lý do: "progress phải tính lại được từ attempts" thỏa mãn theo cấu trúc, không có dữ liệu thứ hai để lệch hay hỏng. Thêm bộ đệm khi đo thấy chậm.

### D2. Hàm thuần `src/progress.ts`

```ts
interface AreaProgress {
  seen: { done: number; total: number }          // thẻ có Check hoặc mức own/help/practice/not-assessed
  firstTry: { done: number; total: number }      // theo lần gặp đầu (bản ghi sớm nhất có Check của thẻ)
  corrected: number                              // số thẻ có ít nhất một lần Corrected
  ownSelf: { done: number; total: number }; ownParent: { done: number; total: number }
}
interface Progress { areas: Record<'speaking' | 'english' | 'science', AreaProgress>
  toPractise: Row[]; notChecked: Row[]; seeds: number; seededAttempts: Set<string> }
// Row = { cardId, lessonId, reason: Outcome, source }
```

- Sắp bản ghi theo `submittedAt` rồi `attemptId` để kết quả không phụ thuộc thứ tự đọc.
- "Mới nhất" của một thẻ = dòng của bản ghi có `submittedAt` lớn nhất chứa thẻ đó, kể cả Skipped/Not assessed. Lý do: PHASE-3 §7 tách "Cards to practise" và "Not checked yet" theo trạng thái mới nhất; thẻ làm lại đúng thì rời danh sách.
- Khu vực của thẻ lấy từ `lessons` (PC thuộc Speaking). Thẻ không còn trong danh mục hiện tại vẫn được đếm theo `lessonId` của bản ghi nếu bài còn, ngược lại bỏ qua khỏi tổng (bản ghi không bị sửa).
- Hạt: `seeds = số bản ghi practice có ít nhất một dòng outcome ≠ 'skipped'`. Khóa duy nhất của phần thưởng là `attemptId` (PHASE-3 §8.2) nên không thể cộng hai lần.

### D3. Bảng nối task → bài (`testLinks` trong `practice.ts`)

| Task | Bài (bài đầu là đích của nút) |
|---|---|
| Discovery Garden `match`, M2.L1 | PW09, P4 |
| Discovery Garden `colour`, M2.L2 | P5W, P2C |
| Discovery Garden `spell`, M1.R2, M2.R2 | E2 |
| Discovery Garden `label`, S.A3 | S1D, PC1 |
| M1.L1 | PW05, PW10, P4 |
| M1.L2 | P2C, PW09 |
| M1.R1, M2.R1 | EV2, EV1, EV3, EV4 |
| M1.R3, M2.R3 | E8, EA |
| M1.R4, M2.R4 | E3 |
| M1.R5 | E7 |
| M1.R6, M2.R5 | E6, P4 |
| M1.R7, M2.R6 | E9, E5 |
| S.A1 / S.A2 | S1B / S1C, PC1 |
| S.B1 / S.B2 | S2B / S2D, PC2 |
| S.C1 / S.C2 / S.C3 | S3B / S3C / S3F, PC3 |

Bảng là quy ước theo kỹ năng của task (PHASE-3 §7 ví dụ: M2-L2 → P5W, sai rễ → S1D rồi PC1-05, sai is/are → E8). Phụ huynh review cùng change; sửa bảng không đổi dữ liệu nào khác. "Practise speaking" mở tab Speaking (không chọn sẵn bài).

### D4. Mang `sourceAttemptId`

`App` giữ `fromAttempt: string | null` (trạng thái trang, không lưu) đặt khi bấm "Practise this skill"/"Practise speaking", xóa khi về Garden hoặc đổi hồ sơ. Lượt **mới** bắt đầu trong lúc đó nhận `practice.sourceAttemptId`; lượt dở tiếp tục thì giữ nguyên giá trị cũ. Kết quả đề lọc `listAttempts` theo `sourceAttemptId === record.attemptId` và `profileId` (đã đảm bảo bởi `listAttempts`). Thay thế: ghi `sourceAttemptId` vào bản ghi đề. Không chọn vì bản ghi đề bất biến.

### D5. Bảng từ M1/M2 (`testWords` trong `english.json`)

`{ term: 'skateboard'; from: 'M1.L1'; entry?: 'PW…' | 'EV…'; lesson?: 'P4' }[]`, không có `entry`/`lesson` nghĩa là giữ trong ngữ cảnh đề (luyện lại bằng "Try again" của đề). Danh sách theo PHASE-3 §5.3 (M1 nghe, M1 đọc–viết, M2 nghe lớp học, M2 sân chơi, M2 nông trại/thủ công, Science Mini Test). Kiểm tra trong `practice.test.ts`: `from` là mã task có thật, `entry`/`lesson` tồn tại, không trùng `term + from`. Không thêm thẻ mới từ bảng này (luật không tự viết câu; Phase 4 dựng biến thể từ ý đề).

### D6. Màn

- Practice Garden: "{n} seeds" (biểu tượng lá) cạnh tiêu đề, nút "Progress".
- Progress: ba khối khu vực (chỉ số theo D2, "Not assessed" khi mẫu số 0), "Cards to practise" (lý do bằng chữ: "Answer shown", "Needs practice", "With help", "Corrected"; tên bài; nguồn `doc/where`; nút "Practise" mở bài qua hàm mở bài sẵn có), "Not checked yet".
- Kết quả lượt luyện: "+1 seed" khi `seededAttempts` có `attemptId`.
- My results: hàng nút lọc (`aria-pressed`), lọc theo `mode === 'practice'` và khu vực của `lessonId`.
- Kết quả đề: nút "Practise this skill" trên tiêu đề task khi task có dòng `wrong` hoặc `blank`; "Practise speaking" cạnh "Speaking · Not assessed"; khối "Practice from this test" khi có lượt luyện liên kết.

### Quyết định khi áp (một dòng mỗi mục)

- Mẫu số: "Seen" luôn trên tổng thẻ của khu vực (kể cả khi chưa có bản ghi); "First try" và "On my own" trên số thẻ đã Check/đã chấm, bằng 0 thì hiện "Not assessed" — cách hiểu câu "mọi mẫu số giữ tổng thẻ" của task 1.1.
- "Seen" tính cả thẻ đóng đã Check một lần rồi Skip (`first` có trong `CardRow`); thẻ chỉ Skipped không tính.
- "On my own" theo mức mới nhất của từng thẻ với từng người chấm (Self, Parent riêng).
- Nguồn hiện dạng `doc / where / question`, ví dụ "P / 6 · Look, think and speak / B" (spec ví dụ "P/6/B" là dạng rút gọn).
- Dòng "Not checked yet" cũng có nút "Practise" (cùng thành phần dòng, không thêm gì).
- "Practise this skill" đặt ngay dưới khối task (không trong `<summary>` để không lồng nút trong phần tử bấm được); tên truy cập "Practise this skill: {task}". "Practise speaking" đặt dưới khối điểm.
- `fromAttempt` là `useRef` (không phải state) để bài một lượt mở ngay trong cùng cú bấm vẫn nhận `sourceAttemptId`; xóa khi về Garden hoặc rời hồ sơ.
- `testWords`: mục có `entry` luôn có `lesson`, và build kiểm thêm bài đó có thẻ dùng `entry`; mục Science chỉ trỏ `lesson` (không trỏ mục ngân hàng như loud/quiet để không ngầm đưa đáp án); bài "EM" của bản HTML không có trong app nên trỏ bài có thật hoặc giữ ngữ cảnh đề.
- Bảng `testLinks` (D3) là phán đoán kỹ năng: **phụ huynh cần review** `src/content/practice.ts` → `testLinks`.

## Risks / Trade-offs

- [Tính lại mỗi lần mở có thể chậm khi rất nhiều bản ghi] → vài trăm bản ghi là vài ms; ghi chú `ponytail:` trong `progress.ts` chỉ chỗ thêm bộ đệm.
- [Bảng nối D3 là phán đoán kỹ năng] → dữ liệu, dễ sửa; phụ huynh review.
- [Phụ thuộc thứ tự archive] → ghi ở Context; `openspec validate` của change này chạy sau khi ba change trước đã archive.

## Migration Plan

Không đổi khóa lưu trữ hay bản ghi. Bản ghi luyện tập đã có từ trước được tính ngay. Deploy: trên server công khai (15.235.167.42) `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work` (máy dev không có `proxy-net`). Rollback: revert commit và deploy lại.
