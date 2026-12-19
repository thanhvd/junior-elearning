# Design

## Context

- Build: `vitest run && tsc -b && vite build` → `dist/` (hashed `/assets/*`, `index.html`, `robots.txt`, `public/content/**` copy nguyên tên ≈ 27 MB, 416 tệp, trong đó bốn MP3 đề ≈ 15 MB). Chưa có manifest, biểu tượng, service worker.
- nginx (`deploy/nginx.conf`): `location /` no-cache (nên `/sw.js`, `/asset-manifest.json`, `/manifest.webmanifest` ở gốc đã no-cache), `/assets/` immutable 1 năm, `/content/` 7 ngày, MP3 hỗ trợ Range (206). Deploy chạy trên server công khai 15.235.167.42, không phải máy dev.
- `src/audio.ts`: `playClip(src, {start, end})`, `trackLength(src)`, `speak`, `stopAudio`, trạng thái `error`. `Ready.tsx` đã có thử loa với `sound-check.mp3`. Nội dung đề có `audio.src` và tranh cảnh cho từng task nghe.
- `src/storage.ts`: `externalChange` đánh dấu `stale` khi tab khác đổi một khóa trang đã đọc; `quarantine()` cách ly khóa hỏng.
- `ErrorBoundary` hiện "Something went wrong." và không ghi gì.
- Parent Hub, Settings (`hk1:v1:settings`), `__APP_VERSION__` có từ hai change trước. Playwright chạy trên `vite` dev (không SW).

## Goals / Non-Goals

**Goals:**
- Service worker viết tay, một tệp, đọc được trong 10 phút; không plugin, không thư viện.
- Kiểm thử offline thật bằng Playwright trên bản build (`vite preview`).
- Nhật ký không bao giờ làm hỏng thao tác hay gây "out of date".

**Non-Goals:**
- Tự tải 27 MB khi cài (chỉ tải khi bố mẹ bấm, tránh tốn dữ liệu di động).
- Lời nhắc "Update now"/`skipWaiting`: bản mới có hiệu lực ở lần tải lại sau (D3), không cần nút.
- Lưu tài nguyên theo từng lần phát (MP3 trả 206 không đưa được vào Cache API).
- Băm `profileId` trong nhật ký (không ghi `profileId` là đủ, đơn giản hơn).

## Decisions

### D1. `asset-manifest.json` và mã build sinh sau `vite build`

`scripts/build-offline.mjs` (Node, không phụ thuộc): duyệt `dist/`, tính SHA-256 + kích thước mỗi tệp, tách `shell` (`/`, `/assets/*`, `/manifest.webmanifest`, `/icons/*`, `/asset-manifest.json` không tự băm) và `content` (`/content/**`), mã build = 12 ký tự đầu SHA-256 của danh sách băm; ghi `dist/asset-manifest.json`; thay `__BUILD__` trong `dist/sw.js`. Kiểm mọi `src`/`image`/`audio` mà nội dung JSON tham chiếu có trong `content`, thiếu thì thoát mã 1 (build dừng, site đang chạy giữ nguyên như spec `static-hosting`). `package.json`: `"build": "vitest run && tsc -b && vite build && node scripts/build-offline.mjs"`. Lý do: một bước sau build, không cần plugin Vite; mã build đổi khi bất kỳ tệp nào đổi nên trình duyệt thấy `sw.js` mới.

### D2. `public/sw.js` viết tay

```
const BUILD = '__BUILD__', SHELL = 'le-shell-' + BUILD, CONTENT = 'le-content'
install:  cache SHELL ← fetch mọi url `shell` của /asset-manifest.json (cache: 'reload'). Không skipWaiting.
activate: xoá le-shell-* khác SHELL; xoá mục trong CONTENT không có trong danh sách hoặc khác x-sha256. clients.claim().
fetch (chỉ GET cùng origin):
  navigate          → fetch mạng; lỗi → SHELL '/'
  /asset-manifest.json → mạng trước, lỗi → SHELL
  /assets/*, /icons/*, /manifest.webmanifest → caches.match (mọi bộ le-shell-*, gồm cả bộ của SW mới đang chờ), rồi mạng
  /content/*        → CONTENT theo URL (bỏ qua header Range); có Range → cắt Blob, trả 206 + Content-Range; không có → mạng
  khác              → không gọi respondWith
```

