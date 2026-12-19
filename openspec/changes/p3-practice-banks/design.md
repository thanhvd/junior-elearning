# Design

## Context

Phase 1–2 có mô hình `Content → groups → items` với sáu dạng nhóm (`match`, `colour`, `spell`, `label`, `choice`, `write`), `checkContent` chạy trong `content.test.ts` trước mỗi build, `score()`/`itemStatus()` thuần, `applyAction()` thuần, `buildRecord()` chụp chữ lúc nộp. Tài nguyên tĩnh nằm trong `public/content/`, trích một lần bằng script đọc nguyên mẫu (`scripts/extract-phase2-assets.mjs`) và commit; test tệp thừa so mọi tệp với đường dẫn mà các bộ tham chiếu.

Nguồn Phase 3 khi lập kế hoạch (19/12/2026):

- **P** `docs/1A Semester 1 Speaking Revision.docx`: chữ sạch, đọc bằng `unzip -p … word/document.xml | sed -e 's/<\/w:p>/\n/g; s/<[^>]*>//g'`. Mục đánh số 1, 2, 4, 5, 6 (không có 3).
- **S** `docs/Grade_1_Science_Semester_1_Review_Booklet.docx`: chữ sạch cùng cách đọc; có bảng Remember (từ — nghĩa tiếng Việt — định nghĩa tiếng Anh), câu "Look and learn", 4 lời nhắc "Say:", bài luyện, trang 20 Parent Check.
- **E** `docs/Ôn tập cuối kỳ 1 English.pdf`: lớp chữ hỏng (`pdftotext` ra ký tự rác). Phải đọc bằng ảnh: `pdftoppm -r 150 -f N -l N -png …` rồi xem ảnh. Trang 1–4 là bảng Words (chữ + IPA) / Pictures / Meanings; trang 4 có Phonics và 8 Structures; trang 5–8 là 9 bài. Đầu trang 1 có logo trường.
- `docs/PHASE-3.html` (11 MB): đối tượng `media` có 366 tranh đã cắt (`s0–s218` Speaking, `e0–e110` English, `b1–b55` booklet) và mảng `decks` (60 bài, 633 thẻ). Xem nhanh: `node -e` thay `data:…;base64,…` bằng `DATA` (còn ≈ 145 KB), rồi lấy mảng sau `const decks=` bằng cách đếm ngoặc (dòng chứa thêm `,story=…`). 22 tranh trùng byte (`e79–e100` của E2/E3 trùng tranh mục từ EV; `e102==e34`), `s11` trùng `public/content/discovery-garden/goat.jpg`.
- `decks` là bản chép đã duyệt bằng mắt nhưng **không phải nguồn**: có câu tự viết (EM, gợi ý từng câu, P4-11 "No, she isn’t. She’s riding a horse.", màu của dê/đồng hồ/váy ở P3). Ngân hàng chép từ DOCX/PDF; `decks` chỉ dùng để đối chiếu và lấy khóa tranh.

## Goals / Non-Goals

**Goals:**
- Một ngân hàng chép nguồn + một danh mục mẫu cố định; mọi thẻ suy ra được từ dữ liệu.
- Thẻ đóng chạy được qua `checkContent`, `itemStatus`, `applyAction` hiện có mà không đổi hành vi Phase 1–2.
- Kiểm tra độ phủ theo từng mục nguồn và ma trận số thẻ chặn build.

**Non-Goals:**
- Giao diện, lưu nháp, bản ghi (change `p3-practice-play`); giọng đọc (`p3-speaking-voice`); thống kê và liên kết từ đề, bảng từ M1/M2 §5.3 (`p3-progress-links`).
- Biến thể sinh thêm ngoài danh mục (ví dụ thẻ xếp chữ cho cả 77 mục EV): Phase 4 dùng cùng mẫu.
- `skillIds`, `canonicalId`, `reviewStatus`: chưa có nơi đọc. Mã mục ngân hàng đóng vai mã khái niệm; Phase 4 thêm khi cần.

