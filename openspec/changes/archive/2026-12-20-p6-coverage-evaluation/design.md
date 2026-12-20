# Design

## Context

- Bank Speaking `src/content/practice/speaking.json` (`contentVersion: practice-2`): `about` (P1, q/a), `colours` (P2C text+hex), `numbers` (1–20), `yourTurn` (P2T), `groups` (PW01–12, entries text+image), `describe` (P3-01..04 label, P3-02 có `example` "It’s a chair. It’s blue."), `pointTo` (P3-05..07 gia đình/quần áo/phòng), `patterns` (P4, q/a, có `image` trỏ entry PW), `activities` (P4R), `sounds` (P5B chữ cái + từ PW), `plurals` (P5M one/many), `positions` (P5W cụm giới từ), `compare` (P5D, a có câu hoặc `listen`), `pictures` (P6 A–D, `example` hai câu), `newPicture` (P6-05), `starters`. Science `science.json`: `parentCheck` (PC1–3, q + `refs` tới `remember`/`facts`/`exercises`).
- Inventory 6.0: 320 item = baseline §4.1 (P4R-05 thêm ở 6.0, `baselineDiff()` rỗng). Harness 6.1 lưu transcript của fixture tổng hợp (dev/held-out).

## Goals / Non-Goals

**Goals:** mỗi item có rubric phân loại; đáp án suy ra xác định từ dữ liệu; bộ chấm thuần, test được; không false pass ở phủ định/slot đảo.

**Non-Goals:** giao diện (6.5); lưu kết quả (6.6); chỉ tiêu giọng trẻ thật (6.7); LLM chấm câu mở (§2.2 hoãn).

## Decisions

### D1. Rubric = hàm của bank + tệp phủ đã duyệt

`buildRubrics(lessons, overlay)` dựng `SpeakingRubric` cho mọi item inventory. Phần máy làm (từ bank, không người chọn): khóa màu, số, từ PW, số nhiều, cụm vị trí, câu trả lời mẫu của P4/P5D/P6, ảnh trỏ entry. Phần người duyệt nằm trong `src/content/speaking-rubrics.json`:

```json
{ "rubricVersion": "p6-r1",
  "items": { "PC1-04": { "kind": "concept-set", "mode": "auto", "status": "approved", "reviewedBy": "source-check", "sourceRef": "S · Parent Check/p20",
                          "concepts": [{ "id": "light", "aliases": ["light", "sunlight", "the sun"] }, { "id": "water", "aliases": ["water"] }], "minDistinct": 2 } },
  "aliases": { "grey": ["grey", "gray"], "mum": ["mum", "mummy", "mother"] } }
```

Mỗi alias/câu tương đương có lý do (`sourceRef` hoặc ghi chú duyệt), không lấy từ ASR, không lấy từ tên tệp/alt/lời đọc (§1.3, §4.4). Kind và criteria là union phân biệt (không `eval`, không mã tuỳ ý). Lý do: CLAUDE.md "Build … dynamically from source data … exactly one valid key (or an accepted-answers list)"; người duyệt chỉ phải xem phần không suy ra được.

### D2. Phân loại theo deck (từ §4.1, §4.3 và dữ liệu thật)

