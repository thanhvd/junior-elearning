# Tasks

Trước khi áp: archive `p5-today-parent-hub`, `p5-visual-theme`, `p5-visual-shell`, `p5-visual-screens`, `p5-backup-restore`, `p5-device-offline` theo thứ tự.

Ghi chú giao diện: luồng CSP đi Home → Practice Tests → chặng nghe → "For parents" (đầu trang) → Parent Hub (thanh mục) → Backup → Device check; CSP phải cho phép SVG nội tuyến của `src/ui/art.ts` (không cần `data:`/nguồn ngoài); kiểm tra phát hành thêm `npm run compare` cho toàn bộ màn (ảnh lưu kèm `acceptance.md`). Ước lượng 8–12 giờ.

## 1. CSP và phiên bản (2–3 giờ)

- [x] 1.1 Plugin CSP chỉ khi build trong `vite.config.ts` (D1) và dòng kiểm tra trong `scripts/deploy.sh --check` (trang chủ chứa `http-equiv="Content-Security-Policy"` với `script-src 'self'`); xác nhận: `npm run build && grep -c Content-Security-Policy dist/index.html` ra 1; `npm run dev` không có thẻ đó (`curl -s localhost:5173 | grep -c Content-Security-Policy` ra 0); `bash -n scripts/deploy.sh`
- [x] 1.2 Ca CSP trong `e2e/offline.spec.ts` (project bản build) (D5): luồng chọn hồ sơ → chặng nghe → Parent Hub → Backup → Device check không có sự kiện `securitypolicyviolation`; chèn script từ `https://example.com` → có vi phạm; xác nhận `npx playwright test --project=offline` xanh
- [x] 1.3 `package.json` `version: "1.0.0"` (D2; áp: `1.0.0-rc.1` tới khi ký 4.5, test so với `package.json` — Quyết định khi áp A1); xác nhận Device check hiện "1.0.0" trong `e2e/device.spec.ts` và tệp sao lưu có `appVersion: "1.0.0"` trong `e2e/backup.spec.ts`

## 2. Ca kiểm còn thiếu (3–4 giờ)

- [x] 2.1 `e2e/release.spec.ts` (Chromium + WebKit) với U02, U04, U03 và kiểm dữ liệu cho rollback theo D5; xác nhận `npm run e2e` xanh
- [x] 2.2 Rà D02 trong `src/scoring.test.ts`: Mock Test 1 đúng hết 48/48, sai hết 0, trắng hết 48 trống; Mock Test 2 đúng hết 43/43 (hai câu M2.R3 theo khóa đã xác nhận); Science Mini Test 30/30; thêm ca còn thiếu; xác nhận `npm test` xanh

## 3. Nghiệm thu và runbook (3–5 giờ)

- [x] 3.1 Viết `acceptance.md` trong thư mục change này (D4): bảng D01–D06, B01–B06, U01–U08, I01–I08 (test cụ thể theo tên tệp và tên ca, kết quả lần chạy, "Manual — pending" hoặc "Not applicable" kèm lý do: B06 vì chỉ có `schemaVersion: 1`); D02 ghi quyết định M2 43 ý tự chấm; 6 điều kiện gia đình (§12.5); release gate (§13.1); ma trận thiết bị (§8.1) với cột "Tested / Not tested"; mẫu tuần thử 7 ngày (§6.1), phiếu quan sát 6 ý (§6.2), mẫu biên bản lỗi và bảng mức lỗi (§6.3–6.4); biên bản quyết định với trạng thái "Not released"; xác nhận mỗi ID của §12 xuất hiện đúng một lần (`grep -oE '\b(D0[1-6]|B0[1-6]|U0[1-8]|I0[1-8])\b' acceptance.md | sort | uniq -c`)
- [x] 3.2 `deploy/README.md` mục "Release" và "Stop and roll back" (D6); xác nhận các lệnh trong README chạy được trên máy dev ở phần không cần server (`npm test`, `npm run build`, `bash -n scripts/deploy.sh`) và đọc lại diff
- [x] 3.3 Cập nhật `CLAUDE.md`: Status (Phase 5 xong trong `src/`, phát hành chờ cổng thủ công), Storage contract (đủ khóa: `settings`, `log`, `device-check`, `quarantine:*`), Privacy (Phase 5 không thêm tranh/MP3; tệp sao lưu do gia đình giữ; offline lưu trong Cache Storage; nhật ký không dữ liệu cá nhân; quyết định public + `noindex` giữ nguyên), Planned stack → stack thật (thêm service worker viết tay, CSP); xác nhận bằng đọc lại diff
- [x] 3.4 Chạy `npm test`, `npm run build`, `npm run e2e` (Chromium + WebKit + offline) đều xanh; `dist/` không chứa `docs/`, PDF, DOCX, MP3 ngoài `asset-manifest.json` (`find dist -name '*.pdf' -o -name '*.docx'` rỗng; mọi `dist/content/**/*.mp3` có trong manifest); ghi kết quả vào `acceptance.md`