## Decisions

### D1. Tệp và module

| Tệp | Nội dung |
|---|---|
| `src/content/practice/english.json`, `speaking.json`, `science.json` | Ngân hàng, chép nguyên văn (D2) |
| `src/content/practice.ts` | Danh mục 59 bài (bảng D4), mẫu dựng thẻ, `lessons`, `roundsOf(lesson)`, `practiceRound(testId)` |
| `src/content/types.ts` | `Source.doc` thêm `'E'`; `ChoiceGroup.multi?`, `ChoiceGroup.passage?`; kiểu `OralCard`, `PracticeCard`, `Lesson`, `PracticeRound` |
| `src/content/check.ts` | `checkPractice(lessons, fileExists)`; `contentFiles` nhận cả lượt luyện tập |
| `src/content/practice.test.ts` | Ma trận, khóa, đối chiếu độ phủ, chia lượt |

Một `contentVersion` chung cho cả ba ngân hàng (`"practice-1"`), đặt trong `speaking.json`; đổi bất kỳ ngân hàng nào thì tăng. Thay thế: mỗi ngân hàng một phiên bản. Không chọn vì một lượt có thể dùng hai ngân hàng (PC dùng S, EU dùng tranh P).

### D2. Hình dạng ngân hàng (chép nguồn, không suy diễn)

```ts
// english.json
words: { id: 'EV1-01'; text: 'throw'; ipa: '/θrəʊ/'; image: string; page: 1 }[]   // 77, thứ tự bảng
phonics: { u: string[]; e: string[] }                                            // cup, bug, run, duck, stuck, fun / egg, pen, hen, bed
structures: { id: 'EA-01'; q: string; a: string; image?: string /* mã mục */ }[] // 8
ex1: { n; words: [4 từ theo thứ tự in]; key; category }[]                       // category theo PHASE-3 §5.2 (đã chốt)
ex2: { n; word: 'EV…' /* mã mục */; tiles: string[] /* thứ tự in */ }[]
ex3: { n; word: 'EV…'; mask: 't_r_w' }[]
ex4: { n; word; image }[]
ex5: { image; example: { sentence; key: 'e' }; items: { n; sentence; key }[] }
ex6: { answers: Record<'A'…'J', string>; items: { n; q; key: 'E' }[] }
ex7: { n; tiles: string[]; key }[]                                               // n = 1, 2, 4…8
ex8: { n; sentence: 'The children ___ playing.'; key: 'is' | 'are' }[]
ex9: { title: 'On the farm'; passage: string[] /* từng câu */; items: { n; sentence; key: 'Yes'|'No'; evidence: number }[] }
// speaking.json
about, yourTurn, activities: { id; q; a? }[];  colours: { id; text; hex }[];  numbers: { n; text }[]
groups: { id: 'PW01'; name: 'Animals'; entries: { id: 'PW01-01'; text: 'bee'; image }[] }[]   // 12 nhóm, 207 ô
describe: { id; label: 'goat'; image; example?: string }[]   // 4 tranh "Look, name and describe"; chỉ chair có example
pointTo: string[]                                            // 3 vế của câu "Now point to other things…"
patterns: { q: string; a: string }[]                         // 15 dòng nguyên văn
sounds: { letter: 'B'; words: string[] /* mã mục */ }[];  plurals: { one; many }[];  positions: string[]
compare: { q; a; images?: string[]; captions?: string[] }[];  pictures: { id: 'A'; title: 'Girl • horse'; image; example: string[] }[]
starters: string[]                                           // It’s … / They’re …, There is … / There are …, He’s … / She’s …
// science.json
remember: { id: 'U1C-roots'; word: 'roots'; meaning: 'Take in water from the soil.'; where: 'U1C/p4' }[]   // 47
facts: { id: 'U1D'; text: 'Plants need light and water to grow well.'; where }[]                          // câu "Look and learn"
say: { id: 'S1A-SAY'; text; where }[]                                                                      // 4
exercises: Record<'S1B'…'S3G', { n; prompt?; image?; options: string[]; key: string | string[]; ref?: string }[]>
examples: { S2D: [{ text: 'drill'; key: 'Loud' }, { text: 'quiet reading'; key: 'Quiet' }] }
parentCheck: { id: 'PC1-01'; q; refs: string[] /* mã remember | fact | 'S1B' … */ }[]
```

