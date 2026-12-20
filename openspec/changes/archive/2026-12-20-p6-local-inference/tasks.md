# Tasks

Trước khi áp: archive `p6-model-spike`, `p6-audio-recorder`. Phần tử design do change này xây (inventory `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md`): G06–G17 (task 7.0), G18/B02/B07 (3.3), U01–U05, U12, U13, U15, U17 (7.1), U06, U16 (7.2), U07–U10 (7.3), U11, U14 (7.4), B01 (6.1); trạng thái S23–S26. Lệch đã liệt kê: L1, L12, L14, L16 (`openspec/changes/archive/2026-12-20-p6-coach-ui-games/design.md`). Ước lượng 10–15 giờ.

## 1. Test trước (2 giờ)

- [x] 1.1 Test đỏ: `src/speaking/asr/modelCache.test.ts` (A07: tải dở rồi mất mạng → `error`, tệp đã kiểm giữ lại, không `ready`; hết quota/`estimate` thiếu chỗ → `no-space`; một tệp sai SHA-256 → `bad-file`, không vào cache; Cancel → `cancelled`; tiến độ = byte nhận / byte manifest; `remove` chỉ xoá cache `le-model-*` của model đó, localStorage nguyên vẹn), `asrClient.test.ts` (A11: kết quả sau timeout bị bỏ; hai kết quả cùng `requestId` → nhận một; epoch đổi giữa chừng → bỏ; quá 15 s → `terminate` + `technical-error: 'timeout'`; chỉ một worker tồn tại), `backend.test.ts` (A08: `requestAdapter` có, `requestDevice` ném → dispose, một lần WASM, không lần thứ ba; A09: lỗi bộ nhớ → `out-of-memory`), `src/speaking/silenceGate.test.ts` (A12: PCM im lặng/ngắn → không gọi worker; output rỗng/lặp token/quá dài → `usable: false`)

## 2. Model manager (2–3 giờ)

- [x] 2.1 `src/speaking/asr/modelCache.ts` (D1): trạng thái, tải theo manifest, SHA-256, tiếp tục, Cancel, giữ gói cũ tới khi gói mới `ready`, `remove`
- [x] 2.2 `navigator.storage.estimate()` trước khi tải; thông điệp lỗi English (D7) qua `modelCache` → Setup

## 3. Worker và client (2–3 giờ)

- [x] 3.1 `src/speaking/asr/asr.worker.ts` (D3): env chỉ cục bộ, pipeline theo `policy.json`, `AsrEvidence` đủ trường, không prompt chứa đáp án (`grep -n "initial_prompt\|prompt_ids\|forced_decoder" src` rỗng), không `console.*` có transcript
- [x] 3.2 `vite.config.ts` worker output `assets/speaking/…`, nạp động; xác nhận: `dist/assets/index-*.js` không chứa "onnxruntime", gzip tăng < 10 KB so với `baseline.md` của 6.0
- [x] 3.3 `src/speaking/asr/asrClient.ts` + `backend.ts` (D3, D4): một yêu cầu, epoch/requestId, timeout 15 s, terminate, WebGPU→WASM một lần; `pagehide`/ẩn trang/đổi người/tắt Coach → epoch mới, hủy (inventory G18, B02, B07; A10)

## 4. Offline (1–2 giờ)

- [x] 4.1 `scripts/build-offline.mjs`: chunk `/assets/speaking/**` vào nhóm `speaking` (không vào shell); `public/sw.js` (D2): phục vụ `/models/` và `/assets/speaking/` từ cache, cài bản mới tự lấy chunk speaking nếu có `le-model-*`, `activate` xoá `le-speaking-*` cũ, không bao giờ xoá `le-model-*`
- [x] 4.2 `src/offline.ts`: "Ready offline" đòi nhóm speaking khi có hồ sơ bật Coach; `src/screens/DeviceCheck.tsx` dòng "Speaking model" (D2); test `src/offline.test.ts`: Coach bật + thiếu tệp model → không ready; Coach tắt → như cũ

## 5. Host và CSP (1 giờ)

- [x] 5.1 `deploy/nginx.conf` (`location /models/`, CSP header cho `/assets/speaking/`, gzip `application/wasm`), `deploy/headers.conf` (Permissions-Policy), `scripts/deploy.sh --check` (các dòng D5), `deploy/README.md` (bảng tệp model, tải tay, tắt khẩn); xác nhận: `bash -n scripts/deploy.sh`; `docker run --rm -v "$PWD/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro" -v "$PWD/deploy/headers.conf:/etc/nginx/snippets/headers.conf:ro" nginx:alpine nginx -t`; chạy container cục bộ với `dist/` và `scripts/deploy.sh --check http://<container>` PASS

## 6. Đồng ý theo hồ sơ (1 giờ)

- [x] 6.1 `src/speaking/coachSettings.ts` + test (D6, inventory B01): mặc định Off; hai hồ sơ tên giống nhau giữ cài đặt riêng theo `profileId`; khóa `…:coach` không có trong tệp backup (`src/backup.test.ts`); `coachAvailable()` = flag ∧ enabled ∧ ready ∧ hỗ trợ

## 7. Mục Hub "Local Speaking Coach" (3–4 giờ)

