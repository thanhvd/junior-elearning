# Design

## Context

Đã có (Phase 1–3, xem proposal.md - Why):
- Kiểu nhóm `match | colour | spell | label | choice | write` trong `src/content/types.ts`; `score(content, answers)` thuần trong `src/scoring.ts`, tổng theo `group.section`.
- Ba đề cố định `mockTest1`, `mockTest2`, `scienceMiniTest` (`src/content/index.ts`), mã ý theo đề in (`M1.R1.01`, `S.A3.02`…).
- 624 thẻ Phase 3 (`lessons` trong `src/content/practice.ts`): thẻ đóng là một `ChoiceGroup | SpellGroup | WriteGroup` một ý (`group.id = 'g:' + card.id`, `item.id = card.id`), thẻ nói là `OralCard` (prompt, example, criterion, big, swatch, tip, image…).
- `AttemptRecord` (`src/attempts.ts`): dòng `groups[].rows[]` có label/given/answer/status nhưng **chưa có mã ý**; lượt luyện có `cards[]` với `id` và `outcome`.
- `checkContent`, `checkPractice`, `checkLinks` trong `src/content/check.ts`, gọi từ `content.test.ts`/`practice.test.ts`, chạy trước mỗi build (`npm run build` = `vitest run && tsc -b && vite build`).
- Prototype `docs/PHASE-4.html` có hàm `generate(seed, index, seen)` (LCG, ưu tiên chưa gặp → yếu → cũ → ngẫu nhiên, cặp theo `index % 2`) — dùng làm đối chiếu hành vi, không nhập mã hay khóa `littleExplorer:p4:v1:*`.

## Goals / Non-Goals

**Goals:**
- Một module thuần `src/quest.ts`: `buildQuest`, `stageContent`, `validateQuest`. Không đọc `localStorage`, không đọc giờ, không `Math.random`.
- Nội dung chặng dựng lại bằng **đúng kiểu nhóm/thẻ hiện có** để `score`, `applyAction`, màn chơi và `buildRecord` dùng lại ở change sau.
- Một nguồn bằng chứng (`src/evidence.ts`) dùng chung cho bộ sinh (change này) và lịch ôn (`p4-review-queue`).

**Non-Goals:**
- Lưu hành trình, chọn seed, màn hình (thuộc `p4-quest-play`).
- Chuỗi tự làm, hạn ôn (thuộc `p4-review-queue`, mở rộng `item-evidence`).
- Biến thể E2/E3/E6/E7, Science trang 2–16, tráo phương án (YAGNI: blueprint chỉ dùng bể của PHASE-4 §4.2; thêm khi có nhu cầu).

## Decisions

### D1. Blueprint là JSON `src/content/quest.json`

