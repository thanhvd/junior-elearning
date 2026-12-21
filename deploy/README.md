# Deploy — junior-elearning.thanhvu.work

Bản build tĩnh được phục vụ bởi container `little-explorer` (`nginx:alpine`) trên mạng Docker `proxy-net`, phía sau `nginx-proxy-manager` (TLS). Server là máy công khai `15.235.167.42` (không phải máy dev). Code được viết ở máy dev, push lên GitHub; **mỗi push vào `main` tự deploy**.

```
git push main --> GitHub Actions (.github/workflows/deploy.yml)
                    | ssh thanhvd@15.235.167.42 <sha>   (deploy key = forced command)
                    v
              ~/deploy/junior-elearning/scripts/auto-deploy.sh
                    flock -> git fetch + merge --ff-only origin/main -> npm ci (nếu lock đổi)
                    -> scripts/deploy.sh (vitest + tsc + build -> rsync -> compose up) -> --check HTTPS
                    v
Internet --> nginx-proxy-manager (:80/:443) --proxy-net--> little-explorer:80 --> deploy/www/ (read-only)
```

| File | Vai trò |
|---|---|
| `.github/workflows/deploy.yml` | Chạy khi push `main` hoặc bấm tay; chỉ SSH vào server, mỗi lúc một lần |
| `scripts/auto-deploy.sh` | Forced command của deploy key: khoá, fast-forward, build, publish, kiểm tra; log ở `~/deploy/auto-deploy.log` |
| `scripts/deploy.sh` | Build + đồng bộ + chạy container; `--check` kiểm tra site. Chỉ chạy publish được từ checkout đang phục vụ container |
| `deploy/docker-compose.yml` | Container `little-explorer`, mount `www/` + cấu hình nginx read-only |
| `deploy/nginx.conf` | Cache: `index.html`, `sw.js`, `asset-manifest.json`, `manifest.webmanifest` no-cache, `/assets/` và `/models/` 1 năm immutable, `/content/` 7 ngày; 404 cho đường dẫn lạ và file ẩn |
| `deploy/headers.conf` | Header chung (`X-Robots-Tag`, `nosniff`, `Referrer-Policy`) cho mọi location |
| `deploy/www/` | Nội dung đang phục vụ (gitignore, do script tạo) |

### Tệp offline (PWA, `p5-device-offline`)

| Tệp | Sinh ra từ | Cache | Ghi chú |
|---|---|---|---|
| `/sw.js` | `public/sw.js`, `__BUILD__` thay bằng mã build | `no-cache` (`location /`), `application/javascript` | Service worker viết tay; mã build đổi khi bất kỳ tệp nào đổi nên trình duyệt thấy bản mới |
| `/asset-manifest.json` | `scripts/build-offline.mjs` sau `vite build` | `no-cache`, `application/json` | Mã build + đường dẫn, kích thước, SHA-256 của khung app và mọi tệp `/content/` |
| `/manifest.webmanifest` | `public/manifest.webmanifest` | `no-cache`, `application/manifest+json` (khai báo riêng trong `nginx.conf`) | Tên, `start_url`, biểu tượng `/icons/*.png` |

Service worker không bao giờ đụng localStorage. Tranh/MP3 chỉ vào Cache Storage của trình duyệt khi bố mẹ bấm "Save for offline use" trong Device check (≈ 25 MB). `--check` kiểm cả ba tệp trên.

**Gỡ service worker khẩn cấp** (khi SW làm hỏng trang): thay `public/sw.js` bằng đúng nội dung dưới rồi push. Trang HTML luôn lấy mạng trước, nên lần mở có mạng kế tiếp sẽ nhận `sw.js` này; dữ liệu localStorage giữ nguyên.

```js
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.map((n) => caches.delete(n)))).then(() => self.registration.unregister())))
```

(`scripts/build-offline.mjs` cần chuỗi `__BUILD__` trong `sw.js`: thêm dòng `// __BUILD__` vào bản gỡ.)

### Gói model Speaking Coach (`p6-model-spike`)

