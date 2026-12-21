# Design

## Context

Xem proposal.md và quyết định chung trong design của `mt37-compiler` (đặc biệt 4 quyền công bố, 7 Git). Mẫu: `openspec/changes/archive/2026-12-19-p5-release-gate/` (acceptance.md có bằng chứng và chữ ký). Trên `mt37` không có live check; `release-check -- --live` chỉ chạy sau khi merge vào `main`.

## Goals / Non-Goals

**Goals:** bằng chứng đầy đủ cho C01–C11, E01–E15; danh sách thủ công §9.3; cổng quyền; công thức merge + rollback.

**Non-Goals:** nội dung/tính năng mới.

## Decisions

### D1. acceptance.md
Bảng: mã, kết quả mong đợi, bằng chứng (spec + test name, lệnh, đường dẫn screenshot trong `evidence/` gitignored), trạng thái. Mục thủ công §9.3 có cột người làm, ngày, chữ ký (tên viết tắt), ghi chú — để trống cho owner.

### D2. Duyệt fact bởi owner
Owner (hoặc người review thứ hai theo checklist §5.3) đặt `reviewer` và `status: approved` trong `facts.json`; chạy `npm run mock-tests -- --check --strict`; bộ nào còn fact draft giữ `released: false`.

### D3. Công thức merge (owner duyệt mới chạy)
```
git checkout mt37 && git fetch origin && git merge origin/main   # giải xung đột nếu có
npm run release-check                                              # exit 0
git checkout main && git pull --rebase origin main
git merge --no-ff mt37 -m "Merge mock tests 3–7 (mt37)"
npm run release-check
git push origin main                                               # tự deploy
# ≈ 90 s sau:
scripts/deploy.sh --check https://junior-elearning.thanhvu.work    # index-*.js và build id khớp dist/
```
Không force-push, không `--no-verify`. Rollback: mục "Stop and roll back" của `deploy/README.md` (không xoá localStorage). Sau merge thành công: archive change này, sync spec, commit "Archive mt37-release and add its main specs" trên `main`.

## Risks / Trade-offs

- [Owner chưa có thời gian pilot] → bộ chưa pilot giữ `released: false`; có thể merge sớm chỉ bộ 3 nếu owner muốn (bộ khác hold).
- [Xung đột với main trong lúc chờ] → merge `origin/main` vào `mt37` định kỳ, chạy lại `release-check`.

## Migration Plan

Xem D3. Rollback theo `deploy/README.md`.