- Trang HTML mạng trước. Lý do: giữ đúng spec "tải lại sau deploy nhận bản mới" khi có mạng và tránh lỗi kinh điển "kẹt bản cũ" của SW cache-first; offline vẫn có bản lưu.
- Range tự xử lý. Lý do: Safari iOS chỉ phát `<audio>` khi nhận 206 cho yêu cầu Range; trả 200 nguyên tệp làm MP3 không phát offline.
- Không `skipWaiting`: SW mới cài xong (đã lưu khung app của nó) rồi chờ tới khi mọi tab đóng. Trang cũ đang mở vẫn dùng SW cũ và khung cũ, nên tài nguyên không bị xoá dưới chân nó.
- Đăng ký trong `main.tsx` chỉ khi `import.meta.env.PROD && 'serviceWorker' in navigator`, sau sự kiện `load`. Dev và e2e thường không có SW.

### D3. Cập nhật không chen ngang

App không bao giờ gọi `location.reload()` vì có bản mới. Bản mới chạy khi trang được tải lại (có mạng: HTML mới từ mạng) hoặc mở lại sau khi SW mới kích hoạt. Bài dở đã lưu sau mỗi thao tác và mang `contentVersion` (`upgradeDraft` sẵn có), bản ghi đã nộp giữ bản chụp; hạn nộp là mốc tuyệt đối nên tải lại không cộng giờ. Lý do: PHASE-5 §10.2 chỉ cấm cập nhật chen ngang; không cần nút "Update after this activity" khi app không tự cập nhật.

### D4. "Save for offline use" ở phía trang

`src/offline.ts`: `saveForOffline(onProgress)` đọc `/asset-manifest.json`, với mỗi tệp `content`: nếu `CONTENT` đã có mục với `x-sha256` đúng → bỏ qua; nếu không `fetch(url, { cache: 'no-store' })` (không Range), `arrayBuffer`, SHA-256, khớp thì `cache.put(url, new Response(buf, { headers: { 'content-type', 'x-sha256' } }))`, sai thì ghi log `offline-save` và đánh dấu lỗi. Tuần tự từng tệp (≈ 410 tệp, nhẹ cho máy yếu). `offlineStatus()` → `'unsupported' | { ready: boolean; reason?: string }`: có `navigator.serviceWorker.controller`, `caches.has('le-shell-' + build)` với đủ url `shell`, mọi url `content` có `x-sha256` khớp. Hàm so khớp danh sách (thuần) kiểm bằng Vitest; phần Cache API kiểm bằng e2e offline. Lý do: trang tự dùng Cache API nên không cần kênh tin nhắn với SW.

### D5. Project Playwright `offline`

`playwright.config.ts`: `webServer` thành mảng, thêm `npx vite build && node scripts/build-offline.mjs && npx vite preview --port 4173 --strictPort`; project `offline` (Chromium, `baseURL` 4173, `testMatch: /offline\.spec/`); hai project cũ `testIgnore: /offline\.spec/`. WebKit của Playwright hỗ trợ SW hạn chế nên ca offline chỉ chạy Chromium; iOS thật là task thủ công.

### D6. Device check (`src/screens/DeviceCheck.tsx`)

- Dòng tự động: App version (`__APP_VERSION__` + build từ manifest), Browser storage (ghi/đọc/xoá `hk1:v1:device-check` trực tiếp qua `localStorage` trong `try`), Space (`navigator.storage.estimate()` → "About X MB used. The browser may allow about Y MB." hoặc "The browser doesn’t say."), Screen size, Motion, English voice (`speechSynthesis.getVoices()` lọc `localService && /^en[-_]/`; nghe `voiceschanged` một lần), Connection (`navigator.onLine`), Offline (`offlineStatus`).
- Nút: "Keep data on this device" (`navigator.storage.persist()`), "Play a test sound" (`playTrack('/content/sound-check.mp3')`), "Try an English voice" (`speak('Hello! Can you find the red car?')` — câu mẫu cố định của màn kiểm tra, không phải nội dung đề), "Save for offline use".
- Bốn khối nghe dựng từ dữ liệu: nhóm có `audio` trong `mock-test-1` và `mock-test-2` (theo thứ tự đề), tranh của nhóm, nhãn "Mock Test N · Task k". Start = 0–8 s, Middle = giữa ±4 s, End = 10 s cuối, qua `trackLength` + `playClip`. `stopAudio()` khi unmount.

### D7. Nhật ký (`src/log.ts`)

