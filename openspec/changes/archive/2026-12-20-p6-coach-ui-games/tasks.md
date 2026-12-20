# Tasks

Trước khi áp: archive `p6-inventory-compat`, `p6-model-spike`, `p6-audio-recorder`, `p6-local-inference`, `p6-coverage-evaluation`. **Design inventory:** `design-inventory.md` (file này sở hữu; mọi change Phase 6 trỏ về). Mỗi task ghi ID inventory nó xây; task 9.2 kiểm không ID nào sót. Lệch: L1–L16 ở `design.md` (cần chủ dự án duyệt). Ảnh prototype: `design-shots/` (tạo lại: `node openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-shots.mjs`). Ước lượng 14–20 giờ.

## 1. Test trước (2 giờ)

- [x] 1.1 `src/speaking/testSeam.ts` (UI-D7) + `src/speaking/game/coachController.test.ts` đỏ (máy trạng thái §5.2: mọi cạnh, epoch mới khi đổi thẻ/người/ẩn trang; silence → `technical-error` không gọi ASR; 3 lần không verified → cờ gợi ý; mở ví dụ trước khi đạt → `hintBeforeAttempt`, sau khi đạt → giữ kết quả (C05); Skip → `skipped`; Audio issue không có Next) và `e2e/coach.spec.ts` đỏ (D06: vòng 5 thẻ với `__coachFakeAsr` có nhãn FAKE trong fixture; D07: chặng 7 Garden Quest 9 thẻ + Speak Like a Scientist + Resume; C05: hint trước/sau verified, retry, Save & exit, mở lại)

## 2. Giao diện nền Coach (1–2 giờ)

- [x] 2.1 `src/styles.css` `.p6` phần Coach (dựa trên `.p6` của 6.3, inventory G08–G17 đã có): `.scene`, `.picture` (+ `img`, `.colour`, `.big`, `.science`), `.question` h2, `.mic` + `.orb`, `.listen`, `.under`, `.controls`, `.feedback` (+ `.warm`, `.blue`, h3), `.heard`, `.wave` + `@keyframes wave` (`.7s ease-in-out infinite alternate`, `scaleY(.47)`, trễ `--d`), `.spinner` + `@keyframes spin .9s`, `aside.card` sticky, `.options`/`.option` (+ `.active`, b, span; min-height 48 — L15), `.divider`, `.grid`/`.game` (+ `.emoji`, b, p, `--tile`), `.wide`, `.stats`/`.stat`, `.table`/`.entry`/`.badge` (+ biến thể trạng thái), breakpoints 850/470 cho các phần trên; trạng thái S27 (hover/pressed/focus/disabled, giảm chuyển động tắt sóng/spinner/transition)

## 3. Khu Coach và Speaking home (2 giờ)

- [x] 3.1 `src/screens/Coach.tsx`: màn `coach` trong `App.tsx`, thanh nav (inventory G02: 4 nút, `.active`, `aria-current="page"`, `aria-label="Main navigation"`), "For parents"/"Setup" qua cổng (L2)
- [x] 3.2 Speaking home (inventory H01–H12, S22): tag "Speaking garden", "Let’s talk, {name}!", "Practise a few cards. Speak, listen and try again.", "⚙ Speaking setup", khối "Continue speaking" + "Card {n} of 5 · {group}" + "Continue →" (UI-D3), lưới 5 ô theo đúng emoji/chữ/màu nền của prototype + ô "Talk to Me" và nút "All 27 speaking decks" (L5); `src/speaking/game/games.ts` + test (pool từng trò, vòng 5 thẻ xác định, Speaking Challenge = 9 thẻ Quest)

## 4. Thẻ Coach (5–7 giờ)

