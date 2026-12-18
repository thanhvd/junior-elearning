# Design

## Context

- Máy dev chính là server (IP `15.235.167.42`, DNS `junior-elearning.thanhvu.work` đã trỏ về đây). `nginx-proxy-manager` chiếm cổng 80/443 (UI quản trị cổng 81), dữ liệu cấu hình nằm ở `/home/ubuntu/projects/proxy/` — tài khoản `thanhvd` không đọc được, nên bước thêm proxy host phải làm qua UI.
- Tiền lệ trên cùng máy: container `block-flow` (`nginx:alpine`, mạng `proxy-net`) bind-mount một thư mục `dist` từ home của `thanhvd`. Change này đi theo đúng mẫu đó.
- App là Vite build không có router: một `index.html`, JS/CSS có hash trong `/assets/`, ảnh + MP3 trong `/content/` (từ `public/`). `index.html` đã có `<meta name="robots" content="noindex">`.
- `npm run build` = `vitest run && tsc -b && vite build`. Vite xoá sạch `dist/` trước khi ghi.
- Quyết định đã chốt với phụ huynh: công khai + noindex (không basic auth, không giới hạn IP). Xem proposal.md.

## Goals / Non-Goals

**Goals:**
- Một lệnh redeploy; build lỗi không đụng site.
- Không cần restart container khi deploy.
- Cấu hình nằm trong repo, đọc được, rollback được.

**Non-Goals:**
- PWA/offline, service worker (Phase 5).
- CI/CD tự động, deploy từ GitHub.
- Xác thực truy cập, CSP chặt chẽ.

## Decisions

**1. Container `nginx:alpine` riêng, không dùng "static site" của proxy manager.**
Proxy manager không có chỗ cấu hình cache header theo đường dẫn tốt bằng file `nginx.conf` trong repo, và cấu hình proxy không quản lý được bằng git. Container riêng giống `block-flow`, cấu hình review được. Phương án khác: Caddy/`serve` — thêm công cụ mới không cần thiết.

**2. Phục vụ từ `deploy/www/`, không mount trực tiếp `dist/`.**
Vite xoá `dist/` trước khi ghi, nên nếu mount `dist/` thì trong lúc build (và khi build hỏng giữa chừng) site sẽ trống/hỏng. Script deploy build ra `dist/`, chỉ khi thành công mới `rsync -a --delete-delay dist/ deploy/www/`: file mới ghi trước, file cũ xoá sau cùng, `index.html` (không hash) là file đổi cuối. Mount thư mục `deploy/www/` (không phải từng file) nên inode của bind mount không đổi qua các lần rsync. Phương án khác: symlink swap giữa các thư mục release — chuẩn hơn nhưng bind mount sẽ trỏ theo symlink lúc start, phức tạp hơn mức cần cho app gia đình.

**3. Compose ở `deploy/docker-compose.yml`, project name `little-explorer`, `restart: unless-stopped`, mạng ngoài `proxy-net`, không publish cổng.**
Chỉ proxy manager nói chuyện được với container qua tên `little-explorer:80`. Mount `www/` và `nginx.conf` dạng read-only.

**4. `nginx.conf` (server block duy nhất):**
- `location = /index.html` và `/`: `Cache-Control: no-cache`.
- `location /assets/`: `Cache-Control: public, max-age=31536000, immutable`.
- `location /content/`: `Cache-Control: public, max-age=604800` (tên file không hash nên không `immutable`; 7 ngày là đủ vì nội dung Phase 1 cố định theo `contentVersion`).
- `try_files $uri =404` — không fallback SPA vì không có router; đường dẫn lạ trả 404 thật.
- `location ~ /\.` → 404 (chặn file ẩn).
- `add_header X-Robots-Tag "noindex, nofollow" always;`, `X-Content-Type-Options nosniff`, `Referrer-Policy no-referrer`. Vì `add_header` trong `location` ghi đè cấp `server`, các header chung đặt qua `include` lặp lại trong mỗi location.
- `gzip on` cho JS/CSS/JSON/SVG; không gzip MP3/JPG. Range request là mặc định của nginx với file tĩnh.

**5. `public/robots.txt`** (`User-agent: *` / `Disallow: /`) để Vite copy vào bản build — nguồn sự thật nằm cùng app.

**6. Quy tắc Privacy trong CLAUDE.md** được viết lại: bản build (kể cả đáp án trong bundle và asset nội dung đã duyệt) được phép host công khai với noindex; `docs/` và nguồn gốc vẫn cấm publish; mỗi phase thêm nội dung (Phase 2 có đủ 4 MP3) phải xem lại quyết định này.

**7. Kiểm tra sau deploy bằng `curl`** trong script (`scripts/deploy.sh --check` hoặc bước cuối): HTTP 200 trang chủ, header cache, 206 cho range MP3, 404 cho `/docs/PLAN.md`. Đây là cách kiểm chứng các scenario trong spec mà không cần thêm framework test.

## Risks / Trade-offs

- [Đáp án và MP3 công khai cho ai có link] → noindex + robots; ghi rõ trong CLAUDE.md; xem lại khi Phase 2 thêm nội dung.
- [Tab đang mở giữ `index.html` cũ, tham chiếu chunk đã bị rsync xoá] → app hiện là một bundle, tải hết lúc mở; `--delete-delay` thu hẹp cửa sổ. Tải lại là đủ.
- [Container chưa join được `proxy-net` nếu mạng bị đổi tên] → compose khai báo `external: true`, `docker compose up` báo lỗi rõ ràng.
- [Proxy host cấu hình sai (cổng/tên)] → tài liệu ghi đúng giá trị: forward `http`, host `little-explorer`, port `80`, không cần Websockets; bật SSL + Force SSL + HTTP/2.
- [Let's Encrypt cần cổng 80 mở từ internet] → đã mở (proxy manager đang trả trang mặc định qua HTTP).

## Migration Plan

1. Merge change, chạy `scripts/deploy.sh` (lần đầu tạo `deploy/www/`), `docker compose -f deploy/docker-compose.yml up -d`.
2. Phụ huynh thêm proxy host + chứng chỉ trong UI cổng 81.
3. Chạy bước kiểm tra curl qua HTTPS.

Rollback: `git checkout <commit cũ> && scripts/deploy.sh` (dữ liệu trên thiết bị không bị ảnh hưởng vì origin giữ nguyên). Gỡ hẳn: `docker compose -f deploy/docker-compose.yml down` và xoá proxy host.
