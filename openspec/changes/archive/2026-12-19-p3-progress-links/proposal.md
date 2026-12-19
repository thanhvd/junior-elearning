# Proposal

## Why

Sau ba change trước, bé luyện được mọi bài nhưng bố mẹ chưa thấy bé đã gặp bao nhiêu, cần giúp ở thẻ nào, và kết quả đề Phase 2 chưa dẫn sang bài luyện đúng kỹ năng. PHASE-3 §7 yêu cầu các chỉ số tính lại được từ lịch sử, hạt giống mỗi lượt hợp lệ, danh sách cần ôn kèm lý do, và luồng "Practise this skill" từ kết quả đề mà không đổi điểm cũ. Change này cũng chốt nghiệm thu QA01–QA15 và phát hành.

Tương ứng mốc 3.6–3.7 của `docs/PHASE-3.md` (ước lượng 8–12 giờ). Phụ thuộc `p3-practice-banks`, `p3-practice-play`, `p3-speaking-voice` (archive theo thứ tự đó trước khi áp change này).

## What Changes

- Hàm thuần tính tiến độ luyện tập **chỉ từ bản ghi đã chốt** (không lưu khóa `progress`): đã gặp, đúng ngay, tự sửa, nói độc lập (tách Self/Parent), danh sách cần ôn (Answer shown, Needs practice, With help, Corrected) và danh sách riêng chưa đánh giá/bỏ qua, theo kết quả mới nhất của từng thẻ.
- Hạt giống: mỗi lượt luyện đã chốt có ít nhất một thẻ không bỏ qua cho một hạt; số hạt hiện ở Practice Garden và "+1 seed" trên kết quả lượt. Mở lại kết quả không cộng thêm. Hạt không ảnh hưởng điểm.
- Màn "Progress" cho người lớn (từ Practice Garden): ba khu vực Speaking/English/Science với các chỉ số trên, danh sách "Cards to practise" kèm lý do, bài và nguồn, nút mở bài; danh sách "Not checked yet".
- My results có bộ lọc: All, Tests, Speaking, English, Science.
- Từ kết quả đề Phase 2: mỗi task có ý sai hoặc trống có nút "Practise this skill" mở bài luyện theo bảng nối task → bài; dòng "Speaking · Not assessed" của Mock 2 có "Practise speaking". Lượt luyện mở từ đây mang `sourceAttemptId`; kết quả đề liệt kê các lượt luyện đã chốt từ nó. Điểm và bản ghi đề không đổi.
- Bảng đối chiếu từ/cấu trúc chỉ có trong M1/M2 (PHASE-3 §5.3): mỗi mục trỏ tới mục ngân hàng hoặc bài luyện, hoặc ghi là giữ trong ngữ cảnh đề; kiểm tra khi build.
- Nghiệm thu QA01–QA15 (`acceptance.md`), cập nhật `CLAUDE.md`, deploy (thủ công, trên server).

## Capabilities

### New Capabilities
- `practice-progress`: chỉ số tính lại từ bản ghi, danh sách cần ôn, hạt giống, màn Progress.
- `practice-links`: nối kết quả đề sang bài luyện, `sourceAttemptId`, bảng đối chiếu từ M1/M2.

### Modified Capabilities
- `results-history`: My results có bộ lọc theo khu vực; kết quả đề có "Practise this skill", "Practise speaking" và danh sách lượt luyện từ đề.

## Impact

- Mã: `src/progress.ts` (mới, hàm thuần + test), `src/content/practice.ts` (bảng nối task → bài), `src/content/practice/english.json` (bảng từ M1/M2), `src/screens/Practice.tsx` (số hạt, nút Progress, màn Progress), `src/screens/Results.tsx` (nút luyện, bộ lọc My results), `src/App.tsx` (truyền `sourceAttemptId`), `e2e/progress.spec.ts` (mới), `CLAUDE.md`.
- Không thêm phụ thuộc, không thêm khóa lưu trữ (bỏ trống `hk1:v1:{profileId}:progress`, xem design D1).
- Ca nghiệm thu: QA01 (phần M1/M2), QA04 (hạt), QA11 (phần thưởng), QA13, QA15 (phần bố mẹ) và tổng hợp QA01–QA15.
- Ngoài phạm vi: bản đồ vườn, hoa cho câu tự sửa, lịch ôn thích ứng, "Mastered", xuất/nhập JSON (Phase 4–5).
