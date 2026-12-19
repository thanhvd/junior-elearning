# Design

## Context

- Sau ba change trước: Today + Parent Hub (`hk1:v1:settings`), sao lưu `schemaVersion: 1`, Device check, service worker viết tay + `asset-manifest.json`, nhật ký `hk1:v1:log`, project Playwright `offline` chạy bản build qua `vite preview`.
- Ca đã có test từ Phase 1–4 và ba change trước: D01 (kiểm nội dung chặn build), D03–D05 (practice/review/evidence tests), D06 (e2e garden/report), I01 (e2e exam + khôi phục sau hạn), I03 (`today.test.ts`), I04–I05 (quest tests, 100 seed), I06 (`build-offline.mjs` chặn tệp thiếu; lỗi âm thanh giữa lượt ở `audio-playback`), B01–B05, U05–U08, I02, I07 (phần `stale` của khôi phục).
- Chưa có: U02 (đổi người chơi khi đang phát), U04 (chỉ bàn phím trọn luồng), U03 ở mức zoom 200%, kiểm rollback, CSP.
- M2 Reading & Writing: Phase 2 đã chấm hai câu M2.R3 theo khóa phụ huynh xác nhận (`scoring.test.ts` T19), nên đề có 43 ý tự chấm, không có "2 to check" như PHASE-5 §5.2 mô tả.
- Deploy chạy trên server công khai 15.235.167.42 (`scripts/deploy.sh`), máy dev không có `proxy-net`.

## Goals / Non-Goals

**Goals:**
- Mỗi ca của PHASE-5 §12 có một dòng trong `acceptance.md` trỏ tới test cụ thể hoặc ghi "Manual — pending"/"Not applicable" kèm lý do.
- Runbook đủ để một người chạy phát hành và quay về bản trước mà không đọc mã.

**Non-Goals:**
- Sửa lỗi tìm thấy trong tuần thử (mỗi lỗi Major+ là một change sửa riêng).
- Đo hiệu năng tự động trên máy thật (ghi tay theo §8.3).

## Decisions

### D1. CSP bằng thẻ `meta` chèn lúc build

