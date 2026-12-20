# Tasks

Trước khi áp: archive tới `p6-coach-ui-games`. Phần tử design do change này xây (`openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md`): R01–R16 và trạng thái S19–S21 (task 3.x), số liệu S3/S4/R05/R15 (2.1), B03/B08 (2.1, 3.3), B01/R16 (1.1), U18 (7.1), U19/R14 (7.2). Lệch: L2, L12, L13, L14 (`openspec/changes/archive/2026-12-20-p6-coach-ui-games/design.md`). Ước lượng 10–14 giờ.

## 1. Test trước (2 giờ)

- [x] 1.1 Test đỏ C01–C08 (`src/speaking/storage/speakingAdapter.test.ts`, `src/speaking/reports/speakingMetrics.test.ts`, `src/backup.test.ts`, `e2e/speaking-history.spec.ts`): C01 flag Off → mock/science/garden như cũ, không bản ghi AI; C02 hai hồ sơ tên giống nhau ("Minh", "minh "), kết quả muộn chỉ vào đúng `profileId` (inventory B01, R16); C03 Next hai lần, callback lặp, khôi phục bản sao → mỗi attempt/thưởng đúng một lần theo id; C04 phụ huynh chọn khác AI → giữ verdict AI, review mới riêng; C05 hint trước/sau verified, retry, lưu/tiếp → first try giữ nguyên; C06 2 verified, 1 partial, 1 uncertain, 1 skip → "2 of 3 checked", 1 chưa giải quyết, 1 skipped, không có "independent"; C07 lưu lỗi/đầy, tab khác đổi → không báo Saved, không xoá lịch sử, không ghi đè cũ; C08 backup v1 cũ, schema tương lai, id trùng, xuất một hồ sơ → tương thích hoặc từ chối có lý do, đổi id đúng, không âm/chữ thô

## 2. Dữ liệu và chỉ số (2–3 giờ)

- [x] 2.1 `src/speaking/reports/speakingMetrics.ts` (D2; inventory S3, S4, R05, R15, B03): đủ 9 chỉ số §7.3 + ba ô + dòng tóm tắt; ví dụ §6.3 đúng
- [x] 2.2 `speakingAdapter` cứng hoá: idempotent theo `attemptId` (ghi lần hai cùng id → bỏ qua, trả `ok`), kiểm revision/epoch trước khi ghi, `stale` khi tab khác đổi (luồng sẵn có của `storage.ts`); test hai tab bằng hai store trên cùng backend giả
- [x] 2.3 Lỗi lưu: kết quả giữ trong phiên, thông báo "Not saved. Ask a grown-up to free some space or export a backup." + nút "Save a backup file" sẵn có; không xoá gì

## 3. Mục Speaking report (3–4 giờ)

- [x] 3.1 `ParentHub.tsx`: `Section` "Speaking report" (🗣️, chỉ khi flag bật), mở từ "For parents" của khu Coach và "Review my cards" (qua cổng, L2)
- [x] 3.2 `src/screens/SpeakingReport.tsx` (D3; inventory R01–R08, R10, R12, R13, S19, S20): tag "For parents", "Speaking report", "{name} · {khoảng}", "Speaking settings", 3 ô + dòng tóm tắt, "Card results", hàng (b, "AI:"/"Speaking together:", " · Example opened before success", badge theo lớp), trống "No cards yet. Complete a round to see the report.", khối "Privacy" (L12); bộ lọc deck/khoảng/loại, bảng đủ chỉ số trong `<details>` "All speaking measures", dòng "Model {id} · Rubric {version}" mỗi hàng
- [x] 3.3 Ba nút mức (inventory R09, R11, B08, S21; D1): "On my own"/"With help"/"Needs practice" ghi review mới, hàng hiện "Parent: {level}"; không có ở hàng Skipped; test C04
- [x] 3.4 `scripts/compare-screens.mjs`: `p6-report-empty`, `p6-report`, `p6-report-marked` (proto: nav "For parents" trước/sau một vòng mô phỏng và sau "With help"; app: Hub → Speaking report với bản ghi seed bằng `__coachFakeAsr`); `npm run compare -- p6-report-empty p6-report p6-report-marked --mobile --probe` chỉ khác ở header Hub (L1) và chữ L12/L13 + phần bổ sung D3; ghi vào "Quyết định khi áp"

## 4. Ôn lại và bằng chứng (1–2 giờ)

- [x] 4.1 `src/review.ts` + Review plan (D4): partial/retry vào My review list (1–3–7), "Needs a check" riêng, lỗi micro không vào; test `src/review.test.ts`
- [x] 4.2 `src/evidence.ts`: loại `ai-checked`, không thành On my own; "Answer remembered" sau cờ `rememberedPolicy`; `src/progress.ts`/`src/report.ts` tách Parent/Self/AI; test `src/evidence.test.ts`, `src/progress.test.ts`

## 5. Thưởng (1 giờ)

- [x] 5.1 `src/rewards.ts` + `MyGarden.tsx` (D5): sticker "Brave Speaker", "Science Speaker", "Picture Detective" dựng lại; seed/flower/điểm không đổi; test idempotent (vòng lặp, restore bản sao, hai tab)

## 6. Backup v2 (1–2 giờ)

- [x] 6.1 `src/backup.ts` + `Backup.tsx` (D6): `schemaVersion: 2`, đọc v1/v2, từ chối > 2 với "This backup is from a newer version of the app.", kiểm `speak:`/`speak-text:`, bản đồ id nhất quán khi khôi phục bản sao; `e2e/backup.spec.ts`: xuất sau một vòng Coach → tệp có `speak:` mà không có `:coach`, không có chuỗi base64 âm/`blob:`/tên trong text P1; khôi phục vào máy trống → báo cáo giống; fixture v1 của 6.0 vẫn khôi phục

## 7. Riêng tư (1–2 giờ)

- [x] 7.1 Hàng "Save speaking text" trong Setup (inventory U18, D7, L14): công tắc Off, allowlist + lọc token, ghi `…:speak-text:{attemptId}`; test: P1, personal-pattern, câu có từ lạ → không ghi; bật rồi tắt → dừng ghi mới
- [x] 7.2 "Clear saved speaking text" (inventory U19, R14, D7, L13) ở Setup và cuối Speaking report: chỉ xoá `speak-text:` của hồ sơ đang chọn, báo "Saved speaking text cleared."; test các khóa khác không đổi; Storage contract trong `CLAUDE.md` thêm `…:speak-text:{attemptId}` và ngoại lệ removeItem này
- [x] 7.3 Kiểm riêng tư bằng e2e: sau vòng Coach (cả lưu chữ bật/tắt), localStorage không có âm, `blob:`, chữ thô khi tắt, tên bé ngoài `profiles`; nhật ký kỹ thuật không có chữ đã nghe

## 8. Kết thúc

- [x] 8.1 Regression: ba đề, Garden Quest, review scheduler, Practice progress, Report (`npm run e2e` toàn bộ Chromium + WebKit + offline), `npm test`, `npm run build` xanh; `CLAUDE.md` Storage contract (`…:speak:`, `…:draft:speak-*`, `…:speak-text:`), Backup files (schemaVersion 2)
