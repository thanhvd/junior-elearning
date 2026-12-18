# Tasks

## 1. Cấu hình phục vụ tĩnh

- [x] 1.1 Thêm `public/robots.txt` (`User-agent: *` / `Disallow: /`); kiểm chứng: sau `npm run build`, `dist/robots.txt` tồn tại với đúng nội dung
- [x] 1.2 Viết `deploy/nginx.conf` theo design (no-cache cho `index.html`, immutable cho `/assets/`, 7 ngày cho `/content/`, `try_files $uri =404`, chặn file ẩn, `X-Robots-Tag`/`nosniff`/`Referrer-Policy` có `always` trong mọi location, gzip cho text); kiểm chứng: `docker run --rm -v $PWD/deploy/nginx.conf:/etc/nginx/conf.d/default.conf:ro nginx:alpine nginx -t` báo OK
- [x] 1.3 Viết `deploy/docker-compose.yml` (project `little-explorer`, service/container `little-explorer`, `nginx:alpine`, `restart: unless-stopped`, mount `./www` và `./nginx.conf` read-only, mạng ngoài `proxy-net`, không publish cổng); thêm `deploy/www/` vào `.gitignore`; kiểm chứng: `docker compose -f deploy/docker-compose.yml config` hợp lệ và `git status` không hiện `deploy/www`

## 2. Script deploy

- [x] 2.1 Viết `scripts/deploy.sh` (`set -euo pipefail`): `npm run build`, rồi `rsync -a --delete-delay dist/ deploy/www/`, rồi `docker compose -f deploy/docker-compose.yml up -d` (idempotent); kiểm chứng: chạy lần đầu, `curl -s http://$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' little-explorer)/` trả HTML của Little Explorer
- [x] 2.2 Thêm chế độ `scripts/deploy.sh --check [base-url]` chạy các kiểm tra curl của spec (200 trang chủ + `no-cache`; `/assets/*.js` có `immutable`; 206 + `audio/mpeg` cho range `track-07.mp3`; `/robots.txt` có `Disallow: /`; `X-Robots-Tag` trên `/content/`; 404 cho `/docs/PLAN.md`, `/src/main.tsx`, `/.git/config`, đường dẫn lạ), in PASS/FAIL và thoát khác 0 nếu có FAIL; kiểm chứng: chạy với base-url là IP container, tất cả PASS
- [x] 2.3 Kiểm chứng build lỗi không đụng site: tạm làm hỏng một test (không commit), chạy `scripts/deploy.sh`, xác nhận mã thoát khác 0 và `deploy/www/` không đổi (so `sha256sum deploy/www/index.html` trước/sau); hoàn tác test

## 3. Tài liệu và quy tắc

- [x] 3.1 Viết `deploy/README.md` (tiếng Việt): bước một lần trong nginx-proxy-manager (Domain `junior-elearning.thanhvu.work`, scheme `http`, host `little-explorer`, port `80`, tab SSL: Request new certificate + Force SSL + HTTP/2), lệnh redeploy, lệnh `--check`, rollback (`git checkout <commit> && scripts/deploy.sh`), gỡ bỏ; kiểm chứng: các lệnh trong README chạy đúng như ghi
- [x] 3.2 Sửa mục Privacy và Status trong `CLAUDE.md`: cho phép host công khai bản build (gồm đáp án trong bundle và asset đã duyệt) với noindex tại `https://junior-elearning.thanhvu.work`; `docs/` và nguồn gốc vẫn cấm; phải xem lại khi một phase thêm nội dung; trỏ tới `deploy/README.md`; kiểm chứng: đọc lại CLAUDE.md không còn câu mâu thuẫn với việc host công khai

## 4. Đưa lên tên miền thật

- [x] 4.1 Phụ huynh thêm proxy host + chứng chỉ Let's Encrypt trong UI cổng 81 theo `deploy/README.md`; kiểm chứng: `curl -sI https://junior-elearning.thanhvu.work/` trả 200 với chứng chỉ hợp lệ và `curl -sI http://junior-elearning.thanhvu.work/` trả 301/308 sang https
- [x] 4.2 Chạy `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` và xác nhận tất cả PASS qua HTTPS
- [ ] 4.3 Kiểm tra trên thiết bị thật: tạo profile, chơi và nộp một bài, nghe một đoạn MP3, rồi deploy lại và tải lại trang; kiểm chứng: profile và bài đã nộp vẫn còn, âm thanh phát đúng đoạn

## Workflow follow-up

- Archive change sau khi 4.x xong và spec `static-hosting` được đưa vào `openspec/specs/`.