```jsonc
{ "blueprintId": "mixed-v1",
  "stages": [
    { "stage": 1, "label": "Listening", "slots": [ { "id": "listening", "bundle": { "odd": ["M1.L1","M1.L2"], "even": ["M2.L1","M2.L2"] } } ] },
    { "stage": 2, "label": "Word Hunt", "slots": [
      { "id": "choose-word", "title": "Choose the word", "from": ["M1.R1","M2.R1"], "take": 4 },
      { "id": "odd-one-out", "title": "Odd one out", "from": ["E1"], "take": 2 },
      { "id": "make-word", "from": ["M1.R2","M2.R2"], "take": 3 }, { "id": "fill-gaps", "from": ["M1.R4","M2.R4"], "take": 3 },
      { "id": "vowel", "from": ["E4"], "take": 3 } ] },
    { "stage": 3, "label": "Sentence Lab", "slots": [ "tick-cross M1.R3+M2.R3 ×3", "find-picture E5 ×2",
      { "id": "match-answers", "pick": { "odd": "M1.R6", "even": "M2.R5" }, "take": 3, "pairs": true },
      "build-sentence M1.R5 ×2", "is-are E8 ×2" ] },
    { "stage": 4, "label": "Story Time", "slots": [ { "id": "big-picture", "pick": { "odd": "M1.R7", "even": "M2.R6" }, "take": 3 }, "on-the-farm E9 ×3" ] },
    { "stage": 5, "label": "Science", "slots": [ { "id": "science", "fixed": "science-mini-test" } ] },
    { "stage": 6, "label": "Try It Out", "tasks": [ { "id": "LAB-1", "title": "Help a plant", "prompt": "…", "example": "…", "image": ["/content/practice/s1e-01.jpg"], "source": "S U1C–D p4–5", "lessons": ["S1D","S1E"] }, "… LAB-8" ] },
    { "stage": 7, "label": "Speaking", "cards": [
      { "id": "about-me", "title": "About me", "parts": [["P1"]] },
      { "id": "count-colour", "title": "Count and name the colour", "parts": [["P2C"],["P2N"]] },
      { "id": "first-sounds", "title": "First sounds", "parts": [["P5B"]] },
      { "id": "one-or-many", "title": "One or many?", "parts": [["P5M"],["P5W"]] },
      { "id": "take-turns", "title": "Take turns", "parts": [["P4R-01","P4R-02","P4R-03"]] },
      { "id": "look-speak", "title": "Look and speak", "parts": [["P6","P5D-01","P5D-02"]] },
      { "id": "living", "title": "Living things", "parts": [["PC1"]] }, "sound PC2", "materials PC3" ] } ] }
```

(Dạng rút gọn ở trên chỉ để đọc; file thật dùng object đầy đủ.) Mục trong `from`/`parts` là mã task (nhóm của đề), mã bài Phase 3 (mọi thẻ của bài) hoặc mã thẻ. Lý do: CLAUDE.md quy định nội dung là JSON kiểm khi build; blueprint là dữ liệu, bộ sinh là mã.

### D2. Ô "chọn ý" gộp hai đề, ô "chọn gói" theo lượt lẻ/chẵn

- `from` gộp ý của mọi nguồn (M1.R1 + M2.R1 → 16 ứng viên). Lý do: PHASE-4 §4.2 ghi "M1.R1 / M2.R1 lấy 4"; prototype cũng gộp hai đề.
- `bundle`/`pick` theo `questNo % 2` (lẻ → Mock 1). Lý do: PHASE-4 §5.2 bước 3 và §4.1; cặp nghe, bộ hỏi–đáp và tranh lớn là ngữ cảnh không tách.
- Ý chọn hiện theo thứ tự nguồn (thứ tự trong `from`, rồi thứ tự ý). Lý do: không đổi vị trí thành phần phụ thuộc tranh; dễ so với đề in.

### D3. Ưu tiên và PRNG

```ts
// mulberry32: 32-bit, đủ cho xáo vài chục ứng viên; viết tay, không thêm thư viện
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32 }
```

Một luồng PRNG cho cả đề, rút theo thứ tự cố định: chặng → ô → ứng viên theo thứ tự nguồn (mỗi ứng viên một số, kể cả khi bị loại sau đó không rút lại). Khóa sắp: `(chưa thử 0 | yếu 1 | đã thử 2, lần gần nhất tăng dần, số rút)`. Lý do: cùng đầu vào → cùng chuỗi rút → cùng đề; thứ tự rút không phụ thuộc kết quả loại.

Seed do `p4-quest-play` tạo một lần (`crypto.getRandomValues`) và lưu cùng bản chụp; bộ sinh chỉ nhận số.

### D4. Loại và chống trùng

Loại trước khi sắp: ý không có khóa, ý mà tranh/âm thanh không tồn tại (`fileExists` truyền vào, như `checkContent`), mã đã dùng trong đề. Câu ví dụ không phải ý trong dữ liệu nên không cần loại riêng. Trong một ô, khi chọn tuần tự, bỏ ứng viên có đáp án trùng ý đã chọn sau khi bỏ `a/an` và hạ chữ ("a king"/"king", "cook"/"cook"). Lý do: dữ liệu thật có hai cặp trùng giữa M1.R1 và M2.R1; quy tắc theo đáp án đủ, không cần thêm trường `canonicalId` (thêm khi có biến thể E2/E3/E6/E7 trùng câu đề).