- `logEvent(code, safe?: string)`: nếu `settings.log !== false`, đọc `hk1:v1:log` (mảng), thêm `{ at, v: __APP_VERSION__, screen, code, safe }`, cắt còn 50, ghi thẳng `localStorage.setItem` trong `try` (không qua `store`). `screen` lấy từ biến module do `App` cập nhật mỗi lần đổi `screen`.
- `storage.ts`: `externalChange` bỏ qua `hk1:v1:log`. Lý do: nhật ký là dữ liệu ghi thêm của thiết bị, không cần revision; đi qua `store` sẽ làm tab khác "out of date" mỗi khi một tab ghi lỗi.
- Mã: `render-error` (ErrorBoundary `componentDidCatch`, `safe` = `error.name`), `script-error`/`promise-error` (`window` `error`/`unhandledrejection`, `safe` = tên tệp script không query), `audio-error` (khi `audio.ts` chuyển `error`, `safe` = src), `image-error` (`onError` của ảnh nội dung, `safe` = src), `damaged-data` (`quarantine`, `safe` = loại khóa `profiles|draft|attempt|review|settings`), `storage-failed` (lần `write` thất bại đầu của phiên), `offline-save` (`safe` = url).
- Settings thêm `log: boolean` (mặc định `true`), một ô "Technical log" ở mục Settings.

### D8. nginx và kiểm tra deploy

`deploy/nginx.conf` thêm:

```
location = /manifest.webmanifest {
    include /etc/nginx/snippets/headers.conf;
    add_header Cache-Control "no-cache" always;
    types { } default_type application/manifest+json;
}
```

(`/sw.js`, `/asset-manifest.json` dùng `location /` sẵn có: no-cache, MIME mặc định `application/javascript`, `application/json`). `scripts/deploy.sh --check` thêm: `/sw.js` 200 + no-cache + `content-type: (application|text)/javascript`; `/asset-manifest.json` 200 + no-cache + có `"/content/mock-test-1/task-1.mp3"`; `/manifest.webmanifest` 200 + `application/manifest+json`. Lý do: MIME `webmanifest` không chắc có trong `mime.types` của mọi bản nginx; khai báo tường minh và kiểm được bằng script.

## Risks / Trade-offs

- [iOS: app ở màn hình chính có vùng localStorage riêng với Safari] → dòng hướng dẫn ở About/Backup (đã thêm ở `p5-backup-restore`); task thủ công chuyển dữ liệu bằng tệp sao lưu trước khi dùng app màn hình chính.
- [Cache Storage bị trình duyệt xoá khi thiếu chỗ] → `offlineStatus` kiểm thật mỗi lần mở Device check, không lưu cờ "đã sẵn sàng"; "Keep data on this device" xin lưu bền.
- [Bản cũ đang mở offline nhận tranh của bản mới khi tên tệp giữ nguyên] → nội dung đổi thì `contentVersion` đổi và bản ghi giữ bản chụp; hiếm, chấp nhận.
- [Tính SHA-256 410 tệp trên máy yếu] → chỉ khi bấm nút, tuần tự, có tiến độ; kiểm tra trạng thái dùng header `x-sha256`, không băm lại.
- [SW lỗi làm trắng trang] → trang HTML luôn lấy mạng trước; gỡ khẩn cấp: deploy `sw.js` chỉ gồm `self.registration.unregister()` (ghi trong `deploy/README.md`).

## Migration Plan

Lần đầu deploy, trình duyệt cài SW và lưu khung app; dữ liệu localStorage không đổi. Rollback về bản không SW: deploy bản cũ cùng một `public/sw.js` tự gỡ (mục gỡ khẩn cấp trong README); không xoá localStorage.

## Quyết định khi áp

