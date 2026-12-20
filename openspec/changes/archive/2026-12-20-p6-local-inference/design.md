# Design

## Context

- Sau 6.1: `public/models/<id>/<revision>/…` + `public/models/ort/<version>/…` (gitignored, tải khi build), `speaking-models.lock.json`, `modelManifest.ts`, nhóm `speaking` trong `asset-manifest.json`; `policy.json` `devicePolicy` v1.
- Sau 6.2: `startCapture`, `prepareAudio`, `quality`, `replay`, `level`.
- `public/sw.js`: shell `le-shell-<build>`, nội dung `le-content` (kiểm `x-sha256`), chỉ GET cùng origin. `src/offline.ts`: "Save for offline use", `ready` khi shell + content đủ.
- CSP build (meta): `script-src 'self'; worker-src 'self'; connect-src 'self'`. Worker riêng (dedicated) nhận CSP từ header của chính tệp script worker, không kế thừa meta của trang (CSP3); trang không biên dịch WASM.
- nginx: `/` no-cache, `/assets/` immutable, `/content/` 7 ngày; header chung trong `headers.conf`.

## Goals / Non-Goals

**Goals:** suy luận thật cục bộ; không request nào ra ngoài origin; không nới CSP của trang; tải/gỡ an toàn; mục Setup đúng PHASE-6.html.

**Non-Goals:** bộ chấm (6.4), màn chơi của bé (6.5), lưu chữ nói an toàn (6.6), COOP/COEP để chạy WASM đa luồng (chỉ xem xét nếu benchmark 6.1 cho thấy một luồng quá chậm; khi đó là change riêng vì ảnh hưởng toàn site).

## Decisions

### D1. Cache riêng theo revision, page tải và kiểm

`modelCache.download(modelId)`: `navigator.storage.estimate()` → thiếu chỗ (cần ≥ 1.1 × byte còn thiếu) → `error: 'no-space'` ("Not enough space on this device."). Với mỗi tệp chưa có trong cache: `fetch` (AbortController), đọc stream đếm byte (tiến độ = tổng byte đã nhận / tổng byte manifest, kể cả khi nginx nén), `crypto.subtle.digest('SHA-256')`, khớp → `cache.put(url, new Response(blob, { headers: { 'x-sha256', 'content-type' } }))`; không khớp → `error: 'bad-file'`, không ghi. Cache: `le-model-<id>@<revision>` cho model, `le-model-ort-<version>` cho runtime, `le-speaking-<build>` cho chunk worker. Lỗi mạng/quota/hủy → `error`/`cancelled`, tệp đã kiểm vẫn giữ (lần sau tiếp tục). Sau khi đủ tệp → `warming-up`: worker nạp pipeline + chạy một lần trên 1 s âm thử → `ready`. Gói cũ (revision khác) chỉ bị xoá sau khi gói mới `ready` (§5.1). `remove(modelId)` xoá cache model đó, runtime và chunk worker nếu không model nào còn dùng; không chạm localStorage (§2.3, §7.4). Transformers.js `env.useBrowserCache = false` để chỉ có một cơ chế cache.

### D2. Service worker phục vụ nhóm speaking

`sw.js`: `/models/*` và `/assets/speaking/*` → `caches.match(path)` (tìm qua mọi cache) rồi mạng. Cài bản SW mới: nếu `await caches.has` một cache `le-model-*` (gia đình đã tải Coach) thì tải thêm chunk `/assets/speaking/*` của bản mới vào `le-speaking-<build>` (kiểm SHA-256 theo manifest) để Coach vẫn chạy offline sau deploy; `activate` xoá `le-speaking-*` của bản cũ. SW không bao giờ xoá `le-model-*` (chỉ page làm, D1). `src/offline.ts`: trạng thái "Ready offline" khi có hồ sơ bật Coach trên máy này thì đòi thêm nhóm speaking của model đã chọn (§5.1 "Offline chỉ được tuyên bố khi … model, WASM … đã sẵn sàng"). Device check thêm dòng "Speaking model" (Pass "Ready offline" / Check manually "Not downloaded" / không hiện khi flag Off).

