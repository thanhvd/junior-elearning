# Tasks

## 1. Mô hình thẻ luyện tập và chọn nhiều (1,5–2 giờ)

- [x] 1.1 Mở rộng `src/content/types.ts` theo design D3, D6 (`Source.doc` có `'E'`, `ChoiceGroup.multi?`, `ChoiceGroup.passage?`, `OralCard`, `PracticeCard`, `Lesson`, `PracticeRound`); `checkContent` kiểm tra `multi` (mọi phần khóa thuộc phương án, ≥ 2 phần) và nâng giới hạn thẻ `spell` lên 10; xác nhận `tsc -b`, `npm test` và e2e Phase 1–2 qua không sửa kịch bản, ba đề và Discovery Garden giữ nguyên `contentVersion`
- [x] 1.2 Thêm ca vào `scoring.test.ts` và `content.test.ts`: "radio + mobile phone" đúng; "radio" sai; "radio + mobile phone + drum" sai; không chọn là trống (QA07); khóa "radio + television" làm `checkContent` báo mã ý; `spell` 8 thẻ của `trousers` qua kiểm tra; xác nhận các ca qua

## 2. Tài nguyên Phase 3 (1,5–2 giờ)

- [x] 2.1 Viết `scripts/extract-phase3-assets.mjs` theo design D9 (đọc `media` + `decks` của `docs/PHASE-3.html`, bỏ trùng byte, dùng lại `discovery-garden/goat.jpg`, ghi `public/content/practice/{mã}.{ext}`, in khóa → tệp → kích thước), thêm `extract-assets:p3` vào `package.json`, chạy và commit `public/content/practice/`; xác nhận script in 366 khóa, 22 bản trùng nội bộ, 1 bản trùng tệp cũ, số tệp ghi ra = 343, không tên tệp nào chứa chữ của mục (so với danh sách chữ trong ngân hàng)
- [x] 2.2 Dựng contact sheet (Playwright hoặc trang HTML tạm ngoài `public/`) đặt mã + chữ mục cạnh từng tranh, xem hết để chắc tranh khớp mục, không có logo trường, chữ tiếng Việt hay đáp án in sẵn; ghi danh sách đã xem và vấn đề gặp (nếu có) vào cuối tệp này

## 3. Ba ngân hàng (4–5 giờ)

- [x] 3.1 Viết `src/content/practice/speaking.json` theo design D2 từ DOCX P (đọc bằng `unzip -p` + `sed`): 6 câu cá nhân, 11 màu (kèm mã màu hiển thị), số 1–20, Your turn, 12 nhóm 207 ô (tranh theo D9), 4 tranh "Look, name and describe" (chỉ chair có ví dụ), 3 vế "Now point to other things…", 15 dòng mẫu câu nguyên văn, 3 hoạt động mini + "Make your own questions…", 4 nhóm âm đầu, 8 cặp số nhiều, 7 vị trí, so sánh A/B, C/D và hai nhiệm vụ, 4 tranh P6 + khung câu, `contentVersion: "practice-1"`; xác nhận bằng test 4.3 (độ phủ P)
- [x] 3.2 Viết `src/content/practice/english.json` từ PDF E đọc bằng ảnh (`pdftoppm -r 150`): 77 mục trang 1–4 (chữ, IPA nguyên văn, tranh), phonics, 8 cấu trúc, bài 1–9 trang 5–8 (thứ tự in của từ, thẻ chữ, mask, câu, nhãn A–J, đoạn *On the farm* tách câu và chỉ số câu bằng chứng, câu ví dụ E5), không lưu nghĩa tiếng Việt; xác nhận bằng test 4.3 (độ phủ E, khóa E1–E9) và mỗi IPA khớp `/^\/.+\/$/`
- [x] 3.3 Viết `src/content/practice/science.json` từ DOCX S: 47 mục Remember (`where` dạng `U1C/p4`), câu "Look and learn", 4 lời nhắc "Say:", bài S1B–S3G (phương án nguyên văn, tranh, khóa), ví dụ S2D, 15 câu Parent Check với `refs` theo bảng D4; xác nhận bằng test 4.3 (độ phủ S, khóa S1B–S3G)

## 4. Mẫu, danh mục, chia lượt và kiểm tra (3–4 giờ)

