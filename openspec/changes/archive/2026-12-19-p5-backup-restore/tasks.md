# Tasks

Trước khi áp: archive `p5-today-parent-hub`, rồi `p5-visual-theme`, `p5-visual-shell`, `p5-visual-screens` theo thứ tự.

Ghi chú giao diện (từ `p5-visual-shell`/`p5-visual-screens`): mục "Backup" là một mục của thanh mục Parent Hub (emoji 💾 như PHASE-5) và hiện trong bảng của Hub, so ảnh với PHASE-5 `p5-d-09` bằng `npm run compare`; e2e làm ý Discovery Garden đi qua Home → Learn → banner "Discovery Garden" (helper `openDiscovery` trong `e2e/helpers.ts`); "For parents" ở đầu trang. Ước lượng 10–14 giờ.

## 1. Xuất và kiểm tra (thuần) (4–5 giờ)

- [x] 1.1 Thêm `__APP_VERSION__` (từ `package.json`) vào `define` của `vite.config.ts` và khai báo kiểu; viết `src/backup.ts` với `canonical`, `checksum`, `exportBackup` (D1, D2, D6); xác nhận `src/backup.test.ts`: `canonical({b:1,a:{d:1,c:2}}) === '{"a":{"c":2,"d":1},"b":1}'`; checksum của cùng dữ liệu khác thứ tự khóa bằng nhau; xuất "player" của Mây khi có Nắng → một hồ sơ, `JSON.stringify(file)` không chứa mã của Nắng; xuất "family" hai hồ sơ trùng tên → hai mã, bản ghi đúng chỗ; không có khóa `settings`, `quarantine:*`, `progress`, không có chuỗi `data:` hay `base64`; store `ephemeral` (backend ném lỗi) vẫn xuất được bản nháp chỉ có trong trang
- [x] 1.2 Viết `checkBackup` (D3) và tên bản sao; xác nhận `src/backup.test.ts`: tệp vừa xuất → `ok`, mọi hồ sơ "Will be added"; cùng tệp khi mã đã có → `copyOf` + mã mới + "Mây (copy)", tên 28 ký tự được rút gọn để cả chuỗi ≤ `NAME_MAX`; JSON cắt dở, `format` sai, `schemaVersion: 2`, sửa một điểm giữ checksum, hai hồ sơ trùng mã, bản ghi mang `profileId` khác, `sourceAttemptId` trỏ sang hồ sơ khác trong tệp, khóa `attempt:../x`, tổng > 20 hồ sơ → mỗi ca một `error` cố định và không ca nào trả `ok`; tên `<b>x</b>` giữ nguyên là văn bản; bộ thử 2 hồ sơ × (30 đề, 60 lượt luyện, 10 hành trình, 100 lượt ôn) dữ liệu giả → in kích thước byte vào output test và `checkBackup` < 1 s

## 2. Khôi phục (3–4 giờ)

- [x] 2.1 `storage.ts`: `Backend` thêm `removeItem`, hàm `discard(keys)` (D5); `applyRestore(store, plan)`; xác nhận `src/storage.test.ts` + `src/backup.test.ts`: khôi phục vào store trống → mọi khóa và giá trị bằng bản gốc (B01, so `data` từng khóa); khôi phục bản sao → khóa của hồ sơ gốc không đổi (so chuỗi localStorage trước/sau), bản sao có mã mới ở khóa và trường `profileId`, các `attemptId`/`sourceAttemptId` giữ nguyên; backend ném lỗi ở lần ghi thứ 5 → `'failed'`, danh sách hồ sơ không đổi, không còn khóa nào của lần đó; tab khác đổi `profiles` trước bước cuối (`stale`) → `'failed'` và dọn; `discard` chỉ xoá khóa được truyền vào; store `ephemeral` → từ chối không ghi gì
- [x] 2.2 Bản nháp đề tính giờ quá hạn sau khôi phục; xác nhận `e2e/backup.spec.ts`: dựng tệp có Mock Test 1 "40 min" với `deadlineAt` đã qua, khôi phục, chọn hồ sơ → My results có đúng một lượt "Time’s up" với giờ nộp bằng hạn, Today không có "Continue test" (I01, phần khôi phục)

## 3. Màn Backup và Session only (3–5 giờ)

- [x] 3.1 `src/screens/Backup.tsx` + mục "Backup" trong Hub (có cả khi chưa chọn hồ sơ), cảnh báo riêng tư và dòng về vùng lưu riêng của app màn hình chính trên iOS (D7); xác nhận `e2e/backup.spec.ts` (Chromium + WebKit): `page.waitForEvent('download')` sau "Export all family data" → tên `little-explorer-family-YYYY-MM-DD.json`, nội dung có `checksum` 64 ký tự hex; "Export this player" chỉ có khi đã chọn hồ sơ
- [x] 3.2 Luồng nhập: chọn tệp → bản xem trước → "Cancel" → localStorage không đổi; chọn lại → "Restore backup" → hồ sơ bản sao hiện ở màn chọn người chơi; xác nhận `e2e/backup.spec.ts`: B01 (xuất Mây có 2 đề, 1 lượt luyện dở, 3 lượt ôn → `page.evaluate(() => localStorage.clear())` → khôi phục → My results 2 lượt cùng điểm, lượt luyện mở đúng thẻ, My garden cùng số hạt); B03 (tệp cắt dở, `schemaVersion: 2`, 6 MB → lý do tiếng Anh, `JSON.stringify(localStorage)` không đổi); B04 (khôi phục chính tệp → "Will be added as a copy: Mây (copy)", sau xác nhận Mây gốc giữ nguyên chuỗi localStorage, làm một ý ở bản sao không đổi Mây gốc); tên `<b>x</b>` trong tệp hiện nguyên văn ở bản xem trước, không có phần tử `b` được chèn
- [x] 3.3 Thông báo Session only có "Save a backup file"; xác nhận `e2e/backup.spec.ts`: `addInitScript` làm `Storage.prototype.setItem` ném lỗi, tạo hồ sơ, làm 3 ý Discovery Garden, bấm "Save a backup file" → tệp có bản nháp với 3 ý, cảnh báo không lưu được vẫn hiện (U08)

## 4. Kết thúc change (1 giờ)

- [x] 4.1 Cập nhật `CLAUDE.md` (Status: Backup/restore; Privacy: tệp sao lưu do gia đình giữ, không gửi đi; Storage contract: `discard` chỉ cho khóa của lần khôi phục dở); chạy `npm test`, `npm run build`, `npm run e2e` (Chromium + WebKit) đều xanh; xác nhận bằng output lệnh

## 5. Thủ công, không chặn

- [ ] 5.1 **Thủ công, không chặn (chuyển sang danh sách nghiệm thu của `p5-release-gate` khi verify):** trên iPhone Safari thật: xuất "family", kiểm tệp xuất hiện trong Files; khôi phục tệp đó trên trình duyệt thứ hai (hoặc app thêm ra màn hình chính) và so số lượt, mở lại một bài dở; ghi vào `acceptance.md` của `p5-release-gate` (Data confidence)
