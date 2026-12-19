# Nghiệm thu phát hành — Little Explorer 1.0.0-rc.1

**Quyết định hiện tại: Not released.** Phần tự động đã đạt (mục 1). Phần thủ công (mục 5) chờ thiết bị thật, bé và phụ huynh. Ký ở mục 8 khi release gate (mục 3) đạt.

- Ứng viên: `1.0.0-rc.1` · commit: xem `git log -1` của lần deploy · build: `a4a28448b30a` (Device check → "Version 1.0.0-rc.1 · Build …"; hoặc `curl -s https://junior-elearning.thanhvu.work/asset-manifest.json | head -2`).
- Học liệu: Discovery Garden, Mock Test 1 (48), Mock Test 2 (43), Science Mini Test (30), Practice Garden (624 thẻ), Garden Quest `mixed-v1`. Tệp sao lưu `schemaVersion: 1`, phong bì lưu `{ v: 1, rev, data }`.
- Cách đọc: "Pass" = đã chạy và đạt. "Manual — pending" = cần người và thiết bị thật, chưa chạy. "Not applicable" = loại khỏi phạm vi, có lý do. Cấu hình chưa thử ghi "Not tested", không bao giờ ghi đạt thay.

## 1. Lần chạy tự động

`npm run release-check` (`scripts/release-check.sh`), 19/12/2026, máy dev (macOS), Chromium + WebKit (iPad gen 7) của Playwright:

| Bước | Kết quả |
|---|---|
| `npm run build` = Vitest + `tsc -b` + `vite build` + `build-offline.mjs` (chặn tệp thiếu và tệp không dùng trong `dist/content`) | Pass: Vitest 21 tệp, 338/338; `tsc -b` sạch; build `a4a28448b30a` (shell 7 tệp 0.6 MB, content 418 tệp 25.1 MB) |
| `dist/` không có `docs/`, PDF, DOCX; không MP3 ngoài `dist/content`; mọi tệp `dist/content` có trong `asset-manifest.json` và được nội dung dùng | Pass (418 tệp) |
| CSP trong `dist/index.html`: `script-src 'self'` (không inline, không nguồn ngoài), `worker-src 'self'`, `object-src 'none'`, `base-uri 'none'`; không script inline; `dist/sw.js` có | Pass |
| `npx playwright test` (chromium, webkit, offline = bản build qua `vite preview`, có CSP) | Pass: 390 passed, 0 failed, 21 skipped (chromium 201, webkit 180 + 21 ca chỉ-Chromium bỏ qua có chủ ý, offline 9 gồm ca CSP) |
| `openspec validate --all --strict` | Pass: 42/42 |
| Quét CSP khi verify: cả bộ e2e chromium + webkit (402 ca) và `offline.spec` hai trình duyệt chạy trên bản build có CSP (`vite preview --port 4174`), nghe `securitypolicyviolation` + console | Pass: 0 vi phạm ở mọi màn và mọi dạng trò (design V1). Chạy lại `npm run release-check` sau sửa: Vitest 338/338, Playwright 390 passed, 0 failed, 21 skipped, không flaky |
| `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` sau deploy | Pass: 24/24 (gồm CSP), 19/12/2026 sau push `4636a2a`; site chạy build `a4a28448b30a`, trùng `dist/` local |

## 2. Ca kỹ thuật (PHASE-5 §12)

### 2.1. Dữ liệu và chấm điểm

| ID | Ca kiểm | Bằng chứng (tệp › ca) | Kết quả |
|---|---|---|---|
| D01 | Chạy lại bộ nguồn E, P, S, M1, M2 | `src/content/content.test.ts` › "passes every check" (Discovery, M1, M2, Science, quest "7 stages, 24 groups, 90 = 73 + 17") và các ca hỏng (duplicate id, missing picture/audio…); `src/content/practice.test.ts` › "builds the same catalogue twice from the same banks", "names the missing and the doubled cell…"; `build-offline.mjs` chặn build | Pass |
| D02 | Đúng hết, sai hết, trắng hết từng đề | `src/scoring.test.ts` › "whole tests": M1 48/48 · 0 với 48 sai · 48 trống; M2 43/43 · 0 · 43 trống; Science 30/30 · 0 · 30 trống; "scores the two M2.R3 keys the parent confirmed". **Quyết định:** M2 có 43 ý tự chấm (hai câu M2.R3 chấm theo khóa phụ huynh đã xác nhận ở Phase 2), nên không có "41 correct · 2 to check" như PHASE-5 §5.2; Garden Quest loại hai câu đó khỏi nhóm chờ duyệt vì đã có khóa | Pass |
| D03 | Năm trạng thái không bị gộp | `src/evidence.test.ts` › "blank, Skipped and Not assessed never make an item seen…"; `src/progress.test.ts` › "puts Skipped and Not assessed only in Not checked yet"; `src/report.test.ts` › "Speaking all Not assessed or Skipped → … the two counts apart; rated → On my own a/b"; `e2e/hub.spec.ts` › Review plan (Finish later có "· Not assessed" và "· Skipped") | Pass |
| D04 | Sửa câu sau khi nộp | `e2e/review.spec.ts` › "Science with box 1 wrong → one Try again card → fixed with a flower; the score stays 3/30"; `src/review.test.ts` › "Memory check right → no flower; wrong there, then fixed again → still one flower (F10)"; `src/rewards.test.ts` › "rewards never change a score" | Pass |
| D05 | Hai lần tự đúng rồi sai | `src/evidence.test.ts` › "PHASE-4 §6.2: wrong, fixed, right again, wrong", "streak 3 and more → +168 hours"; `src/today.test.ts` › "Memory check shows at +24 h, then +72 h, then +168 h…" | Pass |
| D06 | Truy câu từ báo cáo | `e2e/garden.spec.ts` › "Report — … rows open the stage result; review list returns to itself"; `src/report.test.ts` (dòng theo quest/stage, nguồn); `e2e/results.spec.ts` (bản ghi `contentVersion` cũ hiện đúng chữ và điểm) | Pass |

