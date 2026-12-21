# Tasks

Nhánh `mt37`; không push `main` trước task 4.2. Change này **không archive** cho tới khi owner duyệt và merge xong.

## 1. Kiểm chứng tự động (3–4 giờ)

- [x] 1.1 `git fetch origin && git merge origin/main` vào `mt37`; `npm run release-check` cục bộ exit 0 (giữ `caffeinate -i`); `openspec validate --all --strict`; `npm run mock-tests -- --check`. Xác nhận: ghi số test vitest, Playwright theo project, số `expect(` (không giảm so với baseline `inventory.md`) vào `acceptance.md`
  - Apply 21/12: `origin/main` đã nằm trong `mt37` (không merge); `mock-tests --check`, `openspec validate --all --strict`, gate nhắm đích ghi ở `acceptance.md` mục 1. Verify 21/12: `release-check` exit 0 (Playwright chromium 332, webkit 307, offline 12, offline-prod 2; 653 passed, 33 skipped, 0 failed), `expect(` 4163 — `acceptance.md` mục 1a
- [x] 1.2 Compare toàn bộ `mt37-*` (cả hai cỡ, `--probe` 1280) + `tests-ready`, `test-m1-listening`, `result-mini`, `hub-device` để chắc đề gốc không đổi; ảnh vào `evidence/`. Xác nhận: bảng screen → kết quả trong `acceptance.md`
- [x] 1.3 Kiểm riêng tư bản build: `dist/content` chỉ có tệp nội dung dùng; không tệp nào từ `docs/`, `content-authoring/`, `tools/`; không transcript/kịch bản; `grep` khoá L2 trong tên tệp/alt = 0. Xác nhận: lệnh + kết quả trong `acceptance.md`
- [x] 1.4 Bản build deploy chỉ chở bộ đã phát hành (quyết định khi áp 9 của agent B, "lệnh 2", trong `openspec/changes/archive/2026-12-21-mt37-packs-4-7/design.md`): trên nhánh `mt37`, `dist/content/mock-tests/v1/` còn chứa m3–m7 và `packContent.ts` import cả 15 JSON dù mọi bộ `released: false` (chấp nhận vì `mt37` không deploy). Trước merge: build deploy (không `VITE_MOCK_DRAFTS`) không có tranh/MP3 lẫn JSON của bộ chưa phát hành (lọc import theo `released` khi build và không chép `public/content/mock-tests/v1/mN/` của bộ đó, hoặc giữ chúng ngoài `public/` tới khi phát hành); thêm bước vào `scripts/release-check.sh`: không tệp `/content/mock-tests/v1/mN/` hay chuỗi testId `mock-test-N-*` nào của bộ `released: false` trong `dist/` (cả `asset-manifest.json`). Bước này bật ở change này, không trước (trên `mt37` nó cố ý thất bại). `e2e/offline-prod.spec.ts` E12 mở `mock-test-5-english`: nếu bộ 5 hold thì đổi sang một bộ đã phát hành. Xác nhận: release-check có bước này và exit 0
  - Apply: plugin `mockPacks` (`vite.config.ts`) + `build-offline.mjs` + `scripts/check-unreleased-packs.mjs` (bước trong `release-check.sh`, chạy độc lập exit 0, đột biến 5/5 bị bắt); E12 chuyển sang project `offline` (bản `VITE_MOCK_DRAFTS=1`); `release-check` đầy đủ: verify exit 0

## 2. Phiếu nghiệm thu (2–3 giờ)

- [x] 2.1 Viết `openspec/changes/mt37-release/acceptance.md` theo design D1: C01–C11, E01–E15 với bằng chứng từng mã (spec + tên test); mục "Release bắt buộc" của plan §9.3 thành checklist; bảng tệp mới vào bản build (đường dẫn, kích thước, nguồn, giấy phép) cho cổng quyền. Xác nhận: không mã nào thiếu bằng chứng hoặc lý do "thủ công"
- [x] 2.2 `deploy/README.md` mục Release: thêm bước merge `mt37` (design D3) và nhắc rollback. Xác nhận: diff chỉ mục đó