Không đủ ứng viên → `throw new QuestError(slotId, reason)`. Không có bước "thử lại với mục đã gặp" riêng: thứ tự ưu tiên đã gồm mục đã gặp, chỉ mục không hợp lệ bị loại.

### D5. Ghép hỏi–đáp

Chọn 3 câu hỏi của task theo D3; đáp án = 3 `key` của chúng bỏ tiền tố `/^[A-Z]\. /`, xếp theo PRNG; nhóm `choice` có `unique: true`, mỗi ý `options` = 3 đáp án đó, `key` = đáp án đã bỏ tiền tố. Kiểm 3 đáp án khác nhau.

Tính duy nhất về nghĩa: đề in có đúng một cách ghép 5 cặp. Nếu một tập con 3 cặp có cách ghép khác, giữ nguyên 2 cặp còn lại sẽ cho cách ghép khác của cả 5 cặp — mâu thuẫn. Vậy mọi tập con của bộ khóa đã duyệt đều duy nhất; không cần so nghĩa bằng chuỗi (PHASE-4 §5.2 bước 6). Bỏ tiền tố chữ cái vì chỉ còn 3 lựa chọn, giữ "C." sẽ gây rối; câu trả lời vẫn nguyên văn.

### D6. Bản chụp

```ts
interface QuestSnapshot {
  blueprintId: 'mixed-v1'; questNo: number; seed: number
  contentVersion: string            // 'mixed-v1|' + phiên bản M1|M2|Science|Practice
  stages: { stage: 1|2|3|4|5|6|7; groups?: { id: string; slot: string; from: string[]; items: string[]; options?: string[] }[]; cards?: string[] }[]
}
```

Mã nhóm trong đề: `q{stage}.{slot}` (ví dụ `q2.vowel`), chặng 1 và 5 giữ mã nhóm gốc (`M1.L1`, `S.A3`). Mã thẻ chặng 6 là `LAB-k`, chặng 7 là mã các thẻ thành phần nối bằng `+` (`P5M-02+P5W-03`). Lý do: chỉ mã + thứ tự là đủ dựng lại; không lưu chữ đề (CLAUDE.md, device-storage).

### D7. Dựng nội dung: `stageContent(snapshot, stage, banks)`

- Chặng 1–5 → `Content` với `testId: 'quest-s{k}'`, `title` = nhãn chặng, `contentVersion` = của bản chụp, `groups`:
  - Nhóm từ task đề: sao nhóm nguồn, `id` theo D6, `items` = các ý đã chọn, `section` = nhãn chặng. Nhóm gộp hai đề (ví dụ M1.R1 + M2.R1) lấy tiêu đề/chỉ dẫn của nguồn đầu (hai đề cùng dạng); ý giữ `options` riêng; với nhóm có `options` chung (✓/✗) giữ nguyên.
  - Nhóm từ thẻ Phase 3: sao `group` của thẻ đầu (title, instruction, passage, example), `items` = ý của từng thẻ, mỗi ý mang `options` của nhóm thẻ đó (`ChoiceItem.options` đã hỗ trợ ghi đè), `section` = nhãn chặng, `subject` theo nguồn.
  - Science: 8 nhóm gốc nguyên vẹn, chỉ đặt `section: 'Science'`.
- Chặng 6–7 → `{ cards: OralCard[] }`:
  - LAB: `OralCard` từ `quest.json` (prompt, example, image, criterion cố định "Does each step like the example.", `bank` = mã thẻ của các bài liên quan, `source` doc `S`).
  - Speaking: một thẻ thì dùng nguyên `OralCard`; hai thẻ thì ghép: `id` nối `+`, `prompt` nối bằng khoảng trắng, `example` và `criterion` nối bằng " · ", `image` nối mảng, `big`/`swatch`/`tip`/`ipa`/`starters` lấy từ thẻ có trường đó (blueprint check bảo đảm không thẻ nào đặt trùng), `bank` hợp lại.