| Deck | Kind / mode | Ghi chú |
|---|---|---|
| P1-01 | `manual-context` (private) | tên thật: Speak together/private practice, không ASR, không lưu text (§7.4, B13) |
| P1-02..06 | `personal-pattern` / language-only | kiểm cấu trúc ("I'm …", "I like …", "Yes, I have." / "No, I haven't.", "I can …"), không xác minh sự thật cá nhân |
| P2C (11) | `exact-concept` / auto | khóa = `colours[].text`; alias grey/gray; mẫu "it's X", "the colour is X"; có màu khác bị phủ định ("not red, blue") → không verified (B02) |
| P2N (20) | `number` / auto | `expectedNumber = n`; chữ ↔ số 1–20; thirteen ≠ three (B03) |
| P2T (4) | `manual-context` hoặc language-only | đồ thật/sở thích (P2T-03/04 language-only "My favourite colour is …", "I like …") |
| PW01–12 (207) | `exact-concept` / auto | khóa = `entries[].text` (cụm dài giữ nguyên, vd "listening to music"); mạo từ a/an/the; homonym giữ ngữ cảnh deck (mouse, rubber); alias chỉ qua tệp phủ |
| P3-01..04 | `picture-facts` (tên auto + màu) | tên = `label`; màu chỉ có trong dữ liệu cho P3-02 (blue) → P3-01/03/04 phần màu language-only cho tới khi chủ dự án thêm màu từ nguồn (mục "Cần duyệt"); thiếu màu → partial chỉ khi màu có trong dữ liệu |
| P3-05..07 | `manual-context` / language-only | gia đình, quần áo, phòng thật |
| P4 (17) | `closed-polarity` khi có `image` (khóa yes/no từ `entry(image).text` so với vật hỏi), `exact-concept` khi câu hỏi "What's this?" có ảnh, `personal-pattern` language-only cho câu hỏi về bé | không ảnh + "What are these?" → language-only |
| P4R (5) | P4R-01 `role-turn` language-only ("Yes, please." / "No, thank you."), P4R-02 `manual-context` (mime), P4R-03 language-only, P4R-04 manual | P4R-05 (thêm ở 6.0: "Ask a new question about an animal.", mẫu "Is it a cow? Yes, it is. / No, it isn’t.", không tranh): chọn kind ở change này (gợi ý language-only, câu hỏi tự đặt nên không có khóa nội dung) |
| P5B (4) | `concept-set` / auto cho các từ đã liệt kê | đếm từ đích khác nhau; "another word" → language-only; **không** xác minh âm đầu (§4.1) |
| P5M (8) | `exact-concept` (dạng số nhiều) / auto | khóa = `many`; "two feet"/"feet" đúng; "two foots" → candidate retry chỉ khi policy cho phép, nếu không thì uncertain (B05) |
| P5W (7) | `ordered-slots` / language-only | cục tẩy thật: micro không thấy vị trí (B09); chỉ kiểm cụm giới từ khớp `positions[i]` như luyện ngôn ngữ |
| P5D-01, 02 | `ordered-slots` / auto | slot (A:1 sheep, B:2 sheep), (C:happy, D:sad) từ câu mẫu; đảo nhóm → không verified (B08) |
| P5D-03, 04 | `manual-context` | đồ thật |
| P6-01..04 | `picture-facts` / auto | facts = các câu `pictures[].example` (vd riding-horse, horse-brown); ≥ 1 fact đúng, không mâu thuẫn → verified; câu tương đương chỉ khi duyệt ("The girl is on a horse") |
| P6-05 | `manual-context` | tranh tự chọn (B09) |
| PC1–3 (15) | theo bảng §4.3 | khái niệm lấy từ `refs` (remember/facts/exercises) của `parentCheck`; PC3-02 language-only/parent; PC3-04 manual (B12); PC2-02, PC3-03, PC3-05 ví dụ ngoài tập duyệt → uncertain/Needs review |

Mặc định mọi rubric là `draft` → `manual`, chỉ thành `approved` khi qua duyệt (D5).

### D3. Chuẩn hoá (§6.1 bước 1)

NFKC, chữ thường, nháy cong → thẳng, tách token, bỏ dấu câu không mang nghĩa, contraction theo ngữ cảnh (`she's riding` → `she is riding`, `she's got` → `she has got`, `it's` → `it is`, `don't` → `do not`, `isn't` → `is not`), số chữ ↔ số 1–20, grey/gray theo alias, bỏ filler `um/uh/er/erm` khi đứng riêng. Giữ phủ định, thứ tự, số nhiều, cụm giới từ nhiều từ. Không sửa từ gần âm. Tự sửa có hai đáp án trái nhau ("red… no, blue") → `uncertain` (chưa có parser đã test). Raw transcript chỉ ở RAM.

