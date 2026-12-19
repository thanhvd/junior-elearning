# Proposal

## Why

Sau `p2-exam-conditions`, bé làm và nộp được ba đề, nhưng màn kết quả và My results vẫn là của Phase 1: một điểm tổng, "Round N" chung cho mọi bài, không có điểm từng kỹ năng, không ghi chế độ, hết giờ hay sự cố âm thanh. Phụ huynh cần đọc kết quả theo đúng cách đề chấm (Listening và Reading & Writing riêng, Science trên 30), mở lại đúng bản cũ, và Phase 3 cần lịch sử theo mã ý để lập danh sách ôn. Change này khép Phase 2: kết quả theo phần, lịch sử theo đề, nghiệm thu T01–T24 và deploy.

Tương ứng phần kết quả/lịch sử của task 2.8 và task 2.9 trong `docs/PHASE-2.md` (ước lượng 5–7 giờ). Phụ thuộc `p2-exam-conditions`.

## What Changes

- Màn kết quả của đề thi thử: "Mock Test 1 · Round N · ngày giờ", tiêu đề "Time’s up!" khi hết giờ, điểm tổng, từng phần ("Listening 8/10 · 8.0/10", "Reading & Writing 31/38 · 8.2/10"; Science "Living things 8/9", tổng /30), "N to practise · M skipped", "Practice scores only.", "Speaking · Not assessed" cho Mock 2, chế độ và thời gian làm thực tế, ghi chú sự cố âm thanh.
- Chi tiết từng task đánh số như "All tasks", mỗi câu có câu hỏi, tranh nhỏ (nếu có), câu trả lời của bé, đáp án; giữ "Well done!" / "Answer · …".
- Bản chụp lúc nộp thêm tên đề, phần của từng task, phần không chấm và đường dẫn tranh của từng câu, để xem lại không cần nội dung hiện tại. Bản ghi cũ vẫn hiển thị.
- My results: mọi lượt của mọi bài, mới nhất trước; mỗi dòng có tên bài, "Round N" đếm riêng theo bài, ngày giờ, chế độ, "Time’s up" khi hết giờ, điểm.
- Nghiệm thu: bảng T01–T24 với cách kiểm (Vitest, Playwright, thủ công) trong `acceptance.md`; rà lại quyết định công bố; deploy bản build lên junior-elearning.thanhvu.work; cập nhật trạng thái trong `CLAUDE.md`.

## Capabilities

### New Capabilities
<!-- Không có -->

### Modified Capabilities
- `test-start`: bài nghe không trả lời trong 15 giây không khóa "Start test" khi mẫu loa đã phát hết (iOS, design D5).
- `results-history`: màn kết quả theo phần, điểm quy đổi tham khảo, phần không chấm, hết giờ, chế độ, sự cố âm thanh; chi tiết từng task có câu hỏi và tranh; My results theo bài với "Round N" riêng từng bài.

## Impact

- Mã: `src/attempts.ts` (bản chụp thêm `title`, `notAssessed`, `section`, `image` từng dòng; `listAttempts` đánh số theo bài), `src/screens/Results.tsx` (Results, History), `src/styles.css`, e2e `e2e/results.spec.ts` (thêm ca Phase 2), `CLAUDE.md`, `openspec/changes/p2-results-history/acceptance.md`.
- Không thêm phụ thuộc, không thêm khóa lưu trữ, không đổi dữ liệu đã lưu.
- Deploy: `scripts/deploy.sh` và `--check` trên URL công khai.
- Ca nghiệm thu: T19, T21, T23, T24 (hiển thị), §5.2 trên màn hình, cùng tổng hợp T01–T24.
- Ngoài phạm vi: phụ huynh chấm câu "Check together", lọc báo cáo theo môn/dạng/ngày, liên kết lượt nói (Phase 3–5).