- Không lưu nghĩa tiếng Việt (PHASE-3 §5.1 cho phép lưu để người duyệt đối chiếu). Lý do: không đưa chữ không phải tiếng Anh vào bundle công khai; người duyệt đã có PDF.
- `image` là đường dẫn trong `public/content/` (D9). Mục không có tranh trong nguồn thì không có `image`.

### D3. Thẻ và lượt dùng lại mô hình Phase 2

```ts
type PracticeCard =
  | { id: string; source: Source; kind: 'closed'; group: ChoiceGroup | SpellGroup | WriteGroup; hint: string; explain: string }
  | OralCard
interface OralCard { id; source; kind: 'oral'; prompt: string; image?: string | string[]; captions?: string[]
  big?: string; swatch?: string; example: string; ipa?: string; tip?: string; starters?: string[]; criterion: string }
interface Lesson { id: 'E2'; area: 'speaking' | 'english' | 'science'; topic: string; title: string; instruction: string; cards: PracticeCard[] }
interface PracticeRound extends Content { lessonId: string; round: number; cards: PracticeCard[] }
```

- Thẻ đóng là **một nhóm một ý**: `group.id = 'g:' + cardId`, `item.id = cardId`. Lượt là `Content` có `testId = practice-{lessonId}-r{n}`, `title` = tên bài, `groups` = nhóm của các thẻ đóng theo thứ tự, `cards` = mọi thẻ (cả thẻ nói). Nhờ vậy `checkContent`, `itemStatus`, `applyAction`, `submit` dùng nguyên.
- Thay thế: thêm `OralGroup` vào union `Group`. Không chọn vì mọi `switch` của chấm, lưu, kết quả phải thêm nhánh "không chấm"; thẻ nói không có trạng thái đúng/sai.
- `criterion` (tiêu chí cho người lớn) là chữ của mẫu (bảng D4), không phải câu cho bé. `tip` chỉ có khi nguồn có lời dặn (P5W "Put a rubber …").

### D4. Danh mục bài và mẫu

Mẫu nói (`oral`): **qa** (câu nguồn + câu mẫu nguồn), **look-say** (tranh, "Look and say the word.", mẫu = chữ của mục; EV kèm IPA), **swatch** (ô màu, "What colour is it?", "It’s {colour}."), **number** (chữ số lớn, "What number is it?", "{chữ}." từ "1 one"), **describe** ("What is it? What colour is it?" nguyên văn; mẫu là ví dụ nguồn nếu có, ngược lại "It’s a {label}." + khung "It’s …"), **first-sound**, **plural** ("a frog" → "frogs"), **position** (tip "Put a rubber {vị trí}.", "Where’s the rubber?", "It’s {vị trí}."), **picture-talk** (P6), **word-meaning** ("What does it mean?", mẫu = định nghĩa Remember), **listen-for** (thẻ không có câu mẫu trong nguồn: điều cần nghe dựng từ các mục được tham chiếu, nối bằng " · "), **say** (lời nhắc "Say:" nguyên văn).

Mẫu đóng: **odd-one-out**, **unscramble** (`spell` letters, thẻ theo thứ tự in), **gaps** (`write` có mask), **vowel** (`choice`, mask suy từ từ: thay nguyên âm đích bằng `_`; từ phải có đúng một vị trí nguyên âm đó), **picture-code** (E5), **qa-match** (E6), **word-order** (`spell` words), **is-are**, **story-yes-no** (`choice` + `passage`), **pick** / **pick-many** (bài luyện booklet).