- [x] 4.1 Viết `src/content/practice.ts`: các mẫu của design D4, gợi ý/giải thích D5, quy tắc gắn tranh cho thẻ qa, `lessons` (59 bài theo bảng D4), `roundsOf`, `practiceRound(testId)` (D3, D7); xác nhận `practice.test.ts`: dựng hai lần cho kết quả bằng nhau (deep equal); E2-05 có 7 thẻ chữ với hai chữ s mã riêng và tranh của mục `glasses`; E7 có mã 01, 02, 04–08; P3 dê có mẫu "It’s a goat.", ghế có "It’s a chair. It’s blue."; EU có 8 thẻ đóng + bug, fun là thẻ nói; E9-04 giải thích "Lucy feeds the hens."; PC1-05 có "roots — Take in water from the soil."; E5 không có phương án e
- [x] 4.2 Thêm test ma trận: 59 bài, số thẻ từng bài đúng bảng D4, tổng 624 (Speaking 319, English 174, Science 131), 163 thẻ đóng, 461 thẻ nói; chia lượt PW01 = 6/6/7, PW05 = 7/8/7/8, E4 = 4/5, E7 = 7, tổng 103 lượt; mã lượt `practice-PW01-r1`…; `practiceRound('practice-XX-r9')` trả `null`; xác nhận qua
- [x] 4.3 Viết `checkPractice` (design D8) và test đối chiếu: danh sách mục PLAN §7 và khóa PHASE-3 §5.2, §6.1 viết lại thành mảng trong test; ca lỗi: bỏ `donkey` và chép `duck` hai lần → nêu cả hai; mục Remember không thẻ nào dùng → nêu mã; thẻ đóng thiếu giải thích → nêu mã thẻ; thẻ qa gắn tranh `cow` cho câu không có "cow" → nêu mã thẻ; mã thẻ trùng giữa hai bài → nêu mã; `checkPractice` trên danh mục thật trả rỗng
- [x] 4.4 Gộp đường dẫn tranh của mọi lượt vào test tệp thừa; xác nhận thêm tạm `public/content/practice/unused.png` làm test thất bại với đường dẫn đó, xóa đi thì qua; `npm run build` qua và bundle chính không chứa `practice` (app chưa import)

## 5. Kiểm tra tích hợp

- [x] 5.1 Chạy `npm run build` và toàn bộ e2e (Chromium + WebKit); kiểm `dist/content/practice/` có đúng các tệp ngân hàng tham chiếu, không có tệp nào từ `docs/`
- [ ] 5.2 **Thủ công, không chặn:** phụ huynh xem lại quyết định công bố (design D11), các lệch có chủ ý (D10), bảng mẫu D4 và gợi ý D5; đối chiếu ngẫu nhiên 10 IPA với PDF; ghi kết quả vào cuối tệp này

## Ghi chép khi làm (apply, 19/12/2026)

**2.1 — số liệu thật của script:** 366 khóa; **23** bản trùng byte nội bộ (e79–e100 là 22 bản của E2/E3 + e102 == e34), không phải 22; 1 bản trùng tệp cũ (s11 = `discovery-garden/goat.jpg`); **3** tranh không thẻ nào dùng nên không ghi (b15: tranh U1D vẽ sẵn bình tưới, lộ đáp án "water"; b24, b28: chỉ là ảnh bìa bài của nguyên mẫu). Số tệp ghi ra **339** (7,7 MB), không phải 343. Test tệp thừa xác nhận cả 339 tệp đều được một lượt tham chiếu; thêm tạm `public/content/practice/unused.png` thì test báo đúng đường dẫn đó, xóa đi thì qua. Không tên tệp nào chứa chữ của mục (test `names picture files by code`).

**2.2 — contact sheet:** dựng bằng Playwright (trang HTML tạm, ngoài `public/`), 6 tấm × 60 ô, mỗi ô là tranh + tên tệp + mã thẻ + chữ/khóa của mọi thẻ dùng tranh đó. Đã xem hết 340 tranh (339 tệp mới + `goat.jpg`): mọi tranh khớp mục; không logo trường, không chữ tiếng Việt, không đáp án in sẵn. Chữ có trong tranh: `s1b-06` ghi "water" (chai nước, khóa Non-living), `s2b-06` ghi "notebook", `s3b-01` ghi "spoon" — đều là chữ của đề bài, không phải đáp án. `e5-01` có đủ a–f, không đánh dấu ví dụ e. Đã đổi một chỗ sau khi xem: P4-02 "What are these? → They’re frogs." bỏ tranh (tranh PW01-11 chỉ có một con ếch).