### 2.2. Backup và migration

| ID | Ca kiểm | Bằng chứng | Kết quả |
|---|---|---|---|
| B01 | Export một hồ sơ, import vào vùng trống | `src/backup.test.ts` › "into an empty browser: every key and value as it was"; `e2e/backup.spec.ts` › "export Mây, clear the browser, restore: same keys, same records, same results" | Pass |
| B02 | Hai tên giống nhau | `src/backup.test.ts` › "family with two players of the same name: two ids, each record under its own" | Pass |
| B03 | Tệp hỏng, sai format, mới hơn, quá lớn | `e2e/backup.spec.ts` › "a broken, newer or too big file is refused with a reason and nothing changes"; `src/backup.test.ts` › "refuses every broken file with one fixed message", "nesting too deep…", "refuses picture data, web addresses…" | Pass |
| B04 | Trùng mã, sự kiện khác | `e2e/backup.spec.ts` › "the same file on the same device comes back as a copy; Cancel first changes nothing; the copy is its own player"; `src/backup.test.ts` › "restoring the same file twice adds two copies and never changes the first" | Pass |
| B05 | Gián đoạn khi restore | `src/backup.test.ts` › "a refused write on the fifth key: nothing of this restore stays", "the player list refused at the last step: the in-page list goes back too", "a key another tab writes during the restore is theirs…" | Pass |
| B06 | Migration qua từng schema | Not applicable: chỉ có `schemaVersion: 1` (tệp mới hơn bị từ chối, xem dòng trên). Khi có schema 2, change đó phải thêm migration + ca này | Not applicable |

### 2.3. Giao diện và thiết bị

| ID | Ca kiểm | Bằng chứng | Kết quả |
|---|---|---|---|
| U01 | Bé vào app không cần chỉ | Manual — pending: mục 5, Kid-1 | Manual — pending |
| U02 | Đổi hồ sơ khi MP3/TTS đang phát | `e2e/release.spec.ts` › "switching player while a recording or the read-aloud voice plays stops both, keeps the place…" (Chromium + WebKit); `e2e/exam.spec.ts` › "each player keeps their own place, and switching player stops the sound"; `e2e/interactions.spec.ts` › "switching player stops the sound (P03)"; thiết bị thật: iP-5 | Pass (tự động) · thiết bị: Manual — pending |
| U03 | 360 px, Extra large, zoom 200% | `e2e/release.spec.ts` › "360×800, Extra large — Today, Garden, a listening task, Check your work, Parent Hub, Backup and Device check…" và "640×400 (1280×800 at 200%), Normal — …"; `e2e/hub.spec.ts` › "Extra large at 360×800…". Tìm và sửa trong change này: thẻ Today ở 360 px + Extra large bị cắt bên phải (nút "Start today’s plan", "With a grown-up") → `src/styles.css` cột lưới `minmax(0, 1fr)` | Pass (tự động) · thiết bị: Manual — pending (iP-10) |
| U04 | Chỉ dùng bàn phím | `e2e/release.spec.ts` › "keyboard only — a new player, Discovery Garden, one answer, Check your work opened and closed, Finish, My results; focus always visible" (chỉ Tab/Enter/Space/Escape, mỗi điểm dừng có viền focus); `e2e/foundation.spec.ts` › "dialogs close with Escape and buttons work from the keyboard" | Pass (tự động) · máy tính thật: PC-2 |
| U05 | Reduced motion | `e2e/theme.spec.ts` › "reduced motion from the device: no lift and no transition", "Reduce motion in Settings: no lift and no transition" | Pass |
| U06 | Không có English voice | `e2e/device.spec.ts` › "no English voice is Check manually, with the grown-up line"; `e2e/practice.spec.ts` › "no local voice (none/network): ask a grown-up, keep playing (QA09)" | Pass |
| U07 | Mất mạng sau Ready offline | `e2e/offline.spec.ts` › "Save for offline use → Ready offline; offline, a reload opens the app, the round, its picture and its recording from the saved place"; iPhone/iPad thật: iP-9, Tab-4 | Pass (Chromium) · Safari: Manual — pending |
| U08 | localStorage bị chặn/hết chỗ | `e2e/backup.spec.ts` › "when the browser can’t save, \"Save a backup file\" downloads the work held in the page"; `e2e/foundation.spec.ts` (chơi tiếp khi bị chặn), `e2e/results.spec.ts` (nộp khi bị chặn → cảnh báo, Save again) | Pass |