`npm run build` chạy `scripts/fetch-models.mjs` trước `vite build`: đọc `speaking-models.lock.json`, tải model Whisper (tiny.en + base.en, q8) từ `https://huggingface.co/<id>/resolve/<revision>/…` (chuyển hướng sang CDN của Hugging Face, chỉ HTTPS ra ngoài như `npm ci`) vào `public/models/` của checkout deploy, copy runtime ONNX từ `node_modules`, kiểm SHA-256 từng tệp. `public/models/` bị gitignore nên **ở lại giữa các lần deploy**: chỉ lần đầu (hoặc khi lock đổi revision/phiên bản) mới tải ≈ 130 MiB; các lần sau chỉ băm lại (≈ 1 s). Tệp thừa (revision cũ) bị xoá để `dist/models` đúng bằng lock. Tải hỏng/sai hash → build thoát 1 nêu tên tệp, trước bước rsync: site cũ giữ nguyên, Actions đỏ. Nếu server không tới được huggingface.co: chạy `npm run models` ở máy dev rồi `rsync -a public/models/ <server>:~/deploy/junior-elearning/public/models/` và chạy lại deploy (script chỉ kiểm hash, không cần mạng khi đủ tệp). `nginx.conf` phục vụ `/models/` 1 năm immutable (đường dẫn chứa revision/phiên bản), `.mjs` là JavaScript, `.wasm` là `application/wasm`; `--check` kiểm một tệp `.onnx`, `.wasm`, `.mjs` (type, kích thước, cache, noindex) và việc model không nằm trong shell của service worker.

### Speaking Coach trên máy (`p6-local-inference`)

Máy chỉ tải khi phụ huynh bấm "Download model" (Parent Hub · Local Speaking Coach), vào Cache Storage `le-model-<id>@<revision>` + `le-model-ort-<phiên bản>`, chunk worker vào `le-speaking-<build>`; kiểm SHA-256 từng tệp:

| Gói | Tệp | Tải về máy |
|---|---|---|
| Tiny English (`Xenova/whisper-tiny.en`) | `config.json`, `generation_config.json`, `preprocessor_config.json`, `tokenizer.json`, `tokenizer_config.json`, `onnx/encoder_model_quantized.onnx`, `onnx/decoder_model_merged_quantized.onnx`, `README.md`, `LICENSE`, `LICENSE-whisper` | ≈ 67 MB (cùng runtime) |
| Base English (`Xenova/whisper-base.en`) | như trên | ≈ 101 MB (cùng runtime) |
| Runtime ONNX (`/models/ort/<phiên bản>/`) | `ort-wasm-simd-threaded.asyncify.{mjs,wasm}` (mặc định), Safari < 26 không có WebGPU lấy `ort-wasm-simd-threaded.{mjs,wasm}`; `LICENSE` | 14–27 MB, tính trong số trên |
| Chunk worker (`/assets/speaking/`) | `asr.worker-<hash>.js` + `THIRD-PARTY-LICENSES.txt` | ≈ 0.5 MB |

Header (`nginx.conf`, `headers.conf`): `/assets/speaking/` có CSP riêng của worker `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'` (CSP meta của trang giữ nguyên, không có `wasm-unsafe-eval`); mọi trang có `Permissions-Policy: microphone=(self), camera=(), geolocation=()`. `--check` kiểm cả hai. Bản worker lưu trong Cache Storage (offline) nhận đúng CSP đó từ `sw.js`: `scripts/build-offline.mjs` lấy chuỗi từ `nginx.conf` (một nguồn), `release-check` kiểm.

**Tắt Coach khẩn:** sửa `src/speaking/policy.json` → `"enabled": false`, commit, push `main` (auto-deploy). Mục Hub và micro biến mất ở lần mở sau; gói model đã tải nằm yên trong Cache Storage (không ai bị xoá dữ liệu), phụ huynh gỡ bằng "Remove offline model" khi bật lại. Không bao giờ deploy với `VITE_COACH` (deploy.sh từ chối).