| Khu vực | Bài · tên · nhóm chủ đề | Thẻ | Mẫu |
|---|---|---:|---|
| Speaking | P1 About Me · Talk about yourself | 6 | qa |
| | P2C Colours · Colours & Numbers | 11 | swatch |
| | P2N Numbers 1–20 | 20 | number |
| | P2T Find and count | 4 | qa (2), listen-for (2: "Try: My favourite colour is …", "I like …" → màu P2C) |
| | PW01–PW12 · Look and Say | 19, 12, 7, 23, 30, 18, 18, 12, 18, 20, 15, 15 | look-say |
| | P3 Name and describe · Look and Say | 7 | describe (4), listen-for (3 vế pointTo → PW02, PW05, PW03) |
| | P4 Questions and answers · Ask and Answer | 17 | qa (15 dòng; dòng 1 và dòng 15 tách hai câu) |
| | P4R Play together · Ask and Answer | 4 | qa (3 hoạt động mini), listen-for ("Make your own questions…" → 15 mẫu câu) |
| | P5B First sounds · Phonics | 4 | first-sound |
| | P5M One or many? · Phonics | 8 | plural |
| | P5W Where is it? | 7 | position |
| | P5D Spot the Difference | 4 | qa (A/B, C/D), listen-for (2 → big/small/long/short PW06) |
| | P6 Describe the Picture | 5 | picture-talk (4), listen-for ("Try with a new picture" → khung câu) |
| | PC1–PC3 · Speak Like a Scientist | 5, 5, 5 | listen-for |
| English | EV1–EV4 · Picture words | 19, 22, 21, 15 | look-say |
| | EA Sentence starters · Say a sentence | 8 | qa |
| | EU Short u and short e · Phonics | 10 | vowel (8), look-say không tranh cho bug, fun (2) |
| | E1 Odd one out · Workbook games | 10 | odd-one-out |
| | E2 Spell the word | 10 | unscramble |
| | E3 Missing letters | 12 | gaps |
| | E4 Choose a, e or u | 9 | vowel |
| | E5 Find the picture | 5 | picture-code |
| | E6 Match the answer | 10 | qa-match |
| | E7 Build a sentence | 7 | word-order |
| | E8 Is or are? | 10 | is-are |
| | E9 On the farm | 6 | story-yes-no |
| Science | S1A Science words · Living things | 12 | word-meaning (11) + say |
| | S1B, S1C, S1D, S1E | 6, 6, 4, 3 | pick |
| | S2A Science words · Sound | 7 | word-meaning |
| | S2B Sound sources | 9 | pick |
| | S2C Make a sound | 4 | pick-many (1), qa (2), say |
| | S2D Loud or quiet? | 7 | pick (6), qa (vẽ hai nguồn) |
| | S2E Near and far | 5 | pick (4), qa (S2E-05: khung in điền khóa §6.1) |
| | S3A Science words · Materials | 29 | word-meaning |
| | S3B What is it made of? | 9 | pick (8) + say |
| | S3C Look and feel | 7 | pick (6) + say |
| | S3D, S3E, S3F | 8, 3, 7 | pick |
| | S3G Reuse and recycle | 5 | pick (4), qa ("I can reuse … to make …") |

Tổng 59 bài, 624 thẻ (Speaking 319 = 27 bài; English 174 = 15 bài; Science 131 = 17 bài); 162 thẻ đóng (English 87 = E1–E9 79 + EU 8; Science 75) và 462 thẻ nói. Chênh với PHASE-3 (637): bỏ EM 12 (D10), P4R 4 thay 5 (D10), EU giữ 10.

Tranh của thẻ qa chỉ được gắn khi chữ của mục tranh có trong câu hỏi hoặc câu mẫu (`goat` cho "It’s a goat.", `cow` cho "Is it a cow?"); kiểm tra build bắt buộc điều này. Lý do: luật không tạo câu theo tranh khi dữ liệu không có chi tiết đó.

### D5. Gợi ý và giải thích của thẻ đóng

