# Proposal

## Why

Phase 3 (Practice Garden) cho bé luyện theo chủ đề trên toàn bộ học liệu E, P, S (khoảng 620 thẻ). Trước khi có màn chơi, cần ngân hàng học liệu chép đúng nguồn và một cách dựng thẻ **từ mẫu trên dữ liệu** (luật cứng trong `CLAUDE.md`): mỗi thẻ có đúng một khóa hoặc một mẫu câu lấy từ nguồn, không có câu tự viết, kiểm tra được khi build. Phần này không có giao diện nên làm và kiểm thử riêng bằng Vitest; ba change sau (`p3-practice-play`, `p3-speaking-voice`, `p3-progress-links`) dùng lại.

Tương ứng mốc 3.1 (kiểm kê) và phần dữ liệu của 3.3–3.5 trong `docs/PHASE-3.md` (ước lượng 10–14 giờ). Phụ thuộc Phase 2 đã archive.

## What Changes

- Ba ngân hàng JSON chép từ nguồn: English (77 mục từ trang 1–4 kèm IPA, short u/e, 8 cấu trúc, 9 bài trang 5–8 với khóa đã chốt, đoạn *On the farm*), Speaking (6 câu cá nhân, 11 màu, số 1–20, 207 ô từ trong 12 nhóm, 15 dòng hỏi đáp, hoạt động mini, âm đầu, số nhiều, vị trí, so sánh, tả tranh, khung câu), Science (47 mục Remember, câu "Look and learn", 4 lời nhắc "Say:", bài luyện S1B–S3G với khóa đã chốt, 15 câu Parent Check).
- Danh mục 59 bài (lesson) Speaking 27 · English 15 · Science 17, mỗi bài là một **mẫu** chạy trên một phần ngân hàng, sinh 624 thẻ có mã ổn định (`PW01-03`, `E7-04`, `S1A-SAY`). Thẻ đóng dùng lại dạng `choice`, `spell`, `write` của Phase 2; thẻ nói (`oral`) là dạng mới chỉ có lời nhắc, tranh, câu mẫu và tiêu chí. Mọi gợi ý, lời giải thích và câu mẫu là chữ nguồn hoặc mẫu cố định trên trường dữ liệu.
- Chia lượt tất định: n thẻ → ceil(n/8) lượt, ranh giới floor(i·n/k) theo thứ tự tài liệu (103 lượt). Một lượt dựng thành một bộ nội dung có `testId` `practice-{lessonId}-r{n}` để kiểm tra, chấm và lưu dùng lại cơ chế hiện có.
- Mở rộng `choice`: chọn nhiều (S2C-01, khóa là tập phương án, không phụ thuộc thứ tự) và đoạn đọc dùng chung cho nhóm (E9). Chấm vẫn là hàm thuần.
- Kiểm tra build cho ngân hàng luyện tập: mã trùng, tranh thiếu, khóa ngoài phương án, mẫu chữ không khớp, thẻ đóng thiếu gợi ý/giải thích, thẻ nói thiếu câu mẫu hoặc tiêu chí, ma trận số thẻ theo bài, và đối chiếu từng mục nguồn trong phụ lục PLAN §7 (không so tổng). Tệp tranh luyện tập không dùng làm build thất bại.
- Script trích tranh Phase 3 từ `docs/PHASE-3.html` (366 tranh, bỏ 22 bản trùng byte, dùng lại `goat.jpg` của Phase 1), tên tệp theo mã, không chứa từ đáp án.
- Bỏ bài EM "More from the tests" của nguyên mẫu (12 câu do nguyên mẫu tự viết, trái luật cứng). Từ chỉ có trong đề được nối ở `p3-progress-links`.
- Quyết định công bố: giữ chính sách hiện tại (công khai, noindex, chỉ đóng gói tệp app dùng), ghi trong design.

## Capabilities

### New Capabilities
- `practice-content`: ngân hàng E/P/S, danh mục bài, mẫu dựng thẻ, mã và nguồn của thẻ, gợi ý/giải thích lấy từ dữ liệu, chia lượt, ma trận số thẻ và đối chiếu độ phủ nguồn.

### Modified Capabilities
- `content-catalog`: kiểm tra chặn build áp cho cả ngân hàng luyện tập (tệp tranh thừa tính theo cả bộ đề lẫn ngân hàng); thêm kiểm tra chọn nhiều.
- `scoring`: thêm chấm ý chọn nhiều theo tập.

## Impact

- Mã: `src/content/types.ts` (nguồn `E`, `multi`, `passage`, kiểu thẻ luyện tập), `src/content/practice/{english,speaking,science}.json` (mới), `src/content/practice.ts` (mới: mẫu, danh mục, chia lượt, dựng lượt), `src/content/check.ts`, `src/content/practice.test.ts` (mới), `src/scoring.ts`, `scripts/extract-phase3-assets.mjs` (mới), `package.json` (script `extract-assets:p3`), `public/content/practice/` (≈ 343 tranh, ≈ 7,5 MB).
- Không thêm phụ thuộc. Không thêm khóa lưu trữ. Không có màn hình mới; app chưa import ngân hàng tới `p3-practice-play`.
- Ca nghiệm thu: QA01 (phần dữ liệu E, P, S), QA05 (dữ liệu thẻ `glasses`), QA07 (chấm chọn nhiều), QA08 (dữ liệu nhãn cây).
- Ngoài phạm vi: giao diện, giọng đọc, thống kê, liên kết từ đề và bảng từ M1/M2 (ba change sau); biến thể sinh thêm ngoài danh mục (Phase 4).
