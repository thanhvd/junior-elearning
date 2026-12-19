# Proposal

## Why

Hiện mỗi lần có commit mới trên `main` (code viết ở máy dev, push lên GitHub) phải vào server `git pull` rồi chạy `scripts/deploy.sh` bằng tay, nên site hay chậm hơn `main` (vd. hiện đang chậm các commit Phase 5 visual theme). Hơn nữa thư mục đang phục vụ site (`~/projects/junior-elearning`) cũng là chỗ làm việc trên server, nên một lần pull/deploy có thể đụng vào thay đổi dở dang.

## What Changes

- GitHub Actions workflow `.github/workflows/deploy.yml`: chạy khi có push vào `main` và khi bấm tay (`workflow_dispatch`); một lần chạy tại một thời điểm (xếp hàng, không huỷ); SSH vào server bằng một deploy key riêng, host key được ghim.
- Deploy key chỉ chạy được đúng một lệnh: dòng `authorized_keys` có `command="…/scripts/auto-deploy.sh",restrict` — lộ key cũng không mở được shell.
- `scripts/auto-deploy.sh` (mới) chạy trong một **bản clone riêng cho deploy** `~/deploy/junior-elearning`: khoá `flock`, `git fetch` + `merge --ff-only origin/main`, `npm ci` khi `package-lock.json` đổi, `scripts/deploy.sh`, rồi `--check` qua HTTPS; mã thoát quyết định xanh/đỏ trên GitHub, log in thẳng vào Actions và ghi thêm một file log trên server.
- Container `little-explorer` chuyển sang chạy từ bản clone deploy (cùng tên project, cùng URL, giữ nguyên localStorage của thiết bị).
- `scripts/deploy.sh` từ chối build/publish nếu chạy từ một checkout khác checkout đang phục vụ container (`--check` vẫn chạy được ở mọi nơi), để hai checkout không giành nhau container.
- Tài liệu: cập nhật `deploy/README.md` (cách tạo key, hai secret GitHub, deploy tay, xem log, gỡ bỏ), mục Privacy/deploy trong `CLAUDE.md`.

## Capabilities

### New Capabilities
- `continuous-deploy`: `main` trên GitHub tự được deploy lên site — kích hoạt, tuần tự, chỉ fast-forward, kết quả báo về GitHub, quyền hạn của deploy key, và checkout nào được phép deploy.

### Modified Capabilities
<!-- `static-hosting` không đổi yêu cầu: vẫn build lỗi thì site giữ nguyên, cùng URL, cùng header. -->

## Impact

- File mới: `.github/workflows/deploy.yml`, `scripts/auto-deploy.sh`.
- File sửa: `scripts/deploy.sh` (chặn checkout sai), `deploy/README.md`, `CLAUDE.md`.
- Server: thư mục `~/deploy/junior-elearning` (clone, dùng key SSH sẵn có của `thanhvd` để fetch repo private), một cặp key `~/.ssh/junior-elearning-deploy` + một dòng trong `~/.ssh/authorized_keys`, container `little-explorer` được tạo lại từ thư mục mới.
- GitHub (phụ huynh tự làm, không có `gh` CLI/token trên server): hai Actions secret `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`.
- Không đổi code app, không thêm dependency npm. Phút Actions dùng rất ít (job chỉ SSH, build chạy trên server).
- Các change Phase 5 đang mở (`p5-device-offline` sửa `deploy.sh`/`nginx.conf`) sẽ tự được deploy khi merge vào `main`; phần `--check` của chúng chạy trong cùng luồng.