### 2.4. Tích hợp giữa các phase

| ID | Ca kiểm | Bằng chứng | Kết quả |
|---|---|---|---|
| I01 | Đề có giờ, rời tab, 1 giây cuối, sau hạn, khôi phục bản cũ | `e2e/exam.spec.ts` › "§2 step 8 and T16: the clock runs from the deadline, through Home and a reload", "T17: closed before the deadline, opened after it: one record at the deadline", "T17: time up while Finish test? is open…", "T18…"; `src/session.test.ts` › "refuses every change at the deadline", "a timed round has a deadline 40 minutes after Start test; untimed rounds and the games have none"; `e2e/backup.spec.ts` › "a timed draft past its deadline is finished once at the deadline after restore"; máy tính thật: PC-1 | Pass |
| I02 | Trong lúc thi mở báo cáo/lời giải/thẻ ôn | `e2e/hub.spec.ts` › "Overview — empty first; then Mock Test 2 finished + E8 in progress; no answer of a test in progress anywhere" | Pass |
| I03 | Today với nhiều trạng thái lịch sử | `src/today.test.ts` (không lịch sử, hai nháp, > 5 câu sai, +24/72/168 giờ); `e2e/today.spec.ts` | Pass |
| I04 | Garden Quest chốt một phần, Speaking/Try It Out buổi khác | `src/quest.test.ts` › "playing a quest" (một mã hành trình, "shows English only once stages 1–4 are finished…", "stages 6–7 are rated cards…"); `src/rewards.test.ts` › "one seed per quest and stage, even with two records of it; called again → same result"; `e2e/garden.spec.ts` › "seven empty beds; Science gives one seed that reloads never add to…" | Pass |
| I05 | 100 seed, đổi lịch sử, nạp đề cũ | `src/quest.test.ts` › "100 quests × 4 profiles" (seed 0–99, quest 1–100: 7 chặng, 90 mục, cặp nghe nguyên), "gives the same snapshot for the same inputs, items in source order", "a snapshot missing a stage still shows 7 stops…" | Pass |
| I06 | Hỏng MP3/mất ảnh khi nâng bản | `scripts/build-offline.mjs` chặn build thiếu tệp; `src/content/content.test.ts` › "missing picture", "missing audio", "loses its listening track"; `src/quest.test.ts` › "stops an even quest when Track 10 is missing"; giữa lượt: `e2e/exam.spec.ts` › "an error mid-recording keeps the answers, marks the round and plays on from its place", `e2e/interactions.spec.ts` › "a missing sound file shows a message and changes nothing (P06)" | Pass |
| I07 | Hai tab cùng sửa, thiếu chỗ khi nhập | `src/storage.test.ts` › "refuses to overwrite a newer revision from another tab", "goes stale on a storage event…"; `src/attempts.test.ts` › "never writes over a record another tab saved (P16)"; `src/backup.test.ts` › "a refused write on the fifth key…", "another tab changed the player list: fails and cleans up" | Pass |
| I08 | Thẻ lặp, từ ở câu nhiễu, câu mới cùng nghĩa | `src/evidence.test.ts` › "only items asked directly get events: never the distractors", "a joined speaking card counts for each of its cards"; `src/report.test.ts` › "Listening left blank (F14): … Items asked does not grow" | Pass |

## 3. Release gate (PHASE-5 §13.1)

