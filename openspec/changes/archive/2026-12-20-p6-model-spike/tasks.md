# Tasks

Trước khi áp: archive `p6-inventory-compat`. Change này không xây phần tử UI của `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` (chỉ ghi kích thước đo được cho U06/U08). Ước lượng 6–10 giờ + đo thủ công trên iPad.

## 1. Dependency và giấy phép (1–2 giờ)

- [x] 1.1 `npm install --save-exact @huggingface/transformers@4.3.2` (hoặc bản ổn định mới nhất lúc áp, ghi lý do) (D2); ghi phiên bản `onnxruntime-web` kéo theo; đo `docker run --rm -v "$PWD:/app" -w /app node:24 npm ci --no-audit --no-fund` (thời gian, dung lượng `node_modules`, postinstall có tải binary không) vào `benchmark.md`; nếu cần, thêm `overrides` hợp lệ và chạy lại
- [x] 1.2 `licences.md` (D3): Transformers.js, onnxruntime-web, @huggingface/tokenizers, @huggingface/jinja, trọng số Whisper (MIT), `Xenova/whisper-tiny.en@79fb389…`, `Xenova/whisper-base.en@95bf40a…` (Apache-2.0 theo card) — đường dẫn LICENSE ở revision pin, nghĩa vụ; kiểm không có điều khoản cấm dùng giáo dục/trẻ em hay buộc gửi dữ liệu

## 2. Gói model cùng origin (2–3 giờ)

- [x] 2.1 `scripts/fetch-models.mjs` + `speaking-models.lock.json` (D1): chế độ thường (kiểm/tải/copy runtime) và `--write-lock`; `.gitignore` thêm `public/models/` và `test-results/voice/`; `package.json` script `models` và `build` mới; xác nhận: `npm run models` tạo `public/models/Xenova/whisper-tiny.en/79fb389…/onnx/encoder_model_quantized.onnx` khớp `shasum -a 256`; sửa một byte → chạy lại báo sai hash và tải lại; tắt mạng với cache đủ → thoát 0; tắt mạng thiếu tệp → thoát 1 có tên tệp; `npm run build` → `dist/models/…` có đủ tệp + LICENSE
- [x] 2.2 `scripts/build-offline.mjs`: `/models/**` không vào `shell` mà vào nhóm mới `speaking` của `asset-manifest.json` (D8); xác nhận: sau `npm run build`, `shell` không có URL `/models/`, tổng shell vẫn ≈ 0.6 MB, `speaking` liệt kê đủ tệp lock với SHA-256 khớp; `e2e/offline.spec.ts` vẫn xanh (service worker chưa phục vụ `/models/`, để `p6-local-inference`)
- [x] 2.3 `src/speaking/asr/modelManifest.ts` + test (D7): URL chỉ dưới `/models/`, tổng byte tiny q8 + runtime ≤ 120 MiB, base q8 + runtime ≤ 250 MiB, mỗi tệp có size/sha256, revision là SHA 40 ký tự

## 3. Fixture và harness (2–3 giờ)

- [x] 3.1 `fixtures/voice/utterances.json` + `scripts/make-voice-fixtures.sh` (D4): ≥ 80 câu (dev ≈ 50, held-out ≈ 30, không trùng câu), phủ mọi họ ở D4 + im lặng 0.5/3 s, ồn trắng, giọng −30 dB, bị cắt (|x| ≥ 0.99 trên ≥ 3% khung), 44.1 kHz/48 kHz stereo; nhãn viết từ bank (`src/content/practice/speaking.json`, `science.json`), không từ ASR; xác nhận: chạy script tạo đủ WAV, `afinfo` báo 16000 Hz mono cho bản chuẩn
- [x] 3.2 `bench/speaking.html` + `bench/speaking.ts` + `scripts/bench-speaking.mjs` (D5): Chromium WASM, Chromium WebGPU (nếu khởi tạo được), WebKit WASM; JSON vào `test-results/bench/`; mọi yêu cầu cùng origin (có yêu cầu ra ngoài → thất bại); kiểm bằng `grep -n "initial_prompt\|prompt_ids\|forced_decoder" bench/ src/` không có kết quả

## 4. Đo và chính sách (1–2 giờ)

- [x] 4.1 Chạy harness trên máy dev cho tiny/base × backend; viết `benchmark.md`: revision, byte thực (model + runtime), cold/warm (median, P95) cho audio 3–8 s, WER theo họ câu, tỉ lệ từ khoá đích, ảo giác trên im lặng/ồn, bộ nhớ nếu đo được, các mục §9 6.1 chưa đo được và lý do (false accept/reject → `p6-coverage-evaluation` 6.1, D6)
- [ ] 4.2 **Thủ công:** mở `http://<máy-dev>:5173/bench/speaking.html` trên iPad của bé (Safari, cùng mạng; nếu micro/WASM cần HTTPS thì dùng bản deploy sau `p6-local-inference`) chạy tiny và base với fixture tổng hợp; ghi cold/warm, có crash/thiếu bộ nhớ không vào `benchmark.md`. Không dùng giọng bé ở bước này
- [x] 4.3 `src/speaking/policy.json` `devicePolicy` v1 (D7) theo số đo: model nhỏ nhất đạt mục tiêu §11 (warm median ≤ 2 s, P95 ≤ 5 s) theo lớp thiết bị, lớp không đạt `autoEligible: false`; `policyVersion: "p6-policy-1"`; test đọc `policy.json` hợp lệ
- [x] 4.4 Thử tải khi mất mạng, xoá cache (`public/models/` xoá một tệp rồi build), xác nhận không có tệp âm thanh/thử nghiệm nào trong `dist` (`find dist -name '*.wav'` rỗng)

## 5. Kết thúc

- [x] 5.1 `npm test`, `npm run build`, `npm run e2e` xanh; ghi kích thước `dist/models` và thời gian build vào `benchmark.md`