- Mã không tìm thấy → trả `{ error: string[] }` liệt kê mã thiếu.

Lý do: `score()` và `section` cho ngay điểm từng chặng (/10, /15, /12, /6, /30) và môn (`subject`) mà không cần hàm chấm mới.

### D8. Chữ 8 nhiệm vụ Try It Out lấy từ prototype đã review

`prompt`/`example`/`title` của LAB-1…8 chép nguyên văn từ mảng `lab` trong `docs/PHASE-4.html` (bản phụ huynh đã review), kèm nguồn booklet theo PHASE-4 §4.4 và bài Phase 3 (S1D–E, S2B–C, S2E, S2D, S3D, S3E, S3F, S3G). Tranh dùng ảnh Phase 3 đã bundle (ví dụ `s1e-01.jpg`, `s2e-01.jpg`, `s3d-01.jpg`, `s3e-01.jpg`, `s3f-05.jpg`, `s3g-05.jpg`); LAB-4 không tranh. Lý do: Phase 3 chỉ có từng câu con (tới 13 bước một nhiệm vụ), quá dài cho chặng làm cùng bố mẹ; chữ prototype là bản rút gọn đã duyệt cùng PHASE-4. Thay thế: dựng từ thẻ Phase 3 — loại vì dài và vẫn cần câu nối. Rủi ro ghi ở dưới; phụ huynh duyệt lại 8 đoạn (task thủ công ở `p4-garden-report`).

### D9. Bằng chứng: `src/evidence.ts`

```ts
type Result = 'independent' | 'help' | 'none'
interface ItemEvent { itemId: string; at: number; attemptId: string; result: Result }
function itemEvents(records: AttemptRecord[], tests: Content[]): ItemEvent[]   // sắp theo at, attemptId
function seenIndex(events: ItemEvent[]): Map<string, { at: number; weak: boolean }>  // bỏ 'none'
```

- Dòng đề: `row.id` nếu có; nếu không, nhóm cùng `id` trong `tests` hiện tại có cùng số ý → mã theo vị trí; ngược lại bỏ nhóm. `correct` → independent, `wrong` → help, `blank` → none.
- Thẻ luyện (`cards[]`): `first-try`/`own` → independent; `corrected`/`answer-shown`/`help`/`practice` → help; `skipped`/`not-assessed` → none. `id` chứa `+` → một sự kiện cho mỗi phần.
- `at` = `submittedAt` của bản ghi. `p4-review-queue` thêm sự kiện từ bản ghi ôn và tính chuỗi/hạn trên cùng danh sách.

Lý do: một chỗ duy nhất quy đổi kết quả → "yếu"; Phase 3 `progressOf` giữ nguyên (chỉ số riêng của Practice Garden).

### D10. Mã ý trên dòng bản ghi

`rows()` trong `attempts.ts` thêm `id: g.items[i].id` vào mỗi `ReviewRow` (kiểu `id?: string` để bản ghi cũ vẫn hợp lệ). Một dòng mã; bản ghi đã nộp không bị sửa.

### D11. Kiểm tra

- `validateQuest(snapshot, banks, fileExists): string[]` — điều kiện ở spec "Kiểm đề đã sinh", dùng `checkContent` sẵn có cho mỗi `Content` chặng 1–5 (khóa, khe, ô chữ, tranh) rồi thêm kiểm cấu trúc/quest.
- `checkQuest(blueprint, banks, fileExists): string[]` trong `check.ts`, gọi từ `content.test.ts` (chặn build).
- `src/quest.test.ts`: 100 seed × 4 hồ sơ (rỗng; mọi ý đã thử độc lập; mọi ý đã thử, một kỹ năng E8 yếu; mọi ý đã thử cùng thời điểm) → `validateQuest` rỗng, điền theo khóa (`keyAnswers` sẵn có) 43/43 + 30/30; gọi lại cùng đầu vào → `toEqual`; trống hết / sai hết → 0 với số sai/trống tách; `fileExists` trả false cho `track-10.mp3` → lỗi; bể E4 rỗng → `QuestError('vowel')`.

