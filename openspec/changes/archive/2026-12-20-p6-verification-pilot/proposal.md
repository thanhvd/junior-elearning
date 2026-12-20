# Proposal

## Why

PHASE-6 §9 mốc 6.7, §11 và §12 yêu cầu: chạy toàn bộ test tự động so với baseline Phase 1–5; thử trên Chrome và Safari thật của thiết bị đích; kiểm mạng/bộ nhớ trong cả luồng (không request mang dữ liệu bé, không lưu âm); benchmark held-out chưa dùng để chỉnh luật, với giọng thật có đồng ý; pilot gia đình 3–7 ngày; sửa blocker/critical; quyết định rollout theo flag (mặc định Off, bật cho một hồ sơ sau consent và test, rollback bằng tắt flag, không xoá localStorage). §11.2 có 43 ca (13 A + 15 B + 8 C + 7 D) phải ghi app revision, thiết bị, model/runtime, fixture, expected, actual, trạng thái, evidence — "Không ghi Pass chỉ vì plan có test đó". §12 có Định nghĩa hoàn tất MVP.

Change 8/9 (mốc phát hành MVP). Phụ thuộc `p6-history-parent-hub` (archive trước). Ước lượng 10–16 giờ (§9) + 3–7 ngày pilot.

## What Changes

- `acceptance.md`: 43 ca §11.2 + 12 chỉ tiêu §11.1 + 7 mục Định nghĩa hoàn tất MVP + ký inventory thiết kế, mỗi dòng có cột revision/thiết bị/model-runtime/fixture/expected/actual/trạng thái/evidence; ca tự động trỏ test, ca thủ công đánh dấu rõ.
- Tự động: `e2e/coach-release.spec.ts` (kiểm mạng toàn luồng, 20 thẻ liên tiếp không rò track/worker, localStorage và backup không có âm/chữ thô, tắt Coach dừng âm); `scripts/release-check.sh` thêm bước Speaking (coverage 100%, lock model khớp, `grep` không có seam giả trong `dist`, không `initial_prompt`).
- Benchmark held-out: `scripts/bench-speaking.mjs --set heldout` trên tổng hợp (tự động) và trên giọng thật có đồng ý (thủ công, không commit âm); báo theo họ/model/runtime/thiết bị với mẫu số.
- Pilot gia đình 3–7 ngày (thủ công) và nhật ký pilot.
- Phát hành: `policy.json` `enabled: true` (consent theo hồ sơ vẫn Off), phiên bản `1.1.0-rc.1`, ghi chú phát hành và rollback trong `deploy/README.md`, `CLAUDE.md` Status/Privacy (tái kiểm quyết định công khai: model Apache-2.0/MIT là tệp công khai, không nội dung học mới).

## Capabilities

### New Capabilities
- `speaking-release-gate`: tiêu chí nghiệm thu và phát hành Speaking Coach, rollout theo flag, rollback.

### Modified Capabilities
- (không)

## Impact

- `openspec/changes/p6-verification-pilot/acceptance.md`, `pilot-log.md`, `e2e/coach-release.spec.ts`, `scripts/release-check.sh`, `scripts/bench-speaking.mjs`, `src/speaking/policy.json`, `package.json` (version), `deploy/README.md`, `CLAUDE.md`.
- Có thể có sửa lỗi ở mọi module Phase 6 (blocker/critical tìm được).
