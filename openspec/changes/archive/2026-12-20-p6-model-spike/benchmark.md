# Benchmark — p6-model-spike (mốc 6.1)

> **TỔNG HỢP (synthetic).** Mọi số đo dưới đây dùng giọng **người lớn tổng hợp** (macOS `say`, 9 giọng en-GB) trên máy dev. Chúng **không** thay benchmark giọng trẻ của PHASE-6 §11.1: precision, false rejection và coverage cho pilot chỉ được ký ở `p6-verification-pilot` với giọng thật có đồng ý. WER là chỉ số ASR, **không phải** điểm phát âm.

Đo ngày 20/12/2026, `main` sau `e528a88` + change này.

## 1. Phiên bản pin

| Thành phần | Pin | Ghi chú |
|---|---|---|
| `@huggingface/transformers` | **4.3.2** (exact, `latest` trên npm lúc áp; `next` = 4.4.0-next.1 không dùng) | Apache-2.0 |
| `onnxruntime-web` | **1.31.0-dev.20260914-8d85527a0** | do Transformers.js 4.3.2 ghim chính xác (không phải 1.31.1 stable: JS của ORT trong bundle phải khớp WASM, nên không thêm bản riêng). MIT |
| `Xenova/whisper-tiny.en` | `79fb389fc764e7c395bd330e9531d9d32ada7049`, q8 | Apache-2.0 (card), trọng số Whisper MIT |
| `Xenova/whisper-base.en` | `95bf40a508535962c6483ead40270b2e32267508`, q8 | như trên |

Lock: `speaking-models.lock.json` (size + SHA-256 từng tệp; SHA-256 của tệp LFS khớp `lfs.oid` của Hugging Face API, size khớp mọi tệp — kiểm khi `--write-lock`).

## 2. `npm ci` trên Linux như server (task 1.1)

`docker run node:24` (npm 11.21.3), từ `package.json` + `package-lock.json`, mạng chỉ tới npm registry:

| | Trước change | Sau change |
|---|---:|---:|
| Thời gian `npm ci` | 1 s | 4 s |
| `node_modules` | 137 MiB | 626 MiB (`onnxruntime-node` 288, `onnxruntime-web` 141, `@img` 37, `transformers` 14) |

Postinstall của `onnxruntime-node` 1.30.0 và `protobufjs` 7.6.6 chạy (`--foreground-scripts`), **không tải binary** (bản CPU linux-x64 có sẵn trong gói; CUDA chỉ khi có cờ). npm 11.21 chỉ cảnh báo `allowScripts`, không chặn. Không cần `overrides`.

## 3. Kích thước tải thật (§2.3)

| Gói | Tệp pipeline đọc | + runtime asyncify (Chrome/Safari ≥ 26/có WebGPU) | + runtime thường (Safari < 26 không WebGPU) | Ngân sách lock (model + **cả hai** runtime + giấy phép) | Ngân sách §2.3 |
|---|---:|---:|---:|---:|---:|
| tiny.en q8 (nhẹ) | 40.99 MiB | **66.66 MiB** | 54.62 MiB | 80.31 MiB | ≤ 120 MiB ✓ |
| base.en q8 (đầy đủ) | 75.38 MiB | **101.05 MiB** | 89.01 MiB | 114.69 MiB | ≤ 250 MiB ✓ |

Runtime: `ort-wasm-simd-threaded.asyncify.wasm` 25.62 MiB + `.mjs` 52 KiB; `ort-wasm-simd-threaded.wasm` 13.60 MiB + `.mjs` 24 KiB. `dist/models` = 25 tệp, **155.7 MiB** (`du` 160M); shell vẫn 8 tệp 0.6 MB; `speaking` của `asset-manifest.json` = 25 tệp. `npm run build` 2.0 s (M2 Pro, model đã có), lần đầu thêm thời gian tải ≈ 130 MiB (máy dev: 7 s).

