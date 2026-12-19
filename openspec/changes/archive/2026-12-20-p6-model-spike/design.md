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

`src/speaking/policy.json` thêm `devicePolicy`: lớp `desktop-webgpu`, `desktop-wasm`, `tablet-wasm`, `phone-wasm` → model đề xuất, thứ tự backend (`['webgpu','wasm']` hoặc `['wasm']`), `warmTimeoutMs: 15000`, `maxDownloadMiB`. Chọn model nhỏ nhất đạt mục tiêu §11 theo lớp (đo máy dev + iPad thật thủ công). Lớp không đạt → `autoEligible: false` (vẫn thu/nghe lại/parent; trường ban đầu tên `auto`, đổi tên ở verify để không bị đọc là "được tự chấm"). `cohorts` (model+rubric+device được tự chấm) còn rỗng. `src/speaking/asr/modelManifest.ts` đọc lock → danh sách URL cùng origin, tổng byte theo model, giấy phép; test: tổng tiny q8 + runtime ≤ 120 MiB, base q8 + runtime ≤ 250 MiB, mọi URL bắt đầu bằng `/models/`.

### D8. `/models/` không bao giờ vào app shell

`build-offline.mjs` coi mọi tệp không phải `/content/` là shell; nếu không đổi, service worker sẽ tải trước ≈ 110 MiB cho mọi gia đình. Đổi ngay trong change này: `/models/**` → nhóm `speaking` trong `asset-manifest.json` (url, size, sha256), không thuộc shell, không tính vào build id của shell (vẫn tính vào build id chung để SW mới nhận biết). Service worker chưa phục vụ nhóm này (mạng như thường) cho tới `p6-local-inference`. Lý do: §2.3 "Model tải theo nhu cầu… không làm tăng đáng kể payload khởi động".

## Risks / Trade-offs

- [huggingface.co không tới được từ server ở lần deploy đầu] → build dừng, site cũ giữ nguyên; tải tay trên máy dev rồi `rsync public/models/` lên deploy checkout (ghi trong `deploy/README.md` ở `p6-local-inference`).
- [Transformers.js đổi API giữa bản] → pin chính xác, harness bắt lỗi sớm.
- [Giọng tổng hợp quá "sạch" làm số đẹp giả] → ghi rõ trong `benchmark.md`, không bật auto cho pilot chỉ dựa vào số này ngoài các họ câu đóng (xem `p6-coverage-evaluation` D6).

## Quyết định khi áp

