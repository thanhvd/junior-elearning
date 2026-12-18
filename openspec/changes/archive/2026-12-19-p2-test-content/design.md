# Design

## Context

Phase 1 có một bộ nội dung `discovery-garden` (`Content → groups → items`), bốn dạng nhóm `match | colour | spell | label`, `checkContent` chạy trong `content.test.ts` trước mỗi build (`npm run build` = `vitest run && tsc -b && vite build`), `score()` thuần tính theo `group.subject`, `applyAction()` thuần trong `session.ts`, và `buildRecord()` chụp chữ từng dòng lúc nộp. Tài nguyên nằm trong `public/content/discovery-garden/`, được trích một lần bằng `scripts/extract-phase1-assets.mjs` và commit; `docs/` không commit lên host.

Nguồn Phase 2 đã có sẵn ở dạng dùng được:

- `docs/PHASE-2.html` (13 MB) chứa một đối tượng `media` gồm 72 tranh đã cắt sạch (base64, khóa như `a1`, `pick3`, `b47`) và dữ liệu `books` (phương án, khóa, tọa độ vùng nghe theo %). Xem nhanh mà không đọc cả tệp: `sed -E 's#data:[a-z]+/[a-z0-9+.-]+;base64,[A-Za-z0-9+/=]+#B64#g' docs/PHASE-2.html > /tmp/p2.html` (≈ 60 KB) rồi đọc dòng `const books=`.
- Bốn MP3 gốc: `docs/mock-test-1/Task 1_Mock test 1.mp3` (4:31), `Task 2 _Mock test 1.mp3` (0:24), Track 07/10 đã có trong `public/content/discovery-garden/`. Bản trong HTML đã nén lại nên không dùng.
- Tranh `class`, `trucks`, `plant` trong HTML trùng byte với `classroom.jpg`, `trucks.jpg`, `plant.png` của Phase 1.

## Goals / Non-Goals

**Goals:**
- Một mô hình nội dung cho cả bốn bộ; Discovery Garden vẫn chạy y như cũ (e2e Phase 1 không đổi kết quả).
- 121 ý có khóa, chấm được bằng hàm thuần, kiểm tra được khi build.
- Chỉ đóng gói tài nguyên app dùng.

**Non-Goals:**
- Không có giao diện cho `choice`/`write`/xếp câu (change `p2-test-play`).
- Không có trạng thái "Check together" trong mô hình (xem D7).
- Không đổi mã ý của Discovery Garden (`M2-L1-01` …): không dữ liệu nào lưu theo mã ý và Phase 3 sẽ thay bộ này.
- Không cắt đoạn nghe cho ba đề.

## Decisions

### D1. Mô hình nội dung

```ts
interface Content {
  testId: string; title: string; contentVersion: string
  timeLimitMin?: number            // 40 cho Mock 1, 2
  soundCheck?: string              // '/content/sound-check.mp3' cho Mock 1, 2
  notAssessed?: string[]           // ['Speaking'] cho Mock 2
  groups: Group[]
}
interface GroupBase {
  id: string                       // 'M1.R4', 'S.C1'; Discovery Garden giữ 'match', 'colour', …
  subject: 'english' | 'science'
  section: string                  // 'Listening' | 'Reading & Writing' | 'Living things' | 'Sound' | 'Materials' | 'English' | 'Science'
  title: string                    // chữ in trên đề: 'Look and circle the correct word.'
  instruction: string              // một thao tác, cho bé: 'Tap the correct word.'
  example?: string                 // dòng ví dụ bằng chữ: 'What’s your name? → D. My name’s Lucy.'
  source: Source; image?: Img; audio?: { src: string }; items: Item[]
}
```

- `section` thay `subject` khi tính điểm (D5). Giữ `subject` vì Garden và kicker của Stage đang dùng; Phase 3 cần lọc theo môn.
- `image` thành tùy chọn ở `GroupBase`; `match`, `colour`, `label` vẫn bắt buộc có tranh.
- Số task in trên đề = vị trí của nhóm trong `section` (bắt đầu 1). Không thêm trường.
- `Source.doc` thêm `'M1'`.
- Ví dụ in sẵn: `MatchGroup.example.person?` và `ColourGroup.example.target?` thành tùy chọn. Thiếu vùng chạm nghĩa là ví dụ nằm sẵn trong tranh (Nick, ngôi sao vàng). Thay thế: thêm vùng chạm khóa giả lên tranh M1. Không chọn vì sẽ vẽ đè lên đường nối/màu đã in.