**Cách kiểm từng khóa của thẻ đóng (163 thẻ):**
- 207 ô Speaking: ghép tranh ↔ chữ theo bố cục bảng trong `word/document.xml` (một hàng ảnh rồi một hàng chữ), so mã băm ảnh DOCX với tranh nguyên mẫu: 207/207 khớp. Ảnh A–D của "Look, name and describe" xem bằng mắt: dê, ghế xanh, đồng hồ, váy.
- 77 mục E + IPA: chép từ ảnh trang 1–4 cắt cột Words ở 300 dpi (không dùng `pdftotext`, lớp chữ hỏng). Thứ tự mục khớp nguyên mẫu; tranh của từng mục soát trên contact sheet.
- E1: 4 từ và thứ tự in đọc từ ảnh trang 5; khóa và nhóm theo PHASE-3 §5.2 (đã chốt), test so mảng viết lại từ §5.2.
- E2: thẻ chữ theo **thứ tự in** đọc từ ảnh trang 5 ở 300 dpi (7/10 câu nguyên mẫu xếp thẻ khác thứ tự in — lấy theo in). Mỗi bộ thẻ ghép đúng từ (checkContent). glasses có **ba** chữ s, mỗi chữ một mã (spec ghi "hai chữ s"; test kiểm mọi chữ s có mã riêng).
- E3: mask đọc từ ảnh trang 6; chữ thiếu suy ra từ từ của mục và khớp bảng §5.2; checkContent kiểm mask khớp khóa.
- E4, EU: khóa suy từ từ (mẫu vowel: đúng một trong các nguyên âm, đúng một lần); từ và tranh đọc từ trang 4, 6; test so §5.2.
- E5: khóa đối chiếu từng tranh a–f trên ảnh trang 6 (f bóng dưới ghế, a hộp cạnh ghế, d hộp trên ghế, b bóng cạnh hộp, c hộp dưới ghế); ví dụ e bị loại khỏi phương án.
- E6: 10 câu hỏi/10 câu trả lời đọc từ ảnh trang 7; khóa §5.2; với ba phương án của mỗi thẻ đã đọc lại để chắc chỉ một phương án đúng (vd. Q8 "What are these?" có F/I/J, chỉ F số nhiều).
- E7: thẻ theo thứ tự in đọc từ ảnh trang 7–8 (nguyên mẫu xếp khác — lấy theo in); câu khóa §5.2; checkContent kiểm thẻ ghép đúng câu.
- E8, E9: câu và đoạn *On the farm* đọc từ ảnh trang 8; khóa §5.2; bằng chứng E9 là câu của đoạn (E9-04 → "Lucy feeds the hens.").
- S1B–S3G: câu, phương án in và tranh lấy từ `document.xml` (thứ tự ảnh ↔ câu theo bố cục DOCX); khóa §6.1; xem tranh: b14 ô 1 hoa, 2 lá, 3 thân, 4 rễ; b16 cây dưới hộp; b17 cây giữa khỏe; b36 vải góc trên phải là vải sần; b39 hàng trên khối gỗ, thìa gỗ, chai nhựa, chậu nhựa, hàng dưới thìa kim loại, chìa khóa, tờ giấy, hộp giấy; b42 xoắn (a), b43 uốn (b). Test so mảng viết lại từ §6.1.
- S2E-05 không có phương án in (ô trống): phương án là khóa §6.1 "closer" và mục Remember "far away" (ghi ở design).


## Ghi chép khi verify (19/12/2026)

- Đối chiếu lại độc lập cả 79 khóa E1–E9 với ảnh trang 5–8 (150 dpi → 110 dpi đủ đọc) và 75 thẻ đóng Science với chữ `document.xml` + tranh (S1B, S1C, S1D tranh cà chua 1 flower · 2 leaf · 3 stem · 4 roots, S3D, S3F-05/06): khớp hết. 13 cặp tranh–chữ Speaking + 5 EV xem trên contact sheet: khớp, không tranh nào in đáp án.
- **S2E-05 đổi thành thẻ nói**: nguồn không in phương án, "far away" là phương án nhiễu tự chọn. Câu mẫu "He can move closer to the radio." (khung in + khóa §6.1). Ma trận mới: **162 thẻ đóng, 462 thẻ nói**, tổng vẫn 624.
- **E2-05 glasses**: ảnh trang 5 in `s – g – a – l – e – s – s` (ba chữ s, vì glasses có ba chữ s); spec sửa "hai" thành "ba". Chấm so chữ ghép nên đổi chỗ các chữ s vẫn đúng; thêm test QA05 cho ba thứ tự.
- IPA: chỉ ghi nhận, không đổi (đối chiếu 10 IPA vẫn là việc thủ công 5.2).
- Kiểm tra chặn build thử bằng dữ liệu hỏng: tranh thiếu (thẻ nói và thẻ đóng), mã thẻ trùng, khóa ngoài phương án, bài rỗng (mục ngân hàng không thẻ dùng) đều báo lỗi đúng mã.
- `contentVersion` giữ `practice-1`: app chưa import ngân hàng, chưa có bản ghi nào dùng phiên bản này.
