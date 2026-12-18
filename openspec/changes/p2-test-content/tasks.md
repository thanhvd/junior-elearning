# Tasks

## 1. Mô hình nội dung và Discovery Garden (1,5–2 giờ)

- [x] 1.1 Mở rộng `src/content/types.ts` theo design D1–D2 (`title`, `timeLimitMin?`, `soundCheck?`, `notAssessed?`, `section`, `image?`, `example?`, ví dụ match/colour không vùng chạm, `ChoiceGroup`, `WriteGroup`, `SpellGroup` nhiều ý với `join` và thẻ `text`, `Source.doc` có `'M1'`); chuyển `discovery-garden.json` sang `section` English/Science, `title`, Spell 1 ý, tăng `contentVersion`; sửa `session.ts`, `scoring.ts`, `attempts.ts`, `games.tsx` (Spell đọc `items[0]`) cho hình dạng mới; xác nhận `tsc -b`, `npm test` và toàn bộ e2e Phase 1 vẫn qua không sửa kịch bản
- [x] 1.2 Thêm `upgradeDraft(d, content)` (design D3) và gọi khi đọc bản nháp trong `enter()`; xác nhận `session.test.ts`: bản nháp có `answers.spell = ['t1','t2']` thành `{ [itemId]: ['t1','t2'] }`, các nhóm khác và `attemptId` không đổi, bản nháp đã mới thì trả nguyên đối tượng

## 2. Chấm và cập nhật bản nháp cho dạng mới (1,5–2 giờ)

- [x] 2.1 Viết hàm ghép thẻ (`letters` có ô cố định, `words` bỏ khoảng trắng trước dấu câu) và `itemStatus` cho `choice`, `write`, `spell` theo bảng D5; `score()` trả `sections`; `Results.tsx` đọc `sections`, fallback `subjects` cho bản ghi cũ; xác nhận `scoring.test.ts`: `T-shirt` từ T,s,h,i,r,t đúng; hai thẻ t của `tent` đổi chỗ vẫn đúng; "What is she wearing?" đúng; `b__ts` với "o" trống, "oo" đúng, "oa" sai; " Wood " đúng, "wod" sai, "  " trống; M2.R3.03 ✗ + M2.R3.05 ✓ đúng, đảo lại sai (T19); Discovery Garden vẫn 15/15 và 7/15 như P13; e2e P17 (bản ghi cũ) vẫn qua
- [x] 2.2 Thêm hành động `set`/`clear` cho `choice` (từ chối phương án lạ, từ chối phương án đã dùng ở ý khác khi `unique`), `type` cho `write` (lọc chữ cái, chữ thường, cắt theo số chỗ trống; không mask cắt 24 ký tự; chuỗi rỗng xóa khóa), `itemId` cho hành động thẻ; `buildRecord` có chữ dòng cho dạng mới; xác nhận `session.test.ts` và `attempts.test.ts`: chọn "C. I’m making a puppet." cho câu 1 rồi chọn lại cho câu 2 khi `unique` → bản nháp không đổi; gõ "O-o!" cho `b__ts` → lưu "oo"; gõ "ooo" → "oo"; đặt thẻ thứ 7 cho ý 6 thẻ bị từ chối; dòng kết quả "3. The dog is under the bridge. · ✓" / "Answer · ✓" và "Question 1 · boots"

## 3. Tài nguyên Phase 2 (1–1,5 giờ)

- [x] 3.1 Viết `scripts/extract-phase2-assets.mjs` theo bảng D4 (đọc đối tượng `media` của `docs/PHASE-2.html`, ghi tranh, copy hai MP3 gốc Mock 1, ghi `sound-check.mp3`, in kích thước từng tranh), thêm script `extract-assets:p2` trong `package.json`, chạy và commit `public/content/{mock-test-1,mock-test-2,science-mini-test}/` cùng `public/content/sound-check.mp3`; xác nhận script in đủ 68 tranh (Mock 1: 25, Mock 2: 25, Science: 18) với kích thước như bảng nguyên mẫu (`a1` 870×934, `a2` 1152×412, `farm` 1012×438) và hai MP3 có kích thước bằng tệp gốc trong `docs/`
- [x] 3.2 Xem từng tranh vừa trích (mở ảnh) để chắc không có logo, chữ tiếng Việt hay đáp án in sẵn ngoài ví dụ của đề (T02 phần tranh); ghi danh sách tranh đã xem và vấn đề gặp (nếu có) vào cuối tệp này

## 4. Ba bộ nội dung và kiểm tra build (3–3,5 giờ)