### D2. Ba dạng nhóm cho phần đọc–viết và Science

```ts
interface ChoiceGroup extends GroupBase {
  type: 'choice'
  options?: string[]               // dùng chung cho mọi ý: ['✓','✗'], ['YES','NO'], ['L · Living','N · Non-living']
  unique?: boolean                 // nối hỏi–đáp: một phương án chỉ cho một ý
  items: (Item & { prompt?: string; image?: string; options?: string[]; key: string })[]
}
interface WriteGroup extends GroupBase {
  type: 'write'
  bank?: string[]                  // ['metal','glass','wood','fabric']
  items: (Item & { prompt?: string; image?: string; mask?: string; key: string })[]   // mask 'b__ts'
}
interface SpellGroup extends GroupBase {
  type: 'spell'
  join: 'letters' | 'words'        // 'words' cho M1.R5
  items: (Item & { image?: string; tiles: { id: string; text: string }[]; key: string })[]
}
```

Một `choice` phủ mười dạng ở PHASE-2 §5.1 (chọn từ, ✓/✗, YES/NO, nối hỏi–đáp, L/N, A/P, Yes/No, Loud/Quiet, tính chất) vì cả mười cùng là "một ý → một chuỗi trong danh sách". YES/NO theo tranh chung = `image` ở nhóm, không có `image` ở ý. Tranh của ý chỉ là đường dẫn, không có `alt` trong dữ liệu: giao diện dùng "Picture for question n" để mô tả ảnh không bao giờ lộ đáp án ✓/✗ hay YES/NO. `alt` của tranh nhóm phải trung tính ("A beach with children playing."), kiểm tra bằng mắt ở task 3.2. Thay thế: mỗi dạng một type như nguyên mẫu (`tf`, `scene`, `match`). Không chọn vì chấm, lưu, kiểm tra và giao diện giống hệt nhau.

`spell` thay cho Spell the Word một ý của Phase 1: `tiles` và `key` chuyển từ nhóm xuống ý, `letter` đổi tên `text` (thẻ có thể là cụm "a ball."). Discovery Garden chuyển thành 1 ý, tăng `contentVersion`. Thay thế: giữ `spell` cũ và thêm type `tiles` mới. Không chọn vì hai cơ chế xếp thẻ song song.

Ghép thẻ (một hàm, dùng cho chấm, chữ dòng kết quả và giao diện sau này):
- `letters`: các ký tự không phải chữ cái của `key` (dấu `-` trong `T-shirt`) là ô cố định; thẻ điền lần lượt vào các ô còn lại. Kiểm tra: tập chữ của thẻ = tập chữ cái của `key`.
- `words`: `texts.join(' ').replace(/ ([?.!,])/g, '$1')`. Kiểm tra: tồn tại một thứ tự thẻ ghép ra đúng `key` (thử hoán vị; tối đa 5 thẻ).

### D3. Hình dạng câu trả lời và hành động

| Nhóm | `answers[groupId]` | Hành động |
|---|---|---|
| match / colour / label | như Phase 1 | như Phase 1 |
| choice | `{ [itemId]: option }` | `set {groupId, key: itemId, value: option}`; `clear` |
| write | `{ [itemId]: raw }` | `type {groupId, itemId, text}`; chuỗi rỗng xóa khóa |
| spell | `{ [itemId]: tileId[] }` | `place-tile / remove-tile / reset-tiles` thêm `itemId` |

