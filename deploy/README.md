# Deploy — junior-elearning.thanhvu.work

Bản build tĩnh được phục vụ bởi container `little-explorer` (`nginx:alpine`) trên mạng Docker `proxy-net`, phía sau `nginx-proxy-manager` (TLS). Server chính là máy này.

```
Internet --> nginx-proxy-manager (:80/:443) --proxy-net--> little-explorer:80 --> deploy/www/ (read-only)
```

| File | Vai trò |
|---|---|
| `deploy/docker-compose.yml` | Container `little-explorer`, mount `www/` + cấu hình nginx read-only |
| `deploy/nginx.conf` | Cache: `index.html` no-cache, `/assets/` 1 năm immutable, `/content/` 7 ngày; 404 cho đường dẫn lạ và file ẩn |
| `deploy/headers.conf` | Header chung (`X-Robots-Tag`, `nosniff`, `Referrer-Policy`) cho mọi location |
| `deploy/www/` | Nội dung đang phục vụ (gitignore, do script tạo) |
| `scripts/deploy.sh` | Build + đồng bộ + chạy container; `--check` kiểm tra site |

## Deploy / redeploy

```bash
npm ci                 # lần đầu, hoặc khi package-lock đổi
scripts/deploy.sh      # vitest + tsc + vite build -> rsync dist/ -> deploy/www/ -> docker compose up -d
scripts/deploy.sh --check                                   # kiểm tra container trực tiếp
scripts/deploy.sh --check https://junior-elearning.thanhvu.work   # kiểm tra qua HTTPS (có cả http -> https)
```

Build hoặc test lỗi thì script dừng trước bước rsync: site đang chạy giữ nguyên. Không cần restart container — nginx đọc thẳng `deploy/www/`.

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
git checkout <commit-cũ> && scripts/deploy.sh && git checkout main
```

Origin (`https://junior-elearning.thanhvu.work`) giữ nguyên nên profile và lịch sử trong localStorage của thiết bị không bị ảnh hưởng.

## Gỡ bỏ

```bash
docker compose -f deploy/docker-compose.yml down
```

rồi xoá proxy host trong UI cổng 81.

## Privacy

Site công khai cho ai có link, có `noindex` + `robots.txt`. Bundle chứa đáp án của nội dung đã đóng gói và các ảnh/MP3 app dùng. `docs/` không bao giờ nằm trong bản build. Khi một phase thêm nội dung (ví dụ Phase 2 với đủ 4 MP3), xem lại quyết định công khai này.