Chỉ dùng chữ nguồn (tham chiếu `remember`/`facts`/câu đoạn đọc) hoặc câu mẫu cố định điền bằng trường dữ liệu:

| Bài | Gợi ý (sau lần sai đầu) | Giải thích (khi xong) |
|---|---|---|
| E1 | "Look for three {category}." | "The other three are {category}." |
| E2, E3 | "Start with {chữ đầu}." / "The first gap needs {chữ thiếu đầu}." | chữ của mục |
| E4, EU | "Say the word slowly." | chữ của mục |
| E5 | "Read the sentence again." | "{câu} → {mã tranh}" |
| E6 | "Read the question again." | "{câu hỏi} {câu trả lời}" |
| E7 | "Start with “{cụm đầu của khóa}”." | câu khóa |
| E8 | "Use “are” with you, we, they or more than one." | câu đã điền khóa |
| E9 | "Read the story again." | câu `passage[evidence]` |
| S1B, S1E, S2E, S3B, S3C, S3D, S3G | câu "Look and learn" của mục booklet (`facts`) | định nghĩa Remember của khóa nếu có, ngược lại câu `facts` |
| S1C, S1D, S2D, S3E, S3F | định nghĩa Remember của khóa | "{từ} — {định nghĩa}" |
| S2B, S2C-01 | câu lệnh in trên booklet ("Can it usually make a sound?", "Circle the things that use electricity to make sound.") | định nghĩa `sound source` / chuỗi khóa |

Thay thế: chép gợi ý từng câu của nguyên mẫu ("Think about how it grows."). Không chọn vì là câu tự viết. Thiếu gợi ý hoặc giải thích → build thất bại.

### D6. Chọn nhiều và đoạn đọc

- `ChoiceGroup.multi?: true`: `key` là các phương án nối bằng `" + "` theo thứ tự phương án (`"radio + mobile phone"`). Câu trả lời cũng lưu dạng chuỗi chuẩn đó, nên `itemStatus` giữ nguyên phép so `===`. Kiểm tra: mọi phần của `key` thuộc phương án, ≥ 2 phần. Hành động bật/tắt phương án thuộc `p3-practice-play`.
- `ChoiceGroup.passage?: string[]`: đoạn đọc dùng chung (E9), hiển thị ở `p3-practice-play`.
- Thay thế: dạng nhóm mới `multi`. Không chọn vì chỉ một thẻ (S2C-01) và chấm/lưu giống `choice`.
- `spell`: giới hạn thẻ của kiểm tra nâng từ 7 lên 10 (trousers, princess, triangle, raincoat có 8 chữ); `spellOrder` cắt nhánh theo tiền tố nên vẫn nhanh.

### D7. Chia lượt

`roundsOf(lesson)`: `k = ceil(n/8)`, lượt i (1…k) là thẻ `[floor((i−1)·n/k), floor(i·n/k))`. Khớp mọi bài của nguyên mẫu (19 → 6/6/7, 30 → 7/8/7/8, 9 → 4/5). Tổng 103 lượt. `practiceRound('practice-PW01-r2')` trả lượt đã dựng, `null` nếu mã không hợp lệ. Không xáo phương án hay thẻ (thứ tự tài liệu); Phase 4 thêm seed khi cần.

### D8. Kiểm tra và đối chiếu

- `checkPractice` chạy `checkContent` cho từng lượt (khóa trong phương án, mask khớp, thẻ ghép được, tệp có thật) và thêm: mã thẻ duy nhất toàn danh mục; thẻ đóng có `hint`, `explain`; thẻ nói có `example` không rỗng và `criterion`; tranh thẻ qa khớp chữ (D4); mục ngân hàng nào cũng được ít nhất một thẻ dùng; ví dụ (S2D drill/quiet reading, E5 `e`) không là thẻ, không là phương án.
- `practice.test.ts` viết lại danh sách mục nguồn theo PLAN §7 thành mảng trong test (77 từ E, 207 ô P theo 12 nhóm, 47 mục S, 15 PC, 4 Say) và khóa E1–E9, S1B–S3G theo PHASE-3 §5.2, §6.1 (không đọc từ JSON), rồi so từng mục: thiếu, thừa, trùng đều nêu tên mục.
- Test tệp thừa hiện có gộp đường dẫn của mọi lượt luyện tập.

