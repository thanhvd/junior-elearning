# Design

## Context

- Hugging Face API (20/12/2026): `Xenova/whisper-tiny.en` revision `79fb389fc764e7c395bd330e9531d9d32ada7049`, `Xenova/whisper-base.en` revision `95bf40a508535962c6483ead40270b2e32267508`, cả hai model card `license: apache-2.0`. Tệp ONNX lượng tử (q8 `*_quantized.onnx`): tiny encoder 9.7 MiB + decoder_model_merged 29.3 MiB; base 22.1 + 51.2 MiB; fp16/q4 cũng có. `onnx-community/whisper-*.en` là bản tương đương (base không ghi license trên card).
- npm (20/12/2026): `@huggingface/transformers` 4.3.2 (Apache-2.0) phụ thuộc `onnxruntime-web` 1.31.0-dev…, `onnxruntime-node`, `sharp`, `@huggingface/jinja`, `@huggingface/tokenizers`. `onnxruntime-web` ổn định 1.31.1 (MIT). Runtime WASM của ORT ≈ 20–25 MiB (bản JSEP cho WebGPU lớn hơn bản thường).
- Deploy: server công khai chạy `scripts/auto-deploy.sh` trong deploy checkout `~/deploy/junior-elearning` (git ff + `npm ci` khi lock đổi + `scripts/deploy.sh` → `npm run build` → rsync `dist/` → nginx). Server đã ra mạng HTTPS (npm registry, GitHub). `git status --porcelain` của auto-deploy bỏ qua tệp gitignored.
- Máy dev: macOS có `say` với 10 giọng en-GB (Daniel, Eddy, Flo, Grandma, Grandpa, Reed, Rocko, Sandy, Shelley, …), `afconvert`, `ffmpeg`.

## Goals / Non-Goals

**Goals:** một gói model cùng origin, pin, kiểm hash, tái tạo được trên server; số đo thật (máy dev) cho hai model × hai backend; chính sách thiết bị v1 có phiên bản.

**Non-Goals:** worker/cache trong app (`p6-local-inference`); bộ chấm (`p6-coverage-evaluation`); đo giọng trẻ thật (thủ công, `p6-verification-pilot`).

## Decisions

### D1. Model đến `dist` bằng tải lúc build, có lock SHA-256 (không commit vào git)

`scripts/fetch-models.mjs` (Node, không phụ thuộc mới) đọc `speaking-models.lock.json`:

```json
{ "lockVersion": 1,
  "models": [{ "id": "Xenova/whisper-tiny.en", "revision": "79fb389f…", "licence": "Apache-2.0 (ONNX), MIT (Whisper weights)",
               "files": [{ "path": "config.json", "size": 0, "sha256": "…" }, { "path": "onnx/encoder_model_quantized.onnx", … }] }],
  "runtime": { "package": "onnxruntime-web", "version": "<từ package-lock>", "files": [{ "path": "ort-wasm-simd-threaded.wasm", … }] } }
```

Với mỗi tệp: có sẵn trong `public/models/<id>/<revision>/<path>` và đúng SHA-256 → bỏ qua; không thì tải `https://huggingface.co/<id>/resolve/<revision>/<path>` (revision là SHA commit, bất biến), ghi tạm `.part`, kiểm SHA-256, đổi tên. Runtime copy từ `node_modules/onnxruntime-web/dist/` (đúng phiên bản trong lock của npm) sang `public/models/ort/<version>/`, kiểm hash. Sai hash hoặc không tải được → thoát mã 1 → build dừng, site đang chạy giữ nguyên (như spec `static-hosting`). Chế độ `--write-lock` (chỉ dev) ghi kích thước/hash lần đầu, sau đó lock là nguồn sự thật. `package.json`: `"models": "node scripts/fetch-models.mjs"`, `"build": "vitest run && node scripts/fetch-models.mjs && tsc -b && vite build && node scripts/build-offline.mjs"`.

Vì nằm trong `public/`, cả `vite` dev và `vite build` đều phục vụ/copy `/models/…` mà không cần plugin. `public/models/` gitignored; trên server nó ở lại giữa các lần deploy nên chỉ lần đầu (hoặc khi đổi revision) mới tải ≈ 110 MiB.

Thay thế đã cân nhắc: commit ONNX vào git (≈ 110 MiB mỗi revision, phình lịch sử vĩnh viễn — loại); Git LFS (thêm dịch vụ, GitHub tính băng thông — loại); tải trên server ngoài build (hai nguồn sự thật, dev không tái tạo được — loại); CDN của Hugging Face lúc chạy (vi phạm §5.1 cùng origin/offline — loại).

### D2. Phiên bản pin

`npm install --save-exact @huggingface/transformers@4.3.2` (hoặc bản ổn định mới nhất lúc áp, ghi lý do), ghi phiên bản `onnxruntime-web` mà nó kéo theo. `onnxruntime-node` và `sharp` là phụ thuộc Node không dùng trong trình duyệt; đo `npm ci` trong container `node:24` Linux (thời gian, dung lượng, có tải binary postinstall không). Nếu postinstall cần mạng lạ hoặc quá chậm: thêm `overrides`/`optionalDependencies` hợp lệ để bỏ, ghi vào `benchmark.md`. Không dùng `^`.

### D3. Giấy phép

`licences.md`: bảng gói/model → giấy phép → nguồn (đường dẫn LICENSE ở revision pin) → nghĩa vụ (Apache-2.0: giữ NOTICE/LICENSE; MIT: giữ thông báo). `fetch-models.mjs` copy LICENSE của Whisper (MIT, `openai/whisper`) và tệp README/LICENSE của repo model (nếu có ở revision) vào `public/models/<id>/<revision>/`. Một mục kiểm "không có điều khoản cấm dùng cho trẻ em/giáo dục" và "không bắt gửi dữ liệu". Giấy phép không rõ → không dùng model đó.

