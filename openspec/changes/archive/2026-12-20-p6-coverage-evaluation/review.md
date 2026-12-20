# Review — Speaking rubrics `p6-r1`

Bảng duyệt rubric (D5). `coverage.md` (sinh bằng test) có đủ 320 dòng: itemId, kind, mode, status, ví dụ đúng/sai, version, người duyệt. Tệp này chỉ ghi phần **duyệt máy** đã làm (5.2) và phần **cần chủ dự án ký** (5.3). Rubric `draft` luôn `manual` (Parent check) cho tới khi ký.

## 1. Duyệt máy (task 5.2, `reviewedBy: "source-check"`)

Cách làm: trích chữ của `docs/1A Semester 1 Speaking Revision.docx` và `docs/Grade_1_Science_Semester_1_Review_Booklet.docx` (`unzip -p … word/document.xml`, chỉ trên máy dev, không commit), chuẩn hoá bằng `norm` (cùng `normalize` của bộ chấm), rồi tìm **từng khóa** của mọi rubric dựng từ bank: khóa/alias exact-concept, số, câu trả lời ngắn yes/no, phần cố định của khung câu, slot/giá trị, khái niệm, sự kiện tranh.

- 360 khóa kiểm, **0 khóa của rubric approved lệch nguồn**. Khóa duy nhất không có trong nguồn: `sunlight` (PC1-04, rubric còn draft) — alias do PHASE-6 §4.3 duyệt (`reviewedBy: "plan"`), không phải từ tài liệu.
- Deck approved bằng source-check: P1 (P1-02..06 khung câu), P2C, P2N, P2T-03/04, PW01–12 (207), P3-02, P4 (17), P4R-01/03/05, P5B, P5M, P5W, P5D-01/02, P6-01..04. Ghi chú từng deck trong `src/content/speaking-rubrics.json` → `decks`.
- Khóa theo tranh lấy từ entry bank mà tranh trỏ tới (P4-01 goat, P4-03 cow → yes, P4-04 socks → yes, P4-15 chair); P3-02: câu mẫu nguồn "It’s a chair. It’s blue." (tranh B là ghế xanh, khớp dữ liệu bank). Tranh không được "đọc" để lấy khóa.
- `checkSpeakingRubrics` (build) kiểm lại mỗi lần: khóa phải có trong chữ bank mà nó trích (`rubric-dangling-canonical`).
- Mục phân loại cố định theo kế hoạch (`reviewedBy: "plan"`, luôn manual): P1-01 (tên thật, riêng tư), P2T-01/02, P3-05..07, P4R-02/04, P5D-03/04, P6-05, PC3-04.

## 2. Quyết định của change này

- **P4R-05** ("Ask a new question about an animal.", thêm ở 6.0): `role-turn`, `language-only`, khung `Is it a *` (dòng con vật của 4 · Ask and answer). Lý do: bé tự đặt câu hỏi về con vật bé chọn nên không có khóa nội dung; chỉ kiểm cấu trúc câu hỏi. Nằm trong `LEARNER_SPECIFIC` nên không bao giờ `auto`.
- **P4 không tranh** (P4-02, 05–14, 16, 17): language-only (khung câu hoặc câu trả lời ngắn của nguồn), không xác minh sự thật.
- **P3-01/03/04**: dữ liệu chỉ có tên tranh (goat, clock, dress), **không có màu** → `draft` (manual) theo spec "màu không có trong dữ liệu không được tự chấm". Tiêu chí đề xuất: tên (auto) + màu khi chủ dự án bổ sung.
- **Science**: D5 — khái niệm Science chỉ `approved` khi chủ dự án ký → 14/15 câu PC là `draft` (PC3-04 manual theo §4.3). Khái niệm chỉ lấy từ `parentCheck[].refs`; câu nào refs không có ví dụ (PC1-01, PC1-02, PC2-01, PC2-02) là `manual-context` (`needs-data`).
- **Luật "you" đơn lẻ**: transcript chỉ gồm "you"/"thank you"/"bye"/filler → `uncertain` (`LONE_FILLER`), không bao giờ verified/partial (cả hai model Whisper ra "you" khi im lặng/ồn — bench 6.1).
- **Tự sửa** ("red, no, blue"): `uncertain` (`SELF_CORRECTION`) — chưa có parser đã kiểm cho tự sửa (§6.1).