### D9. Tài nguyên

`scripts/extract-phase3-assets.mjs` (một lần, commit kết quả; cùng cách đọc kích thước ảnh với script Phase 2): đọc `media` của `docs/PHASE-3.html`, bỏ bản trùng byte (giữ bản đầu), bỏ tranh trùng byte với tệp đã có trong `public/content/` (dùng đường dẫn cũ: `discovery-garden/goat.jpg`), ghi `public/content/practice/{mã}.{jpg|png}` với mã là mã mục hoặc mã bài viết thường (`pw01-02.jpg`, `ev1-01.png`, `s1d.png`, `e5.png`), in bảng khóa → tệp → kích thước. Bảng ánh xạ khóa nguyên mẫu → mã lấy từ trường `pic` của `decks`. Dự kiến ≈ 343 tệp, ≈ 7,5 MB. Tên tệp không chứa từ đáp án (PHASE-3 §3). Không nén lại ảnh.

### D10. Lệch có chủ ý so với nguyên mẫu

- **Bỏ EM** (12 thẻ "What can fly and has blades on top?"…): câu tự viết. Từ chỉ có trong đề được nối ở `p3-progress-links`.
- **P4R 4 thẻ**: ba hoạt động mini + "Make your own questions…" nguyên văn; nguyên mẫu tự tách thêm "Ask a new question about an animal."
- **P3 không nêu màu** của dê, đồng hồ, váy (nguồn chỉ có ví dụ của ghế).
- **P4 câu mẫu nguyên văn** ("Yes, she is. / No, she isn’t."), không dùng câu theo tranh của nguyên mẫu.
- **E5 bỏ phương án e** (ví dụ) và hiện dòng ví dụ, như luật ví dụ của Phase 2.
- **E6 ba phương án**: khóa + câu trả lời của hai câu kế tiếp (vòng), xếp theo chữ cái in. Lý do: một màn mười phương án quá dài cho bé; quy tắc tất định, không có hai đáp án cùng đúng vì mỗi câu trả lời chỉ khớp một câu hỏi theo khóa đã chốt.
- **E3 dùng `write` có mask** (gõ chữ thiếu như M1.R4/M2.R4) thay vì thẻ chữ có chữ nhiễu của nguyên mẫu. Lý do: dùng lại một cơ chế, và bé luyện đúng cách làm của đề thi.

### D11. Công bố (kiểm tra lại theo CLAUDE.md)

Khuyến nghị: **giữ chính sách hiện tại** (công khai tại junior-elearning.thanhvu.work, `noindex` + `robots.txt`, chỉ đóng gói tệp app dùng). Phase 3 thêm ≈ 343 tranh cắt từ ba tài liệu ôn tập, khóa bài luyện E trang 5–8 và S trang 2–16, IPA; không thêm âm thanh. Cùng loại nội dung phụ huynh đã chấp nhận ở Phase 1–2 (tranh, khóa đề). Bảo vệ: test tệp thừa, không lưu nghĩa tiếng Việt, xem từng tranh để chắc không có logo trường hay chữ tiếng Việt (task 2.2). Phương án mạnh hơn nếu phụ huynh đổi ý: basic auth ở nginx-proxy-manager. Phụ huynh review cùng change.

### D12. Quyết định khi làm (apply)