**Checkout deploy:** `~/deploy/junior-elearning` (bản clone riêng, chỉ để deploy — không sửa file trong đó). `~/projects/junior-elearning` là chỗ làm việc; `scripts/deploy.sh` ở đó sẽ từ chối publish.

## Deploy / redeploy

- **Tự động:** push vào `main`. Xem kết quả ở tab **Actions** trên GitHub (đỏ = có lỗi, GitHub gửi email).
- **Bấm tay:** GitHub → Actions → *Deploy* → **Run workflow** (nhánh `main`).
- **Trên server:** `~/deploy/junior-elearning/scripts/auto-deploy.sh`
- **Kiểm tra (chạy ở checkout nào cũng được):** `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`
- **Log trên server:** `tail -f ~/deploy/auto-deploy.log` (giữ ~2000 dòng cuối).

Test/build lỗi thì script dừng trước bước rsync: site giữ nguyên, lần chạy đỏ. Nếu `--check` lỗi thì bản mới **đã** lên site; sửa hoặc rollback (dưới). Checkout deploy có thay đổi cục bộ hoặc `main` bị viết lại (không fast-forward được) → lần chạy đỏ, không đụng gì; sửa tay trong `~/deploy/junior-elearning`.

## Deploy key và secret GitHub

- Server: dòng trong `~/.ssh/authorized_keys`:
  `command="/home/thanhvd/deploy/junior-elearning/scripts/auto-deploy.sh",restrict ssh-ed25519 … junior-elearning-deploy`
  Key này chỉ chạy được lần deploy (không shell, không TTY, không forward cổng). Lệnh client gửi chỉ được là SHA 40 ký tự và chỉ dùng để ghi log.
- GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**:
  - `DEPLOY_SSH_KEY`: private key (toàn bộ, gồm dòng `-----BEGIN…`/`-----END…`).
  - `DEPLOY_KNOWN_HOSTS`: kết quả `ssh-keyscan -t ed25519 15.235.167.42` chạy trên server; fingerprint phải khớp `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.
- Private key không giữ trên server. Tạo lại key: `ssh-keygen -t ed25519 -N '' -C junior-elearning-deploy -f /tmp/k`, thay dòng trong `authorized_keys` bằng `/tmp/k.pub` (giữ phần `command=…,restrict`), dán `/tmp/k` vào secret, rồi xoá `/tmp/k*`.
- **Thu hồi ngay:** xoá dòng `junior-elearning-deploy` trong `~/.ssh/authorized_keys`.

## Bước một lần trong nginx-proxy-manager

Mở UI quản trị ở cổng 81 → **Hosts → Proxy Hosts → Add Proxy Host**:

- **Details**
  - Domain Names: `junior-elearning.thanhvu.work`
  - Scheme: `http`
  - Forward Hostname / IP: `little-explorer`
  - Forward Port: `80`
  - Block Common Exploits: bật. Websockets Support: không cần. Access List: Publicly Accessible.
- **SSL**
  - SSL Certificate: *Request a new SSL Certificate* (Let's Encrypt)
  - Force SSL: bật. HTTP/2 Support: bật.
  - Đồng ý điều khoản Let's Encrypt → Save.

DNS A record của tên miền đã trỏ về `15.235.167.42`; cổng 80 phải mở để Let's Encrypt xác minh.

## Release (p5-release-gate, PHASE-5 §13.2)

Phiên bản ở `package.json` (`__APP_VERSION__`, hiện ở Device check và trong tệp sao lưu). Ứng viên hiện tại: `1.1.0-rc.1` (Phase 6, mục dưới; trước đó `1.0.0-rc.1`); `1.0.0` + tag git chỉ sau khi phụ huynh ký biên bản trong `openspec/changes/archive/2026-12-19-p5-release-gate/acceptance.md` (sửa sau phát hành: tăng patch). Không có staging riêng: bản build thật được kiểm bằng `vite preview` (Playwright project `offline`, có CSP) rồi lên thẳng URL gia đình (origin phải giữ nguyên để giữ dữ liệu trên thiết bị).

1. **Trên từng thiết bị:** Parent Hub → Backup → **Export all family data**; kiểm tệp có trong Files/Downloads.
2. **Máy dev:** `npm run release-check` (= `npm run build` gồm Vitest + `tsc -b`; kiểm `dist/` không có `docs/`/PDF/DOCX, mọi tệp `dist/content` có trong `asset-manifest.json` và được nội dung dùng; CSP; `npx playwright test` chromium + webkit + offline; `openspec validate --all --strict`). Rà `acceptance.md`.
3. **Đẩy lên:** `git pull --rebase origin main && git push origin main` → GitHub Actions tự deploy (server: `auto-deploy.sh` → `deploy.sh` → `--check` HTTPS).
4. **Kiểm sau deploy (máy nào cũng được):** `npm run release-check -- --live` hoặc chỉ `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` → mọi dòng PASS (gồm CSP, `sw.js`, `asset-manifest.json`). So build: `curl -s https://junior-elearning.thanhvu.work/asset-manifest.json | head -2` trùng `head -2 dist/asset-manifest.json`.
5. **Trên thiết bị:** mở app khi có mạng (tải lại một lần); Device check → "Version … · Build …" đúng; mở một bài dở, một kết quả, phát một bản nghe.
6. Ghi ngày, phiên bản, build, người kiểm vào `acceptance.md` (Biên bản quyết định).