| Điều kiện | Trạng thái |
|---|---|
| Không còn Blocker hoặc Critical | Chưa có lỗi mở. Chờ tuần thử (mục 6) |
| Không còn Major mở trong luồng phát hành; Minor có người phụ trách và ngày xem lại | Lỗi Major tìm được bởi e2e (thẻ Today bị cắt ở 360 px + Extra large) đã sửa trong change này. Chờ tuần thử |
| Bộ test dữ liệu, scoring, generator, storage, backup, migration đạt | Pass (mục 1–2; migration Not applicable) |
| Bốn MP3 nghe đầu–giữa–cuối trên thiết bị học chính và từng cấu hình cam kết | Manual — pending (iP-8, Tab-3) |
| Thiết bị của bé và trình duyệt phụ huynh đã thử nhanh; cấu hình chưa thử ghi rõ | Manual — pending (mục 4) |
| Có backup hợp lệ trước khi nâng bản và đã thử restore | Manual — pending (iP-7, HS-2, Srv-1) |
| Family trial: một lượt ngắn, một chặng Garden Quest, một hoạt động Speaking/Science cùng bố mẹ, một đề thi thử | Manual — pending (Kid-8) |
| Phụ huynh truy được một câu sai từ báo cáo tới nguồn và hoạt động sửa | Manual — pending (Doc-7) |
| Toàn bộ giao diện do app tạo dùng tiếng Anh | Pass: `e2e/hub.spec.ts` kiểm không có chữ Việt trong Parent Hub; rà chữ ở mỗi change. Phụ huynh xác nhận khi dùng |

## 4. Ma trận thiết bị (PHASE-5 §8.1)

| Nhóm | Cấu hình | Ca bắt buộc | Tested / Not tested | Ngày, người thử |
|---|---|---|---|---|
| iOS | iPhone Safari (máy của gia đình) | Audio sau chạm, bàn phím iOS, xoay, localStorage, tải và chọn tệp backup | Not tested | |
| iOS | iPad Safari | như trên | Not tested | |
| iOS | App màn hình chính (iPhone/iPad) | Vùng lưu riêng, restore, cập nhật build, ngoại tuyến | Not tested | |
| Android | Điện thoại/tablet Chrome (nếu có) | Vùng chạm, audio, giọng đọc dự phòng, tải lại bài dở | Not tested | |
| Desktop | macOS Safari / Chrome của phụ huynh | Chuột, bàn phím, focus, tải JSON, in/lưu PDF báo cáo | Not tested (tự động: Chromium + WebKit headless) | |
| Desktop | Windows Chrome/Edge (nếu có) | như trên | Not tested | |
| Kích thước | 360×800, 390×844, 768×1024, 1024×768, 1280×800 | Không cuộn ngang, không che nút | Tested tự động (`foundation`, `garden`, `tests`, `release` specs; ảnh mục 7) | 19/12/2026, Playwright |

## 5. Danh sách thử thủ công cho phụ huynh

Dùng **hồ sơ thử** (ví dụ "Test") cho mọi thao tác cố ý sai; dữ liệu thật của bé để riêng. Ghi build (Device check) ở đầu mỗi buổi. Cột "Từ" = task gốc còn mở trong các change đã archive (đánh dấu ở đây, không cần sửa tệp archive). Thời gian là ước lượng.

| Nhóm | Số mục | Thời gian ước lượng |
|---|---:|---|
| iPhone Safari | 11 | 60–75 phút (chia 2 buổi) |
| iPad / tablet | 5 | 35–45 phút |
| App màn hình chính | 3 | 15–20 phút (+ chờ một lần deploy) |
| Buổi cùng bé | 8 | 7 buổi × 5–15 phút trong một tuần |
| Phụ huynh rà nội dung (máy tính + tài liệu gốc) | 7 | 70–90 phút |
| Máy tính phụ huynh | 3 | 15–20 phút (+ 40 phút chờ hết giờ, không cần ngồi) |
| Server / rollback | 5 | 30–40 phút (người phát triển + một thiết bị) |
| **Tổng** | **42** | ≈ 4–5 giờ người lớn + tuần thử |