Quy tắc trong `applyAction` (thuần, trả lại đúng đối tượng cũ khi từ chối):
- `choice.set`: `value` phải thuộc phương án của ý; nếu `unique` và phương án đang ở ý khác thì từ chối (giao diện sẽ báo số câu, như luật "một người một tên" của match).
- `write.type` có `mask`: chỉ giữ chữ cái a–z (bỏ ký tự khác, đổi về chữ thường), cắt ở số chỗ trống. Không `mask`: lưu nguyên văn, cắt 24 ký tự. Không tự điền khi chỉ còn một phương án.
- Bản nháp cũ: khi đọc bản nháp (`enter()`), nếu `answers.spell` là mảng thì đổi thành `{ [items[0].id]: mảng }`, đặt `contentVersion` theo nội dung hiện tại. Một hàm `upgradeDraft(d, content)` trong `session.ts`, có test.

### D4. Ba tệp nội dung và tài nguyên

`src/content/mock-test-1.json`, `mock-test-2.json`, `science-mini-test.json`; `src/content/index.ts` xuất `tests: Content[]` theo thứ tự `discovery-garden, mock-test-1, mock-test-2, science-mini-test` cùng các bộ lẻ. Dữ liệu lấy từ bảng PHASE-2 §3 và đối tượng `books` của nguyên mẫu (đã đối chiếu với DOCX khi lập kế hoạch).

Vùng chạm mới (tọa độ nguyên mẫu ÷ 100):
- M1.L1 (tranh đường phố 870×934): Alice váy đỏ [0.67,0.55], Jill đọc sách [0.53,0.61], Tom cạnh chó [0.42,0.88], Dan ván trượt [0.73,0.85], Matt tóc đen chạy [0.57,0.33], người thừa tóc nâu chạy [0.40,0.38]. Tên: Alice, Matt, Dan, Tom, Bill, Jill; Bill thừa; ví dụ Nick in sẵn. Nhãn đọc màn hình là "Person A–F" như Phase 1, không lộ đáp án.
- M1.L2 (tranh đồ vật 1152×412): cặp [0.50,0.29], bút chì [0.84,0.23], bóng [0.15,0.75], sách [0.50,0.77], vương miện [0.84,0.74]. Khóa red, green, orange, purple, pink. Bảng màu: red, blue, green, orange, purple, pink (sáu màu như M2; yellow là màu ví dụ ngôi sao nên không đưa vào, blue là màu nhiễu). Ví dụ ngôi sao vàng in sẵn.
- M2.L1, M2.L2: chép người, xe, ví dụ, khóa từ `discovery-garden.json`, **bỏ `clip`** (D6).
- Nhãn cây Science: chép nhóm `label` của Discovery Garden (cùng `plant.png`, cùng bốn ô).

Bảng tài nguyên (script `scripts/extract-phase2-assets.mjs`, chạy một lần, kết quả commit; cùng cách đọc kích thước ảnh với script Phase 1):

| Đích | Nguồn |
|---|---|
| `mock-test-1/street.jpg`, `objects.jpg`, `beach.jpg` | HTML `a1`, `a2`, `a26` |
| `mock-test-1/r1-1..8.png` | `a3`–`a10` |
| `mock-test-1/r2-1..5.png` | `a12`–`a16` |
| `mock-test-1/r3-1..4.png` (+ M1.R3.05 dùng lại `r1-5.png`) | `a17`–`a20` (`a7` ở câu 5, như nguyên mẫu) |
| `mock-test-1/r4-1..5.png` | `a21`–`a25` |
| `mock-test-1/task-1.mp3`, `task-2.mp3` | copy MP3 gốc từ `docs/mock-test-1/` |
| `mock-test-2/r1-1..8.jpg`, `r2-1..5.jpg`, `r3-1..5.jpg`, `r4-1..5.jpg` | `pick0–7`, `spell0–4`, `tick0–4`, `gap0–4` |
| `mock-test-2/r5-clues.jpg`, `farm.jpg` | `pair`, `farm` |
| `science-mini-test/{fish,rock,cat,tree,lion,television,chair,bird,water-bottle,car,phone,can,t-shirt,cup,socks,plastic-bag,bent,twisted}.jpg` | `b10,b7,b5,b2,b1,b47,b3,b48,b9,b49,b23,b50,b51,b38,b52,b53,b54,b55` |
| `sound-check.mp3` | HTML `test` (≈ 2 giây, mẫu kiểm tra loa đã có trong nguyên mẫu được review) |

