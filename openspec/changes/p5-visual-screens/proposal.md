# Proposal

## Why

Sau `p5-visual-shell`, màn chính và màn khu vực đã đúng thiết kế, nhưng các màn bên trong vẫn lệch prototype: khung chặng (dòng đầu, cột chọn, nút câu), từng dạng trò (match, colour, spell, label, choice, write, sentence, tick/cross), Get ready, thanh nghe, đồng hồ, Check your work, kết quả, My results, thẻ luyện tập (P3 bố cục tranh trái/câu phải), chặng quest, My review list, Report, My garden, cổng và Parent Hub (P5 thanh mục + bảng). Xem `../archive/2026-12-19-p5-visual-theme/audit.md` mục 2 (S10–S24), 7, 8.

Change 3/3 sửa giao diện. Phụ thuộc `p5-visual-theme`, `p5-visual-shell` (archive trước khi áp). Áp trước `p5-backup-restore`, `p5-device-offline`, `p5-release-gate`. Ước lượng 24–30 giờ.

## What Changes

- Khung chặng Discovery Garden / đề thi / quest theo PHASE-1, PHASE-2, PHASE-4: dòng đầu một hàng (kicker, thanh tiến độ, "x/N", pill đồng hồ, pill "Home"/"Map"), nút câu tròn, cột bên `.side`, hàng chân `Back · All tasks · Clear · Next`.
- Từng dạng trò theo prototype (audit mục 7); thanh nghe (TrackPlayer) và pill đồng hồ theo PHASE-2.
- Hộp Get ready, Check your work, xác nhận nộp; màn kết quả và My results theo PHASE-1/2 (chụp kết quả prototype trước).
- Practice: hộp chọn lượt (PHASE-3 dùng hộp thoại), thẻ nói và thẻ đóng theo PHASE-3, kết quả lượt, Progress.
- Quest: chặng tự chấm và chặng cùng người lớn theo PHASE-4, kết quả chặng; My review list, Report theo PHASE-4 (My progress); My garden dùng icon hạt/hoa/cúp của PHASE-4.
- Cổng phụ huynh và Parent Hub theo PHASE-5: thanh mục (emoji, mục chọn nền `#e1f6ea` + vạch trái), bảng có đầu bảng (kicker "Parent Hub · {mục}", tiêu đề, mô tả), Settings dạng dòng; nền `home`. "Back to Garden" đổi thành "Child home".
- Không đổi chấm điểm, bản ghi, lưu trữ, chữ đề; chữ đã có trong spec giữ nguyên trừ "Child home".

## Capabilities

### New Capabilities
- Không có.

### Modified Capabilities
- `parent-hub`: "Các mục của Hub" (thanh mục + bảng, mở sẵn Overview/Settings, "Child home"), "Mục dùng lại màn sẵn có" (hiện trong bảng), "Hỏi lại cổng" (chữ nút về).
- `results-history`: "Màn My results" (nơi có nút My results sau khi đổi điều hướng; hiện trong bảng của Hub).
- `practice-round`: "Chọn lượt" (hộp chọn lượt thay cho màn riêng).

## Impact

- Mã: `src/screens/Stage.tsx`, `games.tsx`, `Ready.tsx`, `Results.tsx`, `Practice.tsx` (PracticeCard, RoundPicker, PracticeResults, ProgressScreen), `Review.tsx`, `Report.tsx`, `MyGarden.tsx`, `ParentHub.tsx`, `src/ui/PictureBoard.tsx` (kiểu chấm), `src/App.tsx` (Hub một màn có bảng, hộp chọn lượt), `src/styles.css`, `scripts/compare-screens.mjs` (thêm màn + luồng điền đủ bài trong prototype), các `e2e/*.spec.ts` liên quan Hub và chọn lượt (đổi locator).
- Không thêm phụ thuộc, không thêm tệp `public/`. Riêng tư không đổi.
- `p5-backup-restore` (mục Backup) và `p5-device-offline` (mục Device check) đặt mục mới vào thanh mục của Hub và theo kiểu bảng PHASE-5 (`p5-d-09`, `p5-d-10`): đã ghi chú trong tasks của hai change đó.