- **A1. Phiên bản.** `@huggingface/transformers` **4.3.2** exact (bản `latest` trên npm, có thật; `next` 4.4.0-next.1 không dùng). Nó ghim `onnxruntime-web` **1.31.0-dev.20260914-8d85527a0** chính xác → runtime trong lock là bản này, **không** thêm `onnxruntime-web` 1.31.1 riêng (JS ORT trong bundle Transformers.js phải khớp tệp WASM; hai bản sẽ lệch). Không thêm dependency nào khác. `npm ci` Linux: 4 s, 626 MiB, postinstall không tải binary → không cần `overrides` (`benchmark.md` §2).
- **A2. Đường dẫn gói.** Theo D1 (`public/models/<id>/<revision>/…`, `public/models/ort/<version>/…`), không theo dòng `public/models/speaking/<revision>/` của `mapping.md` (dành chỗ, viết trước D1). Model truyền vào Transformers.js là **đường dẫn tuyệt đối** `/models/<id>/<revision>` (`modelManifest.pack(id).path`): Transformers.js 4.3.2 bỏ qua `revision` khi đọc tệp cục bộ và chỉ ghép `localModelPath + id`; một id không phải dạng `org/name` được dùng nguyên làm đường dẫn, nên revision nằm trong URL và không bao giờ có nhánh tải từ huggingface.co (`allowRemoteModels = false` vẫn đặt).
- **A3. Tệp trong lock = tệp pipeline thật sự đọc** (đo trong harness, §5.1): 7 tệp model (q8 encoder + merged decoder + 5 JSON) + `README.md` (card ở revision, nguồn giấy phép Apache-2.0) + `LICENSE` (Apache-2.0) + `LICENSE-whisper` (MIT). Runtime: cả hai bản `ort-wasm-simd-threaded{.asyncify,}.{mjs,wasm}` vì Transformers.js chọn bản thường cho Safari < 26 không WebGPU (iPad cũ) và asyncify cho phần còn lại; bản JSEP/JSPI không dùng → không chép. Repo model không có tệp LICENSE và gói npm ORT không kèm LICENSE → văn bản giấy phép commit ở `scripts/licences/` (Whisper MIT lấy nguyên văn `openai/whisper@8609812…/LICENSE`, ORT MIT `microsoft/onnxruntime@8d85527…/LICENSE` theo `__commit.txt` của gói, Apache-2.0 = `LICENSE` của Transformers.js), lock ghi SHA-256 của bản copy (`from`). Không thêm host mạng nào cho build ngoài huggingface.co.
- **A4. `fetch-models.mjs` sở hữu `public/models/`:** tệp không có trong lock (revision cũ, `.part`) bị xoá, nên `dist/models` = lock; `build-offline.mjs` lại so `dist/models` với lock (thiếu/thừa/sai hash → thoát 1) — chặn trường hợp ai đó chạy `vite build` mà bỏ `npm run models`. Tải: tối đa 2 lần/tệp, timeout 15 phút/tệp, qua `.part`, đổi tên khi hash đúng. `--write-lock` đối chiếu size mọi tệp và `lfs.oid` (SHA-256) của tệp LFS với Hugging Face API. Webserver `offline` của Playwright chạy `fetch-models` trước `vite build` (cache sẵn → chỉ băm lại).
- **A5. Model live, chưa dùng.** `dist/models` được deploy (task 2.1 yêu cầu `npm run build` → `dist/models/…`), app chưa import Transformers.js nên bundle không đổi và không trang nào tải model. Vì đã phục vụ live, `deploy/nginx.conf` có ngay `location /models/`: `Cache-Control: public, max-age=31536000, immutable` (đường dẫn chứa revision/phiên bản, không bao giờ đổi nội dung), types riêng (`.mjs` → `text/javascript` vì `mime.types` của nginx 1.31 không có `mjs`, module script sẽ bị chặn; `.wasm` → `application/wasm`; `.onnx` → `application/octet-stream`), header chung (noindex, nosniff). Không gzip `.wasm` (kích thước tiến trình tải = số trong manifest; quyết định nén để `p6-local-inference`). CSP **không đổi**: `'wasm-unsafe-eval'` cho `/assets/speaking/` và COOP/COEP (đa luồng) thuộc `p6-local-inference`. `scripts/deploy.sh --check` thêm: model không nằm trong shell; một `.onnx`, một `.wasm`, một `.mjs` lấy từ nhóm `speaking` → 200, đúng type, `Content-Length` = manifest, immutable, noindex.
- **A6. Server deploy.** Cache = chính `public/models/` của checkout deploy (gitignored, `git status --porcelain` của `auto-deploy.sh` bỏ qua, merge không đụng), khoá theo đường dẫn revision/phiên bản + SHA-256 từng tệp: chỉ lần đầu hoặc khi lock đổi mới tải (≈ 130 MiB từ huggingface.co + CDN của nó, HTTPS ra ngoài như `npm ci`). Không cần thư mục cache thứ hai. Tải hỏng → `npm run build` thoát 1 trước `rsync` → site cũ nguyên vẹn, Actions đỏ; đường dự phòng (rsync `public/models` từ máy dev) ghi ở `deploy/README.md`. `rsync --delete-delay` giữ nguyên cách đổi tệp (tệp mới trước, xoá cũ sau).
- **A7. Release-check** thêm: `dist/models` = nhóm `speaking` = lock và không tệp `/models/` nào trong shell; không `.wav`/`.aiff`, `dist/bench`, `dist/fixtures`, `dist/test-results`; mỗi thư mục model có `LICENSE` + `LICENSE-whisper`, `ort/<version>` có `LICENSE`. Kiểm `dist/content` ↔ manifest giữ nguyên (model không vào `dist/content`, `build-offline` vẫn fail khi content thừa/thiếu).
- **A8. Bench chỉ ở dev**, không ship: `vite build` chỉ lấy `index.html`; release-check fail nếu `dist/bench` xuất hiện. Dev server cần một plugin `apply: 'serve'` trong `vite.config.ts` phục vụ `/models/**` như tệp thô (Vite từ chối `import()` một `.mjs` trong `public/` và trả `index.html` cho tệp thiếu) — không ảnh hưởng build. `bench-speaking.mjs` dùng Vite dev riêng :5180 (không đụng :5173/:4173); WebGPU chạy **headed** (headless ≈ 6 s/lượt). `bench/` vào `tsconfig` để `tsc -b` kiểm. Không `initial_prompt`/`prompt_ids`/`forced_decoder` (grep rỗng).
- **A9. Fixture.** 9 giọng en-GB khác nhau có trên máy (Daniel, Eddy, Flo, Grandma, Grandpa, Reed, Rocko, Sandy, Shelley; `say -v '?'` liệt kê Daniel hai lần, không có giọng thứ 10). 85 câu sạch (dev 51, held-out 34, không trùng chữ) + 9 fixture chất lượng (im lặng 0.5/3 s, ồn trắng, −30 dB ×2, cắt ×2 với 12–35 % mẫu |x| ≥ 0.99, 44.1 kHz stereo, 48 kHz stereo). Thêm 0.5 s im lặng trước giọng: `say` bắt đầu ngay mẫu đầu, Whisper mất âm đầu ("teddy bear" → "Eddie Bell"); thu âm thật luôn có khoảng trước giọng. Thêm vài câu dài từ bank (P4R-03, P6 hai câu) để nhóm 3–8 s có 13 mẫu. Trường thêm ngoài D4: `family`, `keywords`, `condition`, `from`, `seconds`. `say` thỉnh thoảng treo → script chờ 20 s rồi thử lại (3 lần).
- **A10. Chính sách v1 = tiny cho mọi lớp** theo luật "nhỏ nhất đạt warm median ≤ 2 s, P95 ≤ 5 s": tiny đạt (0.95–1.14 s), base q8 không đạt median trên máy dev (2.07 s WebGPU, 2.46–2.51 s WASM 1 luồng). `desktop-*` `autoEligible: true` (chỉ là điều kiện cần: đạt tốc độ; phán định tự động còn cần rubric đã duyệt + cohort đã hiệu chỉnh, `cohorts` rỗng nên chưa có), `tablet-wasm`/`phone-wasm` `autoEligible: false` cho tới khi đo iPad thật (4.2). base giữ trong gói cho lựa chọn "full model" của phụ huynh. `parsePolicy` nhận `devicePolicy` với đúng 4 lớp (thiếu/thừa lớp, backend lạ/trùng/rỗng, timeout ngoài 1–60 s, `maxDownloadMiB` ngoài (0, 250], khoá lạ → `PolicyError('devicePolicy.<lớp>')`); test kiểm model của mỗi lớp có trong lock và vừa `maxDownloadMiB`.
- **A11. CLAUDE.md**: ghi lại quyết định host công khai cho gói model (mã nguồn mở, không dữ liệu gia đình/đáp án, noindex) và hàng `speaking-models.lock.json` / bench trong bảng "Where things are". Không sửa `docs/`.