## 3. Cần duyệt (task 5.3 — chủ dự án ký)

Cách ký: đánh `[x]` ở cột **Ký** (ghi chú nếu sửa đề xuất). Agent sau đó đổi `status: "approved"`, `reviewedBy: "owner"` (hoặc sửa tiêu chí) trong `src/content/speaking-rubrics.json`. Mục chưa ký giữ nguyên: rubric `draft` = Parent check, alias `draft` không được dùng.

"Tác động khi ký" chỉ là phần rubric. Kết quả AI chỉ hiện khi họ câu có cohort trong `src/speaking/policy.json` (hiện có: colour (base), number, picture, language — desktop WASM, mức pilot tổng hợp); họ `word` và `science` **chưa có cohort**, nên ký xong vẫn là "I couldn't check that." cho tới khi hiệu chỉnh mở cohort. Cờ Coach vẫn tắt (`enabled: false`).

| # | Item · câu hỏi (app) | Đề xuất khi ký (kiểu · đáp án / alias) | Nguồn | Tác động khi ký | Ký |
|---|---|---|---|---|---|
| 1 | P3-01 · "What is it? What colour is it?" (tranh dê) | picture-facts · auto · tên `goat` + **màu do chủ dự án cung cấp** (dữ liệu không có màu); hoặc chỉ tên | P / 2 · Look, name and describe / A; bank `describe[0].label = goat`, không có `example` | Hôm nay Parent check. Ký có màu: "A goat. White and brown." → verified, "Goat" → partial (hỏi "What colour is it?"). Ký chỉ tên: "Goat" → verified (họ picture có cohort) | [ ] |
| 2 | P3-03 · như trên (tranh đồng hồ) | như #1 · tên `clock` + màu | P / 2 · Look, name and describe / C | như #1 | [ ] |
| 3 | P3-04 · như trên (tranh váy) | như #1 · tên `dress` + màu | P / 2 · Look, name and describe / D | như #1 | [ ] |
| 4 | P6-01 · "Girl • horse" | picture-facts · thêm sự kiện tương đương `the girl is on a horse` | PHASE-6 §4.4 (không có trong DOCX; DOCX: "She’s riding a horse. The horse is brown.") | "The girl is on a horse." → verified (hôm nay: uncertain). "The horse is black." vẫn bị chặn | [ ] |
| 5 | PW02-06 · Look and say (mum / mother) | alias `mummy`, `mom` | DOCX 2A Family and friends/6 chỉ có "mum / mother" | "mummy"/"mom" được tính như mum (họ word chưa có cohort → vẫn uncertain) | [ ] |
| 6 | PW02-07 · Look and say (dad / father) | alias `daddy` | DOCX 2A Family and friends/7 chỉ có "dad / father" | như #5 | [ ] |
| 7 | P2C-11 · "What colour is it?" (grey) | alias `gray` (chính tả Mỹ) | DOCX 1 · Colours: "grey"; §4.1 cho phép grey/gray khi duyệt theo bài | "gray" (Whisper hay viết) → verified như grey (cohort colour của base) | [ ] |
| 8 | P2T-03 · "Try: My favourite colour is …" | khung thêm `My favorite color is *` (chính tả Mỹ) | DOCX 1 · Your turn: "My favourite colour is …" | Whisper viết "favorite color" → language pass (hôm nay: uncertain). Cần agent thêm khung vào tệp phủ | [ ] |
| 9 | PC1-01 · "Name one living thing and one non-living thing." | concept-set 2 nhóm (living / non-living) · **cần danh sách** | S Parent Check/p20; refs chỉ định nghĩa, không ví dụ (S1B chỉ có tranh) | Có danh sách → tự chấm theo nhóm (thiếu một nhóm = partial). Không có → Parent check mãi | [ ] |
| 10 | PC1-02 · "Name one animal and one plant." | concept-set 2 nhóm (animal / plant) · **cần danh sách** | S Parent Check/p20; refs: "like a fish", "like a tree" | như #9 | [ ] |
| 11 | PC1-03 · "Name four plant parts." | concept-set `roots, stem, leaf, flower`, đủ 4; alias `root` (draft)? | S Parent Check/p20 → refs remember (roots, stem, leaf, flower) | "flower, leaf, roots, stem" → verified; "stem, roots, flower" → partial (họ science chưa có cohort → uncertain) | [ ] |
| 12 | PC1-04 · "What do plants need to grow well?" | concept-set `light` (+ `sunlight`, đã duyệt theo §4.3), `water`, đủ 2; alias `the sun` (draft)? | S Parent Check/p20 → fact "Plants need light and water to grow well." | "Sunlight and water" → verified; "Light but not water" → partial | [ ] |
| 13 | PC1-05 · "Which part takes in water?" | exact-concept `roots` (sai: stem, leaf, flower); alias `root`? | S Parent Check/p20 → "roots — Take in water from the soil." | "roots" → verified; "stem" → ứng viên sai (uncertain khi chưa cho retry) | [ ] |
| 14 | PC2-01 · "Name two sound sources." | concept-set 2 khái niệm · **cần tập**: dùng S2B (bell, radio, piano, phone, cat)? | S Parent Check/p20; refs chỉ định nghĩa "sound source" | Có tập → "bell, radio" verified, "bell, bell" = 1 → partial. Không → Parent check | [ ] |
| 15 | PC2-02 · "Name a loud sound and a quiet sound." | concept-set loud + quiet · **cần tập**: S2D (thunder, a loud alarm, a big drum / a whisper, soft footsteps, a quiet ticking clock)? | S Parent Check/p20; refs chỉ định nghĩa loud/quiet | Có tập → ghép đúng nhóm mới verified. Không → Parent check | [ ] |
| 16 | PC2-03 · "What do we use to hear?" | exact-concept `ears`; alias `ear`? | S Parent Check/p20 → "We hear sounds with our ears." | "our ears" → verified | [ ] |
| 17 | PC2-04 · "What happens to sound as you move far away?" | exact-concept `quieter` (sai: louder); alias `less loud` (§4.3)? | S Parent Check/p20 → fact "… quieter far away." | "It gets quieter." → verified; "louder" → ứng viên sai | [ ] |
| 18 | PC2-05 · "How can we protect our ears?" | exact-concept `turn it down` (sai: turn it up very loud); thêm `turn the sound down`, `move away`? | S Parent Check/p20 → "To be safe: turn it down" | "Turn it down." → verified; "cover your ears" → uncertain trừ khi thêm | [ ] |
| 19 | PC3-01 · "Name four materials." | concept-set 8 chất liệu (stone / rock là một), đủ 4 | S Parent Check/p20 → remember (wood, plastic, metal, paper, glass, fabric, rubber, stone / rock) | "metal, plastic, rubber, stone" → verified; "wood, wood, glass, paper" → 3, partial | [ ] |
| 20 | PC3-02 · "What is your T-shirt made of?" | personal-pattern `made of *` · language-only (không đoán chất liệu) | S Parent Check/p20; §4.3 language-only/parent | "It’s made of cotton." → language pass (cohort language) | [ ] |
| 21 | PC3-03 · "Name something hard and something soft." | concept-set hard: `rock`, soft: `cotton` (1 + 1); thêm ví dụ? | S Parent Check/p20 → "hard … (rock) · soft … (cotton)" | "Rock is hard and cotton is soft." → verified; "Rock is hard." → partial; ví dụ khác → uncertain | [ ] |
| 22 | PC3-05 · "What does reuse mean?" | concept-set `use` + `again`; thêm "using it again", ví dụ reuse? | S Parent Check/p20 → "reuse — Use something again." | "Use it again." → verified; "Throw it away." → uncertain | [ ] |

## 4. Fixture u033 (P4-04, đã sửa trong verify)

`fixtures/voice/utterances.json` `u033` "No, they aren’t." cho P4-04 ("Are they socks?") từng gắn nhãn *correct*. Thẻ P4-04 trong app hiện tranh PW05-11 (socks) — `src/content/practice.ts` dòng P4 lấy `image` của entry — nên khóa từ dữ liệu là **yes**; "No, they aren’t." sai với tranh. Đã đổi nhãn fixture thành `incorrect` (chữ giữ nguyên, tệp wav không đổi); luật không đổi. `coverage.test.ts` lấy nhãn từ tệp fixture (không từ ảnh chụp bench), nên bảng hiệu chỉnh hết "rule error" ở họ `qa`. (Mã P4 của PHASE-6 §4.4 lệch một số so với app: "P4-04 Yes, I have" của kế hoạch là P4-05 của app.)
