# Tasks

Change 3/3 sửa giao diện. Trước khi áp: archive `p5-visual-theme` và `p5-visual-shell`. Áp trước `p5-backup-restore`, `p5-device-offline`, `p5-release-gate`. Ước lượng 24–30 giờ. Checklist: `../archive/2026-12-19-p5-visual-theme/audit.md` (dòng ghi "screens x.y"). Mỗi task: thêm màn vào `scripts/compare-screens.mjs`, chạy `npm run compare -- <màn> --probe` ở 1280×900 và 390×844, đối chiếu với ảnh prototype nêu trong task và giá trị computed của audit mục 3–4 / Phụ lục A nhóm tương ứng.

## 1. Ảnh tham chiếu còn thiếu (1–2 giờ)

- [ ] 1.1 Luồng "fill" trong `compare-screens.mjs` (D1) cho PHASE-1 (15/15 → Review my answers → Finish → kết quả → My results) và PHASE-2 Science Mini Test (30/30 → Finish test → kết quả → Review); xác nhận: `test-results/visual/` có `p1-result`, `p1-history`, `p2-result`, `p2-check` (hoặc log ghi bước dừng); bổ sung ảnh/giá trị vào `../archive/2026-12-19-p5-visual-theme/audit.md` hàng S14 nếu change trước đã archive thì ghi vào `design.md` của change này mục "Ảnh kết quả"

## 2. Khung chặng và từng dạng trò (8–10 giờ)

- [ ] 2.1 Khung chặng (D2; audit S10, S12; nhóm `.board/.nums/.num/.work/.side/.bottom/.taskhead/.example/.prompt`): dòng đầu một hàng, `.nums` tròn 48px, cột `.side` 245px, hàng chân; cuộn tới câu hiện tại trên mobile (`scrollIntoView`, không smooth khi giảm chuyển động); xác nhận: `npm run compare -- game-match test-mini quest-stage` với PHASE-1 `p1-d-03`, PHASE-2 `p2-d-21`, PHASE-4 `p4-d-05`; probe `.num` hiện tại nền `rgb(25, 57, 88)`, `.work` `grid-template-columns` có 245px ở 1280; `e2e/interactions.spec.ts`, `e2e/tests.spec.ts` xanh
- [ ] 2.2 Discovery Garden 4 trò (D3; audit mục 7 hàng Listen and Match…Label the Plant; nhóm `.choice/.dot/.truck/.paint/.tile/.slots/.plant`): lưới tên 2 cột, chấm hotspot tròn ink 36px trong vùng 48px, ô màu tròn, ô chữ 64×70, ô nhãn có số; xác nhận: `npm run compare -- game-match game-colour game-spell game-label` với PHASE-1 `p1-d-03..10` (cả trạng thái sau khi chọn); probe hotspot hover `scale(1.07)`, `.dot.picked` vòng `#ffbf39`; quét 390×844: mọi hotspot ≥ 48×48; `e2e/garden.spec.ts`, `e2e/interactions.spec.ts` xanh
- [ ] 2.3 Dạng trò của đề và quest (choice, living/non-living, write, missing letters, sentence tiles, tick/cross, YES/NO; nhóm `.answerOpt/.choices/.tile`): tranh lớn giữa khối `#f5f9fc`, `.answerOpt` dưới tranh (`current` `#224a78`); xác nhận: `npm run compare -- test-mini test-m1-reading quest-tick quest-yesno` với PHASE-2 `p2-d-21..24`, PHASE-4 `p4-d-05..07`; `e2e/tests.spec.ts`, `e2e/exam.spec.ts`, `e2e/quest.spec.ts` xanh
- [ ] 2.4 Thanh nghe và đồng hồ (D8; nhóm `.player/.track/.clock/.timer`): xác nhận: `npm run compare -- test-m1-listening` với PHASE-2 `p2-d-05` (thanh xám bo tròn, nhãn "Full recording · …", pill "No timer" trên hàng đầu); bản "40 min" hiện pill `mm:ss`; `e2e/exam.spec.ts` (audio, timer) xanh

## 3. Hộp thoại và kết quả (4–5 giờ)

- [ ] 3.1 Get ready (audit S11; nhóm `.ready/.modes`): bảng phần/số câu, nút chế độ phân đoạn, "Test my sound" `.listen`, "Start test" `.action`; xác nhận: `npm run compare -- tests-ready tests-ready-mini` với PHASE-2 `p2-d-03`, `p2-d-19`; `e2e/tests.spec.ts` (Get ready không tạo bản nháp) xanh
- [ ] 3.2 Check your work + xác nhận nộp (audit S13): dòng `.flat` có "x/N" bên phải, "Finish test ✓", "Back to test"; xác nhận: `npm run compare -- test-check` với PHASE-2 `p2-d-10`; `e2e/results.spec.ts` xanh
- [ ] 3.3 Kết quả + My results (audit S14; nhóm `.summary/.score/.result/.history/details`): xác nhận: `npm run compare -- result-discovery result-mini history` với ảnh của task 1.1 và PHASE-2 `p2-d-27`; probe `.score` 44px `rgb(0, 131, 97)`; `e2e/results.spec.ts`, `e2e/progress.spec.ts` xanh

## 4. Practice (5–6 giờ)

