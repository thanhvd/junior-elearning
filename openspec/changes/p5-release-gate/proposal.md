# Proposal

## Why

Sau ba change trước, app có đủ Today, Parent Hub, sao lưu/khôi phục, Device check và offline, nhưng chưa có bằng chứng tập trung rằng 28 ca kỹ thuật và 6 điều kiện gia đình của PHASE-5 §12 đã chạy, chưa có runbook phát hành/dừng/phục hồi (§13.2–13.3), chưa có chính sách nội dung (CSP) hay số phiên bản phát hành, và tuần thử gia đình chưa có mẫu ghi. Change này chốt cổng phát hành (mốc 5.5–5.7).

Change cuối của Phase 5 và của dự án. Phụ thuộc `p5-today-parent-hub`, `p5-backup-restore`, `p5-device-offline` (archive theo thứ tự trước khi áp). Ước lượng 8–12 giờ.

## What Changes

- **CSP**: bản build chèn thẻ `meta` Content-Security-Policy (chỉ tài nguyên cùng origin, không script inline hay ngoài, không `object`, `base-uri 'none'`); dev server không bị ảnh hưởng. `scripts/deploy.sh --check` kiểm thẻ này trên trang chủ.
- **Phiên bản phát hành**: `package.json` lên `1.0.0`; Device check và tệp sao lưu ghi phiên bản này.
- **Ca kiểm còn thiếu** trong Playwright: đổi người chơi khi MP3/giọng đọc đang phát (U02), chỉ dùng bàn phím từ chọn hồ sơ tới nộp bài (U04), 360 px + Extra large và khung tương đương zoom 200% (U03), quay lại bản trước vẫn đọc được dữ liệu (rollback), và rà điểm D02 cho cả ba đề nếu chưa có.
- **`acceptance.md`**: bảng D01–D06, B01–B06, U01–U08, I01–I08 với test cụ thể, kết quả và lý do Not applicable (B06); 6 điều kiện gia đình; release gate §13.1; ma trận thiết bị; mẫu tuần thử 7 ngày, phiếu quan sát 6 ý, mẫu biên bản lỗi theo mức Blocker/Critical/Major/Minor; biên bản quyết định "Not released" cho tới khi phụ huynh xác nhận.
- **Runbook** trong `deploy/README.md`: chuẩn bị (sao lưu trên từng thiết bị), lệnh kiểm và build, deploy từ server, kiểm sau deploy, dừng phát hành và quay về bản trước bằng git, gỡ SW khẩn cấp. Cập nhật `CLAUDE.md` (trạng thái cuối, hợp đồng lưu trữ, privacy).

## Capabilities

### New Capabilities
- Không có.

### Modified Capabilities
- `static-hosting`: thêm yêu cầu CSP của bản build và yêu cầu quay về bản trước không mất dữ liệu.

## Impact

- Mã/cấu hình: `vite.config.ts` (plugin nội tuyến chỉ khi build chèn CSP), `package.json` (version), `scripts/deploy.sh` (kiểm CSP), `deploy/README.md`, `CLAUDE.md`, `e2e/release.spec.ts` (mới), có thể `src/scoring.test.ts` (D02), `openspec/changes/p5-release-gate/acceptance.md` (mới).
- Không thêm phụ thuộc, không đổi dữ liệu hay khóa lưu trữ.
- Quyết định: không dựng staging riêng (xem design D3); không thêm Family trial vào app (design D4).
- Ngoài phạm vi: sửa lỗi phát hiện trong tuần thử (mỗi lỗi Major trở lên mở change sửa riêng), đồng bộ nhiều máy, chấm phát âm.