**Service worker nhận bản mới:** trang HTML luôn lấy mạng trước, nên lần mở có mạng kế tiếp chạy ngay trang của build mới; `sw.js` mới (mã build mới) cài shell của nó rồi tiếp quản (`skipWaiting` + `clients.claim`) khi chính trang build mới đó nhờ (`src/offline.ts` `adoptWorker`) — không chờ đóng tab, không tải lại một lượt đang làm ở tab cũ. Ngoại tuyến chạy shell đã lưu gần nhất.

## Release Phase 6 — Speaking Coach (`p6-verification-pilot`, 1.1.0-rc.1)

**Ghi chú phát hành.** `1.1.0-rc.1` bật flag app của Local Speaking Coach (`src/speaking/policy.json` `enabled: true`, `policyVersion` `p6-policy-3`). Đồng ý theo hồ sơ vẫn **Off** cho mọi người chơi: không bé nào thấy nút AI hay bị xin micro cho tới khi người lớn vào Parent Hub → Local Speaking Coach bật "Enable local speaking" cho đúng hồ sơ đó và bấm "Download model". Có gì mới khi bật flag: mục Hub "Local Speaking Coach" (bật/tắt theo hồ sơ, chọn Tiny/Base English, tải/xoá gói model, kiểm micro, "Save speaking text" Off, xem trước prototype) và "Speaking report"; khi một hồ sơ đã bật: khu Coach (6 trò, Round finished), "Speak with Little Explorer" ở deck Speaking, "Continue/Review speaking" ở Today, thẻ Coach ở chặng 7 Garden Quest. Nhận dạng giọng chạy trên máy (Whisper ONNX trong một Web Worker, tệp từ chính origin này); không âm thanh, chữ đã nghe hay tên nào rời máy. Tự chấm chỉ ở 5 cohort tổng hợp mức `pilot` trên desktop WASM (tiny picture/language, base number/picture/language); iPad (`tablet-wasm`) luôn "Needs a check" hoặc Parent check; không chấm phát âm. Tệp sao lưu `schemaVersion: 2`. Bằng chứng: `openspec/changes/archive/2026-12-20-p6-verification-pilot/acceptance.md`, `benchmark.md`.

**Trước khi bật cho bé** (thủ công, chưa làm; change đã archive 2026-12-20 theo duyệt của chủ dự án, các task thủ công vẫn mở trong `openspec/changes/archive/2026-12-20-p6-verification-pilot/tasks.md`): kiểm iPad Safari + Chrome máy dev trên bản live (tasks 3.1, 3.2), benchmark giọng thật có đồng ý (2.2), chủ dự án ký rubric (`openspec/changes/archive/2026-12-20-p6-coverage-evaluation/review.md` §3; 17 draft vẫn manual). Rồi bật cho **một** hồ sơ, pilot 3–7 ngày, ghi `openspec/changes/archive/2026-12-20-p6-verification-pilot/pilot-log.md` (D5), rồi điền các ô Not run của `acceptance.md` cùng thư mục.