### 5.1. iPhone Safari (https://junior-elearning.thanhvu.work) — 60–75 phút

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| iP-1 | Practice Tests → Mock Test 1 → "40 min" → Test my sound → Start test. Nghe trọn Task 1: Pause, đổi câu, đổi task, khoá màn hình rồi mở lại. Đồng hồ không dừng, MP3 tiếp từ chỗ cũ, không phát chồng | p2-exam-conditions 5.2 | | |
| iP-2 | Mock Test 1 "No timer" → làm vài câu → Start again: lượt mới, lượt cũ còn trong My results | p2-exam-conditions 5.2 | | |
| iP-3 | Một ý mỗi dạng: chọn, điền chữ bằng bàn phím iOS, xếp chữ, xếp câu, YES/NO có Zoom. Đổi người chơi rồi quay lại: bài dở còn nguyên | p2-test-play 6.2 | | |
| iP-4 | Làm trọn Science Mini Test; một lượt Mock 1 "40 min" có nghe; xem kết quả, mở từng chặng, My results, tải lại trang: mọi thứ còn | p2-results-history 4.4 | | |
| iP-5 | Learn → Speaking: "Listen to the question" và câu mẫu đọc bằng giọng en-GB của máy; khi máy chưa có giọng: hiện "Ask a grown-up to read this with you."; đổi người chơi lúc đang đọc → giọng dừng | p3-speaking-voice 4.2 | | |
| iP-6 | Parent Hub → Practice progress: tìm một thẻ cần giúp trong dưới 1 phút; từ kết quả Mock Test 2 bấm "Practise speaking" và chấm một thẻ | p3-progress-links 6.5 | | |
| iP-7 | Parent Hub → Backup → "Export all family data": tệp có trong Files. Mở trình duyệt thứ hai (hoặc app màn hình chính, HS-2) → Restore from a file → xem trước → khôi phục: số lượt khớp, mở lại một bài dở (Data confidence) | release-gate 4.3a · p5-backup-restore 5.1 | | |
| iP-8 | Parent Hub → Device check: nghe Start / Middle / End của bốn bản và đối chiếu tranh: M1 Task 1 (Nick đá bóng là mẫu … Matt chạy), M1 Task 2 (ngôi sao vàng), M2 Track 07 (Kim bước vào … Bill cạnh Sue), M2 Track 10 (đọc "Part 4"; xe cạnh cây màu đỏ là mẫu) | release-gate 4.3b · 4.3 | | |
| iP-9 | Device check → "Save for offline use" → "Ready offline". Bật chế độ máy bay, đóng hẳn Safari, mở lại, làm một task nghe: MP3 phát từ bản lưu, tua tới giữa vẫn phát | release-gate 4.3b | | |
| iP-10 | Settings → Text size "Extra large": Home, Garden, một task nghe, Check your work, Parent Hub đọc được, không nút nào bị cắt; xoay ngang/dọc | release-gate 4.3 | | |
| iP-11 | Đo (5 lần): mở app → Today bấm được < 2 giây; chuyển thẻ trong Practice < 300 ms (ít nhất 19/20 lần không thấy trễ) | release-gate 4.3 (§8.3) | | |

### 5.2. iPad / máy tính bảng — 35–45 phút

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| Tab-1 | Speaking: nghe câu hỏi/câu mẫu giọng en-GB; xoay màn hình khi xem tranh lớn: tranh vẫn đủ | p3-speaking-voice 4.2 | Pass | Phụ huynh test trên iPad, 2026-12-19 |
| Tab-2 | Dọc và ngang, hồ sơ thử: bản đồ Garden Quest, một task nghe, My review list, My garden, Report. Điện thoại Android nếu có | p4-garden-report 4.3 | Pass | Phụ huynh test trên iPad, 2026-12-19 |
| Tab-3 | Nếu iPad là máy học chính của bé: lặp iP-8 (Start/Middle/End bốn bản) | release-gate 4.3b · §13.1 | Pass | Phụ huynh test trên iPad, 2026-12-19 |
| Tab-4 | Lặp iP-9 (Ready offline → chế độ máy bay → task nghe) | release-gate 4.3b | Pass | Phụ huynh test trên iPad, 2026-12-19 |
| Tab-5 | Extra large; Backup → Export rồi chọn tệp đó trong Restore (xem trước, Cancel) | release-gate 4.3 | Pass | Phụ huynh test trên iPad, 2026-12-19 |

### 5.3. App màn hình chính (iPhone/iPad) — 15–20 phút

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| HS-1 | Safari → Share → Add to Home Screen. Mở app: **không có người chơi** (vùng lưu riêng, đúng như dự kiến). Ghi lại | release-gate 4.3b | | |
| HS-2 | Trong app màn hình chính: For parents → Backup → Restore from a file (tệp của iP-7): số lượt khớp, bài dở mở được | release-gate 4.3b · 4.3a | | |
| HS-3 | Sau một lần deploy mới (mục 5.7): mở app màn hình chính khi có mạng → Device check ghi build mới; bật chế độ máy bay, mở lại → vẫn build mới | release-gate 4.3b | | |

### 5.4. Buổi cùng bé — 7 buổi × 5–15 phút

