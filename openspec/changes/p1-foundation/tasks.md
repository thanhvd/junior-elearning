# Tasks

## 1. Khởi tạo dự án (PHASE-1 task 1.1 · 2–3 giờ)

- [x] 1.1 Thêm `docs/`, `node_modules/`, `dist/`, `test-results/`, `playwright-report/` vào `.gitignore`; xác nhận `git status --ignored` liệt kê `docs/` là ignored
- [x] 1.2 Tạo dự án Vite React + TypeScript strict, cài vitest và @playwright/test (Chromium + WebKit); xác nhận `npm run dev` mở được trang và truy cập được từ điện thoại qua LAN (`--host`)
- [x] 1.3 Đặt script `build` = `vitest run && tsc -b && vite build`, thêm `test`, `e2e`, `preview`; xác nhận `npm run build` tạo `dist/` và `npm run preview` mở được bản build
- [x] 1.4 Thêm ErrorBoundary với "Something went wrong. Reload the page." và `lang="en-GB"` trên `<html>`; xác nhận bằng một component cố ý ném lỗi khi dev rồi xóa nó

## 2. Nội dung và tài nguyên (task 1.2 · 3–4 giờ)

- [x] 2.1 Viết `scripts/extract-phase1-assets.mjs` trích 4 tranh từ `docs/PHASE-1.html` và chép Track 07, Track 10 vào `public/content/discovery-garden/`; xác nhận 6 tệp tồn tại, mở được, và script in kích thước từng tranh cùng cảnh báo nếu tỉ lệ khác khung nguyên mẫu
- [x] 2.2 Viết `src/content/types.ts` theo design D2 (Content, Group theo 4 dạng, Item, Source, Clip, hình dạng câu trả lời); xác nhận `tsc -b` qua
- [x] 2.3 Viết `src/content/discovery-garden.json`: 4 nhóm, 15 ý, nguồn, vùng chạm (spots nguyên mẫu ÷ 100), clip theo bảng mốc giây PHASE-1 §4, đáp án theo cặp, ví dụ Kim và xe đỏ, Dan và xe trên cây không có đáp án, câu hướng dẫn en-GB; xác nhận đối chiếu tay từng đáp án với PHASE-1 §4 và PLAN phụ lục D
- [x] 2.4 Viết `src/content/content.test.ts` cho mọi ràng buộc của spec `content-catalog` (đếm 15/11/4, mã duy nhất, tệp tồn tại, tọa độ 0..1, start < end, tham chiếu đáp án hợp lệ, ví dụ không tính điểm, đủ 4 dạng); xác nhận test qua, và mỗi ràng buộc có một ca dữ liệu hỏng làm test thất bại
- [x] 2.5 Xác nhận `npm run build` dừng khi xóa tạm một tệp tranh, rồi khôi phục

## 3. Bộ UI và bố cục (task 1.3 · 3–4 giờ)

- [x] 3.1 Viết `src/styles.css` với biến màu PHASE-1 §3, bố cục dọc < 900 px / cạnh nhau ≥ 900 px, nút ≥ 48 × 48 px, focus hiển thị rõ; xác nhận bằng ảnh chụp Playwright ở 360×800, 390×844, 768×1024, 1366×768 không có cuộn ngang toàn trang
- [x] 3.2 Tạo `src/ui/` gồm Button, Dialog (`<dialog>` gốc), Avatar (SVG Fox/Rabbit/Panda/Cat từ nguyên mẫu), ProgressBar, Notice; xác nhận Dialog đóng bằng Escape và mọi nút dùng được bằng Tab + Enter/Space
- [x] 3.3 Tạo khung trang: đầu trang có logo, nút hiệu ứng âm, nút hồ sơ (avatar + tên) hoặc "For parents"; vùng Notice cho cảnh báo lưu trữ; xác nhận mọi chữ hiển thị là tiếng Anh en-GB

## 4. Kho lưu và hồ sơ (task 1.4 · 3–5 giờ)