### D4. Bộ chấm và thứ tự kết quả

`evaluate(evidence, rubric, ctx): SpeakingAssessment` thuần (không worker, không DOM, không storage, không thời gian). Thứ tự: evidence không usable hoặc khác `ctx.expected` → `technical-error`/`uncertain`; rubric `manual` hoặc `privatePrompt` → `parent-required`; `language-only` → chỉ grammar, scope `language-only`; khớp theo kind với ranh giới token (không thấy "ear" trong "pear"), cụm dài trước (`in front of` trước `in`, `next to` trước `to`), phạm vi phủ định (khái niệm nằm trong mệnh đề phủ định không được tính — "light but not water" chỉ có light), vai/slot/thứ tự, đếm khái niệm khác nhau (alias không nhân đôi — "wood, wood, glass, paper" = 3); content `correct/partial/incorrect/unknown/not-applicable` và grammar `acceptable/needs-model/unknown/not-required` tách riêng; `requiresFullSentence` thiếu động từ "is" → grammar `needs-model` + gợi ý một ý (B07). Không WER, edit distance, likelihood làm điểm (§6.1 bước 3). `pronunciation: null` luôn.

`policy.ts`: verdict cuối = `guard(raw, cohort)`. Cohort = (modelId, family của rubric, lớp thiết bị) có trong `policy.json` `cohorts` với `allow: ['verified','partial']` hoặc thêm `'retry'`. Không có cohort → `verified/partial/retry` thành `uncertain` ("I couldn't check that."). `retry` chỉ khi cohort cho phép (false rejection đã đo); không thì wrong candidate → `uncertain` (§6.1 bước 4). `feedbackKey` lấy từ catalog `feedback.ts` (chữ đúng bảng §3.4 và lời theo thẻ đã duyệt), tối đa một gợi ý chính và một hành động.

### D5. Duyệt rubric

1. Máy: mọi rubric suy từ khóa bank (P2C, P2N, PW, P5M, P5D-01/02, P6-01..04 facts, P4 có ảnh) được kiểm đối chiếu bản gốc (`docs/*.pdf`, `docs/*.docx`) bởi agent khi áp: `reviewedBy: "source-check"`, `status: approved` nếu khóa trùng nguồn từng chữ; sai → giữ `draft` và ghi lý do.
2. Người: `review.md` xuất bảng (itemId, kind, mode, ví dụ đúng/sai, alias) cho chủ dự án; mục chưa có chữ ký vẫn có thể dùng ở mức đã duyệt bằng máy; alias/câu tương đương/khái niệm Science chỉ thành `approved` khi chủ dự án đánh dấu (task thủ công 5.3). Lý do: §4.2 "Rubric draft mặc định manual cho đến khi đạt review"; khóa trùng nguồn từng chữ đáp ứng CLAUDE.md "derivable deterministically", phần còn lại cần mắt người.

### D6. Hiệu chỉnh trên dữ liệu tổng hợp chỉ mở mức `pilot`

Chạy transcript held-out của harness 6.1 qua bộ chấm; tính precision verified, false rejection, coverage theo họ (màu, số, từ PW, số nhiều, P6, PC). Họ đạt §11.1 trên tập tổng hợp → `cohorts` với `evidence: "synthetic"`, `allow: ['verified','partial']` (chưa `retry`). Đây là mức cho pilot gia đình (§12 Rollout bước 2), không phải chứng nhận; `p6-verification-pilot` thay bằng số đo giọng thật và quyết định `retry`. Không hạ ngưỡng để qua.

## Risks / Trade-offs

- [Câu đúng ngoài alias bị "I couldn't check that." nhiều] → đúng chủ ý (§6.1 bước 4); pilot ghi lại để thêm alias có duyệt.
- [Hiểu sai phạm vi phủ định trong câu dài] → câu có phủ định phức tạp → uncertain; fixture B06, B12.
- [Màu tranh P3 không có trong dữ liệu] → không suy từ ảnh; chờ chủ dự án.
