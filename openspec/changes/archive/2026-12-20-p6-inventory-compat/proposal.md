# Proposal

## Why

Phase 6 (Local AI Speaking Coach, `docs/PHASE-6.md`) thêm micro và AI cục bộ vào một app đã chạy thật (1.0.0-rc.1). Trước khi viết dòng nào cho micro hay model, PHASE-6 §9 mốc 6.0 yêu cầu: đối chiếu file thật với sơ đồ module đề xuất ở §8, chạy và lưu baseline Phase 1–5, xuất danh sách item Speaking thật so với baseline 320 thẻ (§4.1), viết contract test, và dựng khung module + feature flag + storage adapter rỗng có test. Đồng thời CLAUDE.md hiện ghi "no AI, no microphone" và "Never store … recordings": quyết định của chủ dự án ở PHASE-6 §1.3, §7.4 phải được ghi thành luật mới chính xác trước khi các change sau dựa vào.

Change đầu tiên của Phase 6 (1/9). Phụ thuộc: app Phase 1–5 đã archive. Ước lượng 4–6 giờ (§9).

## What Changes

- **Mapping** `mapping.md`: mỗi module §8 → file thật trong `src/` (đặt tại `src/speaking/…`), router (`App.tsx` `Screen`), store (`storage.ts`), hồ sơ, Practice round, Garden Quest, review, backup, log, service worker, test scripts; lệnh test cụ thể.
- **Baseline**: số test Vitest/Playwright, thời gian build, phiên bản dependency, kích thước `dist`, checksum `docs/PLAN.md` + `docs/PHASE-1..5.{md,html}` (chứng minh Phase 6 không sửa chúng); tệp backup mẫu ẩn danh (hai hồ sơ A/B, một vòng Speaking, một đề, một chặng Quest) làm fixture tương thích.
- **Inventory Speaking** `src/speaking/inventory.ts` (thuần): mọi item Speaking thật (27 deck, id, `sourceRef`, deck, số thẻ), so với baseline 320 của PHASE-3; app có 319 (P4R có 4 thẻ, PHASE-3.html có `P4R-05`); P4R-05 dựng được từ nguồn P nên được thêm (Speaking 320, khớp baseline) — ghi nguyên nhân và bằng chứng, item chưa có rubric mặc định `manual`.
- **Contract test**: id trùng bị từ chối; mọi item có chính sách rõ; backup cũ đọc được; flag Off → render và lịch sử như baseline.
- **Khung module** `src/speaking/`: `contracts.ts` (kiểu §7.1 + giao diện §8), `flag.ts` + `policy.json` (flag cấp app, mặc định Off), `speakingAdapter.ts` (placeholder, test trong bộ nhớ).
- **CLAUDE.md**: luật Phase 6 (AI cục bộ, micro opt-in theo hồ sơ, không ghi âm, không gửi gì ra ngoài, khóa lưu mới dành sẵn).

## Capabilities

### New Capabilities
- `speaking-inventory`: danh sách item Speaking thật có chính sách đánh giá cho từng item, contract tương thích và flag cấp app.

### Modified Capabilities
- `practice-content`: Speaking 320 thẻ (thêm P4R-05 theo PHASE-3.html), tổng 625.

## Impact

- Mã mới: `src/speaking/contracts.ts`, `src/speaking/inventory.ts` (+ test), `src/speaking/flag.ts`, `src/speaking/policy.json`, `src/speaking/speakingAdapter.ts` (+ test), `src/speaking/contracts.test.ts`, `e2e/fixtures/p6-baseline-backup.json`, `e2e/coach-flag.spec.ts`.
- Tài liệu: `CLAUDE.md`, `openspec/changes/p6-inventory-compat/mapping.md`, `baseline.md`.
- Không thêm dependency, không đổi giao diện. Học liệu: thêm đúng một thẻ P4R-05 (template mới trên hàng "Is it a cow?" của bank, `contentVersion` practice-1 → practice-2); spec `practice-content` đổi tổng 624 → 625 (Speaking 320).