- [x] 7.0 `src/styles.css` `.p6` (D8, inventory G06–G17): token, font, nút + biến thể, hover/pressed/disabled/focus, `.tag`, `.card`, `.subtle`, `.layout`, `.meter`, `.setting`, `.switch`, `.model`, `.statusline`, breakpoints 850/470, giảm chuyển động (OS và `data-motion="reduce"`)
- [x] 7.1 `src/screens/CoachSetup.tsx` + mục Hub (`ParentHub.tsx` `Section` mới, emoji 🎙️, chỉ khi flag bật) (D7, inventory U01–U05, U12, U13, U15, U17): tag, h1, dòng phụ, công tắc (lưu `…:coach`, tắt → hủy attempt/track/worker), "Save recordings · Off", "Pronunciation assessment · Planned research", "Back to speaking →"
- [x] 7.2 Thẻ model Base/Tiny (inventory U06, U16): `.model.active`, tag "Selected"/"Choose model", "Download size: {n} MB" từ manifest; đổi model → trạng thái theo gói của model đó
- [x] 7.3 Khối "Offline model" (inventory U07–U10): tag trạng thái, dòng dung lượng, "Download model", `.meter` + "Downloading speaking model… {p}%" (hoặc "Downloading speaking model…" khi chưa biết tổng), "Cancel", "Remove offline model", thông điệp lỗi
- [x] 7.4 "Microphone check" thật (inventory U11, U14) dùng `startCapture` 2 s + `level`: "Microphone works." / "Microphone is off. Ask a grown-up to allow the microphone." / "No microphone found." trên `.statusline aria-live="polite"`
- [x] 7.5 `scripts/compare-screens.mjs`: `p6-setup`, `p6-setup-off`, `p6-setup-tiny`, `p6-setup-ready` (proto: `docs/PHASE-6.html` bấm nav "Setup", công tắc, thẻ Tiny, "Simulate model download"; app: build `VITE_COACH=1`, Hub → "Local Speaking Coach" với trạng thái tương ứng, model giả lập bằng `page.route` cho `/models/`), probe `.switch`, `.model`, `.primary`, `.plain`, `.secondary` ở rest/hover/active; `npm run compare -- p6-setup p6-setup-off p6-setup-tiny p6-setup-ready --mobile --probe` chỉ còn khác ở chữ của L12/L14 và header (L1); ghi kết quả vào "Quyết định khi áp"

## 8. Tích hợp và kết thúc (2 giờ)

- [x] 8.1 `e2e/setup.spec.ts` (Chromium + WebKit, `?coach=1`): Hub → Local Speaking Coach mặc định Off, nút Download tắt; bật → Download (route `/models/` phục vụ tệp thật từ `public/models` hoặc giả có SHA khớp) → `.meter` tăng → "Ready"; Cancel giữa chừng → "Not downloaded", tải lại tiếp tục; "Remove offline model" → "Not downloaded", localStorage không đổi trừ `…:coach`; 390 px và 320 px không tràn, mọi nút ≥ 48 px, Tab có viền focus. `e2e/asr.spec.ts` (Chromium, bỏ qua nếu thiếu `public/models` hoặc WAV): tải Tiny thật → `bench/recorder.html` chuyển PCM của `p2c-01-its-red-daniel.wav` qua `asrClient` → `rawText` chứa "red"; `silence-3s.wav` → không gọi worker; stub WebGPU lỗi → backend `wasm` (A08); mọi request cùng origin, không có body âm thanh (§11.1 Privacy, D03)
- [x] 8.2 `e2e/offline.spec.ts` (project `offline`, build `VITE_COACH=1`): tải model → `setOffline(true)` → reload → `asrClient` nhận dạng fixture được (D03); `registration.update()` với bản build mới không làm mất Coach offline
- [x] 8.3 `npm test`, `npm run build`, `npm run e2e` xanh; ghi thời gian warm/cold của bản build vào "Quyết định khi áp"
- [ ] 8.4 **Thủ công:** sau auto-deploy, `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` → PASS cả dòng mới; trên iPad Safari thật: Hub → Local Speaking Coach → bật → Download Tiny → Ready; "Check microphone" → hỏi quyền → "Microphone works."; mạng bật/tắt; ghi việc Safari có áp CSP trang lên worker không (D5) và cold/warm vào `design.md`

> 8.4 chưa làm (cần người và iPad thật). Cách làm: sau auto-deploy chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` (dòng Permissions-Policy và chunk `/assets/speaking/` phải PASS). Bản live có flag Off, nên để thử trên iPad Safari cần một bản `VITE_COACH=1` không deploy: trên Mac `VITE_COACH=1 npx vite build --outDir dist-e2e && node scripts/build-offline.mjs dist-e2e`, phục vụ bằng nginx của `deploy/` qua HTTPS trong mạng nhà (hoặc `npx vite preview --outDir dist-e2e --host` + đường hầm HTTPS), mở trên iPad: Hub → Local Speaking Coach → bật → chọn Tiny English → Download model → "Ready"; "Check microphone" → Safari hỏi quyền → "Microphone works."; tắt Wi-Fi, mở lại → vẫn "Ready"; ghi vào `design.md` (Quyết định khi áp): Safari có áp CSP của trang lên worker không (Ready = không chặn; "Couldn’t download" + lỗi CSP trong Web Inspector = có), thời gian cold (Download → Ready) và warm.