- **Mã build của trang đang chạy:** `index.html` có `<meta name="app-build" content="__BUILD__">`; `build-offline.mjs` thay cả trong `dist/index.html` và `dist/sw.js`. Mã build = 12 ký tự đầu SHA-256 của danh sách băm mọi tệp (index.html tính trước khi chèn mã), sau đó băm lại index.html cho `asset-manifest.json`. Device check đọc mã từ meta (dev: "dev"); nếu `asset-manifest.json` (mạng trước) là bản khác → "Not ready offline. A new version is ready. Reload the page." Script dừng nếu `dist/` đã xử lý (không còn `__BUILD__`).
- **Danh sách:** `shell` = mọi tệp `dist/` ngoài `/content/**`, `/sw.js`, `/asset-manifest.json`, `/robots.txt` (`/index.html` ghi là `/`): 7 tệp ≈ 0.6 MB. `content` = mọi tệp `dist/content`: 418 tệp ≈ 25.1 MB (đều được nội dung dùng). Kiểm tham chiếu: quét chuỗi `/content/…(jpg|png|mp3|…)` trong `src/**/*.{json,ts,tsx}` trừ test/fixture.
- **Chrome: trộn phần MP3 từ mạng và từ bản lưu bị lỗi** ("data source error") khi cùng trang đã tải phần đầu từ mạng rồi lưu offline (kiểm tra `ValidateDataOrigin` của bộ đệm media khi `crossorigin` chưa đặt; response SW tự dựng không có URL gốc). Sửa: phần tử audio chung và probe `trackLength` đặt `crossOrigin = 'anonymous'` (cùng origin nên không cần header CORS). Không lưu thêm ETag.
- **Xoá khóa:** quy tắc "`discard` là lệnh xoá duy nhất" giữ cho dữ liệu học. Hai ngoại lệ được ghi rõ: `probeStorage()` trong `storage.ts` xoá đúng khóa thử `hk1:v1:device-check` của nó (spec bắt buộc); "Clear log" **ghi `[]`** chứ không `removeItem`. `externalChange` bỏ qua `log` và `device-check`.
- **Nhật ký:** lưu mảng JSON thường (không envelope, không revision). `image-error` và `script-error` bắt bằng một listener `error` pha capture trên `window` (ảnh không nổi bọt) thay vì gắn `onError` từng ảnh; chỉ ảnh dưới `/content/`. `promise-error` ghi tên lỗi. `audio-error` ghi trong `audio.ts` cả khi phát lỗi lẫn khi probe độ dài lỗi (không ghi khi hết giờ chờ). `safe` là đường dẫn không query; origin khác chỉ ghi origin.
- **Device check:** tiêu đề như nguyên mẫu "Is this device ready?" (Head), hàng `.device-row` như nguyên mẫu (không dùng `.setting`; ô "Technical log" ở Settings dùng `.setting`). Nhãn có ký hiệu ✓ / ? / ! kèm chữ. Thêm hàng "Space", "Keep data", "Offline"; giữ hàng "Learning recordings" và "Manual checks" của nguyên mẫu; bỏ nút "Print" và "Refresh English voices" (nghe `voiceschanged` thay). Khối nghe: tiêu đề là `title` gốc của nhóm (không tự đặt tên), tranh luôn hiện (không `<details>`), nút Start/Middle/End thay `<audio controls>`. Độ dài bốn bản được nạp (metadata) khi mở Device check để Middle/End phát ngay trong cú chạm; bản không tải được hiện "This recording didn’t load." ngay. Tên lớp `.recording` (`.track` đã dùng cho thanh tiến độ trình phát).
- **Nhãn:** "Browser storage" lỗi → Needs attention; màn < 360 → Needs attention; còn lại không chặn dùng "Check manually" (Space, Keep data chưa bền, Connection, Offline chưa sẵn sàng hoặc không hỗ trợ, không có giọng).
- **Playwright:** `webServer` thêm bản build `vite preview :4173 --bypass-lock` (Vite 8 chỉ cho một preview mỗi dự án; `--bypass-lock` để chạy song song với preview :4174 của `npm run compare`). Ca lỗi hash dùng `context.route` (yêu cầu do SW gửi đi không qua `page.route`). Bản build không có `window.__audio` nên ca offline bắt phần tử audio bằng `addInitScript` bọc `HTMLMediaElement.prototype.play`.
- **Biểu tượng:** chụp `logoSvg` trên nền #bfe9ff (logo 80 %) bằng Playwright một lần, commit PNG; `purpose: "any"`.
- **nginx:** kiểm bằng container `nginx:alpine` cục bộ phục vụ `dist/` + `scripts/deploy.sh --check http://localhost:8089`: mọi dòng PASS (gồm 10 dòng PWA mới). Lần deploy đầu trên server: 2 dòng FAIL — `asset-manifest.json lists the recordings` (curl | grep -q với pipefail: SIGPIPE) và kiểu `manifest.webmanifest` (compose up không nạp lại nginx.conf: tệp bind-mount giữ inode cũ sau khi git thay tệp). Sửa: đọc vào biến rồi grep; `deploy.sh` so cấu hình trong container với `deploy/*.conf` và `docker restart` khi khác.