Pipeline (Transformers.js 4.3.2, `dtype: 'q8'`) đọc đúng 9 tệp, tất cả 200, không thử tệp tuỳ chọn nào: `config.json`, `generation_config.json`, `preprocessor_config.json`, `tokenizer.json`, `tokenizer_config.json`, `onnx/encoder_model_quantized.onnx`, `onnx/decoder_model_merged_quantized.onnx`, `ort-wasm-simd-threaded.asyncify.{mjs,wasm}`. `README.md`, `LICENSE`, `LICENSE-whisper` đi kèm vì giấy phép.

## 4. Kết quả harness trên máy dev (task 4.1) — SYNTHETIC

Máy: MacBook Apple M2 Pro, 12 nhân, 32 GiB, macOS 27.3. Playwright Chromium 161 (WASM headless; WebGPU **headed**, adapter `apple / metal-3`; headless chạy WebGPU chậm ≈ 6 s/lượt nên đo headed), WebKit 27.2 (WASM; có `navigator.gpu` nên Transformers.js chọn bản asyncify). Mọi lượt **1 luồng** WASM: trang không cross-origin isolated (Vite dev và nginx production đều không gửi COOP/COEP), giống production hiện tại. 94 fixture/lượt (85 câu sạch: dev 51, held-out 34; 9 fixture chất lượng). "Warm" = mọi lần nhận dạng sau lần đầu; "cold load" = tạo pipeline lần đầu trong context mới (không HTTP cache); "warm load" = tạo lại sau `dispose()` (HTTP cache của trình duyệt). Audio sạch dài 1.22–4.95 s (gồm 0.5 s im lặng đầu: `say` bắt đầu ngay mẫu đầu tiên và Whisper mất âm đầu nếu không có — thu âm thật luôn có khoảng trước giọng); nhóm 3–8 s có 13 fixture.

| Lượt | Cold load ms | Warm load ms | Lần chạy đầu ms | Warm median / P95 ms (n) | Warm 3–8 s median / P95 ms (n) | WER tất cả / dev / held-out | JS heap MiB | Yêu cầu ngoài origin |
|---|---:|---:|---:|---|---|---|---:|---:|
| tiny-chromium-wasm | 569 | 285 | 1241 | 1141 / 1201 (93) | 1185 / 1229 (13) | 0.305 / 0.408 / 0.167 | 93 | 0 |
| tiny-chromium-webgpu | 645 | 316 | 1195 | 953 / 1154 (93) | 1129 / 1315 (13) | 0.292 / 0.385 / 0.167 | 515 | 0 |
| tiny-webkit-wasm | 595 | 318 | 1236 | 1103 / 1163 (93) | 1147 / 1180 (13) | 0.283 / 0.369 / 0.167 | — | 0 |
| base-chromium-wasm | 679 | 412 | 2683 | 2513 / 2640 (93) | 2610 / 2677 (13) | 0.195 / 0.215 / 0.167 | 104 | 0 |
| base-chromium-webgpu | 823 | 468 | 2515 | 2067 / 2482 (93) | 2396 / 2579 (13) | 0.204 / 0.231 / 0.167 | 965 | 0 |
| base-webkit-wasm | 705 | 465 | 2591 | 2462 / 2573 (93) | 2537 / 2608 (13) | 0.199 / 0.215 / 0.177 | — | 0 |

WER / tỉ lệ từ đích theo họ câu (giọng sạch):