- [x] 4.1 `src/speaking/game/coachController.ts` (UI-D4) xanh với test 1.1; nối `startCapture` → `prepareAudio`/`quality` → `asrClient.transcribe` → `evaluate` + `policy` → `feedback`; một thẻ nhiều `stepId` → một kết quả
- [x] 4.2 `src/screens/CoachCard.tsx` bố cục và Ready (inventory P01–P18, P42 thật, P44, B06, S01–S03, S17): tag nhóm, "Card {n} of {N}", tag "Local speaking coach"/"Speak together", `.meter` progressbar "Card position", tranh/ô màu/chữ lớn/🌱 (alt "Illustration for the speaking question", ô màu `role="img" aria-label="Colour swatch"`), "🔊 Listen to the question" (giọng English cục bộ, en-GB trước, rate .86, cancel trước khi nói), câu hỏi gốc, "When you are ready, tap the microphone.", "🎙️ Tap to speak", "Speak together"; Ready together: "Speak together. Say your answer to a grown-up.", "I have spoken", "Use AI coach" / "Open speaking setup" (L2); aside "Your cards" · "Choose a card." + danh sách thẻ `.option` (L10) + ghi chú phát âm nguyên văn
- [x] 4.3 Listening và Checking (inventory P19–P30, S04, S05): `.feedback.warm role="status"`, tag "● Listening…" (L6), sóng 10 vạch đúng chiều cao/màu/animation nhân mức micro + đồng hồ đếm lên (L7), "Speak slowly and clearly.", "✓ Done speaking", "Cancel"; Checking: h2 "Checking your answer…", `.feedback.blue`, spinner + "Local speaking coach", "Your voice stays on this device." (L6), "Cancel"; "Skip card" tắt trong hai trạng thái
- [x] 4.4 Feedback (inventory P31–P39, P41, G19, B03, S06–S16): khối theo trạng thái (lớp màu), tag có ★ khi verified, tên trạng thái "Verified/Keep practising/Try again/Needs a check/Parent check/Audio issue", tiêu đề + lời từ catalog (6.4), "I heard" + chữ thật chỉ thẻ an toàn (UI-D6, L8), "🔊 Hear myself" (phát lại bản mới nhất), "Show an example"/"Hide example", khối "One example" + ví dụ + "🔊 Listen to the example", "Try again"/"Next →" đổi `.primary`/`.secondary` theo verified, không Next khi Audio issue, "Speak together" khi Needs a check/Audio issue, dòng trạng thái `aria-live` (L9); chữ render bằng text
- [x] 4.5 Chân thẻ và vòng (inventory P40, B04, B05, S6): "Save & exit" (ở Feedback lưu rồi về Speaking home; ở Listening/Checking hủy rồi về), "Skip card" (lưu skipped, sang thẻ), thẻ cuối → tóm tắt, vị trí về 1; `speakingAdapter` commit `…:speak:{attemptId}`, `…:draft:speak-{roundId}`, bản ghi vòng `mode: 'speaking'` (UI-D5); lỗi lưu → "Not saved. Ask a grown-up to free some space or export a backup."; reload → Ready của thẻ đang làm

## 5. Round finished (1 giờ)

- [x] 5.1 `src/screens/CoachSummary.tsx` (inventory S1–S5, S18): tag "Round finished", "Well done, {name}! 🌱", "You practised speaking. Every try helps you learn.", 3 ô "Verified by AI / To practise / Needs a check", dòng "AI-verified answers: {v} of {a} checked · {s} skipped. Pronunciation: Not available in this version." (hoặc "Not assessed"), "Play again", "Review my cards" (cổng → Speaking report, L2), "Home"; test vitest theo §6.3 (2 verified, 1 partial, 1 uncertain, 1 skipped → "2 of 3 checked · 1 skipped"; lỗi micro không vào mẫu số) (C06)

## 6. Coach preview (2–3 giờ)

- [x] 6.1 `src/screens/CoachPreview.tsx` main (UI-D1; inventory P43, P41 bản preview, R01/R03/R12/R13/R14 bản preview, U01/U03/U07–U10/U14 bản preview, U20, B07, B09, B10): 5 thẻ mẫu cùng id với bank (P6-01, P2C-01, P5M-02, PC1-04, PC3-04) và dữ liệu prototype (`good/partial/wrong/hint/correct`, PC3-04 manual), "Review controls" + "Example response" (5 lựa chọn `aria-pressed`, tắt khi Checking), hẹn giờ 650 ms có token, chữ nguyên văn mọi màn (home/play/parent/setup/summary), kết quả bộ nhớ theo người chơi, "Clear demo results"; nút "Open coach preview" trong Setup (U20, L14)
- [x] 6.2 Khung preview (inventory G01, G03, G04, G05, G20): header P6 (ô 🌱 49 px, "Little *Explorer*", nav, pill avatar + select "Demo player" người chơi gia đình), thanh báo "Design preview · Simulated speech and results. No microphone access, AI model, or saved personal data.", footer "Little Explorer · Local AI Speaking Coach · Phase 6 review", brand = "Exit coach preview" (L1); `e2e/coach-preview.spec.ts`: không `getUserMedia`, không request `/models/`, localStorage không đổi sau một vòng preview, mọi chữ của `design-shots/index.txt` có trên màn tương ứng

