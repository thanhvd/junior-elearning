# Proposal

## Why

Bản app đang chạy khác hẳn bản thiết kế đã duyệt (`docs/PHASE-1..5.html`): các change trước chỉ lấy dữ liệu (khóa, toạ độ, chữ) từ prototype, còn giao diện tự dựng. Audit (`audit.md`) cho thấy app không có nền tranh, không có một trạng thái hover/nhấn/transition nào, nút và thẻ sai màu, bo góc, bóng "lip", cỡ chữ. Đây là change đầu tiên trong ba change sửa giao diện (`p5-visual-theme` → `p5-visual-shell` → `p5-visual-screens`), làm nền chung: token, trạng thái tương tác, tranh trang trí và công cụ so ảnh mà hai change sau dùng.

Áp trước `p5-backup-restore`, `p5-device-offline`, `p5-release-gate`. Ước lượng 14–18 giờ.

## What Changes

- `audit.md`: checklist màn × phần tử × trạng thái → giá trị prototype → giá trị app → cách sửa → task, kèm phụ lục so khác CSS tự động. Mọi khác biệt trỏ tới một task của ba change.
- Công cụ `scripts/compare-screens.mjs` (chỉ chạy ở máy dev, đọc `docs/` cục bộ): chụp cặp prototype/app theo tên màn ở 1280×900 và 390×844, đo computed style của các selector cặp đôi. Mọi task giao diện kiểm bằng công cụ này.
- Token theo prototype P1–P4 (màu, chữ, bo góc, bóng, khoảng cách) và token phụ cho thành phần của PHASE-5 (Home, Parent Hub).
- Hệ nút theo prototype: nút gốc trong suốt, bề mặt theo class (`pill`, `flat`, `square`, `light`, `ghost`), `.action` gradient + lip, `.listen`.
- Trạng thái tương tác: nhấc 2px khi hover, nhấn 2px và lip ngắn lại khi bấm, đổi nền khi hover cho ô chọn/thẻ bài, trạng thái chọn/đã làm/đang ở của nút câu, chấm hotspot, ô màu, ô chữ; transition 150 ms; tắt dịch chuyển khi giảm chuyển động.
- Thẻ, ô nhập (vòng focus), hộp thoại (backdrop mờ), thông báo, toast nhắc nhanh, thanh tiến độ theo prototype.
- Trích tranh vẽ bằng code từ prototype vào `src/ui/art.ts` (cảnh nền, cáo cầm bản đồ, icon trò chơi, icon chặng, hạt/hoa/cúp, bản đồ quest, nền và đồi PHASE-5) bằng script; thành phần nền trang `Backdrop` hai biến thể.
- Không đổi hành vi, lưu trữ, chấm điểm; không thêm phụ thuộc.

## Capabilities

### New Capabilities
- `visual-theme`: phản hồi trực quan khi trỏ/nhấn, nền tranh trang trí, toast nhắc nhanh, tranh trang trí không lộ đáp án và kích thước chạm sau khi đổi kiểu.

### Modified Capabilities
- Không có. "Giảm chuyển động" của `display-settings` đã yêu cầu tắt mọi chuyển tiếp; `visual-theme` chỉ nói rõ hiệu ứng mới cũng theo cài đặt đó.

## Impact

- Mã: `src/styles.css` (viết lại phần token, nút, trạng thái, thẻ, dialog), `src/ui/art.ts` (sinh lại, giữ nguyên export cũ), `src/ui/index.tsx` (`Backdrop`, `Toast`), `src/App.tsx` (gắn nền, toast), `src/screens/games.tsx` (đưa chữ nhắc sang toast), `scripts/extract-art.mjs`, `scripts/compare-screens.mjs` (mới), `package.json` (script `compare`, `extract-art`), `e2e/theme.spec.ts` (mới), `src/ui/art.test.ts` (mới).
- Bundle: thêm ≈ 39 KB SVG thô vào JS (ước ≈ 10–12 KB gzip). Không thêm tệp vào `public/`. Chính sách riêng tư không đổi (tranh trang trí không chứa đáp án).
- e2e hiện có phải xanh nguyên vẹn (change này không đổi điều hướng).
- Ngoài phạm vi: bố cục từng màn (hai change sau), keyframe mới (prototype không có).
