# Design

## Context

- Server `15.235.167.42` (user `thanhvd`): SSH cổng 22 mở với mọi nơi qua ufw (`OpenSSH ALLOW Anywhere`), `PasswordAuthentication no`. `~/.ssh/authorized_keys` có 1 key. Key `~/.ssh/id_ed25519` của `thanhvd` đã đọc được repo private `thanhvd/junior-elearning` (`git ls-remote` chạy được).
- Container `little-explorer` hiện chạy từ `~/projects/junior-elearning/deploy` (compose project `little-explorer`, mount `./www`, `./nginx.conf`, `./headers.conf`). Code được viết ở máy dev khác rồi push; thư mục này chỉ được `git pull` rồi chạy `scripts/deploy.sh` bằng tay.
- `scripts/deploy.sh`: `npm run build` (vitest + tsc + vite) → `rsync --delete-delay dist/ deploy/www/` → `docker compose up -d`; `--check [url]` kiểm 13 điều qua HTTP(S). Spec `static-hosting` đã yêu cầu build lỗi thì site giữ nguyên.
- Không có `gh` CLI, không có token GitHub trên server: secret phải do phụ huynh nhập trên giao diện GitHub.
- Quyết định đã chốt: GitHub Actions + SSH với forced command (phương án 1).

## Goals / Non-Goals

**Goals:**
- Push `main` → site cập nhật, không thao tác tay; kết quả xanh/đỏ trên GitHub.
- Deploy key lộ ra cũng không làm được gì ngoài chạy lại deploy của `main`.
- Thư mục làm việc trên server và thư mục deploy tách biệt.

**Non-Goals:**
- Chạy test trên runner GitHub (đã chạy trên server trong `deploy.sh`; chạy hai lần chỉ tốn phút).
- Môi trường staging, preview theo nhánh/PR, rollback tự động.
- Thông báo ngoài email mặc định của GitHub khi workflow lỗi.

## Decisions

**D1. Runner GitHub chỉ SSH, build chạy trên server.**
Workflow một job, `ubuntu-latest`, `timeout-minutes: 20`: ghi `DEPLOY_SSH_KEY` vào file 600, ghi `DEPLOY_KNOWN_HOSTS` vào `known_hosts`, chạy `ssh -i key -o UserKnownHostsFile=… -o StrictHostKeyChecking=yes -o ServerAliveInterval=30 thanhvd@15.235.167.42 "$GITHUB_SHA"`. Không checkout code, không cài Node. Lý do: build cần đúng môi trường server (docker, mạng `proxy-net`, `deploy/www`); job nhẹ, ít phút. Phương án khác: build trên runner rồi rsync `dist/` sang — cần key có quyền ghi file tuỳ ý, khó khoá bằng forced command.

**D2. `concurrency: { group: deploy-main, cancel-in-progress: false }`** trên workflow, cộng `flock` trên server (`flock -w 900 ~/deploy/.auto-deploy.lock`). Lý do: GitHub chỉ giữ một lần chờ mỗi group (lần chờ cũ bị thay bằng lần mới hơn) — đúng ý vì lần sau luôn deploy `origin/main` mới nhất; `flock` chặn cả lần chạy tay trên server chồng lên lần từ GitHub.

**D3. Forced command trong `authorized_keys`:**
```
command="/home/thanhvd/deploy/junior-elearning/scripts/auto-deploy.sh",restrict ssh-ed25519 AAAA… junior-elearning-deploy
```
`restrict` tắt PTY, port/agent/X11 forwarding, `.ssh/rc`. Lệnh client gửi (SHA) chỉ đến script qua `SSH_ORIGINAL_COMMAND`; script chỉ chấp nhận chuỗi rỗng hoặc 40 ký tự hex và chỉ dùng nó để ghi log ("yêu cầu X, deploy Y"), không bao giờ thực thi. Key mới `~/.ssh/junior-elearning-deploy` (ed25519, không passphrase), tạo trên server; private key chỉ đưa vào secret GitHub rồi xoá khỏi server.

**D4. Checkout deploy riêng `~/deploy/junior-elearning`.** Clone bằng key sẵn có của `thanhvd`. Container chuyển sang: `docker compose -f ~/projects/junior-elearning/deploy/docker-compose.yml down` rồi `up -d` từ checkout mới (cùng project `little-explorer`, cùng tên container trong `proxy-net` → proxy host giữ nguyên; origin giữ nguyên → localStorage thiết bị giữ nguyên). Downtime vài giây. Lý do: không bao giờ fetch/merge trong thư mục có người (hoặc agent) đang làm.