- [x] 4.1 Viết `src/storage.ts` theo design D4 (phong bì `{v, rev, data}`, `read`, `write` trả ok/stale/failed, cách ly sang `hk1:v1:quarantine:*`, bộ nhớ trang khi lỗi, `onExternalChange`); xác nhận `storage.test.ts` phủ: ghi tăng rev, rev cũ bị từ chối, JSON hỏng được cách ly và giữ chuỗi gốc, `setItem` ném lỗi thì dữ liệu còn trong bộ nhớ và không khóa nào bị xóa, không đọc khóa `littleExplorer:*`
- [x] 4.2 Viết `src/profiles.ts` (sinh mã bằng `crypto.getRandomValues`, chuẩn hóa NFC/trim/gộp khoảng trắng/lowercase giữ dấu, tạo, tìm trùng, sửa tên giữ mã); xác nhận `profiles.test.ts` phủ "Mây" / " mây " / Unicode tổ hợp trùng nhau, "May" khác "Mây", tên rỗng bị từ chối, đổi tên giữ `profileId`
- [x] 4.3 Làm màn Welcome (ô tên maxLength 28, 4 avatar, "Let’s go!", lời nhắc tên rỗng của ứng dụng, hộp "Is this you?" khi trùng, "For parents") và màn Choose a player ("Who’s playing today?", danh sách hồ sơ, "Add a player"); xác nhận e2e P01, P02 và P19
- [x] 4.4 Làm luồng đổi người chơi từ nút hồ sơ ở đầu trang và hộp sửa tên/avatar; xác nhận e2e: tạo Mây, đổi sang Nắng, Nắng không thấy dữ liệu của Mây, quay lại Mây đúng dữ liệu
- [x] 4.5 Hiện Notice lưu trữ: "This browser can’t save your work. Keep this page open." khi `failed`, "This page is out of date. Reload to keep going." khi `stale`; xác nhận e2e P15 (chặn `setItem` bằng init script) và P16 phần không ghi đè (hai trang cùng context)

## 5. Lượt học và Garden (task 1.5 · 3–4 giờ)

- [x] 5.1 Viết `src/session.ts`: tạo lượt, action đặt/đổi/xóa câu trả lời theo hình dạng từng nhóm, đặt/gỡ thẻ chữ, chuyển câu/chặng, từ chối ghi khi không ở trạng thái đang làm, `progress` theo design D8; xác nhận `session.test.ts` phủ kịch bản 7/15, xếp dở g, o tính 0, một người không thể gắn hai tên, ví dụ không tính tiến độ
- [x] 5.2 Nối reducer với kho lưu: ghi sau mỗi action đã xác nhận, khi đổi câu/chặng, về Garden và trước khi đổi hồ sơ; khóa `hk1:v1:{profileId}:draft:discovery-garden`; xác nhận test: tải lại giữ `attemptId`, lựa chọn tạm không được ghi
- [x] 5.3 Làm màn Garden (lời chào, tiến độ x/15, Start/Continue, 4 thẻ chặng có môn và số đã làm, nút "My results" để trống chỗ cho `p1-scoring-history`); xác nhận e2e: Start mở chặng 1 câu 1, thẻ chặng mở câu trống đầu tiên, Continue mở đúng vị trí đã lưu
- [x] 5.4 Làm khung màn chặng (tên, môn, câu hướng dẫn, bộ chuyển câu đánh dấu câu đã làm bằng ký hiệu + chữ, nút câu tiếp, về Garden, vùng trống cho tương tác) và một công cụ dev ẩn để đặt câu trả lời giả; xác nhận e2e: đặt câu trả lời giả, về Garden, tiến độ tăng, tải lại vẫn còn

## 6. Kiểm tra tích hợp

- [x] 6.1 Chạy `npm run build` và toàn bộ e2e trên Chromium và WebKit; xác nhận tất cả qua
- [x] 6.2 Mở bản dev trên một điện thoại thật qua LAN: tạo hồ sơ → Start → đặt câu trả lời giả → tải lại → Continue mở đúng chỗ; ghi kết quả và thiết bị vào cuối tệp này

**Kết quả 6.2 (19/12/2026):** iPhone, Safari, qua LAN. Tạo hồ sơ → Start → Dev: fill → tải lại → Continue mở đúng chỗ. Đạt.
