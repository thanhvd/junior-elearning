# Tasks

Trước khi áp: archive `p5-today-parent-hub`, `p5-visual-theme`, `p5-visual-shell`, `p5-visual-screens`, rồi `p5-backup-restore`.

Ghi chú giao diện: mục "Device check" là một mục của thanh mục Parent Hub (emoji 🔊 như PHASE-5), hiện trong bảng của Hub, so ảnh với PHASE-5 `p5-d-10`; tranh trang trí nằm trong bundle JS (`src/ui/art.ts`) nên không cần thêm vào danh sách precache ngoài JS/CSS hash; 2 ảnh bìa mới của Practice Garden nằm trong `public/content/practice/` và đi theo `asset-manifest.json` như mọi tệp content; luồng e2e offline vào chặng nghe Mock Test 1 qua Home → Practice Tests. Ước lượng 12–16 giờ.

## 1. Nhật ký kỹ thuật (2–3 giờ)

- [x] 1.1 Viết `src/log.ts` (D7) và gắn vào `ErrorBoundary`, `window` error/unhandledrejection (`main.tsx`), `audio.ts` (trạng thái `error`), `onError` ảnh nội dung, `storage.ts` (`quarantine`, lần ghi lỗi đầu; `externalChange` bỏ qua `hk1:v1:log`), `settings.ts` (trường `log`, ô "Technical log"); xác nhận `src/log.test.ts`: 51 sự kiện → còn 50, mất sự kiện đầu; `settings.log === false` → không ghi; `setItem` ném lỗi → `logEvent` không ném; cách ly bản nháp của hồ sơ "Mây" → sự kiện `damaged-data` với `safe: 'draft'`, chuỗi nhật ký không chứa "Mây" hay `profileId`; `src/storage.test.ts`: `externalChange('hk1:v1:log')` không đặt `stale`

## 2. Danh sách tài nguyên và service worker (4–5 giờ)