**D5. `scripts/auto-deploy.sh` hai pha.**
- Pha 1 (bản đang có trên đĩa): kiểm `SSH_ORIGINAL_COMMAND`, lấy `flock`, `git status --porcelain` phải rỗng, `git fetch origin main`, `git merge --ff-only origin/main` (lỗi → thoát 1), rồi `exec scripts/auto-deploy.sh --stage2 <old-sha>` — để phần còn lại chạy bằng **phiên bản mới** của script vừa pull (sửa script có hiệu lực ngay từ lần deploy chứa nó). Khoá `flock` giữ qua `exec` vì file descriptor được kế thừa.
- Pha 2: nếu `package-lock.json` khác giữa `<old-sha>` và `HEAD` hoặc chưa có `node_modules` → `npm ci`; `scripts/deploy.sh`; `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`. In commit đang deploy ở đầu và kết quả ở cuối.
- Toàn bộ output vừa ra stdout (Actions) vừa `tee -a ~/deploy/auto-deploy.log`; giữ 2000 dòng cuối mỗi lần chạy.
Lưu ý: khi `--check` lỗi thì bản mới **đã** được publish (rsync xong); lần chạy đỏ là tín hiệu để sửa/rollback. Spec phân biệt rõ hai trường hợp này.

**D6. `deploy.sh` chặn checkout sai.** Trước bước build (không áp dụng cho `--check`): nếu container `little-explorer` tồn tại và nhãn `com.docker.compose.project.working_dir` khác `$ROOT/deploy` → thoát 1 với thông báo checkout được phép. Nếu container chưa tồn tại thì cho chạy (lần đầu / sau khi gỡ). Lý do: không có cách nào khác để hai checkout không giành container; dùng nhãn compose có sẵn, không cần file cấu hình.

**D7. Secret và giá trị cố định.** `DEPLOY_SSH_KEY` (private key), `DEPLOY_KNOWN_HOSTS` (`ssh-keyscan -t ed25519 15.235.167.42` chạy **trên server**, đối chiếu fingerprint với `/etc/ssh/ssh_host_ed25519_key.pub`). Host và user ghi thẳng trong workflow (repo private, không phải bí mật).

## Risks / Trade-offs

- [Private key nằm ở GitHub Secrets] → forced command + `restrict`; tệ nhất là chạy lại deploy của `main`. Thu hồi: xoá dòng trong `authorized_keys`.
- [SSH mở mọi nơi là điều kiện cần (IP runner GitHub không cố định)] → đã là cấu hình hiện tại, key-only; change này không mở thêm gì.
- [Commit trên `main` có thể chạy code tuỳ ý trên server khi build (npm scripts, vitest)] → chỉ chủ repo push được vào repo private; đây cũng là điều đang xảy ra khi deploy tay.
- [`--check` lỗi sau khi đã publish] → lần chạy đỏ + email GitHub; rollback bằng `git revert` rồi push (tự deploy lại).
- [Lần chờ trong concurrency group bị thay thế] → vô hại vì mỗi lần luôn deploy `origin/main` mới nhất.
- [Runner GitHub bị chậm/ngừng] → deploy tay vẫn được: `~/deploy/junior-elearning/scripts/auto-deploy.sh` trên server.
- [Thay đổi Phase 5 vào `deploy.sh`/`nginx.conf` sau này] → tự có hiệu lực nhờ pha 2 chạy script mới; nếu ai sửa `docker-compose.yml`, `deploy.sh` đã chạy `compose up -d` nên container được tạo lại.

## Migration Plan

1. Merge change vào `main` (workflow chưa có secret → lần chạy đầu đỏ, vô hại; site không đổi).
2. Trên server: clone `~/deploy/junior-elearning`, chuyển container (D4), chạy `auto-deploy.sh` tay một lần, `--check` xanh.
3. Tạo key, thêm dòng `authorized_keys`, in `known_hosts` để phụ huynh dán vào secret.
4. Phụ huynh thêm hai secret, bấm "Run workflow" → xanh.
5. Xoá private key khỏi server.

Rollback toàn bộ: xoá dòng `authorized_keys` (vô hiệu workflow ngay), `compose down` ở checkout deploy và `up -d` lại ở `~/projects/junior-elearning` (sau khi bỏ D6 hoặc với checkout đó là nơi được phép).