### D3. Worker và giao thức

`vite.config.ts`: `worker: { format: 'es', rollupOptions: { output: { entryFileNames: 'assets/speaking/[name]-[hash].js', chunkFileNames: 'assets/speaking/[name]-[hash].js' } } }`; `new Worker(new URL('./asr.worker.ts', import.meta.url), { type: 'module' })` chỉ khi vào Coach đã bật (nạp động `asrClient`). Kiểm: chunk vào (`dist/assets/index-*.js`) không chứa "onnxruntime"/"transformers", tăng < 10 KB gzip so với baseline 6.0.

Worker: `env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = '/models/'; env.useBrowserCache = false; env.backends.onnx.wasm.wasmPaths = '/models/ort/<version>/'; env.backends.onnx.wasm.proxy = false`. `pipeline('automatic-speech-recognition', '<id>', { revision, device, dtype })` với model + dtype theo `policy.json`. Thông điệp: `{ type: 'load', modelId, backend }`, `{ type: 'transcribe', ctx: VoiceContext, pcm }` (pcm chuyển bằng transfer), `{ type: 'dispose' }`. Trả `AsrEvidence` (§7.1): `rawText` sau khi bỏ token đặc biệt/điều khiển, `usable`, `signals` (cờ chất lượng của 6.2 + `empty-output`, `repeated-tokens`, `too-long-output`), model id/revision, `engineVersion` (phiên bản Transformers.js), `backend`, `processingMs`. Không truyền `initial_prompt`/`prompt_ids`/`forced_decoder_ids` chứa nội dung bài; không có confidence 0–100 (§5.3).

`asrClient.transcribe(ctx, pcm, signal)`: một yêu cầu đang chạy; yêu cầu mới → yêu cầu cũ thành stale (kết quả về bị bỏ); kết quả chỉ nhận khi `requestId` và `ctx.epoch` khớp epoch hiện tại (đổi thẻ/người/ẩn trang/tắt Coach → epoch mới); kết quả lặp cùng `requestId` bị bỏ; quá 15 s (sau warm) → `worker.terminate()`, `technical-error: 'timeout'`, lần sau tạo worker mới. Không `console.*` với transcript; `log.ts` chỉ ghi mã lỗi, thời lượng, lớp thiết bị (§5.3).

### D4. Chọn backend bằng suy luận thật

`backend.ts`: nếu `devicePolicy` cho phép `webgpu` và `navigator.gpu?.requestAdapter()` có adapter → worker nạp với `device: 'webgpu'` và chạy thử 1 s; lỗi ở bất kỳ bước nào → `dispose` + `terminate`, tạo worker mới với `wasm` đúng một lần (A08); WASM lỗi bộ nhớ (`RangeError`, thông điệp có "memory"/"OOM") → `error: 'out-of-memory'` → Setup đề xuất model nhẹ hơn, màn chơi chuyển Speak together (A09). Không tự tải model thứ hai.

### D5. CSP và host

- Trang: CSP meta **không đổi** (§7.4 không nới toàn bộ).
- `deploy/nginx.conf` `location /assets/speaking/` (thừa kế immutable như `/assets/`) thêm `add_header Content-Security-Policy "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'" always;` — chính sách của worker. Nếu thử trên Safari iPad (task 8.2) cho thấy WASM bị chặn bởi chính sách của trang, thêm `'wasm-unsafe-eval'` vào `script-src` của trang (chỉ từ khóa này, không `'unsafe-eval'`) và ghi vào "Quyết định khi áp".
- `location /models/`: `Cache-Control: public, max-age=31536000, immutable` (đường dẫn có revision/phiên bản), `types { application/wasm wasm; application/octet-stream onnx; application/json json; text/javascript mjs js; text/plain txt; }`, `default_type application/octet-stream`; `gzip_types` thêm `application/wasm`.
- `headers.conf`: `Permissions-Policy "microphone=(self), camera=(), geolocation=()" always` (§7.4).
- `scripts/deploy.sh --check` thêm: Permissions-Policy có `microphone=(self)`; một tệp `.onnx` của lock trả 200 + immutable + `application/octet-stream`; tệp `.wasm` runtime trả `application/wasm`; một chunk `/assets/speaking/*.js` có header CSP chứa `'wasm-unsafe-eval'`; `asset-manifest.json` có nhóm `speaking`. `deploy/README.md`: bảng tệp model, cách tải tay khi server không tới được huggingface.co (rsync `public/models/`), cách tắt Coach khẩn (sửa `policy.json` `enabled: false`, push).

