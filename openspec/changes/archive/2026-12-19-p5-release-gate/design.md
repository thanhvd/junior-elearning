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

## Quyết định khi áp

- **A1. Phiên bản `1.0.0-rc.1`, chưa `1.0.0`.** D2 nói `1.0.0` "khi cổng phát hành sẵn sàng"; cổng còn chờ phần thủ công nên bản deploy bây giờ là ứng viên `1.0.0-rc.1` (`package.json`, `package-lock.json`). Test không ghi cứng số: `e2e/device.spec.ts` kiểm Device check hiện đúng `package.json` version, `e2e/backup.spec.ts` kiểm `appVersion` của tệp sao lưu bằng nó, `src/backup.test.ts` dùng `__APP_VERSION__`. Khi ký (4.5, acceptance Srv-5): đổi sang `1.0.0`, push, kiểm lại, rồi mới tạo tag `v1.0.0` — không tạo tag trước.
- **A2. Thẻ CSP chèn bằng thay chuỗi** ngay sau `<meta charset>` (không dùng tag descriptor của Vite, vì nó mã hoá `'` thành `&#39;` và `deploy.sh --check` không grep được `script-src 'self'`). Chính sách đúng như D1.
- **A3. `connect-src 'self'` chặn luôn fetch ra origin khác từ trang**, nên ca cũ "the service worker leaves other origins alone…" (`e2e/offline.spec.ts`) chạy với `bypassCSP` để vẫn kiểm được hành vi của worker; ca CSP mới kiểm chiều chặn.
- **A4. U03 tìm ra lỗi Major thật:** ở 360 px + Extra large, thẻ Today rộng hơn khung và bị cắt bên phải (nút "Start today’s plan", "With a grown-up"). Ca 3.3 cũ của `hub.spec.ts` chỉ kiểm nút "có trong khung" một phần nên không thấy. Sửa: `.p5 .today, .p5 .plan, .p5 .steps { grid-template-columns: minmax(0, 1fr) }` (desktop không đổi). Ca U03 mới đo trong trang (CSS zoom làm tỉ lệ của Playwright lệch) và coi một hộp cha bị cuộn ngang khi hiện nút là bị cắt; đã thử bỏ dòng CSS → ca đỏ.
- **A5. U04** chỉ dùng `keyboard.press` (Tab/Enter/Space/Escape) và kiểm viền focus ở **mọi** điểm dừng của Tab, không chỉ ở đích. Ô tên vẽ viền trên khung `.entry:focus-within` (như prototype), nên ca kiểm khung đó cho ô tên. WebKit của Playwright cũng Tab tới nút, ca chạy cả hai trình duyệt.
- **A6. U02** dùng speechSynthesis giả có `speaking` (headless không có giọng); MP3 thật qua `window.__audio` của dev server. Chờ nút "Pause" (trạng thái playing) trước khi tua, vì lúc đang "loading" app không lưu chỗ nghe — đúng thiết kế của `TrackPlayer`.
- **A7. Rollback trong e2e** = ghi dữ liệu bằng giao diện bản hiện tại, kiểm mọi bản ghi `v: 1` và `schemaVersion: 1` (nếu có), xuất tệp sao lưu `schemaVersion: 1`, rồi chép nguyên localStorage sang một context mới cùng origin và mở lại hồ sơ, bài dở, kết quả. Rollback thật giữa hai commit là task thủ công 4.4 (acceptance Srv-4).
- **A8. `npm run release-check`** (`scripts/release-check.sh`, ≈ 50 dòng, dùng lại `npm run build`, `playwright test`, `openspec validate`, và `deploy.sh --check` với `-- --live`). `npm run build` đã gồm Vitest + `tsc -b` nên không chạy lại. `build-offline.mjs` thêm chiều ngược: build đỏ nếu `dist/content` có tệp nội dung không dùng (trước đây chỉ chặn tệp thiếu) — giữ lời hứa privacy "chỉ bundle nội dung đã duyệt" ở mọi build, kể cả trên server.
- **A9. Ảnh `npm run compare` không commit.** Mỗi ảnh là "prototype | app", phần prototype dựng từ `docs/PHASE-N.html` (không bao giờ vào git) và cả bộ nặng; acceptance.md §7 ghi chỗ lưu cục bộ `openspec/changes/p5-release-gate/evidence/visual/` (gitignore `openspec/changes/**/evidence/`) và lệnh dựng lại. Chạy trên bản build qua `vite preview --port 4174` (`APP_URL`), không đụng :5173 và :4173.
- **A10. Danh sách thủ công gộp** mọi task `- [ ]` còn mở trong các change đã archive vào acceptance.md §5 theo thiết bị/buổi, không sửa tệp archive. Ba task đã được tự động hoá thay (deploy từ server, liệt kê `dist/content`, bảng P01–P21 đã có) ghi ở §5.8. ID §12 chỉ xuất hiện một lần (mục thủ công dùng mã riêng iP-, Tab-, HS-, Kid-, Doc-, PC-, Srv-).
- **A11. Runbook rollback trên server giữ khoá `~/deploy/.auto-deploy.lock`** (cùng khoá với `auto-deploy.sh`) trong lúc checkout commit cũ và trở lại `main`, để một lần push không chen vào; `npm ci` khi `package-lock.json` khác giữa hai commit. Cách chuẩn vẫn là `git revert` trên `main`.