Theo mẫu 7 ngày ở mục 6. Nói mục tiêu ("Find your last game."), để bé tự làm; ghi mức hỗ trợ cao nhất: tự làm / nhắc bằng lời / phải chỉ nút. Dừng khi bé mệt.

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| Kid-1 | Bé tự chọn hồ sơ và bấm nút chính của Today, không cần chỉ | p5-today-parent-hub 5.1 | | |
| Kid-2 | Discovery Garden: sau khi xem hướng dẫn, bé làm được ít nhất một câu mỗi trò; ghi 4 điều PHASE-1 §1 (tự bắt đầu, hiểu "chọn rồi chạm", tự sửa một lỗi, nhận ra câu chưa làm) và chỗ dừng quá 10 giây | p1-scoring-history 5.3 · acceptance §8 | | |
| Kid-3 | Máy tính bảng: một lượt Speaking, một English, một Science trong Learn; bé hiểu "Show an example", "Check", "Skip" và tìm được "Continue" | p3-practice-play 5.2 | | |
| Kid-4 | Speaking 5 thẻ: bé phân biệt "Listen" với "Listen to the question" | p3-speaking-voice 4.2 | | |
| Kid-5 | iPhone, 5–10 phút: bé tự chọn tên, mở một chặng Garden Quest, nghỉ, rồi "Continue" | p4-garden-report 4.2 | | |
| Kid-6 | Practice Tests: bé tự làm ít nhất một task mỗi dạng; ghi chỗ dừng quá 10 giây | p2-results-history 4.4 | | |
| Kid-7 | Learn: một lượt mỗi khu vực (English, Speaking, Science) | p3-progress-links 6.5 | | |
| Kid-8 | Tuần thử đủ: ít nhất một lượt ngắn, một chặng Garden Quest, một hoạt động Speaking/Science cùng bố mẹ, một đề thi thử; phân loại lỗi (mục 6.4); mỗi lỗi Major+ mở change sửa riêng và thử lại sau sửa | release-gate 4.2 | | |

### 5.5. Phụ huynh rà nội dung (máy tính + tài liệu gốc trong `docs/`) — 70–90 phút

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| Doc-1 | Đọc 8 nhiệm vụ LAB-1…8 trong `src/content/quest.json` so với booklet Science trang 4–16; ghi chỗ cần sửa (sửa JSON ở change sau) | p4-quest-generator 7.1 | | |
| Doc-2 | Practice banks: xem quyết định công bố (design D11), các lệch có chủ ý (D10), bảng mẫu (D4), gợi ý (D5) của `p3-practice-banks`; đối chiếu ngẫu nhiên 10 IPA với PDF | p3-practice-banks 5.2 | | |
| Doc-3 | Nghe `public/content/sound-check.mp3` (không chứa đáp án); đối chiếu tranh M1.R3.05 với đề giấy; xem quyết định công bố D9 của `p2-test-content` | p2-test-content 5.2 | | |
| Doc-4 | Màn kết quả: thống nhất cách hiện tên, màu, mức phóng to và cách bố mẹ đọc phiếu | p1-scoring-history acceptance §8 | | |
| Doc-5 | Xác nhận lại quyết định host công khai + `noindex` (bundle có đáp án, tranh, MP3 app dùng; build tự chặn tệp không dùng). Danh sách: `dist/asset-manifest.json` | p2-results-history 4.3 (phần quyết định) | | |
| Doc-6 | Qua cổng For parents; giải thích được vì sao Today đề xuất một bước (dòng lý do) | p5-today-parent-hub 5.1 | | |
| Doc-7 | Từ Report/My review list: truy một câu sai tới nguồn (mã câu, tranh/track) và hoạt động sửa; giải thích điểm đề, mức Speaking, danh sách ôn (Parent clarity) | p4-garden-report 4.2 · §13.1 | | |

### 5.6. Máy tính phụ huynh — 15–20 phút

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| PC-1 | Mock Test 1 "40 min", trả lời vài câu, đóng tab; mở lại sau hơn 40 phút: bài đã nộp một lần đúng lúc hết giờ, không sửa được | p2-exam-conditions 5.2 | | |
| PC-2 | Chỉ bàn phím (Tab, Enter, Space, Escape): chọn hồ sơ → một lượt → Check your work → Finish → My results; luôn thấy viền focus | release-gate 4.3 | | |
| PC-3 | Export JSON (Backup), rồi chọn chính tệp đó trong "Restore from a file" (xem trước, Cancel); in hoặc lưu PDF trang Quest report của Parent Hub bằng lệnh In của trình duyệt (⌘P): chữ đọc được | §8.1 Desktop | | |

### 5.7. Server / rollback (người phát triển) — 30–40 phút

Các lệnh đúng ở `deploy/README.md` → "Release" và "Stop and roll back".

| # | Bước | Từ | Pass/Fail | Ghi chú |
|---|---|---|---|---|
| Srv-1 | Trước mỗi deploy: "Export all family data" trên từng thiết bị | release-gate 4.1 | | |
| Srv-2 | Deploy (push `main` → tự deploy); `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` mọi dòng PASS (gồm CSP, PWA). Trên thiết bị: tải lại → Device check "Version 1.0.0-rc.1" và đúng build; mở một bài dở, một kết quả, phát một bản nghe; Garden Quest → Start quest mở được chặng 1. Phần tự động: 24/24 PASS ngày 19/12/2026 (build `a4a28448b30a`) | release-gate 4.1 · p4-garden-report 4.1 · p3-progress-links 6.4 | | |
| Srv-3 | Thiết bị thật: tạo hồ sơ thử, nộp một bài, nghe một đoạn MP3; sau một lần deploy mới và tải lại: hồ sơ và bài đã nộp còn, âm phát đúng đoạn | deploy-static-host 4.3 | | |
| Srv-4 | Diễn tập rollback trên server: `git checkout --detach <commit-trước>` → `scripts/deploy.sh` → thiết bị (có mạng) Device check ghi build cũ, hồ sơ thử/bài dở/kết quả còn → `git checkout main` → `scripts/deploy.sh` → build mới, dữ liệu còn. Không xoá localStorage | release-gate 4.4 | | |
| Srv-5 | Khi mục 3 đạt: đổi `package.json` sang `1.0.0`, push, kiểm lại Srv-2; ký mục 8; tạo tag `v1.0.0` trên commit đó | release-gate 4.5 | | |