- Script ghi **339** tệp, không phải 343: 23 bản trùng byte nội bộ (thêm e102 == e34), và b15/b24/b28 không thẻ nào dùng nên không ghi.
- Tên tệp lấy theo thẻ đầu tiên trong nguyên mẫu dùng tranh đó; các bộ mượn tranh (P4, P4R, P5B, EA, EU) xếp sau cùng để không chiếm tên. Thẻ nhiều tranh thêm hậu tố `-1`/`-2`.
- Mỗi thẻ ghi mục ngân hàng mình dùng qua trường `bank: string[]`; `checkPractice` dựa vào đó để báo mục thiếu thẻ.
- Chữ ký: `checkPractice(lessons, rounds, fileExists, { ids, pictureWords })`.
- Chỗ trống của nguồn: `___` trong đề, `…` trong câu mẫu.
- Mẫu câu E: bỏ khoảng trắng trước `?`, bỏ dấu ngoặc; giữ nguyên "Yes, I can / No, I can’t".
- Dùng dấu nháy cong (’) ở mọi nơi.
- P4 đánh số theo thứ tự trong tài liệu ("What are these?" là P4-02); dòng 1 và dòng 15 tách làm hai thẻ.
- "What are these?" không có tranh, vì tranh ếch chỉ có một con.
- S2D-07 dùng mẫu listen-for (định nghĩa loud/quiet), không dùng qa, vì nguồn không có câu trả lời mẫu.
- S2E-05 là thẻ nói (sửa khi verify): nguồn chỉ in chỗ trống, không in phương án; phương án nhiễu "far away" lúc apply là tự chọn, trái luật "không tự viết". Câu mẫu là khung in điền khóa §6.1: "He can move closer to the radio." (cùng kiểu E8 điền khóa vào câu). Mục `talk` thay cho ý bài luyện; 162 thẻ đóng, 462 thẻ nói.
- S3G: nguồn không in phương án; phương án là tập bốn khóa của chính bài (glass, metal, paper, plastic), suy tất định từ dữ liệu, không thêm phương án nhiễu.
- S1E-03 dùng tranh b17, vì b15 lộ đáp án.
- S3C-06 dùng tranh b7, giống docx.
- S2E-05 và S3F-07 không có tranh, vì nguồn không có tranh ở đó.
- Tiêu đề nhóm EU là "Phonics".
- Bằng chứng E9 là chỉ số câu trong đoạn, đếm từ 0.
- pointTo tách thành ba vế.
- P4R-01 nối hai dòng của nguồn.
- Kiểm tra "tranh có chữ trên thẻ" (`pictureWords`) áp cho mọi thẻ nói.
- Đề S1D là "Box n"; đề S3D là "{row} row, picture n".
- Phương án E6 giữ chữ cái đầu ("F. …").
- Nhóm E1 là "things for our feet".
- `pickMany` (trong `scoring.ts`) chuẩn hóa câu chọn nhiều theo thứ tự phương án, nối bằng " + "; checkContent bắt khóa chọn nhiều phải từ hai phương án trở lên và theo đúng thứ tự.
- Giới hạn thẻ chữ của spell nâng từ 7 lên 10 (trousers, glasses).

## Risks / Trade-offs

- [IPA chép từ ảnh PDF có thể sai ký tự] → chép ở 150–200 dpi, test kiểm mỗi IPA bắt đầu và kết thúc bằng `/`; đối chiếu bằng mắt là việc thủ công không chặn. IPA không dùng để chấm.
- [Khóa tranh nguyên mẫu ↔ mục ngân hàng ghép sai] → bảng ánh xạ in ra khi chạy script; contact sheet của task 2.2 đặt chữ mục cạnh tranh để soát.
- [Bundle tăng ≈ 7,5 MB] → tranh chỉ tải khi mở thẻ; `/content/` cache 7 ngày.
- [Danh mục 624 thẻ khác con số 633/637 của PHASE-3] → ghi rõ ở D4, D10; test ma trận chốt từng bài.
- [Bảng mẫu D4 là quy ước của change này] → phụ huynh review cùng change; sửa mẫu không đổi mã thẻ.

## Migration Plan

Không đổi khóa lưu trữ, không đổi dữ liệu Phase 1–2. Thêm `multi`/`passage`/`'E'` là trường tùy chọn; ba đề và Discovery Garden không đổi `contentVersion`. Rollback: revert commit.