Không trích `a11` (tranh ví dụ ball), `track0–3` (bản nén). Mock 2 tham chiếu `/content/discovery-garden/{classroom.jpg,trucks.jpg,track-07.mp3,track-10.mp3}`, Science tham chiếu `/content/discovery-garden/plant.png`. Thay thế: chuyển tệp dùng chung sang `/content/shared/`. Không chọn vì phải đổi đường dẫn và `contentVersion` của Discovery Garden mà không thêm giá trị.

### D5. Chấm theo phần

`itemStatus(g, item, answer)` thêm:

| Dạng | Trống khi | Đúng khi |
|---|---|---|
| choice | chưa có `answer[item.id]` | `=== item.key` |
| write có mask | số chữ < số `_` | mẫu điền chữ, `toLowerCase()` `=== key.toLowerCase()` |
| write không mask | `trim() === ''` | `trim().toLowerCase() === key.toLowerCase()` |
| spell | số thẻ < `item.tiles.length` | ghép thẻ (D2) `=== item.key` |

`score()` trả `sections: Record<section, Tally>` thay cho `subjects`. `Results.tsx` hiển thị `sections` theo đúng tên; bản ghi Phase 1 cũ chỉ có `subjects` thì hiển thị qua `subjectName` như trước (một dòng fallback). `buildRecord` thêm chữ dòng cho dạng mới: nhãn `"{n}. {prompt}"` khi có `prompt`, ngược lại `"Question n"`; `given`/`answer` là phương án, từ đã ghép (mẫu điền chữ), hoặc giá trị gõ gốc.

Một helper test `keyAnswers(content)` dựng câu trả lời đúng hoàn toàn từ khóa (dùng cho test "điền khóa → 100%" của từng đề và cho các ca §5.2 bằng cách làm sai một số ý).

### D6. Ba đề phát trọn bài, không dùng đoạn cắt

Ý nghe của ba đề không có `clip`. PHASE-2 §5.3 yêu cầu giữ ví dụ, khoảng nghỉ, lần lặp của bản ghi; M1 chưa có mốc thời gian. Giao diện nghe trọn bài nằm ở `p2-exam-conditions`.

### D7. Không làm trạng thái "Check together"

PHASE-2 §5.2 muốn giữ trạng thái này "cho câu mơ hồ sau này", nhưng hiện không ý nào cần. Kiểm tra build bắt buộc mọi ý có đúng một khóa, nên không thể phát hành câu chưa có khóa. Thêm khi có câu thật cần (cần thêm giao diện phụ huynh chấm và tính lại).

### D8. Kiểm tra ma trận ở test, kiểm tra cấu trúc ở `checkContent`

- `checkContent(c, fileExists)` kiểm tra mọi bộ: mã trùng trong bộ, tệp có thật, tọa độ, ví dụ không chấm, `choice` (≥ 2 phương án khác nhau, `key` thuộc phương án, `unique` thì các `key` khác nhau), `write` (số `_` = số chữ thiếu và mẫu khớp `key`; không mask thì `key` thuộc `bank` khi có `bank`), `spell` (D2). Yêu cầu "đủ bốn dạng" chuyển thành ma trận của Discovery Garden trong test.
- `content.test.ts`: cho mỗi đề, `checkContent` rỗng; số nhóm, số ý theo nhóm, theo phần, trình tự `type`; khóa từng ý so với bảng PHASE-2 §3 (viết lại thành mảng trong test, không đọc từ JSON); `keyAnswers` cho 100%.
- Tệp thừa: test liệt kê đệ quy `public/content/` và so với tập đường dẫn mà bốn bộ tham chiếu (tranh nhóm, tranh ý, audio, `soundCheck`). Lệch → test thất bại, build dừng.

### D9. Công bố (kiểm tra lại theo CLAUDE.md)