- [x] 4.1 Mở rộng `checkContent` theo design D8 (kiểm tra `choice`, `write`, `spell` nhiều ý, ví dụ không vùng chạm; bỏ kiểm tra "đủ bốn dạng" khỏi hàm, chuyển vào test Discovery Garden); thêm ca lỗi vào `content.test.ts`: khóa ngoài phương án, `unique` có hai khóa trùng, mẫu `b__ts` với khóa `bats`, `tent` thiếu một thẻ t, cụm từ không ghép được câu, khóa vật liệu ngoài ngân hàng từ, ví dụ M1 nối tên có tên trong khóa; xác nhận mỗi ca nêu đúng mã ý/nhóm
- [x] 4.2 Viết `mock-test-1.json` (9 nhóm, 48 ý, mã `M1.L1.01`…`M1.R7.05`, tiêu đề in trên đề, câu hướng dẫn một thao tác, ví dụ, tọa độ D4, `timeLimitMin: 40`, `soundCheck`); xác nhận test ma trận: 9 nhóm, số ý [5,5,8,5,5,5,5,5,5], Listening 10, Reading & Writing 38, trình tự type `match, colour, choice, spell, choice, write, spell, choice, choice`, khóa từng ý đúng bảng PHASE-2 §3.1 (gồm năm câu chuẩn M1.R5, M1.R6 = C, E, A, F, B theo nhãn, M1.R7 = NO, NO, YES, YES, NO), D không chọn được ở M1.R6, `keyAnswers` cho 48/48
- [x] 4.3 Viết `mock-test-2.json` (8 nhóm, 43 ý, nghe chép từ Discovery Garden bỏ `clip`, `notAssessed: ['Speaking']`) và `science-mini-test.json` (8 nhóm, 30 ý, không `timeLimitMin`, không `soundCheck`, nhãn cây chép từ Discovery Garden); xác nhận test ma trận: Mock 2 số ý [5,5,8,5,5,5,5,5], Listening 10, Reading & Writing 33, không có nhóm `spell` `words`, M2.R3 = ✓, ✓, ✗, ✓, ✓, M2.R5 ví dụ "Are you planting seeds? → Yes, I am!" và "Yes, I am!" không chọn được; Science số ý [3,2,4,7,4,4,4,2], Living things 9, Sound 11, Materials 10, khóa đúng PHASE-2 §3.3; nhóm nghe M2.L1 dùng Track 07 + lớp học (T03); `keyAnswers` cho 43/43 và 30/30; các ca §5.2: 39/48 (8 + 31), 41/43 (9 + 32), 24/30 (8 + 9 + 7), nộp trống 48/43/30 ý trống
- [x] 4.4 Thêm test tệp thừa (design D8): mọi tệp dưới `public/content/` được ít nhất một bộ tham chiếu; xác nhận tạo tạm một tệp `public/content/mock-test-1/unused.png` làm test thất bại với đường dẫn đó, xóa đi thì qua; `npm run build` qua

## 5. Kiểm tra tích hợp

- [x] 5.1 Chạy `npm run build` và toàn bộ e2e Phase 1 (Chromium + WebKit); kiểm tra `dist/content/` có đúng các thư mục `discovery-garden`, `mock-test-1`, `mock-test-2`, `science-mini-test` và `sound-check.mp3`, không có tệp nào từ `docs/` hay bản nén `track0–3`
- [ ] 5.2 **Thủ công, không chặn:** phụ huynh xem lại quyết định công bố ở design D9, nghe `sound-check.mp3` để xác nhận không chứa đáp án, và đối chiếu tranh M1.R3.05 với đề giấy; ghi kết quả vào cuối tệp này

## Ghi chú task 3.2 · Xem tranh (19/12/2026)

Đã xem cả 68 tranh qua bảng ảnh (contact sheet) dựng bằng Playwright:

- `mock-test-1/`: `street.jpg`, `objects.jpg`, `beach.jpg`, `r1-1..8.png`, `r2-1..5.png`, `r3-1..4.png`, `r4-1..5.png`.
- `mock-test-2/`: `r1-1..8.jpg`, `r2-1..5.jpg`, `r3-1..5.jpg`, `r4-1..5.jpg`, `r5-clues.jpg`, `farm.jpg`.
- `science-mini-test/`: fish, rock, cat, tree, lion, television, chair, bird, water-bottle, car, phone, can, t-shirt, cup, socks, plastic-bag, bent, twisted.

Kết quả: không có logo, không có chữ tiếng Việt, không có đáp án in sẵn ngoài ví dụ của đề. Ghi nhận:

- `street.jpg` có đường nối ví dụ Nick in sẵn; `objects.jpg` có ngôi sao vàng ví dụ in sẵn (đúng D1).
- `r5-clues.jpg` là bảng câu hỏi–trả lời của đề, có đường nối ví dụ "Are you planting seeds? → Yes, I am!"; không có đáp án câu 1–5.
- Ba tranh Science có chữ tiếng Anh từ sổ ôn tập: "tin can" (`can.jpg`), "cotton T-shirt" (`t-shirt.jpg`), "water" (`water-bottle.jpg`). Không phải khóa (khóa là metal, fabric, No), giữ như tài liệu gốc.
- `class`, `trucks`, `plant` trong nguyên mẫu trùng byte với tệp Phase 1 (đã kiểm), nên Mock 2 và Science dùng lại tệp `discovery-garden/`.