- [x] 2.1 `public/manifest.webmanifest`, `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (chụp một lần từ logo SVG bằng Playwright, commit PNG), thẻ `link rel="manifest"`, `apple-touch-icon`, `meta name="theme-color"` trong `index.html`; xác nhận bằng `npm run build` rồi `ls dist/icons dist/manifest.webmanifest` và JSON hợp lệ (`node -e "JSON.parse(require('fs').readFileSync('dist/manifest.webmanifest'))"`)
- [x] 2.2 `scripts/build-offline.mjs` (D1) và script `build` mới; xác nhận: `npm run build` sinh `dist/asset-manifest.json` có bốn MP3 đề + `sound-check.mp3`, mỗi `sha256` khớp `shasum -a 256` của tệp; `dist/sw.js` không còn chuỗi `__BUILD__`; đổi tên tạm một tranh trong `dist/content` rồi chạy lại script → thoát mã 1 với tên tệp thiếu
- [x] 2.3 `public/sw.js` (D2) + đăng ký trong `main.tsx` (chỉ production); `src/offline.ts` (D4) với hàm thuần so danh sách; xác nhận `src/offline.test.ts`: danh sách đủ và hash khớp → `ready`; thiếu một url `shell` → "Not ready offline" + lý do; một mục `content` có `x-sha256` khác → không ready; không có controller → không ready; không hỗ trợ SW → `'unsupported'`
- [x] 2.4 Project Playwright `offline` (D5) và `e2e/offline.spec.ts` (Chromium, bản build): mở Device check → "Not ready offline" → "Save for offline use" → "Ready offline"; tạo hồ sơ, mở chặng nghe Mock Test 1, nghe vài giây, Save & về; `context.setOffline(true)`, tải lại → Garden hiện, chặng mở, tranh `naturalWidth > 0`, `audio` phát được từ vị trí đã lưu (`currentTime` tăng) (U07); chặn một MP3 bằng `page.route` trả nội dung sai trước khi lưu → "Some files could not be saved. Try again later." và nhật ký có `offline-save`; yêu cầu khác origin không bị SW trả (kiểm `response.fromServiceWorker() === false`)
- [x] 2.5 Cập nhật không chen ngang (D3): `grep -n "location.reload" src` chỉ còn nút "Reload" do người dùng bấm (thông báo out of date, ErrorBoundary); xác nhận `e2e/offline.spec.ts`: bắt đầu Mock Test 1 "40 min", đặt `window.__marker = 1`, gọi `registration.update()` và chờ 2 s → `window.__marker` vẫn còn (trang không tự tải lại), làm tiếp một ý và nộp được

## 3. Device check (3–4 giờ)

- [x] 3.1 `src/screens/DeviceCheck.tsx` + mục "Device check" trong Hub (có cả khi chưa chọn hồ sơ) (D6): các dòng tự động với nhãn "Pass"/"Check manually"/"Needs attention", nút lưu bền, âm thử, giọng thử, bốn khối nghe dựng từ dữ liệu đề với Start/Middle/End và tranh, danh sách nhật ký với "Copy log"/"Clear log"; xác nhận `e2e/device.spec.ts` (Chromium + WebKit): màn chào → Hub → Device check hiện "App version" và "Browser storage · Pass"; sau khi mở, localStorage không có `hk1:v1:device-check`; `addInitScript` làm `setItem` ném lỗi → "Needs attention" + "This browser can’t save. Use a backup file."; khung 320 px → "Screen size" "Needs attention"; ghi đè `speechSynthesis.getVoices` trả `[]` → "No English voice. A grown-up can read the prompts." (U06); bốn khối có nhãn "Mock Test 1 · Task 1" … "Mock Test 2 · Task 2" và mỗi khối có một `img`; bấm "Middle" khối cuối → `audio.currentTime` gần giữa bản (Chromium); bấm "Parent Hub" khi đang phát → mọi `audio` `paused`; `page.route` MP3 trả 404 → "This recording didn’t load." và nhật ký có `audio-error`; "Clear log" → danh sách trống, các khóa khác giữ nguyên

## 4. Host và kiểm tra deploy (1–2 giờ)

- [x] 4.1 `deploy/nginx.conf` thêm location manifest (D8); `scripts/deploy.sh --check` thêm kiểm tra `sw.js`, `asset-manifest.json`, `manifest.webmanifest`; `deploy/README.md` thêm bảng tệp PWA, cách gỡ SW khẩn cấp và sửa dòng "Server chính là máy này" thành server công khai 15.235.167.42; xác nhận: `bash -n scripts/deploy.sh`; chạy `docker run --rm -v "$PWD/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro" -v "$PWD/deploy/headers.conf:/etc/nginx/snippets/headers.conf:ro" nginx:alpine nginx -t` khi máy có Docker (nếu không có Docker, ghi "chờ server" và để task 6.1 kiểm)

## 5. Kết thúc change (1 giờ)

- [x] 5.1 Cập nhật `CLAUDE.md` (Status: Device check, offline, nhật ký; Storage contract: `hk1:v1:log`, `hk1:v1:device-check`; Privacy: tranh/MP3 lưu offline trong Cache Storage chỉ khi bố mẹ bấm, nhật ký không dữ liệu cá nhân, không gửi đi); chạy `npm test`, `npm run build`, `npm run e2e` (Chromium + WebKit + offline) đều xanh; xác nhận bằng output lệnh

## 6. Thủ công, không chặn

- [x] 6.1 **Thủ công, không chặn:** trên server công khai: `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work` → mọi dòng PASS, gồm ba dòng PWA mới — 2026-12-19 (verify): auto-deploy của 3851eb2 lên server, `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` → 23/23 PASS (gồm 10 dòng PWA: sw.js, asset-manifest.json, manifest.webmanifest); bản sửa khi verify được kiểm lại sau push
- [ ] 6.2 **Thủ công, không chặn (chuyển sang `p5-release-gate` 4.3b):** iPhone/iPad Safari thật: Device check → nghe Start/Middle/End của bốn bản và đối chiếu tranh (PHASE-5 §8.3); "Save for offline use" → "Ready offline"; bật chế độ máy bay, mở lại, làm một chặng nghe; thêm ra màn hình chính và ghi lại rằng app màn hình chính bắt đầu không có hồ sơ (vùng lưu riêng) rồi khôi phục bằng tệp sao lưu; ghi kết quả vào `acceptance.md` của `p5-release-gate`
