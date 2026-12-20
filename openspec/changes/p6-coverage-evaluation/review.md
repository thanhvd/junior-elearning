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

Đánh dấu `[x]` + ghi chú; agent sau đó đổi `status: "approved"`, `reviewedBy: "owner"` (hoặc sửa tiêu chí) trong `src/content/speaking-rubrics.json`. Mục chưa ký giữ nguyên mức (manual / alias không dùng).

| # | Item | Đề xuất (kind · mode khi ký) | Ví dụ đúng | Ví dụ sai / ngoài tập | Cần chủ dự án | Ký |
|---|---|---|---|---|---|---|
| 1 | P3-01 goat | picture-facts · auto | "A goat. White and brown." (nếu màu được xác nhận) | "Goat" → partial khi có màu | Màu của tranh từ nguồn (dữ liệu không có) — hoặc đồng ý chỉ chấm tên | [ ] |
| 2 | P3-03 clock | picture-facts · auto | "It’s a clock." + màu | — | Như trên | [ ] |
| 3 | P3-04 dress | picture-facts · auto | "It’s a dress." + màu | — | Như trên | [ ] |
| 4 | P6-01 | thêm sự kiện tương đương | "The girl is on a horse." | "The horse is black." (mâu thuẫn, đã chặn) | Duyệt câu tương đương (§4.4) | [ ] |
| 5 | PW02-06 / PW02-07 | alias | mum, mother / dad, father (đã có trong nguồn, approved) | mummy, mom, daddy (draft) | Có nhận mummy / mom / daddy không | [ ] |
| 6 | P2C-11 | alias | grey | gray (draft) | Whisper hay viết "gray" (bench: "grey" → "Great"); nhận chính tả Mỹ? | [ ] |
| 7 | P2T-03 | khung câu | "My favourite colour is red." | Whisper viết "favorite color" → hiện là uncertain | Nhận chính tả Mỹ favorite/color trong khung câu? | [ ] |
| 8 | PC1-01 | concept-set (living / non-living) · auto | — | — | Danh sách vật sống / không sống (refs không có ví dụ; S1B chỉ có tranh) | [ ] |
| 9 | PC1-02 | concept-set (animal / plant) · auto | — | — | Danh sách động vật / cây (refs: "like a fish", "like a tree") | [ ] |
| 10 | PC1-03 | concept-set roots, stem, leaf, flower; min 4 · auto | "flower, leaf, roots, stem" | "stem, roots, flower" → partial | Ký; alias "root" (draft)? | [ ] |
| 11 | PC1-04 | concept-set light, water; min 2 · auto | "Sunlight and water" | "Light but not water" → partial | Ký; "the sun" (draft)? | [ ] |
| 12 | PC1-05 | exact-concept roots · auto | "roots" | "stem" → wrong candidate | Ký; "root"? | [ ] |
| 13 | PC2-01 | concept-set (2 sound sources) · auto | — | "bell, bell" = 1 | Dùng S2B (bell, radio, piano, phone, cat) làm tập? | [ ] |
| 14 | PC2-02 | concept-set loud + quiet · auto | — | — | Ví dụ loud/quiet: dùng S2D (thunder, a loud alarm, a big drum / a whisper, soft footsteps, a quiet ticking clock) + drill / quiet reading? | [ ] |
| 15 | PC2-03 | exact-concept ears · auto | "our ears" | "ear" (draft alias) | Ký; "ear"? | [ ] |
| 16 | PC2-04 | exact-concept quieter (≠ louder) · auto | "It gets quieter." | "louder" → wrong | Ký; "less loud" (§4.3, draft)? | [ ] |
| 17 | PC2-05 | exact-concept turn it down (≠ turn it up very loud) · auto | "Turn it down." | "move away", "cover your ears" → uncertain | Ký; thêm "turn the sound down", "move away"…? | [ ] |
| 18 | PC3-01 | concept-set 8 materials (stone / rock một khái niệm); min 4 · auto | "metal, plastic, rubber, stone" | "wood, wood, glass, paper" → 3, partial | Ký | [ ] |
| 19 | PC3-02 | personal-pattern "made of *" · language-only | "It’s made of cotton." | — (không đoán chất liệu) | Ký khung câu | [ ] |
| 20 | PC3-03 | concept-set hard: rock, soft: cotton · auto | "Rock is hard and cotton is soft." | "Rock is hard." → partial; ví dụ khác → uncertain | Thêm ví dụ hard/soft? | [ ] |
| 21 | PC3-05 | concept-set use + again · auto | "Use it again." | "Throw it away." → uncertain | Ký; "using it again", ví dụ reuse? | [ ] |

Ghi chú cho fixture 6.1: `u033` "No, they aren’t." gắn nhãn *correct* cho P4-04 ("Are they socks?"), nhưng tranh của P4-04 là PW05-11 socks nên bank cho khóa **yes** → bộ chấm coi là ứng viên sai (bảng hiệu chỉnh ghi "rule error" ở tập dev, họ `qa`). Đây là khác biệt nhãn fixture, không đổi luật; chủ dự án quyết định sửa nhãn fixture hay không.
