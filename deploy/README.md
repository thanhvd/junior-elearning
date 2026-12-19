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
| `deploy/nginx.conf` | Cache: `index.html`, `sw.js`, `asset-manifest.json`, `manifest.webmanifest` no-cache, `/assets/` 1 năm immutable, `/content/` 7 ngày; 404 cho đường dẫn lạ và file ẩn |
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

## Rollback

```bash
git revert <commit-lỗi> && git push   # ở máy dev; push vào main tự deploy lại
```

Không rollback bằng cách checkout commit cũ trong checkout deploy: lần push sau sẽ đưa site về `main` ngay, nên lỗi phải được sửa trên `main`. Origin (`https://junior-elearning.thanhvu.work`) giữ nguyên nên profile và lịch sử trong localStorage của thiết bị không bị ảnh hưởng.

## Gỡ bỏ

1. Xoá dòng `junior-elearning-deploy` trong `~/.ssh/authorized_keys` (workflow sẽ đỏ, không làm gì được).
2. `docker compose -f ~/deploy/junior-elearning/deploy/docker-compose.yml down`
3. Xoá proxy host trong UI cổng 81; xoá hai secret trên GitHub.

## Privacy

Site công khai cho ai có link, có `noindex` + `robots.txt`. Bundle chứa đáp án của nội dung đã đóng gói và các ảnh/MP3 app dùng. `docs/` không bao giờ nằm trong bản build. Khi một phase thêm nội dung (ví dụ Phase 2 với đủ 4 MP3), xem lại quyết định công khai này.

`p5-visual-shell` thêm 2 ảnh bìa bài luyện lấy từ prototype PHASE-3 (không chứa đáp án): `content/practice/s2d-cover.jpg` (45,915 B) và `content/practice/s3a-cover.jpg` (156,704 B); các bìa khác dùng lại ảnh đã có. Danh sách bìa: `src/content/practice/covers.json`.