### 5.8. Đã đóng bằng tự động (không cần thao tác)

| Task gốc | Vì sao đã xong |
|---|---|
| p1-scoring-history 5.4 (ghi P01–P21) | Bảng đã có trong `archive/2026-12-19-p1-scoring-history/acceptance.md`; chỉ thiếu dấu tick |
| p2-results-history 4.3 (liệt kê `dist/content`, deploy, `--check`, `/content/mock-test-1/task-1.mp3` 200/206 `audio/mpeg`, `/docs/PLAN.md` 404, cập nhật CLAUDE.md) | `build-offline.mjs` chặn tệp thừa/thiếu, `release-check` so với `asset-manifest.json`, auto-deploy + `--check` mỗi push (`--check` kiểm Range 206 + `audio/mpeg` cho `mock-test-1/task-1.mp3` và `discovery-garden/track-07.mp3`, `/docs/PLAN.md` 404). Phần quyết định công bố: Doc-5 |
| p3-progress-links 6.4 (deploy từ server, `noindex`, `robots.txt`); p4-garden-report 4.1 phần deploy | Auto-deploy mỗi push `main`; `--check` kiểm `X-Robots-Tag`, `robots.txt`, 404 cho `docs/`. Lần chạy: mục 1. Phần "Start quest chạy được" trên URL thật của p4-garden-report 4.1 không tự động trên site thật: vẫn thủ công ở Srv-2 |

## 6. Tuần thử gia đình

### 6.1. Mẫu 7 ngày (PHASE-5 §6.1) — kế hoạch quan sát, không phải lịch bắt buộc

| Ngày | Buổi thử | Mục tiêu quan sát | Ngày thử | Thiết bị · build | Mức hỗ trợ cao nhất | Ghi chú |
|---|---|---|---|---|---|---|
| 1 | 5 thẻ Picture words và 2 câu Speaking | Tự chọn hồ sơ, hiểu Listen và Show an example, bấm được nút | | | | |
| 2 | Một task nghe, tạm dừng giữa chừng | Loa đủ rõ, vùng chạm dễ chọn, mở lại đúng thời điểm | | | | |
| 3 | Word Hunt và Sentence Lab ngắn | Chữ lặp, hoàn tác, bàn phím, gợi ý và tự sửa đúng | | | | |
| 4 | Science Mini Test hoặc một unit | Nhãn cây, tranh, thuật ngữ đúng; không nhầm bài luyện với điểm thi | | | | |
| 5 | Try It Out cùng bố mẹ | Hướng dẫn ngắn, an toàn, không cần ảnh hoặc micro | | | | |
| 6 | Garden Quest một chặng và My review list | Hiểu bản đồ, phụ huynh tìm được câu sai, điểm cũ giữ nguyên | | | | |
| 7 | Mock Test không tính giờ (hoặc có giờ khi sẵn sàng) | Đi hết luồng, nộp, xem kết quả, nghỉ hợp lý | | | | |

### 6.2. Phiếu quan sát mỗi buổi (tối đa 6 ý)

| Ý | Ghi |
|---|---|
| 1. Thiết bị và hướng màn hình | |
| 2. Hoạt động và thời lượng chủ động | |
| 3. Nút hoặc câu bé cần người lớn giải thích | |
| 4. Chỗ bé chạm nhầm do giao diện | |
| 5. Từ hoặc dạng bài bé thực sự chưa chắc (lỗi học, không phải lỗi sản phẩm) | |
| 6. Một điều nên giữ, một điều cần sửa | |

### 6.3. Biên bản lỗi (mỗi lỗi một dòng; dùng mã hồ sơ thử, không tên thật)

| Mã | Ngày | Phiên bản · build | Thiết bị | Bước tái hiện | Mong đợi | Thực tế | Mức | Người xử lý | Bản sửa | Thử lại |
|---|---|---|---|---|---|---|---|---|---|---|
| BUG-01 | | | | | | | | | | |

### 6.4. Mức lỗi (PHASE-5 §6.4)