| Họ (n) | tiny-chromium-wasm | tiny-chromium-webgpu | tiny-webkit-wasm | base-chromium-wasm | base-chromium-webgpu | base-webkit-wasm |
|---|---|---|---|---|---|---|
| colour (13) | 0.444 / 0.462 | 0.444 / 0.462 | 0.389 / 0.538 | 0.111 / 0.846 | 0.111 / 0.846 | 0.167 / 0.769 |
| number (11) | 0.273 / 0.727 | 0.273 / 0.727 | 0.364 / 0.636 | 0.091 / 0.909 | 0.091 / 0.909 | 0.091 / 0.909 |
| near-number (3) | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| word (19) | 1.25 / 0.211 | 1.25 / 0.211 | 1.25 / 0.211 | 0.7 / 0.526 | 0.7 / 0.526 | 0.7 / 0.526 |
| plural (5) | 0.5 / 0.4 | 0.5 / 0.4 | 0.5 / 0.4 | 0.5 / 0.4 | 0.5 / 0.4 | 0.5 / 0.4 |
| qa (16) | 0.207 / 0.875 | 0.207 / 0.844 | 0.207 / 0.875 | 0.121 / 0.906 | 0.155 / 0.875 | 0.121 / 0.906 |
| picture (6) | 0.139 / 0.813 | 0.139 / 0.813 | 0.111 / 0.875 | 0.111 / 0.875 | 0.111 / 0.875 | 0.111 / 0.875 |
| science (6) | 0.074 / 0.95 | 0.111 / 0.95 | 0.074 / 0.95 | 0.111 / 0.9 | 0.111 / 0.9 | 0.111 / 0.9 |
| negation (3) | 0.455 / 0.5 | 0.455 / 0.5 | 0.455 / 0.5 | 0.182 / 0.75 | 0.182 / 0.75 | 0.182 / 0.75 |
| swap (3) | 0.125 / 1 | 0 / 1 | 0 / 1 | 0.188 / 1 | 0.188 / 1 | 0.188 / 1 |

Không có tiếng (im lặng/ồn) → văn bản ASR:

| Fixture | tiny-chromium-wasm | tiny-chromium-webgpu | tiny-webkit-wasm | base-chromium-wasm | base-chromium-webgpu | base-webkit-wasm |
|---|---|---|---|---|---|---|
| q-silence-05 | "you" | "you" | "you" | "you" | "you" | "you" |
| q-silence-3 | "you" | "you" | "you" | "you" | "you" | "you" |
| q-noise | "You" | "You" | "You" | "you" | "you" | "you" |

Chất lượng (WER):

| Fixture | tiny-chromium-wasm | tiny-chromium-webgpu | tiny-webkit-wasm | base-chromium-wasm | base-chromium-webgpu | base-webkit-wasm |
|---|---|---|---|---|---|---|
| q-quiet-1 | 0 "Red." | 0 "Red." | 0 "Red." | 0 "Red" | 0 "Red" | 0 "Red" |
| q-quiet-2 | 0.33 "Yes, I am." | 0.33 "Yes, I am." | 0.33 "Yes, I am." | 0.33 "Yes, I am." | 0.33 "Yes, I am." | 0.33 "Yes, I am." |
| q-clipped-1 | 1 "B" | 1 "B" | 1 "B" | 1 "B" | 1 "B" | 1 "B" |
| q-clipped-2 | 1.33 "That man 10 is" | 1.33 "That man 10 is" | 0.67 "The main tennis." | 0.67 "That man tennis." | 1.33 "That's my intent is..." | 0.67 "That man tennis." |
| q-stereo44 | 0 "12." | 0 "12." | 0 "12." | 0 "12" | 0 "12" | 0 "12" |
| q-stereo48 | 0 "I don't like mangoes." | 0 "I don't like mangoes." | 0 "I don't like mangoes." | 0 "I don't like mangoes." | 0 "I don't like mangoes." | 0 "I don't like mangoes." |

Tệp /models/ pipeline đọc (tiny): ["/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/config.json 200","/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/generation_config.json 200","/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/onnx/decoder_model_merged_quantized.onnx 200","/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/onnx/encoder_model_quantized.onnx 200","/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/preprocessor_config.json 200","/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/tokenizer.json 200","/models/Xenova/whisper-tiny.en/79fb389fc764e7c395bd330e9531d9d32ada7049/tokenizer_config.json 200","/models/ort/1.31.0-dev.20260914-8d85527a0/ort-wasm-simd-threaded.asyncify.mjs 200","/models/ort/1.31.0-dev.20260914-8d85527a0/ort-wasm-simd-threaded.asyncify.wasm 200"]
UA: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/161.0.8219.4 Safari/537.36 || Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/161.0.0.0 Safari/537.36 || Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15 gpu [null,{"vendor":"apple","architecture":"metal-3"},{"vendor":"apple","architecture":"apple"},null,{"vendor":"apple","architecture":"metal-3"},{"vendor":"apple","architecture":"apple"}] threads [ 1, 1, 1, 1, 1, 1 ] coi [ false, false, false, false, false, false ]

