# Tasks

Trước khi áp: archive tới `p6-history-parent-hub`. Thiết kế: ký inventory `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` (task 2.4, trạng thái S27). Ước lượng 10–16 giờ + 3–7 ngày pilot.

## 1. Tự động (3–4 giờ)

- [x] 1.1 `e2e/coach-release.spec.ts` (D2, D3): kiểm mạng toàn luồng, localStorage/Cache Storage/backup, 20 thẻ liên tiếp (track, worker, object URL), đổi model/tắt Coach/xoá cache giữa chừng (D05); Chromium + WebKit (WebKit với stream tổng hợp)
- [x] 1.2 `scripts/release-check.sh` thêm bước Speaking: `COVERAGE_REPORT=1` coverage 100%, `node scripts/fetch-models.mjs` không tải gì (lock khớp), `grep -r "__coachFakeAsr\|initial_prompt" dist/` rỗng, `policy.json` hợp lệ; `-- --live` thêm dòng model/Permissions-Policy của `deploy.sh --check`
- [x] 1.3 Chạy toàn bộ `npm test`, `npm run build`, `npm run e2e`, `npm run release-check`; so với `baseline.md` của 6.0 (số test tăng, không test cũ đỏ, shell gzip tăng < 10 KB); điền các dòng `auto` của `acceptance.md` §1

## 2. Đo và thiết kế (2–3 giờ)

- [x] 2.1 Benchmark held-out tổng hợp (D4) bằng `scripts/bench-speaking.mjs --set heldout --evaluate`: precision, false rejection, coverage, latency theo họ/model/runtime/thiết bị có mẫu số; điền cột "Tổng hợp" của §2
- [ ] 2.2 **Thủ công:** benchmark giọng thật (D4): gia đình đồng ý bằng văn bản ngắn trong `pilot-log.md`; 60–100 câu (số 1–20, màu, từ gần âm, số nhiều, hỏi đáp, tranh, Science, im lặng/ồn); người lớn gán nhãn kín trước; chạy trên iPad và máy dev; không commit âm (`test-results/`); điền cột "Giọng thật" của §2 hoặc "Pilot insufficient"
  - manual — owner, after archive (2026-12-20 approval)
- [x] 2.3 (design D7: bỏ base·colour và tiny·number, `p6-policy-3`; cohort `family`/`retry` chờ 2.2) Cập nhật `src/speaking/policy.json` theo D4 (cohort `family`/bỏ họ không đạt, `retry` chỉ khi false rejection đạt), `policyVersion` tăng; test policy
- [x] 2.4 Thiết kế: kiểm cột "Đã kiểm" của inventory đủ; `npm run compare -- p6-*` (mọi màn của 6.3, 6.5, 6.6) `--mobile --probe`; điền §4

## 3. Thiết bị thật (2–3 giờ, thủ công)

- [ ] 3.1 **Thủ công:** iPad Safari và Chrome máy dev trên bản deploy: A02, A04, A09, D01 (dọc/ngang, Extra large), D02 (bàn phím, VoiceOver, giảm chuyển động), D03 (chế độ máy bay sau khi tải, ≥ 3 thẻ AI + fallback), D04 (tắt giọng English nếu được), D05 (20 thẻ liên tiếp), D07; ghi vào §1
  - manual — owner, after archive (2026-12-20 approval)
- [ ] 3.2 **Thủ công:** kiểm mạng bằng Web Inspector (Safari) và DevTools (Chrome) cả luồng: chỉ tài nguyên cùng origin, không dữ liệu bé trong request; Cache Storage, localStorage, tệp backup xuất ra; tắt Coach giữa lúc thu → chấm micro tắt
  - manual — owner, after archive (2026-12-20 approval)

## 4. Pilot và phát hành (3–7 ngày + 2–3 giờ)

- [x] 4.1 Bước rollout 1 (D5) — chủ dự án duyệt 2026-12-20 (design D6): `policy.json` `enabled: true`, `package.json` `1.1.0-rc.1`, `deploy/README.md` (Release note Phase 6, Stop and roll back: `enabled: false` hoặc bỏ cohort), `CLAUDE.md` Status (Phase 6 MVP sau flag) và Privacy (tái kiểm quyết định công khai: thêm tệp model Apache-2.0/MIT công khai, không nội dung học mới, không MP3 mới); `npm run release-check -- --live` sau auto-deploy
- [ ] 4.2 **Thủ công:** bước 2–3: bật Coach cho một hồ sơ, pilot 3–7 ngày, `pilot-log.md` mỗi ngày (thẻ, câu bị hiểu sai, số lần thử, thời gian chờ, phản hồi khó hiểu, bé có mệt không)
  - manual — owner, after archive (2026-12-20 approval)
- [ ] 4.3 Sửa blocker/critical từ pilot (mỗi lỗi một test đỏ trước), regression toàn app; cập nhật policy/manifest
  - manual — owner, after archive (2026-12-20 approval)
- [ ] 4.4 **Thủ công:** thử rollback (D5 bước 5) trên bản deploy; ghi §5
  - manual — owner, after archive (2026-12-20 approval)
- [x] 4.5 Điền §3 Định nghĩa hoàn tất MVP; chỉ ghi Pass khi có evidence