### D6. Đồng ý theo hồ sơ: `hk1:v1:{profileId}:coach`

`coachSettings.ts`: `{ enabled: boolean, modelId: string, saveText: false, consentAt?: string }`, đọc lỗi/thiếu → mặc định `enabled: false`, model theo `devicePolicy` của lớp máy. Ghi qua store (revision, lỗi ghi theo luồng sẵn có). Không thuộc backup (bật lại sau khi khôi phục là lựa chọn của phụ huynh trên máy đó). Coach dùng được khi: flag app bật ∧ `enabled` của hồ sơ ∧ model đã chọn `ready` ∧ không `unavailable` (thiếu `MediaRecorder`/`AudioContext`/secure context → "unavailable").

### D7. Màn Setup = mục Hub "Local Speaking Coach", đúng PHASE-6.html

Mục mới của Parent Hub (emoji 🎙️, sau "Practice progress"; chỉ hiện khi flag bật; cần người chơi đang chọn, không có thì "Choose a player first."). Nội dung theo inventory U01–U17 (chữ chế độ thật: lệch L12, L14 của `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design.md`): tag "For parents"; h1 "Local Speaking Coach"; "Your voice is processed on this device. Recordings are not saved. No paid API is required."; `.setting` "Enable local speaking" + `.switch`; lưới hai `.model` "Base English"/"Tiny English" với dòng phụ của prototype + "Download size: {n} MB" + tag "Selected"/"Choose model"; khối "Offline model" (tag "Ready"/"Not downloaded"/"Downloading…"/"Getting ready…"/"Couldn’t download", dòng "Download size: {n} MB. It stays on this device until you remove it.", `.meter` + "Downloading speaking model… {p}%" khi biết tổng byte, nút "Download model" (`.primary`, tắt khi công tắc tắt hoặc đã Ready), "Cancel" (`.plain`, khi đang tải), "Remove offline model" (`.plain`); `.setting` "Microphone check" + "The browser will ask for permission." + "Check microphone" (xin quyền thật, mở 2 s với mức âm, dừng track, kết quả trên `.statusline`); `.setting` "Save recordings" + "Off. Recordings will be temporary in-memory audio." + tag "Off"; `.setting` "Pronunciation assessment" + "Requires a validated acoustic model." + tag "Planned research"; nút `.primary` rộng "Back to speaking →". Lỗi: "Not enough space on this device.", "The download stopped. Check the connection and try again.", "This device needs a lighter model. Choose Tiny English.", "Speaking coach is not available in this browser." Tắt công tắc → hủy ngay attempt đang chạy, dừng track, `dispose` worker (§7.4).

### D8. Nền giao diện `.p6` dựng ở đây

Màn đầu tiên của Phase 6 là Setup, nên token và thành phần PHASE-6 (inventory G06–G17: nền gradient, `--ink/--soft/--green/--leaf…`, font, h1–h3, nút gốc + `.primary/.secondary/.plain/.danger`, hover `brightness(.97) translateY(-1px)`, pressed `translateY(1px)`, disabled .45, focus `3px #3473d1` offset 3, `.tag(.warm/.blue)`, `.card`, `.subtle`, `.layout`, `.meter`, `.setting`, `.switch`, `.model`, `.statusline`, breakpoints 850/470, giảm chuyển động) vào `src/styles.css` dưới `.p6` (giống cách `.p5`), áp cho mục Hub này và các màn Coach sau. Header app và khung Hub giữ nguyên (lệch L1).

## Risks / Trade-offs

- [Safari xoá Cache Storage sau 7 ngày không dùng (ITP) hoặc khi thiếu chỗ] → kiểm Ready mỗi lần vào Coach; mất gói → "Speaking coach is getting ready." + Speak together; nút Download lại. Đề nghị "Keep data on this device" có sẵn ở Device check.
- [nginx nén `.wasm` → không có Content-Length] → tiến độ dựa trên byte của manifest, không dựa header.
- [Worker treo không hủy được] → terminate theo timeout, tạo lại khi cần.

## Quyết định khi áp

- **Runtime ONNX không vào bundle:** Vite gói kèm một bản `ort-wasm-simd-threaded.asyncify.wasm` 26.8 MB vào `assets/speaking/`. Dùng export condition `onnxruntime-web-use-extern-wasm` (`resolve.conditions` trong `vite.config.ts`): chunk worker còn ≈ 0.5 MB (gzip 137 KB), WASM chỉ lấy từ `/models/ort/<phiên bản>/` theo lock (`wasmPaths`). `release-check` thêm: `dist/assets/speaking` = nhóm speaking, không `.wasm` ở đó, `index-*.js` không chứa `onnxruntime`/`@huggingface/transformers`.
- **Chunk lười:** `CoachSetup` (`React.lazy`), `asrClient` (import động trong `App.tsx`), `modelCache` (import động trong `DeviceCheck.tsx`, `offline.ts`); `coachSettings.ts` giữ hằng `MODEL_IDS` thay vì đọc lock, nên lock JSON không vào `index`. Gzip -9 so với HEAD `dafe191` (cùng 6.0 baseline): `index-*.js` 149 381 → 152 275 B (+2.9 KB), CSS 13 040 → 14 097 B (+1.1 KB), tổng +4.0 KB < 10 KB. Chunk lười: CoachSetup 2.2 KB, asrClient 5.4 KB, modelCache 2.2 KB (gzip).
- **Giấy phép:** banner trong chunk worker trỏ tới `assets/speaking/THIRD-PARTY-LICENSES.txt` (plugin `licences()` của worker: transformers 4.3.2 Apache-2.0, onnxruntime-web/common MIT, @huggingface/jinja, tokenizers); thông báo MIT của ORT vẫn nằm trong chunk.
- **Model mặc định theo máy (D6):** hồ sơ mới lấy `devicePolicy` của lớp máy (p6-policy-1: Tiny ở mọi lớp), prototype mặc định Base cho Maya. Đổi điều phụ huynh thấy ở trạng thái đầu nên ghi thành lệch **L16** (`openspec/changes/archive/2026-12-20-p6-coach-ui-games/design.md`; buộc bởi PHASE-6 §2.1 + benchmark 6.1). Trạng thái S23/S24 vì vậy được dựng bằng cách chọn thẻ Base rồi tải.
- **Công tắc 62×35 như design, vùng chạm 51 px** bằng `.switch::after` trong suốt (`inset: -8px -1px`) cho luật ≥ 48 px; nhìn không đổi, nên không ghi là lệch.
- **"Check microphone" bấm được cả khi công tắc tắt** (như prototype; người lớn kiểm micro trước khi bật). "Download model" tắt khi công tắc tắt, đang tải hoặc đã Ready (U09).
- **Lỗi kỹ thuật** vào log: `model-download` (mã lỗi tải) và `asr-error` (`<mã> · <ms> ms · <lớp máy>`), không có chữ nói, tên hay profileId.
- **Luật "you" một mình** để cho `p6-coverage-evaluation`; ở đây chỉ chặn đầu ra rỗng / lặp / quá dài (`guardOutput`) và đầu vào im lặng / quá ngắn (`gateInput`, không gửi worker).
- **E2E:** project `offline` giờ dựng bản `VITE_COACH=1` vào `dist-e2e/` (gitignored; `build-offline.mjs` nhận thư mục), `dist/` vẫn là bản deploy. Stub micro WebKit đặt trên `MediaDevices.prototype` (trên trang app WebKit trả về `navigator.mediaDevices` mới, mất thuộc tính riêng). `e2e/voice.ts` dùng chung cho `asr.spec`, `setup.spec`, `offline.spec`.
- **Host (5.1):** `nginx -t` trong `nginx:alpine` OK; container cục bộ với `dist/` → `scripts/deploy.sh --check http://localhost:18080` "All checks passed" (có Permissions-Policy và CSP của chunk worker). Cùng container với bản `VITE_COACH=1`: Hub → Tiny → Download → Ready sau 2.9 s, không lỗi CSP trong console (Chromium áp CSP header của worker, `'wasm-unsafe-eval'` đủ).
- **Thời gian (8.3, máy Mac dev, Chromium headless, WASM, fixture "It’s red." có 0.5 s lặng đầu):** Tiny: cold (nạp + suy luận thử 1 s) 2.5 s, warm 1.15–1.20 s/lần; Base: cold 4.5 s, warm 2.5–2.6 s/lần. Cả hai ra "It's red.". iPad: chờ 8.4.
- **So ảnh (7.5):** `APP_URL=http://localhost:4174 npm run compare -- p6-setup p6-setup-off p6-setup-tiny p6-setup-ready --probe` (cả 1280 và 390, bản `VITE_COACH=1`, gói model thật do preview phục vụ thay cho `page.route`). Sửa sau lần đầu: h1–h3 về `font-weight: 700` (bold của trình duyệt như prototype, trước là 900), `b/strong` về `bolder` (900 trên chữ 600, trước 800), `.model` gap 8px. Còn khác: (1) khung Hub, header, bề rộng panel 855 px thay 1078 px (L1; ở 390 px 327 px thay 330 px); (2) chữ L12/L14 (tag "For parents", dòng phụ, "Ready"/"Not downloaded", "Download size…", "Download model", "Remove offline model", "The browser will ask for permission.") và độ rộng nút/tag theo chữ; (3) thẻ `.model` cao hơn 21 px vì dòng "Download size: {n} MB" (L14). Màu, viền, bo góc, padding, cỡ chữ, hover/pressed/disabled của `.switch`, `.model`, `.primary`, `.plain`, `.secondary`, `.statusline` trùng prototype. Không có lệch nào ngoài L1/L12/L14.
- **Verify (sửa):** (a) ở 390 px "Microphone check" xuống hai dòng do dòng phụ L14 ngắn hơn làm `flex` chia khác, và `.p6 button`/`.setting > div` mang `min-width: 0` (prototype `auto`) nên nút co dưới min-content; công tắc `flex: none` giữ 62 px trong khi prototype co còn 53 px (390) / 44 px (320). Sửa: `min-width: auto` như prototype, `.setting > .secondary { flex-shrink: 2 }`, công tắc co như prototype nhưng `min-width: 48px` (luật ≥ 48 px; ở 320 px 48 thay 44). Đo lại 320/390/430/470/820/1280: mọi tiêu đề `.setting` xuống dòng đúng như prototype, nút "Check microphone" 142 px như prototype ở 390/320. (b) Model mặc định → L16. (c) Load WebGPU treo tới `LOAD_TIMEOUT_MS` giờ chỉ giải phóng worker đó rồi thử WASM một lần (trước kia `kill()` bỏ luôn lần WASM); hủy giữa lúc khởi động không thử backend thứ hai.

## Lệch so với design (cần user duyệt)

- **L16** (`openspec/changes/archive/2026-12-20-p6-coach-ui-games/design.md`): thẻ model chọn sẵn của hồ sơ mới theo `devicePolicy` (Tiny English ở p6-policy-1) thay cho Base English của prototype; chọn Base thì giống prototype. Buộc bởi PHASE-6 §2.1 (mặc định theo benchmark 6.1).
- Công tắc ở 320 px rộng 48 px thay 44 px của prototype (luật cứng chạm ≥ 48 px); từ 390 px trở lên khớp prototype.
