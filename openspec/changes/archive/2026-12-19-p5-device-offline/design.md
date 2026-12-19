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
install:  cache SHELL ← fetch mọi url `shell` của /asset-manifest.json (cache: 'reload'). skipWaiting chỉ khi trang cùng build xin (xem "Khi verify").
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
- ~~Không `skipWaiting`~~ (đổi khi verify): SW mới cài xong (đã lưu khung app của nó) và chỉ tiếp quản khi một trang **chạy đúng build của nó** xin; không bao giờ tự tải lại trang.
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

### Khi verify

- **Đường cập nhật (lỗi thật, đã sửa):** không `skipWaiting` thì SW mới chờ mãi khi chỉ có một tab hoặc app màn hình chính iOS (tab cũ không bao giờ "đóng" trước khi tải lại). Đo bằng e2e: build A → deploy B (đổi mã build trong `dist/`) → tải lại: trang chạy B (HTML mạng trước) nhưng SW A vẫn điều khiển, `le-shell-A` còn, B kẹt ở `waiting`; offline thì app chạy khung A cũ trong khi Device check đã báo "Ready offline" cho B, và dọn content/sửa SW không bao giờ tới. Sửa đơn giản nhất: SW nghe tin `{ type: 'take-over', build }` và chỉ `skipWaiting()` khi `build === BUILD`; `main.tsx` sau `register()` gọi `adoptWorker(reg)` (`src/offline.ts`) gửi tin cho `reg.waiting ?? reg.installing` và cho worker mới ở `updatefound`, kèm mã build của trang đang chạy. Trang đã là bản mới nên tiếp quản không đổi gì dưới chân nó → **không reload, không cần nút, không cần chờ tap**; trang của build cũ (kể cả trang mở offline từ khung cũ) gửi mã cũ nên SW mới tiếp tục chờ. Tab cũ đang làm bài bị SW mới `claim` nhưng không tải lại; app là một bundle JS (không chunk lười) nên không có tệp nào bị thiếu dưới chân nó. Test: `e2e/offline.spec.ts` "update path, one tab…" (không còn `waiting`, chỉ còn `le-shell-B`, offline tải lại chạy B, không màn trắng) và "update path, a round open in one tab…" (tab B mới tiếp quản, đề 40 min ở tab A không tải lại, nộp được). Hai test này đỏ trước khi sửa.
- **Khung cũ / chunk mới:** điều hướng mạng trước nên có mạng luôn nhận HTML mới; `/assets/*` tìm trong mọi `le-shell-*` rồi mạng; offline trả `/` của SW đang điều khiển, đi cùng JS của chính khung đó → không có cặp HTML cũ + JS không tồn tại. `rsync --delete-delay` chép `asset-manifest.json` và `assets/` trước `index.html`, `sw.js` sau cùng, xoá tệp cũ cuối cùng.
- **Range:** đúng spec (bytes=0-1, mở cuối, hậu tố `-n`, cắt `end` quá cỡ, 416 kèm `bytes */size`, không Range → 200 nguyên tệp); thêm test e2e "a saved recording answers byte ranges…". Nhiều khoảng (`a-b,c-d`) → 416; trình duyệt không gửi kiểu này cho media. `crossOrigin='anonymous'` cùng origin: WebKit e2e (dev server) vẫn xanh các ca audio; xác nhận trên iPhone thật vẫn nằm ở 6.2.
- **SW không đụng:** chỉ GET cùng origin http(s) (blob:, data:, POST, origin khác → không `respondWith`); chỉ cache những url trong `asset-manifest.json` (khung do SW `addAll`, content do trang lưu sau khi kiểm hash); không bao giờ cache response mạng tuỳ ý, không có `docs/` trong `dist/`; không có localStorage trong SW. Thêm test "plain http…": giả lập ngữ cảnh không an toàn (không `serviceWorker`, `caches`, `crypto.subtle`, `storage`, `clipboard`) → Device check "This browser can’t work offline.", nút lưu tắt, không lỗi console.
- **Ready offline:** tính lại mỗi lần mở Device check và sau mỗi lần lưu, từ Cache Storage thật (không cờ); mục content chỉ được ghi bằng `cache.put` (nguyên tử) sau khi kiểm SHA-256, nên không có bản lưu dở mang `x-sha256` đúng. Giữ nguyên, không băm lại 25 MB mỗi lần mở.
- **Hết dung lượng (đã sửa):** `saveForOffline` trước đây có thể ném (mở `caches` lỗi) làm nút kẹt ở "Saving x of y", và khi `QuotaExceededError` vẫn tải tiếp mọi tệp còn lại. Nay không bao giờ ném, trả `{ failed, full }`, dừng ngay ở lỗi quota; Device check hiện "This device is out of space. Free some space, then try again." (tệp đã lưu đúng giữ lại, lần sau bỏ qua). Test Vitest trong `src/offline.test.ts`.
- **Nhật ký:** xác nhận không có tên, `profileId` (`damaged-data` chỉ ghi loại bản ghi), câu trả lời hay chữ nhập (lỗi chỉ ghi `name`, đường dẫn không query); "Copy log" chỉ `navigator.clipboard`; ghi thẳng localStorage, `externalChange` bỏ qua `log`; lỗi ghi bị nuốt.
- **Xoá:** `probeStorage()` chỉ `removeItem('hk1:v1:device-check')`, "Clear log" ghi `[]`; không lệnh nào chạm `hk1:v1:{profileId}:`. Giữ.
- **Giao diện:** `npm run compare -- hub-device hub-settings --mobile --probe` 0 dòng khác. Giữ các quyết định `.device-row`, bỏ Print và "Refresh English voices", tranh luôn hiện. Trên di động nhãn trạng thái xuống dưới chữ (nguyên mẫu để bên phải) — giữ vì 360 px + Extra large không đủ chỗ. 360×740 Extra large (Chromium + WebKit): không tràn ngang, mọi nút ≥ 48 px, Tab có viền focus, giảm chuyển động → transition 0s. Sửa nhỏ: thẻ tên người chơi ở đầu bảng Hub (`.tag.who`) bị bẻ "Mâ/y" ở Extra large → một dòng, cắt "…" khi quá nửa chiều ngang.

