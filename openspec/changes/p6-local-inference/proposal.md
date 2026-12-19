# Proposal

## Why

Có gói model pin (6.1) và PCM 16 kHz (6.2), app cần chạy Whisper thật trong trình duyệt mà không treo giao diện, tải model theo nhu cầu với tiến độ byte, hủy/gỡ được, chỉ báo Ready khi gói đủ và pipeline khởi tạo xong, dùng được offline, bỏ mọi kết quả muộn, và không nới CSP toàn site (PHASE-6 §5.1, §5.3, §7.4). Phụ huynh cũng cần một nơi bật Coach cho từng bé, chọn model, tải/gỡ model và kiểm micro: mục **Local Speaking Coach** trong Parent Hub, đúng màn Setup của `docs/PHASE-6.html`. Mốc 6.3 (§9), ca A07–A12, D03.

Change 4/9. Phụ thuộc `p6-model-spike` và `p6-audio-recorder`. Ước lượng 8–12 giờ (§9) + 2–3 giờ cho màn Setup.

## What Changes

- **Model manager** (`modelCache.ts`): trạng thái `unavailable → not-downloaded → downloading → warming-up → ready`, nhánh `error`/`cancelled`; tải từng tệp theo manifest với tiến độ byte và %, kiểm SHA-256 trước khi đưa vào Cache Storage (`le-model-<id>@<revision>`, `le-model-ort-<version>`), tiếp tục phần thiếu, kiểm dung lượng trước, Cancel, "Remove offline model" chỉ xoá gói; giữ gói cũ tới khi gói mới warm-up xong.
- **Worker** (`asr.worker.ts`) + **client** (`asrClient.ts`): một worker, một pipeline, `Float32Array` chuyển bằng transferable, mỗi yêu cầu mang `VoiceContext`; WebGPU chỉ khi khởi tạo + suy luận thử thật thành công, lỗi → giải phóng rồi thử WASM đúng một lần; timeout 15 s sau warm → terminate; kết quả muộn/lặp/khác epoch bị bỏ; không bao giờ đưa đáp án vào model; transcript không vào log/console.
- **Bundle**: Transformers.js chỉ nằm trong chunk worker `assets/speaking/…` (nạp động), app shell không lớn thêm đáng kể.
- **Offline**: `asset-manifest.json` nhóm `speaking` gồm cả chunk worker; service worker trả `/models/` và `/assets/speaking/` từ cache khi đã tải; worker mới của bản deploy sau tự lấy chunk Coach mới nếu máy đã tải model; Device check thêm dòng "Speaking model".
- **Host**: CSP tài liệu giữ nguyên; header CSP riêng cho script worker có `'wasm-unsafe-eval'`; nginx `location /models/` (immutable, MIME `.onnx`/`.wasm`), `Permissions-Policy: microphone=(self), camera=(), geolocation=()`; `scripts/deploy.sh --check` kiểm thêm.
- **Mục Hub "Local Speaking Coach"** (inventory U01–U17): công tắc bật theo hồ sơ (lưu `…:coach`, mặc định Off), hai thẻ model Base/Tiny có dung lượng, khối "Offline model" (Download/Cancel/Remove, tiến độ, lỗi), "Microphone check" thật, "Save recordings · Off", "Pronunciation assessment · Planned research", "Back to speaking →"; nền giao diện `.p6` (token, nút, trạng thái hover/pressed/focus, responsive) theo PHASE-6.html.

## Capabilities

### New Capabilities
- `speech-recognition`: worker Whisper cục bộ, giao thức yêu cầu/kết quả, chống kết quả muộn, timeout, chọn backend.
- `model-cache`: tải/kiểm/hủy/gỡ gói model, trạng thái Ready, offline.
- `coach-setup`: mục Local Speaking Coach trong Parent Hub, đồng ý theo hồ sơ.

### Modified Capabilities
- `offline-app`: nhóm `speaking` (model, runtime, chunk worker) được lưu khi phụ huynh tải model; trạng thái offline tính cả Coach khi bật.
- `static-hosting`: `/models/` cache bất biến và đúng MIME, CSP worker, Permissions-Policy micro, kiểm tra deploy.
- `device-storage`: khóa `…:coach`.
- `parent-hub`: thêm mục Local Speaking Coach.
- `device-check`: dòng "Speaking model".

## Impact

- Mã: `src/speaking/asr/modelCache.ts`, `asr.worker.ts`, `asrClient.ts`, `backend.ts` (+ test), `src/speaking/coachSettings.ts` (+ test), `src/screens/CoachSetup.tsx`, `src/screens/ParentHub.tsx` (mục mới), `src/screens/DeviceCheck.tsx` (dòng mới), `src/styles.css` (`.p6`), `vite.config.ts` (worker output), `public/sw.js`, `scripts/build-offline.mjs`, `src/offline.ts`, `deploy/nginx.conf`, `deploy/headers.conf`, `scripts/deploy.sh`, `deploy/README.md`, `scripts/compare-screens.mjs`, `e2e/asr.spec.ts`, `e2e/setup.spec.ts`, `e2e/offline.spec.ts`.
- Bộ nhớ thiết bị: ≈ 65 MiB (Tiny) hoặc ≈ 100 MiB (Base) trong Cache Storage, chỉ khi phụ huynh bấm "Download model".
