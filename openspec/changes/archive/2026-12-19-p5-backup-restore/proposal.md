# Proposal

## Why

Mọi hồ sơ và lịch sử học chỉ nằm trong localStorage của một trình duyệt. Safari có thể xoá dữ liệu trang không mở 7 ngày, đổi máy hay thêm app ra màn hình chính (iOS tách vùng lưu) là mất hết, và khi bộ nhớ đầy app chỉ giữ được trong phiên. PHASE-5 §7 và mốc 5.3 yêu cầu xuất JSON theo bé hoặc cả gia đình, xem trước bản nhập, khôi phục có kiểm tra phiên bản, không ghi đè và không trộn hồ sơ (ca B01–B05, U08).

Change thứ hai của Phase 5. Phụ thuộc `p5-today-parent-hub` (archive trước khi áp: cần Parent Hub). Ước lượng 10–14 giờ.

## What Changes

- Mục **Backup** trong Parent Hub (có cả khi chưa chọn hồ sơ, để khôi phục trên máy mới): "Export this player" (khi đã chọn hồ sơ), "Export all family data", "Restore from a file". Cảnh báo tiếng Anh: tệp có tên và lịch sử học, không mã hoá, giữ ở nơi riêng tư.
- Tệp `little-explorer-player-YYYY-MM-DD.json` / `little-explorer-family-YYYY-MM-DD.json` (không có tên bé): `format`, `schemaVersion: 1`, `appVersion`, `exportedAt`, `scope`, hồ sơ, bản nháp, bản ghi đã nộp, lượt ôn của đúng các hồ sơ đó, và `checksum` SHA-256 trên dữ liệu chuẩn hoá. Không gồm cài đặt, khóa cách ly, tài nguyên; phần thưởng và tiến độ được tính lại.
- Nhập: giới hạn 5 MB, kiểm định dạng, phiên bản, checksum, kiểu và liên kết của từng bản ghi trước khi hiện **bản xem trước** (tên, avatar, số kết quả, bài dở, lượt ôn, ngày xuất, phiên bản, ai sẽ thành bản sao). Không thay đổi gì cho tới khi bấm "Restore backup"; "Cancel", chọn tệp khác hoặc rời mục đều huỷ.
- Khôi phục **không ghi đè**: hồ sơ mới được thêm; hồ sơ trùng mã thành bản sao có mã mới và tên "… (copy)"; tệp có mã trùng lặp bị từ chối toàn bộ. Ghi mọi bản ghi trước, danh sách hồ sơ sau cùng; lỗi giữa chừng thì dọn đúng các khóa vừa ghi, dữ liệu cũ không đổi.
- Khi trình duyệt không lưu được ("Session only"), thông báo sẵn có thêm nút "Save a backup file" để xuất dữ liệu đang giữ trong trang.

## Capabilities

### New Capabilities
- `data-backup`: xuất, kiểm tra, xem trước và khôi phục bản sao JSON của hồ sơ và lịch sử học, kể cả khi bộ nhớ không ghi được.

### Modified Capabilities
- Không có. Mục Backup của Hub và nút trên thông báo "Session only" được đặc tả trong `data-backup`; hợp đồng khóa không đổi (tệp sao lưu nằm ngoài localStorage).

## Impact

- Mã: `src/backup.ts` + test (mới: chuẩn hoá, checksum, `exportBackup`, `checkBackup`, `planRestore`, `applyRestore`), `src/storage.ts` (thêm `discard` chỉ cho khóa vừa tạo trong một lần khôi phục; `Backend` thêm `removeItem`), `src/screens/Backup.tsx` (mới), `src/screens/ParentHub.tsx`, `src/App.tsx` (thông báo Session only), `e2e/backup.spec.ts` (mới).
- Không thêm phụ thuộc (SHA-256 qua Web Crypto có sẵn trong trình duyệt và Node).
- Ngoài phạm vi: chuyển đổi schema cũ (chưa có schema nào trước 1; B06 ghi Not applicable), dán JSON thay cho tệp, nhắc sao lưu định kỳ, đồng bộ nhiều máy, mã hoá tệp.
