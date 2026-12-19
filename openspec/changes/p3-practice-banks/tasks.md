# Tasks

## 1. Mô hình thẻ luyện tập và chọn nhiều (1,5–2 giờ)

- [ ] 1.1 Mở rộng `src/content/types.ts` theo design D3, D6 (`Source.doc` có `'E'`, `ChoiceGroup.multi?`, `ChoiceGroup.passage?`, `OralCard`, `PracticeCard`, `Lesson`, `PracticeRound`); `checkContent` kiểm tra `multi` (mọi phần khóa thuộc phương án, ≥ 2 phần) và nâng giới hạn thẻ `spell` lên 10; xác nhận `tsc -b`, `npm test` và e2e Phase 1–2 qua không sửa kịch bản, ba đề và Discovery Garden giữ nguyên `contentVersion`
- [ ] 1.2 Thêm ca vào `scoring.test.ts` và `content.test.ts`: "radio + mobile phone" đúng; "radio" sai; "radio + mobile phone + drum" sai; không chọn là trống (QA07); khóa "radio + television" làm `checkContent` báo mã ý; `spell` 8 thẻ của `trousers` qua kiểm tra; xác nhận các ca qua

## 2. Tài nguyên Phase 3 (1,5–2 giờ)

- [ ] 2.1 Viết `scripts/extract-phase3-assets.mjs` theo design D9 (đọc `media` + `decks` của `docs/PHASE-3.html`, bỏ trùng byte, dùng lại `discovery-garden/goat.jpg`, ghi `public/content/practice/{mã}.{ext}`, in khóa → tệp → kích thước), thêm `extract-assets:p3` vào `package.json`, chạy và commit `public/content/practice/`; xác nhận script in 366 khóa, 22 bản trùng nội bộ, 1 bản trùng tệp cũ, số tệp ghi ra = 343, không tên tệp nào chứa chữ của mục (so với danh sách chữ trong ngân hàng)
- [ ] 2.2 Dựng contact sheet (Playwright hoặc trang HTML tạm ngoài `public/`) đặt mã + chữ mục cạnh từng tranh, xem hết để chắc tranh khớp mục, không có logo trường, chữ tiếng Việt hay đáp án in sẵn; ghi danh sách đã xem và vấn đề gặp (nếu có) vào cuối tệp này

## 3. Ba ngân hàng (4–5 giờ)

- [ ] 3.1 Viết `src/content/practice/speaking.json` theo design D2 từ DOCX P (đọc bằng `unzip -p` + `sed`): 6 câu cá nhân, 11 màu (kèm mã màu hiển thị), số 1–20, Your turn, 12 nhóm 207 ô (tranh theo D9), 4 tranh "Look, name and describe" (chỉ chair có ví dụ), 3 vế "Now point to other things…", 15 dòng mẫu câu nguyên văn, 3 hoạt động mini + "Make your own questions…", 4 nhóm âm đầu, 8 cặp số nhiều, 7 vị trí, so sánh A/B, C/D và hai nhiệm vụ, 4 tranh P6 + khung câu, `contentVersion: "practice-1"`; xác nhận bằng test 4.3 (độ phủ P)
- [ ] 3.2 Viết `src/content/practice/english.json` từ PDF E đọc bằng ảnh (`pdftoppm -r 150`): 77 mục trang 1–4 (chữ, IPA nguyên văn, tranh), phonics, 8 cấu trúc, bài 1–9 trang 5–8 (thứ tự in của từ, thẻ chữ, mask, câu, nhãn A–J, đoạn *On the farm* tách câu và chỉ số câu bằng chứng, câu ví dụ E5), không lưu nghĩa tiếng Việt; xác nhận bằng test 4.3 (độ phủ E, khóa E1–E9) và mỗi IPA khớp `/^\/.+\/$/`
- [ ] 3.3 Viết `src/content/practice/science.json` từ DOCX S: 47 mục Remember (`where` dạng `U1C/p4`), câu "Look and learn", 4 lời nhắc "Say:", bài S1B–S3G (phương án nguyên văn, tranh, khóa), ví dụ S2D, 15 câu Parent Check với `refs` theo bảng D4; xác nhận bằng test 4.3 (độ phủ S, khóa S1B–S3G)

## 4. Mẫu, danh mục, chia lượt và kiểm tra (3–4 giờ)

- [ ] 4.1 Viết `src/content/practice.ts`: các mẫu của design D4, gợi ý/giải thích D5, quy tắc gắn tranh cho thẻ qa, `lessons` (59 bài theo bảng D4), `roundsOf`, `practiceRound(testId)` (D3, D7); xác nhận `practice.test.ts`: dựng hai lần cho kết quả bằng nhau (deep equal); E2-05 có 7 thẻ chữ với hai chữ s mã riêng và tranh của mục `glasses`; E7 có mã 01, 02, 04–08; P3 dê có mẫu "It’s a goat.", ghế có "It’s a chair. It’s blue."; EU có 8 thẻ đóng + bug, fun là thẻ nói; E9-04 giải thích "Lucy feeds the hens."; PC1-05 có "roots — Take in water from the soil."; E5 không có phương án e
- [ ] 4.2 Thêm test ma trận: 59 bài, số thẻ từng bài đúng bảng D4, tổng 624 (Speaking 319, English 174, Science 131), 163 thẻ đóng, 461 thẻ nói; chia lượt PW01 = 6/6/7, PW05 = 7/8/7/8, E4 = 4/5, E7 = 7, tổng 103 lượt; mã lượt `practice-PW01-r1`…; `practiceRound('practice-XX-r9')` trả `null`; xác nhận qua
- [ ] 4.3 Viết `checkPractice` (design D8) và test đối chiếu: danh sách mục PLAN §7 và khóa PHASE-3 §5.2, §6.1 viết lại thành mảng trong test; ca lỗi: bỏ `donkey` và chép `duck` hai lần → nêu cả hai; mục Remember không thẻ nào dùng → nêu mã; thẻ đóng thiếu giải thích → nêu mã thẻ; thẻ qa gắn tranh `cow` cho câu không có "cow" → nêu mã thẻ; mã thẻ trùng giữa hai bài → nêu mã; `checkPractice` trên danh mục thật trả rỗng
- [ ] 4.4 Gộp đường dẫn tranh của mọi lượt vào test tệp thừa; xác nhận thêm tạm `public/content/practice/unused.png` làm test thất bại với đường dẫn đó, xóa đi thì qua; `npm run build` qua và bundle chính không chứa `practice` (app chưa import)

## 5. Kiểm tra tích hợp

- [ ] 5.1 Chạy `npm run build` và toàn bộ e2e (Chromium + WebKit); kiểm `dist/content/practice/` có đúng các tệp ngân hàng tham chiếu, không có tệp nào từ `docs/`
- [ ] 5.2 **Thủ công, không chặn:** phụ huynh xem lại quyết định công bố (design D11), các lệch có chủ ý (D10), bảng mẫu D4 và gợi ý D5; đối chiếu ngẫu nhiên 10 IPA với PDF; ghi kết quả vào cuối tệp này