## 3. Cổng thủ công (owner, không chặn apply nhưng chặn merge)

- [ ] 3.1 **Thủ công:** review từng task của mỗi bộ không nhìn khoá trước (trả lời như bé, rồi so khoá); đánh dấu cách trả lời khác có lý, tranh thiếu thông tin, lỗi giọng/tên riêng, phương án đánh đố (`review-m{3..7}.md`)
- [ ] 3.2 **Thủ công:** nghe trọn 10 track từ đầu đến cuối; tick example + 5 cặp/màu đúng đối tượng, khoá không xung đột, đủ thời gian làm; quyết định giữ giọng Kokoro hay tự thu âm
- [ ] 3.3 **Thủ công:** đối chiếu toàn bộ tranh (zoom, crop, màu), 5 sơ đồ cây, 10 tranh bend/twist, fact vật liệu/tính chất; không tranh luyện có đáp án in sẵn; gồm các mục "Cần mắt người" và "Nội dung" của mục Verify trong design `2026-12-21-mt37-packs-4-7` (m4 L1 "next to the goat", con rối m7 L1 ở 390 px, cô bé trên sofa m5 R7)
- [ ] 3.4 **Thủ công:** pilot bộ 3 và một bộ khác với một hoặc vài học sinh lớp 1 trong gia đình có người lớn đồng ý: thời lượng, hiểu hướng dẫn, khó thao tác, chất lượng nghe; phiếu chỉ ghi tổng, lỗi giao diện, nhận xét không định danh; không quay màn hình/thu âm bé. Chỉnh pacing/độ khó trước freeze
- [ ] 3.5 **Thủ công:** phụ huynh xem lịch sử, mẫu số, "Not assessed", nhận xét oral (không điểm phát âm giả)
- [ ] 3.6 **Thủ công:** thiết bị thật iPad, iPhone, Android/desktop: nghe mọi track, chạm vùng L1/L2, offline
- [x] 3.7 **Thủ công (owner):** đặt `reviewer` + `status: approved` cho fact đã duyệt (design D2); chạy `npm run mock-tests -- --check --strict`; bộ chưa đủ giữ `released: false`
- [x] 3.8 **Thủ công (owner):** ký cổng quyền dữ liệu công khai trong `acceptance.md` (tranh tự dựng, 10 MP3 Kokoro-82M Apache-2.0 kèm lưu ý dữ liệu huấn luyện, JSON có khoá, không gì từ `docs/`; noindex không phải kiểm soát truy cập)

## 4. Merge vào main (chỉ sau khi owner duyệt)

- [ ] 4.1 Sửa lỗi tìm thấy ở 1.x–3.x với test cho từng lỗi, commit "Fix … found in mt37-release verify" trên `mt37`, chạy lại spec hỏng (`--last-failed`) rồi `release-check` một lần
  - Apply: một lỗi — kết quả của bộ không có trong bản build, "Try again" → "Something went wrong"; sửa `App.tsx` `heldPart`, test `offline-prod.spec.ts` "rounds of a held pack" (commit "Fix … found in mt37-release apply"). `release-check` một lần: verifier
- [x] 4.2 **Thủ công: owner duyệt merge.** Chạy công thức design D3 (merge `--no-ff mt37` vào `main`, `release-check`, `git push origin main`, `scripts/deploy.sh --check https://junior-elearning.thanhvu.work`). Xác nhận: live `index-*.js` và build id khớp `dist/`; ghi vào `acceptance.md`
- [x] 4.3 CLAUDE.md Status: 5 bộ Mock Test 3–7 đã phát hành (bộ nào hold thì ghi rõ). Xác nhận: diff chỉ dòng Status

## Workflow follow-up

- Sau 4.2: archive `mt37-release` (sync spec `mock-pack-release-gate`), `openspec validate --all --strict`, commit "Archive mt37-release and add its main specs" trên `main`, push, live check.