### D4. Fixture giọng: tổng hợp, ngoài git, có nhãn

`fixtures/voice/utterances.json` (commit): `{ id, text, voice, set: 'dev'|'heldout', itemId?, label: 'correct'|'incorrect'|'silence'|'noise', note }`, phủ: màu (P2C), số 1–20 + cặp gần âm (three/thirteen…), từ PW, số nhiều (feet/foots), câu hỏi đáp (P4), tranh (P6-01), Science (PC1-03, PC1-04, PC3-01), phủ định ("not red, blue", "light but not water"), đảo A/B (P5D-01). `scripts/make-voice-fixtures.sh` tạo `test-results/voice/<id>.wav` bằng `say -v <voice> -o x.aiff` + `afconvert -f WAVE -d LEI16@16000 -c 1` (và bản 44.1 kHz/48 kHz stereo cho A04), im lặng/ồn/cắt bằng `ffmpeg` (`anullsrc`, `anoisesrc`, `volume`). WAV không commit (giọng hệ điều hành, nội dung tái tạo được). Nhãn do người viết từ dữ liệu bank, không do ASR. Ghi trong `benchmark.md`: giọng tổng hợp người lớn **không** thay benchmark giọng trẻ §11.1 — các chỉ tiêu precision/false rejection/coverage cho pilot chỉ được ký ở `p6-verification-pilot` với giọng thật có đồng ý.

### D5. Harness benchmark chỉ ở dev

`bench/speaking.html` + `bench/speaking.ts` (Vite dev phục vụ, `vite build` không đưa vào vì input chỉ `index.html`): nạp pipeline `automatic-speech-recognition` với `env.allowRemoteModels = false`, `env.allowLocalModels = true`, `env.localModelPath = '/models/'`, `env.useBrowserCache = false`, `env.backends.onnx.wasm.wasmPaths = '/models/ort/<version>/'`, `dtype` theo lock; chạy từng WAV (decode bằng Web Audio, 16 kHz). Không `initial_prompt`, không ép từ vựng. Xuất JSON: model, revision, backend, cold load ms, warm ms/utterance, rawText, WER (chỉ số ASR, không phải điểm phát âm), kết quả trên im lặng/ồn (ảo giác), `performance.memory`/`measureUserAgentSpecificMemory` nếu có, danh sách URL đã yêu cầu. `scripts/bench-speaking.mjs` chạy harness bằng Playwright: Chromium (WASM; WebGPU với `--enable-unsafe-webgpu` nếu khởi tạo được), WebKit (WASM), ghi `test-results/bench/*.json`, in bảng tóm tắt. Mỗi lần chạy kiểm mọi yêu cầu cùng origin (`page.on('request')`) — có yêu cầu tới huggingface.co hay CDN → thất bại.

### D6. False accept/reject đo ở 6.4, không ở đây

§9 6.1 nêu false accept/reject, nhưng bộ chấm có ở 6.4. Ở đây đo mức ASR (WER, tỉ lệ từ khoá đích xuất hiện theo họ câu, ảo giác). Harness lưu transcript; `p6-coverage-evaluation` task 6.1 chạy lại transcript qua bộ chấm để có false accept/reject trên tập tổng hợp.

### D7. Chính sách thiết bị v1

`src/speaking/policy.json` thêm `devicePolicy`: lớp `desktop-webgpu`, `desktop-wasm`, `tablet-wasm`, `phone-wasm` → model đề xuất, thứ tự backend (`['webgpu','wasm']` hoặc `['wasm']`), `warmTimeoutMs: 15000`, `maxDownloadMiB`. Chọn model nhỏ nhất đạt mục tiêu §11 theo lớp (đo máy dev + iPad thật thủ công). Lớp không đạt → `auto: false` (vẫn thu/nghe lại/parent). `cohorts` (model+rubric+device được tự chấm) còn rỗng. `src/speaking/asr/modelManifest.ts` đọc lock → danh sách URL cùng origin, tổng byte theo model, giấy phép; test: tổng tiny q8 + runtime ≤ 120 MiB, base q8 + runtime ≤ 250 MiB, mọi URL bắt đầu bằng `/models/`.

### D8. `/models/` không bao giờ vào app shell

`build-offline.mjs` coi mọi tệp không phải `/content/` là shell; nếu không đổi, service worker sẽ tải trước ≈ 110 MiB cho mọi gia đình. Đổi ngay trong change này: `/models/**` → nhóm `speaking` trong `asset-manifest.json` (url, size, sha256), không thuộc shell, không tính vào build id của shell (vẫn tính vào build id chung để SW mới nhận biết). Service worker chưa phục vụ nhóm này (mạng như thường) cho tới `p6-local-inference`. Lý do: §2.3 "Model tải theo nhu cầu… không làm tăng đáng kể payload khởi động".

## Risks / Trade-offs

- [huggingface.co không tới được từ server ở lần deploy đầu] → build dừng, site cũ giữ nguyên; tải tay trên máy dev rồi `rsync public/models/` lên deploy checkout (ghi trong `deploy/README.md` ở `p6-local-inference`).
- [Transformers.js đổi API giữa bản] → pin chính xác, harness bắt lỗi sớm.
- [Giọng tổng hợp quá "sạch" làm số đẹp giả] → ghi rõ trong `benchmark.md`, không bật auto cho pilot chỉ dựa vào số này ngoài các họ câu đóng (xem `p6-coverage-evaluation` D6).
