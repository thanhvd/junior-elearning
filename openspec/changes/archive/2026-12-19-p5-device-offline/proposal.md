# Proposal

## Why

Trước kỳ ôn, gia đình cần biết máy của bé có sẵn sàng không (lưu được, loa, bốn bản nghe đúng tranh, giọng tiếng Anh, cỡ màn) và app có mở được khi mất mạng không; khi có lỗi, người phát triển cần dấu vết mà không gửi gì ra ngoài. PHASE-5 §8.2, §10.2, §10.3 và mốc 5.4, 5.6 yêu cầu Device check, PWA/offline chỉ báo "Ready offline" khi mọi tài nguyên bắt buộc đã lưu và khớp hash, cập nhật không chen ngang bài thi, và nhật ký lỗi cục bộ tối đa 50 sự kiện.

Change thứ ba của Phase 5. Phụ thuộc `p5-today-parent-hub` và `p5-backup-restore` (archive trước khi áp: cần Parent Hub, Settings, `__APP_VERSION__`). Ước lượng 12–16 giờ.

## What Changes

- Mục **Device check** trong Parent Hub (có cả khi chưa chọn hồ sơ): phiên bản app và build; thử ghi–đọc–xoá bộ nhớ; dung lượng ước tính; nút "Keep data on this device" (xin lưu bền); cỡ màn; chế độ giảm chuyển động; số giọng tiếng Anh cục bộ và "Try an English voice"; "Play a test sound"; bốn bản nghe của đề với nút nghe đầu/giữa/cuối và tranh tương ứng; trạng thái mạng; trạng thái offline. Mỗi dòng ghi "Pass", "Check manually" hoặc "Needs attention" — kết quả tự động không thay cho người nghe/nhìn.
- **Offline (PWA)**: `manifest.webmanifest` + biểu tượng để thêm ra màn hình chính; service worker viết tay (không plugin): lưu khung app khi cài, trang HTML lấy mạng trước rồi mới tới bản lưu, tranh và MP3 lấy từ bản lưu (hỗ trợ Range cho MP3). Nút "Save for offline use" tải và kiểm SHA-256 từng tranh/MP3 theo `asset-manifest.json` sinh khi build. "Ready offline" chỉ hiện khi khung app và mọi tệp nội dung đã lưu và khớp hash. Bản mới chỉ có hiệu lực khi tải lại trang; app không tự tải lại, nên không chen vào bài đang làm.
- **Nhật ký kỹ thuật cục bộ** (`hk1:v1:log`, tối đa 50 sự kiện): lỗi hiển thị, lỗi script, lỗi tải âm thanh/tranh, dữ liệu hỏng bị cách ly, lỗi ghi bộ nhớ, lỗi lưu offline. Chỉ thời gian, phiên bản, màn, mã lỗi và mã tài nguyên; không tên, không câu trả lời. Xem, "Copy log", "Clear log" trong Device check; tắt được trong Settings.
- nginx: `manifest.webmanifest` trả `application/manifest+json`; `sw.js`, `asset-manifest.json` không cache (đã nằm dưới `location /` no-cache, thêm kiểm tra). `scripts/deploy.sh --check` kiểm thêm ba tệp này.

## Capabilities

### New Capabilities
- `device-check`: mục Device check với các kiểm tra tự động và kiểm tra cần người nghe/nhìn.
- `offline-app`: cài ra màn hình chính, lưu tài nguyên có kiểm hash, "Ready offline", cách cập nhật bản mới.
- `error-log`: nhật ký kỹ thuật cục bộ, xem/copy/xoá/tắt, không dữ liệu cá nhân.

### Modified Capabilities
- `static-hosting`: tài liệu gốc không cache mở rộng tới `sw.js` và `asset-manifest.json`; thêm MIME của manifest và kiểm tra deploy.
- `device-storage`: hợp đồng khóa thêm `hk1:v1:log` và khóa thử `hk1:v1:device-check`.

## Impact

- Mã: `public/sw.js`, `public/manifest.webmanifest`, `public/icons/*.png` (mới), `scripts/build-offline.mjs` (mới, chạy sau `vite build`), `src/offline.ts` + test, `src/log.ts` + test, `src/screens/DeviceCheck.tsx` (mới), `src/main.tsx` (đăng ký SW khi build production), `src/ui/ErrorBoundary.tsx`, `src/audio.ts`, `src/storage.ts` (gọi log khi cách ly/lỗi ghi; bỏ qua `log` trong `externalChange`), `src/settings.ts` (trường `log`), `index.html`, `package.json` (script build), `playwright.config.ts` (project offline chạy bản build), `e2e/device.spec.ts`, `e2e/offline.spec.ts` (mới), `deploy/nginx.conf`, `scripts/deploy.sh`, `deploy/README.md`.
- Không thêm phụ thuộc (service worker và Cache API, Web Crypto, Storage API có sẵn).
- Bộ nhớ thiết bị: lưu offline khoảng 27 MB tranh/MP3 trong Cache Storage của trình duyệt (không phải localStorage), chỉ khi bố mẹ bấm "Save for offline use".
- Ngoài phạm vi: thông báo đẩy, đồng bộ nền, tự tải tài nguyên khi cài, đo chất lượng loa/giọng tự động.