Khuyến nghị: **giữ chính sách hiện tại**. Site vẫn công khai tại junior-elearning.thanhvu.work với `noindex` + `robots.txt`; bundle chứa khóa của ba đề, tranh đã cắt và hai MP3 mới của Mock 1 (Mock 2 dùng hai track đã công bố từ Phase 1). Lý do: phụ huynh đã chấp nhận cùng loại nội dung (khóa, tranh, MP3 của Mock 2) ở Phase 1; thêm Mock 1 và Science không đổi bản chất rủi ro; giữ web tĩnh một URL. Bảo vệ: chỉ đóng gói tệp app dùng (kiểm tra tệp thừa ở D8), không đưa `docs/` lên host (spec `static-hosting` hiện có). Phương án mạnh hơn nếu phụ huynh đổi ý: basic auth ở nginx-proxy-manager (không đổi mã app). Phụ huynh review quyết định này cùng change.

### D10. Quyết định khi triển khai

- `example?: string` (dòng ví dụ bằng chữ) đặt ở `ChoiceGroup`, `WriteGroup`, `SpellGroup`, không ở `GroupBase`: TypeScript không cho `MatchGroup`/`ColourGroup` ghi đè bằng đối tượng `{ name, person? }`.
- `title` chép đúng chữ in, kể cả "Listen and color." (Mock 2, chính tả Mỹ): luật "giữ nguyên câu của đề" thắng luật en-GB cho chữ in trên đề; `instruction` vẫn en-GB.
- Kiểm tra thẻ dùng một hàm `spellOrder` (tìm thứ tự thẻ ghép ra `key`, cắt nhánh theo tiền tố) cho cả `letters` và `words`; cùng hàm dựng `keyAnswers` và nút Dev: fill. Giới hạn 7 thẻ/ý để kiểm tra luôn nhanh.
- `keyAnswers` và `contentFiles` nằm trong `check.ts` (không thêm tệp); không vào bundle vì app không import.
- `questionCount` = số ý cho mọi dạng trừ `label` (Discovery Garden Spell vẫn 1 câu), để `p2-test-play` không phải đổi lại.
- Mã thẻ của ý mới là `t1…tn` theo thứ tự in trên đề, không lộ đáp án.
- Nhãn cây Science theo thứ tự in trên đề (leaf, roots, flower, stem); ô và tranh chép từ Discovery Garden.
- Test tệp thừa không bỏ qua tệp ẩn: `.DS_Store` trong `public/content/` cũng làm build dừng (nếu không sẽ bị đưa lên host).
- `Game` trả `null` cho `choice`/`write` tới `p2-test-play`; ba đề chưa mở được từ giao diện.

## Risks / Trade-offs

- [Tọa độ M1.L1/L2 lấy từ nguyên mẫu, chưa thử trên máy thật] → `minBoardWidth` và e2e vị trí ở `p2-test-play`; sửa JSON không đổi mã.
- [Ảnh M1.R3.05 dùng lại tranh M1.R1.05 như nguyên mẫu] → khớp chữ "The boy is catching a ball." với tranh bé đang bắt bóng; ghi là điểm phụ huynh xác nhận khi review T02.
- [Đổi hình dạng `spell`] → bản nháp kiểu cũ được nâng cấp khi đọc; bản ghi đã nộp chỉ đọc chữ dòng nên không bị ảnh hưởng. Có test cho cả hai.
- [Đổi `subjects` → `sections`] → bản ghi Phase 1 đã lưu vẫn hiển thị nhờ fallback; e2e P17 vẫn chạy (P17 dựng bản ghi bằng mã mới nên có `sections`; nhánh `subjects` chỉ được đọc bằng mắt, chưa có test tự động).
- [Mẫu kiểm tra loa lấy từ nguyên mẫu, không rõ nguồn] → 2 giây, đã nằm trong nguyên mẫu phụ huynh review; nghe lại xác nhận không có đáp án là việc thủ công không chặn.
- [Bundle tăng ≈ 7 MB (hai MP3 Mock 1 + tranh)] → `/content/` cache 7 ngày; chỉ tải khi mở đề.

## Migration Plan

Không đổi khóa lưu trữ. Bản nháp Discovery Garden dở được nâng cấp khi đọc (D3), bản ghi cũ giữ nguyên. Rollback: revert commit; bản nháp đã nâng cấp có `answers.spell` dạng đối tượng sẽ bị Spell cũ coi là trống (chấp nhận, chỉ ảnh hưởng một ý của bài luyện).