`near-number` toàn nhãn `incorrect` (nói "thirteen" cho P2N-03…): tỉ lệ từ đích 0 nghĩa là ASR **không** viết ra số của thẻ — đúng điều cần. Ở các họ khác, "từ đích" = từ khoá mà khoá của thẻ cần (`keywords` trong `utterances.json`), đếm trên mọi nhãn.

Nhận xét:
- **Độ trễ (§11.1: warm median ≤ 2 s, P95 ≤ 5 s):** tiny đạt trên cả ba lượt (median 0.95–1.14 s, P95 ≤ 1.32 s). base **không đạt** median ở mọi lượt (2.07 s WebGPU q8, 2.46–2.51 s WASM), P95 đạt (≤ 2.68 s). WebGPU với q8 chỉ nhanh hơn WASM ~15–18 % (int8 không hợp WebGPU); bản fp16/q4f16 cho WebGPU chưa có trong lock.
- **Chính xác (ASR):** base tốt hơn rõ ở từ đơn (word: từ đích 0.53 so với 0.21; colour 0.85 so với 0.46). tiny yếu ở từ rời không ngữ cảnh ("teddy bear" → "Eddie Bell", "eighteen" → "13."), khá ở câu (qa/picture/science từ đích 0.81–0.95). Số nhỏ, giọng tổng hợp: chỉ là dấu hiệu.
- **Ảo giác (A12):** cả hai model viết **"you"** cho im lặng 0.5 s, 3 s và ồn trắng ở mọi lượt → cổng âm thanh (RMS/độ dài) trước ASR và luật chặn output một từ "you" là bắt buộc trước auto-pass (`p6-audio-recorder`, `p6-coverage-evaluation`).
- **Chất lượng:** giọng −30 dB vẫn nhận ("Red."; "Yes, I have." → "Yes, I am."); bị cắt (12–35 % mẫu |x| ≥ 0.99) hỏng nặng ("three" → "B") → cần cờ clipping (§5.2). 44.1/48 kHz stereo sau downmix + resample 16 kHz cho kết quả đúng (A04).
- **Mạng:** 0 yêu cầu ra ngoài origin ở mọi lượt (Playwright `page.on('request')` + `performance` resource entries); `allowRemoteModels = false`.
- **Bộ nhớ:** chỉ có JS heap của Chromium (`performance.memory`; bộ nhớ WASM/GPU không gồm): 93–104 MiB WASM, 515–965 MiB WebGPU. WebKit không có số đo.

## 5. Chính sách thiết bị v1 (`policyVersion: "p6-policy-1"`, task 4.3)

Luật (D7): model **nhỏ nhất đạt** warm median ≤ 2 s và P95 ≤ 5 s trên lớp; lớp chưa đo/chưa đạt → `autoEligible: false`.

| Lớp | Model | Backend | autoEligible | Căn cứ |
|---|---|---|---|---|
| `desktop-webgpu` | tiny.en | webgpu → wasm | true | tiny WebGPU 953 / 1154 ms; base WebGPU q8 2067 ms (không đạt median) |
| `desktop-wasm` | tiny.en | wasm | true | tiny WASM 1141 / 1201 ms (Chromium), 1103 / 1163 ms (WebKit); base 2.46–2.51 s |
| `tablet-wasm` | tiny.en | wasm | **false** | chưa đo trên iPad thật (task 4.2 thủ công) |
| `phone-wasm` | tiny.en | wasm | **false** | không có thiết bị đo |

