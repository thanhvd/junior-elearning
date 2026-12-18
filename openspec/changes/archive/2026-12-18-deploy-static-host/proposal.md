# Proposal

## Why

Phase 1 (profiles, 4 trò chơi, chấm điểm, lịch sử) đã chạy được trên máy dev nhưng bé chỉ dùng được trên tablet/laptop ở nhà khi có một URL ổn định. PLAN đã chốt "static deploy to one stable URL"; tên miền `junior-elearning.thanhvu.work` đã trỏ DNS về đúng server đang chạy nginx-proxy-manager, nên giờ chỉ thiếu phần phục vụ bản build.

## What Changes

- Phục vụ bản build tĩnh (`dist/`) của app tại `https://junior-elearning.thanhvu.work` qua một container `nginx:alpine` nằm trên mạng `proxy-net`, sau nginx-proxy-manager (TLS Let's Encrypt, ép HTTPS).
- Cấu hình nginx: `index.html` không cache, asset có hash cache lâu dài, `/content/*` (ảnh, MP3) cache dài và hỗ trợ range request, header `X-Robots-Tag: noindex`, thêm `robots.txt` chặn toàn bộ.
- Script deploy một lệnh: build (gồm vitest + tsc) rồi mới đồng bộ sang thư mục phục vụ; build lỗi thì site đang chạy không bị đụng tới.
- Tài liệu deploy ngắn (bước một lần trong proxy manager + cách redeploy/rollback).
- Cập nhật quy tắc Privacy trong `CLAUDE.md`: cho phép host công khai **bản build** (kèm nội dung đã duyệt, gồm đáp án trong bundle và các MP3 app dùng) với `noindex`; `docs/` gốc vẫn tuyệt đối không publish. Đây là quyết định có chủ ý của phụ huynh (chọn phương án A: công khai + noindex, không basic auth).

## Capabilities

### New Capabilities
- `static-hosting`: cách bản build của app được phục vụ cho thiết bị gia đình — URL ổn định qua HTTPS, chính sách cache, chặn lập chỉ mục, chỉ publish nội dung đã đóng gói, và redeploy an toàn.

### Modified Capabilities
<!-- Không có: hành vi của app (profiles, chơi, chấm điểm, lưu trữ) không đổi. -->

## Impact

- File mới: `deploy/docker-compose.yml`, `deploy/nginx.conf`, `scripts/deploy.sh`, `public/robots.txt`, `deploy/README.md`; thư mục phục vụ `deploy/www/` (gitignore).
- Sửa: `.gitignore`, `CLAUDE.md` (mục Privacy, Status).
- Hệ thống: thêm container `little-explorer` vào `proxy-net`; thêm một proxy host + chứng chỉ trong nginx-proxy-manager (phụ huynh tự làm trên UI cổng 81 — không có quyền đọc/ghi cấu hình proxy từ tài khoản này).
- Không đổi code app, không thêm dependency npm. Đáp án Phase 1 và `track-07.mp3`, `track-10.mp3` sẽ truy cập được công khai bởi ai có link.
