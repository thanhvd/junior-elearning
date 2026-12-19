# Tasks

## 1. Script phía server

- [x] 1.1 Thêm chặn checkout sai vào `scripts/deploy.sh` (D6): trước build, nếu container `little-explorer` tồn tại và nhãn `com.docker.compose.project.working_dir` ≠ `$ROOT/deploy` thì thoát 1 với thông báo; `--check` không bị chặn; kiểm chứng: trong lúc container còn chạy từ `~/projects/junior-elearning`, chạy script ở một bản clone tạm → thoát 1, `sha256sum deploy/www/index.html` không đổi; `--check` từ bản clone tạm vẫn chạy
- [x] 1.2 Viết `scripts/auto-deploy.sh` (D5): kiểm `SSH_ORIGINAL_COMMAND` (rỗng hoặc 40 hex, khác → thoát 2), `flock -w 900`, cây sạch, `fetch` + `merge --ff-only`, `exec` pha 2 bằng bản mới, `npm ci` khi lock đổi hoặc thiếu `node_modules`, `deploy.sh`, `--check` HTTPS, `tee -a ~/deploy/auto-deploy.log` (giữ 2000 dòng cuối); `bash -n` và `shellcheck` (nếu có) sạch; kiểm chứng: `SSH_ORIGINAL_COMMAND='; id' scripts/auto-deploy.sh` thoát 2 mà không fetch

## 2. Checkout deploy trên server

- [x] 2.1 Commit + push task 1 lên `main` (để bản clone có script), clone `git@github.com:thanhvd/junior-elearning.git` vào `~/deploy/junior-elearning`, `npm ci`; kiểm chứng: `git -C ~/deploy/junior-elearning log -1` trùng `origin/main`
- [x] 2.2 Chuyển container (D4): `compose down` từ `~/projects/junior-elearning/deploy`, chạy `~/deploy/junior-elearning/scripts/auto-deploy.sh` bằng tay; kiểm chứng: nhãn working_dir của container là `/home/thanhvd/deploy/junior-elearning/deploy`, `--check https://junior-elearning.thanhvu.work` xanh hết, và `scripts/deploy.sh` trong `~/projects/junior-elearning` giờ thoát 1 (spec "Chỉ checkout deploy được publish")
- [x] 2.3 Kiểm chứng fast-forward: tạo một file chưa commit trong checkout deploy rồi chạy `auto-deploy.sh` → thoát khác 0, file còn nguyên; xoá file, chạy lại → xanh
- [x] 2.4 Kiểm chứng tuần tự: chạy hai `auto-deploy.sh` song song → lần thứ hai chờ khoá rồi chạy sau, log không xen kẽ

## 3. Deploy key và workflow

- [x] 3.1 Tạo `~/.ssh/junior-elearning-deploy` (ed25519, không passphrase), thêm dòng `command="/home/thanhvd/deploy/junior-elearning/scripts/auto-deploy.sh",restrict …` vào `~/.ssh/authorized_keys` (D3), lấy `ssh-keyscan -t ed25519 15.235.167.42` và đối chiếu fingerprint với `/etc/ssh/ssh_host_ed25519_key.pub`; kiểm chứng: `ssh -i ~/.ssh/junior-elearning-deploy thanhvd@15.235.167.42 'cat /etc/hostname'` không in hostname mà chạy deploy (hoặc thoát 2); `ssh -t …` không cấp TTY; `ssh -L …` không mở cổng
- [x] 3.2 Viết `.github/workflows/deploy.yml` (D1, D2, D7): `on: push: branches: [main]` + `workflow_dispatch`, `concurrency: {group: deploy-main, cancel-in-progress: false}`, `permissions: {}`, `timeout-minutes: 20`, ghi key/known_hosts từ secret, `ssh … "$GITHUB_SHA"`; kiểm chứng: YAML hợp lệ (`python3 -c 'import yaml…'` hoặc `actionlint` nếu có) và không có `StrictHostKeyChecking=no`
- [x] 3.3 Cập nhật `deploy/README.md`: sơ đồ luồng push → Actions → SSH → auto-deploy, hai secret và cách lấy giá trị, deploy tay (Run workflow / chạy script trên server), xem log (Actions + `~/deploy/auto-deploy.log`), thu hồi key, rollback (`git revert` + push), thư mục nào được phép deploy; cập nhật dòng Deploy trong mục Privacy của `CLAUDE.md` trỏ tới checkout deploy; kiểm chứng: đọc lại không còn hướng dẫn chạy `deploy.sh` trong `~/projects/junior-elearning`
- [x] 3.4 Commit + push tasks 3.2–3.3; in private key và known_hosts cho phụ huynh thêm secret `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` trên GitHub (Settings → Secrets and variables → Actions); kiểm chứng: phụ huynh xác nhận đã thêm

## 4. Kiểm chứng đầu-cuối

- [x] 4.1 Bấm "Run workflow" trên GitHub → lần chạy xanh, log có commit được deploy và "All checks passed."
- [x] 4.2 Push một commit nhỏ vào `main` (vd. sửa tài liệu) → workflow tự chạy, xanh, `git -C ~/deploy/junior-elearning log -1` là commit đó, site vẫn qua `--check`
- [ ] 4.3 Kiểm chứng lỗi không làm hỏng site: trên một commit tạm làm hỏng test, push vào `main` → lần chạy đỏ, log có tên test lỗi, trang chủ vẫn tham chiếu `/assets/*.js` cũ; revert + push → xanh lại
- [ ] 4.4 Xoá `~/.ssh/junior-elearning-deploy` (private) khỏi server sau khi secret chạy được; kiểm chứng: chỉ còn file `.pub` và dòng `authorized_keys`, workflow chạy tay vẫn xanh

## Workflow follow-up

- Archive change sau khi 4.x xong và spec `continuous-deploy` được đưa vào `openspec/specs/`.
- Sửa câu "Deploy chạy trên server công khai 15.235.167.42, không phải máy dev" trong `p5-device-offline/design.md` (server chính là nơi có checkout deploy; code viết ở máy dev khác) — thuộc change đó, không làm trong change này.