| Mức | Ví dụ | Xử lý trước phát hành |
|---|---|---|
| Blocker | Mất bài, trộn hồ sơ, chấm sai hàng loạt, không mở được app | Dừng thử, sửa, kiểm lại toàn bộ luồng liên quan |
| Critical | Lộ đáp án trước nộp, timer sai, MP3 và tranh lệch, backup khôi phục sai người | Không phát hành; thêm ca hồi quy bắt buộc |
| Major | Nút bị che, vùng chạm khó, không tiếp tục bài dở, báo cáo gây hiểu nhầm | Sửa trước khi dùng chính thức |
| Minor | Câu chữ chưa tự nhiên, khoảng cách, màu trang trí | Sửa nếu ít rủi ro; có thể để sau, có người phụ trách và ngày xem lại |

### 6.5. Điều kiện gia đình (PHASE-5 §12.5)

| Gate | Điều kiện qua | Mục thử | Pass/Fail |
|---|---|---|---|
| Child independence | Bé tự chọn hồ sơ, mở một hoạt động, trả lời, nghỉ và tiếp tục trong hai buổi khác nhau | Kid-1, Kid-5, Kid-8 | |
| Parent clarity | Giải thích được điểm đề, mức Speaking, danh sách ôn và vì sao một thẻ được đề xuất | Doc-6, Doc-7, iP-6 | |
| Data confidence | Tự export, xem trước và restore một bản sao thử | iP-7, HS-2 | |
| Content trust | Không thấy khóa sai, tranh lệch, audio lệch hay câu tiếng Anh gây hiểu nhầm | iP-8, Doc-1…Doc-3, tuần thử | |
| Device comfort | Âm lượng, chữ, nút, thời lượng, tư thế hợp với thiết bị gia đình | iP-10, Tab-1…Tab-5 | |
| Recovery | Tải lại, đóng mở, đổi hồ sơ, cập nhật thử không mất lịch sử | iP-1, iP-3, HS-3, Srv-3, Srv-4 | |

## 7. Bằng chứng giao diện (`npm run compare`)

19/12/2026, trên bản build có CSP (`npm run build && npx vite preview --port 4174`, `APP_URL=http://localhost:4174 npm run compare`): **50 màn × 2 khổ = 100 ảnh** "prototype | app" (1280×900 và 390×844 `-m`), không lỗi. Màn: toàn bộ `SCREENS` của `scripts/compare-screens.mjs` (welcome, players, home, home-header, home-sample, gate, discovery, các game, check-discovery, result-discovery, history, tests, tests-ready(-mini), test-m1-listening, test-m1-reading, test-mini, test-check, result-mini, practice…, quest…, review, my-garden, report, check-work, hub-overview/-results/-plan/-backup/-device/-settings).

- **Chỗ lưu:** `openspec/changes/archive/2026-12-19-p5-release-gate/evidence/visual/*.png` (≈ 28 MB) trên máy dev, **không commit**: phần prototype dựng từ `docs/PHASE-N.html` (không vào git) và bộ ảnh nặng. Thư mục được gitignore (`openspec/changes/**/evidence/`).
- **Dựng lại** (cần `docs/` cục bộ; :5173 và :4173 để yên):
  ```bash
  npm run build && npx vite preview --port 4174 --strictPort &
  APP_URL=http://localhost:4174 npm run compare        # cả hai khổ; thêm --probe để có computed styles
  mkdir -p openspec/changes/archive/2026-12-19-p5-release-gate/evidence/visual && cp test-results/visual/*.png openspec/changes/archive/2026-12-19-p5-release-gate/evidence/visual/
  kill %1
  ```
  Chạy sau `npx playwright test` (Playwright xoá `test-results/`).
- Khác biệt đã biết so với prototype (có từ các change Phase 5 trước, không do change này): Today hiện "Start today’s plan" + "Today’s plan" + On my own / With a grown-up thay cho thẻ Start đơn; header có nút âm thanh và người chơi.

## 8. Biên bản quyết định

| Mục | Trạng thái | Bằng chứng |
|---|---|---|
| Ứng viên, học liệu, schema | `1.0.0-rc.1`, build `a4a28448b30a`, tệp sao lưu `schemaVersion: 1` | `dist/asset-manifest.json`, mục 1 |
| Bộ kiểm tự động | Pass | Mục 1–2 |
| Dùng thật cùng bé | Chưa thử | Mục 5.4, 6 |
| Di chuyển và khôi phục dữ liệu | Chưa thử trên thiết bị thật | iP-7, HS-2, Srv-4 |
| **Quyết định** | **Not released** | |

Khi đạt: đổi thành "Released", ghi ngày, phiên bản `1.0.0`, commit có thể quay lại (commit trước đó), người kiểm.

| Vai trò | Tên | Ngày | Ký |
|---|---|---|---|
| Phụ huynh | | | |
| Người phát triển | | | |