### D12. Quyền riêng tư và phát hành

Phase 4 không thêm tranh hay MP3: Listening dùng 4 MP3 đã public từ Phase 2, tranh từ M1/M2/S/Phase 3 đã bundle. Thêm vào bundle chỉ `quest.json` (mã nguồn + chữ 8 nhiệm vụ). Quyết định public + `noindex` của CLAUDE.md giữ nguyên; ghi lại trong `CLAUDE.md` ở change cuối.

### D13. Quyết định khi áp (apply)

- `options` trong bản chụp là **mã ý** theo thứ tự đáp án, không phải chữ đáp án (spec cấm lưu khóa trong bản chụp); `stageContent` đổi mã thành đáp án đã bỏ tiền tố.
- Chống trùng đáp án trong ô chỉ áp khi đáp án là từ riêng của ý (spell, write, choice có phương án riêng từng ý); ô dùng phương án chung (✓/✗, YES/NO, a/e/u, is/are, Yes/No, chữ cái tranh E5) không áp, vì đáp án chung lặp là bình thường.
- Ý "dùng được" = `checkContent` của nhóm nguồn chỉ chứa ý đó trả rỗng (khóa, tranh, âm thanh); gói nghe và Science kiểm cả nhóm. Dùng chung cho `buildQuest` và `checkQuest`.
- `questSources`, `usableItem`, `usableOral`, `QUEST_SIZES`, `checkQuest` đặt trong `check.ts` (nhận ngân hàng làm tham số, tránh vòng import với `practice.ts`); `spoil` chuyển từ `content.test.ts` sang `check.ts` cạnh `keyAnswers` để test quest dùng lại.
- Tiêu chí LAB: "Does each step as in the example." (D7 ghi "Does each step like the example." — sửa ngữ pháp).
- Tranh LAB-1 dùng cả `s1e-01.jpg` và `s1e-02.jpg` (câu hỏi có cây khỏe); LAB-2 dùng `s2b-03` (radio), `s2b-01` (bell), `s2b-07` (phone) — đều là vật nêu trong yêu cầu; LAB-4 không tranh.
- Nguồn thẻ ghép: các trường đơn kiểm gồm `big`, `swatch`, `tip`, `ipa`, `starters`, `captions`.

## Risks / Trade-offs

- [Chữ LAB từ prototype không phải câu nguyên văn booklet] → nguồn ghi rõ từng nhiệm vụ; task thủ công phụ huynh duyệt 8 đoạn; sửa chỉ đổi JSON.
- [Science lặp nguyên 30 ý mọi lượt, nhớ hình tăng điểm] → PHASE-4 §4.3 chấp nhận (fixed context); báo cáo ở change cuối ghi "Review" khi lặp; biến thể S trang 2–16 để sau.
- [Bể nhỏ (M1.R5 5 câu, E5 5 thẻ, E9 6 thẻ) lặp sớm] → ưu tiên "gặp lâu nhất" luân phiên; không đặt điều kiện 90 câu mới mỗi đề (PHASE-4 §5.2).
- [Đổi thứ tự rút PRNG làm đề cũ dựng khác] → đề đã tạo đọc lại từ bản chụp, không sinh lại; đổi thuật toán thì đổi `blueprintId`.
- [Ngân hàng đổi mã ý sau khi đã có bản chụp] → `stageContent` trả lỗi nêu mã, không thay câu; `p4-quest-play` hiện thông báo.

## Migration Plan

Không có dữ liệu cũ cần chuyển. Bản ghi mới có `id` trên dòng; bản ghi cũ đọc như trước.