**Kiểm sau deploy:** `npm run release-check -- --live` (bước "Speaking Coach release": coverage 320/320, lock model khớp, không `__coachFakeAsr`/`initial_prompt` trong `dist/`, `policy.json` hợp lệ; `deploy.sh --check`: dòng model, CSP worker, `Permissions-Policy: microphone=(self)`). Trên thiết bị: Parent Hub có "Local Speaking Coach"; hồ sơ mới thấy công tắc Off; không có hộp xin micro khi chưa bấm "Tap to speak"/"Check microphone".

**Stop and roll back (Speaking Coach).** Dừng khi: micro bị xin trước khi bấm, có request ra ngoài hay mang âm/chữ/tên, trộn người chơi, mất dữ liệu, kết quả AI làm đổi điểm/nhãn/thưởng, hoặc treo/rò sau nhiều thẻ. Cách: một commit `src/speaking/policy.json` `"enabled": false` (cùng bốn chỗ test khẳng định flag: `src/speaking/coverage.test.ts` › "pilot level…", `src/speaking/contracts.test.ts` › "feature flag" (`policy.enabled` và `coachEnabled('')`), `src/speaking/assessment/evaluate.test.ts` › "the real policy.json…", `e2e/coach-flag.spec.ts` dòng `expect(policy.enabled)`) → `git pull --rebase origin main && git push origin main` → tự deploy. Chỉ một họ câu sai: bỏ cohort đó khỏi `policy.json`, tăng `policyVersion` (thẻ họ đó thành "Needs a check"). **Không bao giờ** xoá localStorage hay Cache Storage: khi flag tắt, mục Hub Speaking và khu Coach ẩn; bản ghi `speak:`, `speak-text:`, `:coach`, `draft:speak-*` nằm yên, vẫn đi theo tệp sao lưu và hiện lại khi bật; Phase 1–5 không đọc chúng. Gói model trong Cache Storage chỉ phụ huynh xoá ("Remove offline model"). Quay về `1.0.0-rc.1` cũng an toàn với dữ liệu trên máy, nhưng bản đó từ chối tệp sao lưu `schemaVersion: 2` (xem mục dưới).

## Release Mock Test 3–7 (`mt37-release`, nhánh `mt37`)

**Bản build chỉ chở bộ đã phát hành.** `released` trong `src/content/mock-tests/packs.json` quyết định: bản build deploy (không `VITE_MOCK_DRAFTS`) chỉ có dòng registry, JSON phần thi (có khoá) và tranh/MP3 `/content/mock-tests/v1/mN/` của bộ `released: true` (`vite.config.ts` `mockPacks`; `scripts/build-offline.mjs` bỏ thư mục của bộ còn lại trước khi ghi `asset-manifest.json`). `release-check` thất bại nếu `dist/` có tệp, đường dẫn hay testId `mock-test-N-…` của bộ `released: false` (`scripts/check-unreleased-packs.mjs`). Dev server, Vitest và bản `VITE_MOCK_DRAFTS=1` (thư mục scratch, không bao giờ `dist/`) có mọi bộ. Nên merge `mt37` khi mọi bộ còn `released: false` chỉ đưa lên mã compiler/UI: site không đổi gì nhìn thấy (Home "Two English tests and one Science test", không khu "New mock tests", Device check "all four recordings").

