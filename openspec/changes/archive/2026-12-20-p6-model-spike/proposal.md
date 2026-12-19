# Proposal

## Why

PHASE-6 §2 chọn Whisper chạy trong trình duyệt qua Transformers.js, nhưng không cố định model trước khi đo (§2.1): ứng viên `whisper-base.en` và `whisper-tiny.en`, ngân sách tải ≤ 120 MiB (nhẹ) / ≤ 250 MiB (đầy đủ) gồm model + runtime (§2.3), tài nguyên phải cùng origin, pin revision và kiểm giấy phép (§1.3, §5.1). Mốc 6.1 (§9) yêu cầu bảng benchmark trên thiết bị đích, model được pin và chính sách enable v1. App chưa có cách nào đưa hàng chục MB model vào `dist` mà không commit vào git, và chưa có bộ âm thanh thử.

Change 2/9. Phụ thuộc `p6-inventory-compat` (archive trước). Ước lượng 6–10 giờ (§9) + thời gian đo trên iPad thật.

## What Changes

- **Dependency pin**: `@huggingface/transformers` bản chính xác (ứng viên 4.3.2, Apache-2.0) và `onnxruntime-web` theo lock; kiểm `npm ci` trên Linux như server.
- **Giấy phép** `licences.md`: Transformers.js (Apache-2.0), ONNX Runtime Web (MIT), tokenizers/jinja, trọng số Whisper (MIT, OpenAI), bản ONNX `Xenova/whisper-*.en` (Apache-2.0 theo model card) ở đúng revision pin; tệp LICENSE đi kèm gói model trong `dist`.
- **Tải model khi build**: `scripts/fetch-models.mjs` + `speaking-models.lock.json` (commit: model id, revision SHA, tệp, kích thước, SHA-256, giấy phép). Tải từ Hugging Face theo revision pin vào `public/models/` (gitignored), kiểm SHA-256, copy runtime WASM từ `node_modules/onnxruntime-web` vào `public/models/ort/<version>/`. Build dừng nếu thiếu tệp hoặc sai hash. Không commit hàng trăm MB vào git.
- **Fixture giọng tổng hợp**: `scripts/make-voice-fixtures.sh` (macOS `say`, 10 giọng en-GB, `afconvert` → WAV mono 16-bit) + `fixtures/voice/utterances.json` (chữ, nhãn đúng/sai, tập dev/held-out); im lặng, ồn, quá nhỏ, bị cắt. WAV không commit. Ghi rõ: tổng hợp, không thay benchmark giọng trẻ §11.
- **Harness benchmark** (dev): `bench/speaking.html` + `scripts/bench-speaking.mjs` (Playwright Chromium WASM/WebGPU, WebKit WASM): tải nguội/ấm, độ trễ, WER (chỉ số ASR), ảo giác trên im lặng, bộ nhớ nếu đo được, kiểm không có yêu cầu ra ngoài origin.
- **Kết quả** `benchmark.md` + **chính sách thiết bị v1** `src/speaking/policy.json` (model/backends theo lớp thiết bị, timeout; `cohorts` tự chấm còn rỗng tới `p6-coverage-evaluation`) + `src/speaking/asr/modelManifest.ts`.

## Capabilities

### New Capabilities
- `speaking-model`: gói model được pin, giấy phép, ngân sách tải, tài nguyên cùng origin có kiểm SHA-256, chính sách thiết bị có phiên bản.

### Modified Capabilities
- (không)

## Impact

- `package.json` (dependency, script `models`, `build` gọi `fetch-models.mjs`), `package-lock.json`, `.gitignore` (`public/models/`, `test-results/voice/`), `scripts/fetch-models.mjs`, `speaking-models.lock.json`, `scripts/make-voice-fixtures.sh`, `fixtures/voice/utterances.json`, `bench/speaking.html`, `bench/speaking.ts`, `scripts/bench-speaking.mjs`, `src/speaking/policy.json`, `src/speaking/asr/modelManifest.ts` (+ test), `scripts/build-offline.mjs` (nhóm `speaking` ngoài shell).
- Server: lần deploy đầu sau change tải ≈ 110 MiB từ huggingface.co vào `public/models/` của deploy checkout (giữ lại giữa các lần deploy vì gitignored); `npm ci` thêm Transformers.js và phụ thuộc của nó.
- Bundle app chưa đổi (chưa import Transformers.js trong `src/` ngoài harness).