Plugin nội tuyến trong `vite.config.ts` với `apply: 'build'` và `transformIndexHtml` chèn:

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:;
media-src 'self' blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self';
object-src 'none'; base-uri 'none'; form-action 'none'
```

Lý do: `meta` đi cùng bản build nên `vite preview` (project `offline` của Playwright) chạy đúng chính sách thật, phát hiện vi phạm trước khi deploy; dev server cần script inline của React Refresh nên không chèn khi dev. `style-src 'unsafe-inline'` vì giao diện đặt style qua thuộc tính (`style={{ '--tint': … }}`); rủi ro thấp vì không có HTML từ người dùng. Thay thế: header ở nginx — chỉ kiểm được sau deploy và không áp cho `vite preview`.

### D2. Phiên bản 1.0.0

`package.json` `version: "1.0.0"` khi cổng phát hành sẵn sàng; `__APP_VERSION__` đã đưa vào Device check và tệp sao lưu. Bản sửa sau phát hành tăng số patch.

### D3. Không dựng staging riêng

Ứng viên phát hành được kiểm bằng `npm run build` + toàn bộ e2e (gồm project `offline` trên bản build thật, có CSP), rồi deploy lên URL gia đình và `scripts/deploy.sh --check`; quay về bản trước bằng `git checkout <commit> && scripts/deploy.sh`. Lý do: một server, một gia đình; staging cần thêm tên miền, chứng chỉ và proxy host mà không thêm kiểm tra nào `vite preview` chưa có; dữ liệu nằm trên thiết bị nên origin phải giữ nguyên (§13.2 bước 7). "Giữ bản build trước" = commit trước trong git, dựng lại được.

### D4. Family trial ghi trong `acceptance.md`, không thêm vào app

Mẫu 7 ngày, phiếu quan sát 6 ý, biên bản lỗi nằm trong `acceptance.md` để phụ huynh điền (in hoặc sửa trên máy tính). Lý do: ghi chú tự do của phụ huynh là dữ liệu cá nhân mà hợp đồng lưu trữ đang tránh; bằng chứng phát hành cần nằm cùng mã, không mất theo trình duyệt. Prototype có tab Family trial; ghi trong "Quyết định khi áp" nếu gia đình muốn đưa vào app sau.

### D5. Ca Playwright còn thiếu (`e2e/release.spec.ts`)

- U02: mở chặng nghe, bấm Listen, mở menu người chơi → Switch player → mọi `audio` `paused`, `speechSynthesis.speaking === false`; vào lại hồ sơ cũ → bài dở còn vị trí; hồ sơ mới không thấy câu trả lời cũ.
- U04: chỉ `keyboard.press` (Tab/Shift+Tab/Enter/Space/Escape): tạo hồ sơ, mở Discovery Garden, làm một ý chọn/xếp chữ, mở và đóng Check your work, nộp (`Finish`), mở My results; mỗi bước kiểm `document.activeElement` có viền focus nhìn thấy (`outline-style !== 'none'` hoặc `box-shadow`).
- U03: khung 360×800 với Extra large, và khung 640×400 với Normal (tương đương 1280×800 ở zoom 200%): Garden, Today, chặng nghe, Check your work, Parent Hub, Backup, Device check không cuộn ngang và nút chính trong khung nhìn sau khi cuộn tới.
- Rollback: ghi localStorage bằng bộ dữ liệu của bản hiện tại (hồ sơ, bài dở, kết quả), rồi chạy cùng e2e đọc dữ liệu đó — kiểm hợp đồng: không đổi định dạng phong bì `v: 1`, `schemaVersion: 1`. Bản thật của rollback là task thủ công trên server.
- CSP: trong project `offline` (bản build), nghe `page.on('console')` và `securitypolicyviolation` trong luồng chính → không vi phạm; chèn `<script src="https://example.com/x.js">` → bị chặn.

### D6. Runbook trong `deploy/README.md`

Mục "Release" theo §13.2 rút gọn cho repo này: (1) trên mỗi thiết bị: Parent Hub → Backup → Export all family data; (2) máy dev: `npm test && npm run build && npm run e2e`, rà `acceptance.md`; (3) `git push`; (4) server: `git pull && scripts/deploy.sh && scripts/deploy.sh --check https://junior-elearning.thanhvu.work`; (5) trên thiết bị: tải lại, Device check kiểm phiên bản/build, mở một bài dở, một kết quả, phát một bản nghe; (6) ghi ngày, phiên bản, người kiểm vào `acceptance.md`. Mục "Stop and roll back" theo §13.3: dấu hiệu dừng, `git checkout <commit-tốt> && scripts/deploy.sh && git checkout main`, không xoá localStorage, gỡ SW khẩn cấp (đã có từ `p5-device-offline`), sau phục hồi chạy lại chọn người – tiếp tục – nộp – phát nghe – xuất/nhập thử trên hồ sơ riêng.

## Risks / Trade-offs

- [CSP chặn một tài nguyên chưa thấy trong e2e] → luồng CSP trong project `offline` đi qua mọi màn chính; vi phạm sau deploy → rollback theo runbook.
- [Không staging] → bản lỗi chạm thiết bị gia đình ngay; giảm bằng e2e trên bản build thật, sao lưu trước deploy, rollback bằng git trong vài phút.
- [PHASE-5 mô tả M2 "41 correct · 2 to check" khác với chấm hiện tại] → giữ quyết định Phase 2 (khóa đã xác nhận, 43 ý tự chấm); ghi rõ trong `acceptance.md` ở D02.
- [Tuần thử phát hiện lỗi muộn] → cổng phát hành để "Not released" cho tới khi mục thủ công xong; lỗi Major+ mở change sửa riêng.

## Migration Plan

Không đổi dữ liệu. Phát hành theo runbook D6; quay về bản trước bằng git như trên.
