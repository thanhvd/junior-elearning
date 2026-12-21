# Proposal

## Why

Năm bộ đề đã nằm trên nhánh `mt37`. Plan (§7, §9.3, "Release bắt buộc") chỉ cho phát hành khi đủ nội dung đã duyệt, 10 gói nghe, kiểm tự động pass, review media + pilot, ký quyền dữ liệu công khai và có checklist rollback; mọi push lên `main` tự deploy, nên việc merge phải là bước có owner duyệt. Đây là MT-6, release gate của mt37; change này không archive cho tới khi owner duyệt và merge.

## What Changes

- Chạy kiểm chứng đầy đủ trên `mt37`: `npm run release-check` cục bộ (vitest, tsc, build, mọi project Playwright, openspec), compare mọi screen `mt37-*`, `npm run mock-tests -- --check --strict`.
- Phiếu nghiệm thu `acceptance.md`: C01–C11, E01–E15 với bằng chứng; danh sách thủ công §9.3 (review nội dung không nhìn khoá, nghe trọn 10 track, đối chiếu tranh, pilot bộ 3 + một bộ khác, parent review lịch sử/oral) có chỗ ký.
- Cổng quyền dữ liệu công khai: liệt kê mọi tệp mới vào bản build (SVG tự dựng, 10 MP3 Kokoro-82M Apache-2.0, JSON có khoá), xác nhận không gì từ `docs/`, owner ký.
- Fact registry: owner đặt `reviewer` + `status: approved` cho fact đã duyệt; bộ thiếu duyệt giữ `released: false` (internal/hold, không "Finished").
- Công thức merge `mt37` → `main` (owner duyệt) + live check + rollback; sau đó archive.

## Capabilities

### New Capabilities
- `mock-pack-release-gate`: điều kiện và thủ tục phát hành các bộ đề mới: kiểm tự động, cổng nội dung/pilot, ký quyền công bố, merge có duyệt và rollback.

### Modified Capabilities
<!-- none -->

## Impact

- Tệp: `openspec/changes/mt37-release/acceptance.md`, `content-authoring/mock-tests/facts.json` (reviewer/status do owner), `src/content/mock-tests/packs.json` (`released`), CLAUDE.md (Status khi merge), `deploy/README.md` (mục Release thêm bước mt37).
- Không mã app mới, trừ sửa lỗi tìm thấy ("Fix … found in mt37-release verify").
- Owner: review nội dung, pilot, ký quyền, duyệt merge.
