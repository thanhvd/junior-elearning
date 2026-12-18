# Proposal

## Why

Phase 2 cho bé làm ba đề gốc: Mock Test 1 (48 ý), Mock Test 2 (43 ý) và Science Mini Test (30 ý). Trước khi có màn chơi, cần có dữ liệu đề đúng 121 ý, đúng tranh, thứ tự, ví dụ và khóa chấm, được kiểm tra tự động khi build, cùng hàm chấm thuần cho các dạng mới. Phần này không có giao diện mới nên làm và kiểm thử riêng bằng Vitest được, và mọi change sau dùng lại.

Tương ứng task 2.1–2.2 (và phần chấm của 2.8) trong `docs/PHASE-2.md` (ước lượng 7–9 giờ). Phụ thuộc Phase 1 đã archive.

## What Changes

- Mở rộng mô hình nội dung: mỗi bộ có `title`, tùy chọn `timeLimitMin`, `soundCheck`, `notAssessed`; mỗi nhóm có `section` (Listening, Reading & Writing, Living things, Sound, Materials; Discovery Garden dùng English/Science). Tranh của nhóm thành tùy chọn. Ví dụ in sẵn trong tranh (Nick, ngôi sao vàng) không cần vùng chạm.
- Hai dạng nhóm mới: `choice` (chọn một phương án: chọn từ, ✓/✗, YES/NO theo tranh chung, nối hỏi–đáp, L/N, A/P, Yes/No, Loud/Quiet, tính chất) và `write` (gõ chữ thiếu theo mẫu như `b__ts`, hoặc gõ từ có ngân hàng từ như metal/glass/wood/fabric, bent/twisted).
- **BREAKING (dữ liệu nội bộ)**: `spell` thành nhóm nhiều ý, mỗi ý có thẻ và đáp án riêng; thêm chế độ ghép từ thành câu (M1.R5). Ký tự không phải chữ trong đáp án (dấu gạch của `T-shirt`) là ô cố định. Discovery Garden chuyển sang hình dạng mới (1 ý), bản nháp dở kiểu cũ vẫn mở được.
- Ba tệp nội dung mới, mã ý theo quy ước `M{1|2}.{L|R}{task in trên đề}.{câu}` và `S.{A|B|C}{n}.{câu}`; khóa đáp án theo bảng PHASE-2 §3 (gồm M2.R3.03 ✗ và M2.R3.05 ✓ đã được phụ huynh chốt).
- Script trích tài nguyên Phase 2: tranh đã cắt từ `docs/PHASE-2.html`, hai MP3 gốc của Mock 1 từ `docs/mock-test-1/`, mẫu kiểm tra loa. Mock 2 dùng lại tranh lớp học, tranh xe, Track 07, Track 10 và tranh cây đã có của Phase 1, không nhân đôi tệp.
- Kiểm tra nội dung mở rộng cho dạng mới và thêm: tệp trong `public/content/` không được dùng bởi bộ nội dung nào làm build thất bại (chỉ đóng gói đúng tài nguyên app dùng). Ma trận số nhóm/số ý/số ý theo phần và trình tự dạng bài của từng đề được kiểm tra trong `content.test.ts`.
- Hàm chấm thuần cho `choice`, `write`, `spell` nhiều ý; điểm theo `section` thay cho theo môn. Hàm cập nhật bản nháp (thuần) cho dạng mới.
- Quyết định công bố: giữ chính sách hiện tại (site công khai, noindex, chỉ đóng gói tài nguyên app dùng), ghi trong design.

## Capabilities

### New Capabilities
- `practice-test-content`: nội dung ba đề thi thử: cấu trúc, ma trận số ý, mã ý, phần, ví dụ, khóa đáp án, gói nghe và tài nguyên của từng đề.

### Modified Capabilities
- `content-catalog`: nguồn có thêm M1; kiểm tra chặn build mở rộng cho dạng `choice`, `write`, `spell` nhiều ý, ví dụ in sẵn và tệp tài nguyên không dùng; yêu cầu "đủ bốn dạng" chỉ áp cho Discovery Garden.
- `scoring`: điểm theo phần thay cho theo môn; chấm xếp chữ theo từng ý và chế độ ghép câu; thêm chấm chọn phương án và chấm gõ chữ.
- `attempt-session`: hình dạng câu trả lời cho `choice`, `write`, `spell` nhiều ý; bản nháp kiểu cũ của Spell the Word vẫn đọc được.

## Impact

- Mã: `src/content/types.ts`, `check.ts`, `index.ts`, `discovery-garden.json`, ba tệp JSON mới, `src/scoring.ts`, `src/session.ts`, `src/attempts.ts` (chữ dòng cho dạng mới), `src/screens/games.tsx` (Spell đọc hình dạng mới, không đổi hành vi), `src/screens/Results.tsx` (đọc điểm theo phần), `scripts/extract-phase2-assets.mjs`, `public/content/{mock-test-1,mock-test-2,science-mini-test}/`, `public/content/sound-check.mp3`.
- Không thêm phụ thuộc. Không thêm khóa lưu trữ. Không có màn hình mới: ba đề chưa mở được từ giao diện cho tới `p2-test-play`.
- Ca nghiệm thu: T01, T02 (phần dữ liệu), T07, T09–T14 (phần chấm), T19, T24 phần chấm, các ca §5.2 (39/48, 41/43, 24/30, nộp trống).
- Ngoài phạm vi: giao diện các dạng mới, đồng hồ, âm thanh trọn bài, màn kết quả theo phần (các change `p2-test-play`, `p2-exam-conditions`, `p2-results-history`).