**Phát hành một bộ** (sau cổng thủ công của `openspec/changes/archive/2026-12-21-mt37-release/acceptance.md`: review nội dung, nghe 10 track, tranh, pilot, ký quyền):
1. Owner đặt `reviewer` + `status: approved` cho fact, tranh, track của bộ trong `content-authoring/mock-tests/` (design D2 của `mt37-release`).
2. `npm run mock-tests` (duyệt làm đổi báo cáo `content-authoring/mock-tests/out/provenance.json` và `review-mN.md`; JSON bộ đề không đổi), rồi `npm run mock-tests -- --check --strict --pack mN` → exit 0 (từ chối fact/tranh draft của bộ đó; không có `--pack` thì xét mọi bộ, nên chỉ qua khi cả năm bộ đã duyệt).
3. Đổi `"released": true` của bộ đó trong `packs.json` và hai dòng khẳng định `released` trong `src/content/content.test.ts` › "names three real parts per pack…"; `npm run release-check` exit 0 (`compile.test.ts` thất bại nếu bộ released còn fact/tranh draft hoặc track chưa có `reviewer`; `check-unreleased-packs` vẫn chặn các bộ còn lại). Đã thử trọn trên bản sao (verify 21/12/2026, bộ 3).
4. Commit trên `mt37` (trước merge) hoặc trên `main` (sau merge), rồi các bước dưới.

**Merge `mt37` vào `main`** (chỉ khi owner duyệt; design D3):
```bash
git checkout mt37 && git fetch origin && git merge origin/main   # giải xung đột nếu có; không rebase
npm run release-check                                              # exit 0
git checkout main && git pull --rebase origin main
git merge --no-ff mt37 -m "Merge mock tests 3–7 (mt37)"
npm run release-check                                              # exit 0
git push origin main                                               # tự deploy
# ≈ 90 s sau:
scripts/deploy.sh --check https://junior-elearning.thanhvu.work    # index-*.js và build id khớp dist/
curl -s https://junior-elearning.thanhvu.work/asset-manifest.json | head -2; head -2 dist/asset-manifest.json
```
Không force-push, không `--no-verify`. Ghi ngày, build, người kiểm vào `acceptance.md`.

**Quay lại (mt37).** Lỗi chặn sau merge: `git revert -m 1 <merge-commit> && git pull --rebase origin main && git push origin main`. Dữ liệu trên máy an toàn: lượt bộ đề là khoá `attempt:`/`draft:` thường, bản trước merge không xoá hay ghi đè chúng, Home/Today/My results/Parent Hub vẫn mở; nhưng nếu bé đã làm một bộ, bấm "Try again" ở kết quả bộ đó trên bản cũ hiện "Something went wrong. Reload" (đã thử 21/12/2026 trên build `index-B2dXYM3z.js` của `main`; tải lại là xong, không mất gì). Vì vậy khi bé đã làm bộ đề, ưu tiên cách dưới. Sau `git revert -m 1`, muốn merge lại `mt37` thì trước hết `git revert <commit-revert>` (git coi các commit của `mt37` đã nằm trong `main`, merge lại sẽ không mang chúng vào). Chỉ một bộ (hoặc mọi bộ) có lỗi: commit `"released": false` cho bộ đó (cùng dòng trong `content.test.ts`) → bộ đó biến mất khỏi danh mục và Device check; lượt đã làm của bé vẫn nằm trên máy, vẫn mở được trong My results và Parent Hub (nút chính về "My results", không "Try again"; `e2e/offline-prod.spec.ts` "rounds of a held pack"), bài dở của bộ đó nằm yên tới khi bộ được phát hành lại. **Không bao giờ** xoá localStorage hay Cache Storage. Sửa nội dung một phần đã phát hành = thêm bản v2 (giữ v1, design D3 của `mt37-packs-4-7`), không sửa đè.

## Stop and roll back (PHASE-5 §13.3)

**Dừng ngay khi:** sai khóa, trộn người chơi, mất lịch sử, hỏng nộp bài, lộ đáp án trước khi nộp, hoặc MP3 bắt buộc không phát. Ghi lại build gây lỗi (Device check, hoặc `curl -s https://junior-elearning.thanhvu.work/asset-manifest.json | head -2`). **Không bao giờ** xoá localStorage, Cache Storage hay khôi phục đè hồ sơ thật.