`warmTimeoutMs: 15000` (§5.3), `maxDownloadMiB: 120` (gói nhẹ, ngân sách §2.3). `cohorts` vẫn rỗng: `autoEligible: true` chỉ nói lớp đó đạt tốc độ (điều kiện cần, không đủ); **chưa có phán định tự động nào** cho tới khi `p6-coverage-evaluation` hiệu chỉnh cohort model + rubric + thiết bị (và với tiny, độ chính xác từ đơn ở trên cho thấy nhiều họ sẽ ở lại `manual`/"Needs a check"). base vẫn có trong gói để phụ huynh chọn "full model" (§5.1) với độ trễ đo được ≈ 2–2.5 s.

## 6. Kiểm gói và mạng (task 2.1, 4.4)

- `npm run models` tạo `public/models/Xenova/whisper-tiny.en/79fb389…/onnx/encoder_model_quantized.onnx`, `shasum -a 256` = `8cc3c6f8…0b90` = lock.
- Sửa một byte tệp đó → chạy lại: "has the wrong SHA-256, fetching it again", tải lại, 24 kept / 1 fetched, thoát 0.
- Không mạng (`sandbox-exec` chặn mạng + DNS) với cache đủ → "25 kept", thoát 0. Không mạng, thiếu `whisper-base.en/…/config.json` → thoát **1**, nêu tên tệp và URL (`ENOTFOUND`).
- Xoá `public/models/ort/…/ort-wasm-simd-threaded.mjs` rồi `npm run build` → copy lại từ `node_modules`, build xanh.
- Tệp thừa (`public/models/Xenova/whisper-tiny.en/oldrev/config.json`): `vite build` + `build-offline.mjs` → thoát 1 "not in the lock"; `fetch-models` xoá nó (1 removed).
- `find dist -name '*.wav' -o -name '*.aiff'` rỗng; không có `dist/bench`, `dist/fixtures`.
- nginx (`nginx:alpine` 1.31 với `deploy/nginx.conf`, phục vụ `dist`): `.onnx` 200 `application/octet-stream`, `.wasm` `application/wasm`, `.mjs` `text/javascript`, `Cache-Control: public, max-age=31536000, immutable`, `X-Robots-Tag: noindex, nofollow`, `Content-Length` = lock; `scripts/deploy.sh --check http://localhost:8089` "All checks passed".

## 7. Mục §9 6.1 chưa đo được ở đây

| Mục | Lý do | Ở đâu |
|---|---|---|
| iPad thật (Safari): cold/warm, crash/thiếu bộ nhớ | thủ công (task 4.2): mở `http://<máy-dev>:5173/bench/speaking.html` trên iPad cùng mạng, sau `npm run models` và `scripts/make-voice-fixtures.sh` | task 4.2 (chưa tick) |
| Runtime thường `ort-wasm-simd-threaded.wasm` (Safari < 26 không WebGPU) | không có trình duyệt như vậy ở máy dev | iPad cũ ở task 4.2 |
| False accept / false reject | bộ chấm chưa có (D6) | `p6-coverage-evaluation` task 6.1 chạy lại transcript `test-results/bench/*.json` |
| Giọng trẻ thật, precision/coverage §11.1 | cần đồng ý gia đình | `p6-verification-pilot` |
| Bộ nhớ WASM/GPU thật | `measureUserAgentSpecificMemory` cần cross-origin isolation | `p6-local-inference` (nếu bật COOP/COEP) |
| WASM nhiều luồng | cần COOP/COEP (SharedArrayBuffer) — production chưa có | `p6-local-inference` quyết định và đo lại base (chưa đo nhiều luồng) |

## 8. Chạy lại

```bash
npm run models                      # gói model vào public/models (gitignored)
scripts/make-voice-fixtures.sh      # macOS: 94 WAV vào test-results/voice (gitignored)
node scripts/bench-speaking.mjs     # Vite dev riêng :5180, Chromium WASM/WebGPU(headed)/WebKit × tiny/base → test-results/bench/*.json
```