## 4. Thủ công, không chặn

- [ ] 4.1 **Thủ công, không chặn** (deploy from the server: git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work): trước đó xuất "Export all family data" trên từng thiết bị; trên server công khai 15.235.167.42 chạy `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work` → mọi dòng PASS (gồm PWA và CSP); trên thiết bị: tải lại, Device check ghi "1.0.0" và đúng build, mở một bài dở, một kết quả, phát một bản nghe; ghi ngày/phiên bản/người kiểm vào `acceptance.md`
- [ ] 4.2 **Thủ công, không chặn:** tuần thử gia đình 7 ngày theo mẫu trong `acceptance.md` (ít nhất một lượt ngắn, một chặng Garden Quest, một hoạt động Speaking/Science cùng bố mẹ, một đề thi thử); phân loại lỗi; mỗi lỗi Major trở lên mở change sửa riêng và thử lại sau sửa
- [ ] 4.3 **Thủ công, không chặn:** thiết bị thật theo ma trận §8.1 (iPhone/iPad Safari, Android Chrome nếu có, máy tính phụ huynh): bốn MP3 nghe đầu–giữa–cuối, Extra large, bàn phím trên máy tính, tải và chọn tệp sao lưu; đo Today < 2 s và chuyển thẻ < 300 ms (5 lần, §8.3); ghi "Tested/Not tested" từng cấu hình
- [ ] 4.3a **Thủ công, không chặn (từ `p5-backup-restore` 5.1):** trên iPhone Safari thật: xuất "family", kiểm tệp xuất hiện trong Files; khôi phục tệp đó trên trình duyệt thứ hai (hoặc app thêm ra màn hình chính) và so số lượt, mở lại một bài dở; ghi vào `acceptance.md` (Data confidence)
- [ ] 4.3b **Thủ công, không chặn (từ `p5-device-offline` 6.2):** iPhone/iPad Safari thật: Device check → nghe Start/Middle/End của bốn bản và đối chiếu tranh (PHASE-5 §8.3); "Save for offline use" → "Ready offline"; bật chế độ máy bay, mở lại, làm một chặng nghe (MP3 phát từ bản lưu, kể cả tua giữa); thêm ra màn hình chính và ghi lại rằng app màn hình chính bắt đầu không có hồ sơ (vùng lưu riêng) rồi khôi phục bằng tệp sao lưu; sau một lần deploy mới, mở lại app màn hình chính khi có mạng → Device check ghi build mới, rồi chế độ máy bay → vẫn build mới; ghi kết quả vào `acceptance.md`
- [ ] 4.4 **Thủ công, không chặn:** diễn tập dừng và quay về bản trước trên server (`git checkout <commit-trước> && scripts/deploy.sh && git checkout main`, rồi deploy lại bản mới) với một hồ sơ thử: dữ liệu còn nguyên ở cả hai chiều; ghi vào `acceptance.md`
- [ ] 4.5 **Thủ công, không chặn:** phụ huynh và người phát triển ký biên bản quyết định trong `acceptance.md` ("Released" kèm ngày và commit có thể quay lại) khi release gate §13.1 đạt