## 7. Lối vào (2 giờ)

- [x] 7.1 Learn → Speaking (`Practice.tsx`, A1): deck Speaking có "Speak with Little Explorer" / "Speak together" khi `coachAvailable()`; "Speak together" = luồng Phase 3 nguyên vẹn; Science "Speak Like a Scientist" có "Speak with AI" (A2, cùng item PC, không ghi lịch sử hai lần)
- [x] 7.2 Home/Today (`today.ts`, `Today.tsx`, A3): "Continue speaking" khi có `draft:speak-*`, "Review speaking" khi có thẻ partial/retry/uncertain; flag/consent tắt → không CTA AI; test `src/today.test.ts`
- [x] 7.3 Garden Quest chặng 7 (`Stage.tsx`, A4): khi Coach bật, mỗi thẻ có thẻ Coach (bố cục P6) và đổi tay/AI giữa thẻ; điểm chặng, seed, "Rated by Parent" giữ nguyên (§1.3); test: Quest vẫn 43 English + 30 Science, 8 Try It Out, 9 Speaking

## 8. Lỗi và fallback (1–2 giờ)

- [x] 8.1 Khối lỗi (A5): từ chối quyền/không micro → "Microphone is off." + "Ask a grown-up to allow the microphone." + "Try again"/"Speak together" (A02); model thiếu/lỗi/cache bị xoá → "Speaking coach is getting ready." + "You can speak together while we get it ready." + "Speak together"; thiếu bộ nhớ → "This device needs a lighter model." + "Speak together"; trình duyệt không hỗ trợ → "Speaking coach is not available in this browser." + "Speak together"; không giọng English cục bộ → dòng trạng thái + câu hỏi vẫn hiện chữ (D04); mọi khối có đường quay lại; test e2e từng nhánh bằng stub

## 9. So ảnh và kết thúc (2 giờ)

- [x] 9.1 `scripts/compare-screens.mjs` (UI-D8): thêm các màn `p6-*` (preview, khớp 1:1) và `p6-*-real`; `npm run compare -- p6-home p6-ready p6-ready-together p6-ready-setup p6-recording p6-checking p6-verified p6-verified-example p6-partial p6-partial-example p6-retry p6-uncertain p6-technical p6-parent-check p6-together-done p6-summary --mobile --probe` → preview không khác (trừ phông hệ thống), bản `-real` chỉ khác ở L1, L6–L11; ghi bảng kết quả vào "Quyết định khi áp"
- [x] 9.2 Kiểm inventory: chạy lại `design-shots.mjs`; với từng ID G/H/P/S/R/U/B của `design-inventory.md` ghi "có ở <màn/selector>" hoặc "lệch Lx" vào cột mới "Đã kiểm" (R/U do 6.3/6.6 xây thì ghi change đó); không ID nào trống
- [x] 9.3 Khả năng truy cập: 390×844, 320×640, 820×1180 (Chromium + WebKit) không tràn, mọi nút ≥ 48 px, Tab đi hết thẻ với viền focus, `role="status"` đọc trạng thái, chữ đi kèm màu/icon, giảm chuyển động tắt sóng (D01, D02)
- [x] 9.4 `CLAUDE.md`: Where things are (`src/speaking/`, `src/screens/Coach*.tsx`), Matching the design (màn `p6-*`, preview); `npm test`, `npm run build`, `npm run e2e` xanh

## 10. Thủ công

Hai task dưới là việc thủ công của chủ dự án (iPad thật với bé; duyệt lệch L1–L23), để trống khi archive; `p6-verification-pilot` ký ở `acceptance.md`.

- [ ] 10.1 **Thủ công (D06):** trên iPad thật, bé tự làm một vòng 5 thẻ với Coach (người lớn chỉ quan sát): tự bấm được nút, hiểu phản hồi, tới được tóm tắt; ghi thời gian, chỗ bé lúng túng vào `design.md` "Quyết định khi áp"
- [ ] 10.2 **Thủ công:** chủ dự án xem Coach preview và chế độ thật, duyệt hoặc sửa từng lệch L1–L23