**Cách chuẩn (sửa trên `main`):** ở máy dev `git revert <commit-lỗi> && git pull --rebase origin main && git push origin main` → tự deploy lại. Chỉ quay về khi bản cũ đọc được dữ liệu hiện tại: hợp đồng là phong bì `{ v: 1, rev, data }`, bản ghi `schemaVersion: 1` (kiểm trong `e2e/release.spec.ts` "rollback contract"). Từ p6-history-parent-hub tệp sao lưu là `schemaVersion: 2` (thêm `speak:`): bản cũ hơn vẫn đọc dữ liệu trên máy (bỏ qua khóa `speak:`), nhưng từ chối tệp xuất sau bản này ("newer version") — trước khi quay về, giữ tệp xuất cũ hoặc xuất lại sau khi quay về. Nếu một bản sau đổi định dạng, đừng quay về; sửa tiến bằng bản tương thích.

**Quay về tạm một commit cũ trên server** (diễn tập 4.4, hoặc khẩn cấp khi GitHub Actions không chạy). Không push trong lúc làm; khoá chung với `auto-deploy.sh`. Chỉ chọn `<commit-tốt>` từ `4636a2a` (1.0.0-rc.1) trở đi: commit cũ hơn thiếu CSP, và trước `5ca9b80` service worker có thể kẹt ở bản cũ (không nhận bản mới khi về lại `main`).

```bash
ssh thanhvd@15.235.167.42
cd ~/deploy/junior-elearning
exec 9>~/deploy/.auto-deploy.lock && flock -w 900 9   # giữ khoá: không auto-deploy chen vào
git log --oneline -5                                   # chọn <commit-tốt>
git checkout --detach <commit-tốt>
git diff --quiet HEAD@{1} HEAD -- package-lock.json || npm ci --no-audit --no-fund
scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work
curl -s https://junior-elearning.thanhvu.work/asset-manifest.json | head -2   # build id của bản cũ
# trên thiết bị: mở lại khi có mạng → Device check ghi build cũ; hồ sơ, bài dở, kết quả còn
git checkout main                                      # checkout sạch lại cho auto-deploy (ff-only)
git diff --quiet HEAD@{1} HEAD -- package-lock.json || npm ci --no-audit --no-fund
scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work   # bản mới trở lại
exec 9>&-                                              # nhả khoá
```

Bản cũ có `sw.js` với mã build khác, nên trình duyệt coi đó là bản "mới" và nhận ngay ở lần mở có mạng; dữ liệu localStorage không bị đụng. Nếu chỉ dừng ở bản cũ (chưa về `main`), lần push kế tiếp sẽ đưa site về `main`: phải revert lỗi trên `main` trước khi push. Một push đến lúc đang giữ khoá sẽ chờ tối đa 15 phút rồi bỏ (workflow đỏ, site không đổi): sau khi nhả khoá, chạy lại workflow Deploy (GitHub → Actions → Run workflow) hoặc `scripts/auto-deploy.sh` trên server.

**Sau khi phục hồi** (trên hồ sơ thử, không phải của bé): chọn người → tiếp tục bài dở → nộp và mở phiếu → phát một bản nghe → Export this player rồi Restore tệp đó (ra một bản sao riêng). Gỡ service worker khẩn cấp: xem mục "Tệp offline" ở trên.

## Gỡ bỏ

1. Xoá dòng `junior-elearning-deploy` trong `~/.ssh/authorized_keys` (workflow sẽ đỏ, không làm gì được).
2. `docker compose -f ~/deploy/junior-elearning/deploy/docker-compose.yml down`
3. Xoá proxy host trong UI cổng 81; xoá hai secret trên GitHub.

## Privacy

Site công khai cho ai có link, có `noindex` + `robots.txt`. Bundle chứa đáp án của nội dung đã đóng gói và các ảnh/MP3 app dùng. `docs/` không bao giờ nằm trong bản build. Khi một phase thêm nội dung (ví dụ Phase 2 với đủ 4 MP3), xem lại quyết định công khai này.

`p5-visual-shell` thêm 2 ảnh bìa bài luyện lấy từ prototype PHASE-3 (không chứa đáp án): `content/practice/s2d-cover.jpg` (45,915 B) và `content/practice/s3a-cover.jpg` (156,704 B); các bìa khác dùng lại ảnh đã có. Danh sách bìa: `src/content/practice/covers.json`.