### Khi verify

- **V1. Quét CSP toàn bộ màn, Chromium + WebKit: không có vi phạm nào.** Chạy cả bộ e2e (chromium + webkit, 402 ca) trên bản build có CSP qua `vite preview --port 4174`, mỗi ca nghe `securitypolicyviolation` và console ("Refused to…", "Content Security Policy"); thêm `offline.spec` ở cả hai trình duyệt. Kết quả: 0 vi phạm trong 349 ca đạt (32 ca đỏ chỉ vì móc chỉ có ở dev: `Build dev`, nút "Dev: fill", `import('/src/…')`, `page.route` bị service worker đi vòng — không ca nào có vi phạm). Đã đi qua: chọn hồ sơ, Home, Today, Learn, Discovery Garden (4 trò), Practice Garden (đóng, nói, đọc bằng giọng máy), Mock 1/Mock 2 mọi phần có nghe, Science, Check your work, kết quả, My results, bản đồ Garden Quest và 7 chặng, My review list, My garden, Report, cổng, mọi mục Parent Hub (Backup xuất + khôi phục bằng tệp, Device check có test sound, giọng, bốn bản nghe, Save for offline use), Settings Extra large và Reduce motion. Không đổi chính sách. Ca CSP trong `e2e/offline.spec.ts` nay đi thêm khôi phục bằng tệp (Cancel), test sound, Settings, ba trò còn lại của Discovery, thẻ Speaking với "Listen to the question", Mock 2 có nghe, Check your work, 7 chặng quest, review list, My garden và sáu mục Parent Hub còn lại.
- **V2. `style-src 'unsafe-inline'` hiện không cần** (thử bỏ: ca CSP vẫn xanh — React đặt style qua CSSOM, mà CSP không chặn; SVG trong `art.ts` không có thuộc tính `style`). Vẫn giữ như spec và D1 vì rủi ro thấp (không có HTML từ người dùng) và không muốn đổi chính sách ở bản ứng viên; có thể siết ở một change sau kèm quét lại cả bộ.
- **V3. `release-check` đỏ đúng chỗ** với từng lỗi cài thử: PDF trong `public/` (→ `dist/leak.pdf`) → "dist/ has docs/, PDF or DOCX"; một MP3 thừa trong `public/content/` → Vitest `content.test.ts` "ships only files some content … uses" đỏ trước, và `build-offline.mjs` tự nó cũng đỏ; `'unsafe-inline'` trong `script-src` → "CSP lacks script-src 'self';". Cài thẳng vào `dist/` thì bị `vite build` xoá trước khi kiểm, nên phải cài ở nguồn. Siết thêm: biểu thức chặn `script-src` nay bắt cả `data:`, `blob:`, `*`.
- **V4. `--check` kiểm Range 206 + `audio/mpeg` cho cả `mock-test-1/task-1.mp3`** (task p2-results-history 4.3 nêu đúng tệp này), không chỉ `discovery-garden/track-07.mp3`; vẫn 24 dòng.
- **V5. acceptance.md:** giữ tiếng Việt (phụ huynh đọc dễ hơn; ID, tên test, chữ giao diện giữ tiếng Anh). p4-garden-report 4.1 chỉ đóng phần deploy; "Start quest chạy được" trên URL thật chưa tự động trên site thật nên thêm vào Srv-2. PC-3 thêm chọn tệp trong Restore (task 4.3 "tải và chọn tệp sao lưu" trên máy tính). Mọi task `- [ ]` còn mở (20 task archive + 2 mục acceptance p1 + 7 task của change này) đều có mục ở §5.
- **V6. Runbook rollback:** đúng với `auto-deploy.sh` (cùng khoá `~/deploy/.auto-deploy.lock`, checkout deploy `~/deploy/junior-elearning`, `git checkout main` để auto-deploy ff-only tiếp), không đụng localStorage; `sw.js` của bản cũ có mã build khác nên được nhận ở lần mở có mạng. Thêm: chỉ quay về commit từ `4636a2a` trở đi (cũ hơn thiếu CSP; trước `5ca9b80` SW có thể kẹt), và push đến lúc giữ khoá sẽ bỏ sau 15 phút → chạy lại workflow.
- **V7. Archive khi phần thủ công còn mở** (phụ huynh đồng ý archive, 19/12/2026): task 4.1, 4.2, 4.3, 4.3a, 4.3b, 4.4, 4.5 để nguyên `- [ ]`; chúng vẫn mở và được theo dõi trong `acceptance.md` của thư mục archive này (mục 5, 8). Phiên bản giữ `1.0.0-rc.1`; đổi sang `1.0.0` và tag `v1.0.0` chỉ khi ký (Srv-5).