- [ ] 4.1 Hộp chọn lượt (D4, spec `practice-round` "Chọn lượt"): xác nhận: `npm run compare -- practice-rounds` với PHASE-3 `p3-d-04`; `e2e/practice.spec.ts`: PW01 → dialog "Animals" có 3 dòng "Start"; Escape → tiêu điểm ở thẻ Animals, không có khóa `draft:practice-` mới; E7 mở thẳng thẻ
- [ ] 4.2 Thẻ nói và thẻ đóng (D5; audit S16; nhóm `.play/.visual/.say/.model/.rate/.levels/.feedback`): xác nhận: `npm run compare -- practice-speak practice-speak-example practice-closed` với PHASE-3 `p3-d-03`, `p3-d-05`, `p3-d-06`, `p3-d-07` (1280: tranh trái; 390: tranh trên); `e2e/practice.spec.ts` (tiêu điểm chuyển tới thẻ mới, phản hồi qua vùng thông báo) xanh
- [ ] 4.3 Kết quả lượt luyện + Progress: theo kiểu kết quả của task 3.3 và bảng PHASE-4 `p4-d-11`; xác nhận: `npm run compare -- practice-result practice-progress`; `e2e/progress.spec.ts` xanh

## 5. Quest, ôn, Report, My garden (4–5 giờ)

- [ ] 5.1 Chặng quest tự chấm + Try It Out / Speaking (audit S17; nhóm `.oral/.seal`): khối "With a grown-up" bên phải, "Show an example", "Skip this card"; hộp chốt chặng; kết quả chặng; xác nhận: `npm run compare -- quest-stage quest-lab quest-speaking quest-seal` với PHASE-4 `p4-d-05`, `p4-d-08`, `p4-d-09`; `e2e/quest.spec.ts` xanh
- [ ] 5.2 My review list (audit S18; nhóm `.queue`): trạng thái trống có hoa + chữ hiện có; xác nhận: `npm run compare -- review` với PHASE-4 `p4-d-10`; `e2e/review.spec.ts` xanh
- [ ] 5.3 Report (D7; audit S19): xác nhận: `npm run compare -- report` với PHASE-4 `p4-d-11` (3 ô màu, "Stage history" có icon); chữ "No quest results yet." giữ; `e2e/hub.spec.ts` (Quest report) xanh
- [ ] 5.4 My garden (D7; audit S20): luống với `seedIcon`, tổng `flowerIcon`/`trophyIcon`; xác nhận: so ảnh với thẻ My garden của PHASE-4 `p4-d-02` (icon, màu ô `#f5f9fc`/`#ffeceb`/`#fff4d9`); `e2e/quest.spec.ts` (My garden, reduced motion không có animation) xanh

## 6. Cổng và Parent Hub (4–5 giờ)

- [ ] 6.1 Cổng theo PHASE-5 (audit S21; nhóm `#gate/.field`): kicker "For parents", tiêu đề, ô nhập rộng, "Open Parent Hub" gradient; chữ câu hỏi và lỗi giữ theo spec; xác nhận: `npm run compare -- gate` với PHASE-5 `p5-d-03`; `e2e/hub.spec.ts` (đúng/sai, Escape) xanh
- [ ] 6.2 Hub thanh mục + bảng (D6, spec `parent-hub` "Các mục của Hub", "Mục dùng lại màn sẵn có", "Hỏi lại cổng"; nhóm `.side/.panel/.metric/.callout`): "Child home", mục có emoji, `aria-current="page"`, đầu bảng; Overview/Review plan/Results/Practice progress/Quest report/About trong bảng; nền `home`; xác nhận: `npm run compare -- hub-overview hub-plan hub-results` với PHASE-5 `p5-d-04`, `p5-d-06`, `p5-d-07`, `p5-d-12`, `p5-d-14`, `p5-d-15`; probe `.side button[aria-current]` nền `rgb(225, 246, 234)` và `box-shadow` `inset 4px 0 0 rgb(11, 152, 115)`; `e2e/hub.spec.ts` cập nhật locator ("Child home", thanh mục), giữ mọi assertion; ca mới: đổi mục không hỏi lại cổng; chưa chọn hồ sơ → mở ở Settings, chỉ 2 mục
- [ ] 6.3 Settings dạng dòng (audit S23; nhóm `.setting`): xác nhận: `npm run compare -- hub-settings` với PHASE-5 `p5-d-11`; `e2e/hub.spec.ts` (cỡ chữ, Reduce motion, âm hiệu ứng) xanh; 390×844: thanh mục cuộn ngang trong hàng, trang không cuộn ngang

## 7. Kiểm tổng (2 giờ)

- [ ] 7.1 Quét mọi màn của ba change ở 390×844 và 360×740: không cuộn ngang, mọi nút ≥ 48×48 (`e2e/theme.spec.ts` mở rộng danh sách màn); `npm run compare` cho toàn bộ danh sách màn và rà từng cặp ảnh; đánh dấu mọi dòng của `../archive/2026-12-19-p5-visual-theme/audit.md` (hoặc bản trong `openspec/changes/archive/`) đã sửa hoặc ghi lý do lệch có chủ đích; xác nhận bằng danh sách ảnh và output e2e
- [ ] 7.2 Cập nhật `CLAUDE.md`; chạy `npm test`, `npm run build`, `npm run e2e` (Chromium + WebKit) đều xanh; xác nhận bằng output lệnh
