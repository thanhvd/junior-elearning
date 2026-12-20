# Design inventory — `docs/PHASE-6.html`

Danh mục **mọi** màn, trạng thái, phần tử, nút, chữ, icon, hiệu ứng và trạng thái hover/pressed/focus của prototype Phase 6, mỗi mục trỏ tới task xây nó. Không mục nào bỏ trống cột "Xây ở". Dùng chung cho cả 9 change `p6-*`; mọi `tasks.md` của Phase 6 trỏ về file này.

- Nguồn: `docs/PHASE-6.html` (91 KB, một `<style>`, một `<script>`; dữ liệu `cards`, `players`, các hàm `draw*`). Đã mở bằng Playwright (file://) và bấm qua mọi màn/trạng thái: 83 ảnh trong `design-shots/` (gitignored, tạo lại bằng `node openspec/changes/p6-coach-ui-games/design-shots.mjs`; `design-shots/index.txt` ghi chữ của từng ảnh). Khung: 1280×900, 820×1180, 390×844, 320×640, và giảm chuyển động.
- Viết tắt change: **IC** `p6-inventory-compat` · **MS** `p6-model-spike` · **AR** `p6-audio-recorder` · **LI** `p6-local-inference` · **CE** `p6-coverage-evaluation` · **UI** `p6-coach-ui-games` · **HP** `p6-history-parent-hub` · **VP** `p6-verification-pilot` · **PR** `p6-pronunciation-research`. "UI 4.2" = task 4.2 của `p6-coach-ui-games/tasks.md`.
- **Hai chế độ hiển thị** (quyết định UI-D1, xem `p6-coach-ui-games/design.md`): *Coach preview* (Parent Hub → Local Speaking Coach → "Open coach preview") dựng lại prototype **nguyên văn**, kể cả chữ "simulated", bảng "Review controls" với "Example response", thanh báo "Design preview", footer, chọn người chơi demo; kết quả giả chỉ ở bộ nhớ, không mở micro, không tải model, không ghi gì. *Chế độ thật* dùng cùng component; chỗ nào prototype nói về bản xem trước/giả lập thì đổi chữ cho đúng sự thật — từng chỗ được liệt kê ở cột "Chế độ thật" và trong "Lệch so với design (cần user duyệt)" của `p6-coach-ui-games/design.md` (L1–L16).
- Số lượng: **6 màn** (Speaking home, Play, Round finished, Speaking report, Setup, khung chung) · **27 trạng thái** (S01–S27) · **128 phần tử/hành vi** (G01–G20, H01–H12, P01–P44, S1–S6, R01–R16, U01–U20, B01–B10). Mỗi mục đều có ánh xạ.

## Trạng thái (S01–S27) và ảnh

| ID | Màn · trạng thái | Ảnh (`design-shots/`) | Xây ở | So ảnh (`npm run compare`) |
|---|---|---|---|---|
| S01 | Play · Ready, AI sẵn sàng | 01, 06, 18, 24, 30, 36 | UI 4.2 | `p6-ready` |
| S02 | Play · Ready, Speak together (chọn tay) | 42, 45 | UI 4.2 | `p6-ready-together` |
| S03 | Play · Ready, AI chưa bật / model chưa sẵn → "Open speaking setup" | 54, 56 | UI 4.2 | `p6-ready-setup` |
| S04 | Play · Listening (recording), Skip bị tắt | 07, 46 | UI 4.3 | `p6-recording` |
| S05 | Play · Checking, các lựa chọn "Example response" bị tắt | 08, 47 | UI 4.3 | `p6-checking` |
| S06 | Play · Feedback Verified | 09, 19, 25, 31 | UI 4.4 | `p6-verified` |
| S07 | Play · Feedback Verified + ví dụ mở | 10 | UI 4.4 | `p6-verified-example` |
| S08 | Play · Feedback Keep practising (partial) | 11, 20, 26, 32 | UI 4.4 | `p6-partial` |
| S09 | Play · Feedback partial + ví dụ mở | 12 | UI 4.4 | `p6-partial-example` |
| S10 | Play · Feedback, đã bấm "Listen to the example" (dòng trạng thái) | 13 | UI 4.4 | — (dòng chữ, e2e) |
| S11 | Play · Feedback, đã bấm "Hear myself" (dòng trạng thái) | 14 | UI 4.4 | — (e2e) |
| S12 | Play · Feedback Try again (retry) | 15, 21, 27, 33 | UI 4.4 | `p6-retry` |
| S13 | Play · Feedback Needs a check (uncertain) + "Speak together" | 16, 22, 28, 34, 40 | UI 4.4 | `p6-uncertain` |
| S14 | Play · Feedback Audio issue (technical), không có Next | 17, 23, 29, 35, 41 | UI 4.4 | `p6-technical` |
| S15 | Play · Feedback Parent check (thẻ manual PC3-04) | 37, 38, 39 | UI 4.4 | `p6-parent-check` |
| S16 | Play · Feedback Parent check sau "I have spoken" | 43 | UI 4.4 | `p6-together-done` |
| S17 | Play · Ready, đã bấm "Listen to the question" | 44 | UI 4.2 | — (e2e) |
| S18 | Round finished (tóm tắt vòng) | 49 | UI 5.1 | `p6-summary` |
| S19 | Speaking report · trống | 05, 60, 61 | HP 3.2 | `p6-report-empty` |
| S20 | Speaking report · có hàng thẻ | 50 | HP 3.2 | `p6-report` |
| S21 | Speaking report · phụ huynh đã chọn mức | 51 | HP 3.3 | `p6-report-marked` |
| S22 | Speaking home | 02, 52 | UI 3.2 | `p6-home` |
| S23 | Setup · bật, Base, Ready | 03, 04 | LI 7.1 | `p6-setup` |
| S24 | Setup · tắt | 53 | LI 7.1 | `p6-setup-off` |
| S25 | Setup · chọn Tiny, chưa tải | 55, 58 | LI 7.2 | `p6-setup-tiny` |
| S26 | Setup · Tiny Ready / người chơi khác | 57, 59 | LI 7.2 | `p6-setup-ready` |
| S27 | Hover / focus / pressed / giảm chuyển động; khung 820, 390, 320 | 62–83 | LI 7.0, UI 2.1, VP 2.4 | `--mobile --probe` cho mọi màn trên |

## Khung chung (G)

| ID | Phần tử | Giá trị / chữ nguyên văn | Xây ở | Chế độ thật |
|---|---|---|---|---|
| G01 | Brand trong header: ô 🌱 49×49, nền trắng, viền 2px `#e3f2e5`, bo 16, bóng `0 4px 0 #b8e6da`; "Little *Explorer*" 25px/950, chữ em `--green` | — | UI 6.2 (preview) | Giữ header sẵn có của app (logo = Home) — **L1** |
| G02 | Thanh nav 4 nút pill: "Speaking", "Play", "For parents", "Setup"; nền trắng viền `#eef5f5`; nút đang mở `.active` nền `#dff6e9`, chữ `#076344`, viền `#a7dcca`, `aria-current="page"`; `aria-label="Main navigation"` | Speaking · Play · For parents · Setup | UI 3.1 | Thanh nav của khu Speaking Coach, ngay dưới header app; "For parents" và "Setup" qua cổng phụ huynh — **L2** |
| G03 | Pill người chơi: avatar tròn 35px nền `#e4efd7` (🐰), `<select aria-label="Demo player">` Maya/Alex, nền trắng viền `#d8e8ed` bo 40 | Maya / Alex | UI 6.2 | Preview: select liệt kê người chơi của gia đình (kết quả giả riêng từng người); thật: chip người chơi sẵn có của app — **L3** |
| G04 | Thanh báo dưới header: nền `#f1fbff`, viền `#c2dbe8`, bo 14, 13px, giữa | "**Design preview** · Simulated speech and results. No microphone access, AI model, or saved personal data." | UI 6.2 | Chỉ ở preview — **L4** |
| G05 | Footer 13px `#647c87` | "Little Explorer · Local AI Speaking Coach · Phase 6 review" | UI 6.2 | Chỉ ở preview — **L4** |
| G06 | Nền trang `linear-gradient(162deg,#b8e9ff 0,#edfaff 48%,#fff8dc 100%)` fixed | — | LI 7.0 | Lớp `.p6` trên các màn Coach |
| G07 | Token `--ink #193958 --soft #547188 --green #087e5b --leaf #08a979 --mint #e1f7ef --border #d5e7e7 --sky #d9f5ff --gold #ffc44e --radius 24px`; chữ `600 17px/1.5 ui-rounded,"Avenir Next","Trebuchet MS",system-ui`; h1 `clamp(28px,4vw,44px)`, h2 `clamp(24px,3vw,34px)`, h3 20px, letter-spacing −.035em | — | LI 7.0 | như design |
| G08 | Nút gốc: min-height 48, bo 16, padding 9/17, 800, nền `#f2f7fa`, `transition: transform .14s, background .14s`; **hover** `brightness(.97)` + `translateY(-1px)`; **pressed** `translateY(1px)`; **disabled** opacity .45, cursor default; **focus-visible** `outline: 3px solid #3473d1; outline-offset: 3px` (cả select) | — | LI 7.0 | như design; probe `rest/hover/active` |
| G09 | `.primary` gradient `#10af7f→#07956c`, chữ trắng, bóng `0 4px 0 #067753`, min-height 56, 19px | — | LI 7.0 | như design |
| G10 | `.secondary` nền `#f1faf7`, chữ `#0b7758`, viền `#cfe8dd`; `.plain` nền trắng viền `#d8e5ec`; `.danger` nền `#fff0e9` chữ `#a7442d` viền `#f0d2c3` (có trong CSS, prototype không gắn vào phần tử nào) | — | LI 7.0 | `.danger` có trong CSS như design, không gắn phần tử (giống prototype) |
| G11 | `.tag` pill 13px/850 nền `#e2f7ed` chữ `#106945`; `.tag.warm` `#fff3d8/#825a08`; `.tag.blue` `#e7f3fd/#28618b` | — | LI 7.0 | như design |
| G12 | `.card` nền trắng, viền `#dcebea`, bóng `0 6px 0 #cce7df90, 0 15px 34px #2b667412`, bo 24, padding 24; `.subtle` nền `#f7fbfc` viền `#dfedf0` bo 17 padding 14; `.small` 14px | — | LI 7.0 | như design |
| G13 | Bố cục `.layout` lưới `minmax(0,1fr) minmax(245px,300px)` gap 20; `aside.card` sticky top 12, padding 19, bóng `0 3px 0` | — | LI 7.0 | như design |
| G14 | `.meter` cao 9, nền `#e6f0f2`, thanh `--leaf`, `transition: width .2s` | — | LI 7.0 | như design |
| G15 | ≤ 850 px: header xuống dòng, nav thành hàng 3 rộng 100%, bố cục 1 cột, scene 1 cột, tranh min 170 / max 250 (ảnh 200), aside tĩnh, h2 30px, thanh báo lề 14 | — | LI 7.0 | như design; e2e 820 px |
| G16 | ≤ 470 px: header padding 14/12/9, brand 20px, ô lá 40px/24px, nút nav padding 8/12 14px, select 95px 14px, main padding 14/12/30, card padding 17, `.grid`/`.stats` 1 cột, scene gap 14, h2 27px, controls trái, `.setting`/`.entry` căn trên | — | LI 7.0 | như design; e2e 390/320 px |
| G17 | `prefers-reduced-motion: reduce` → tắt mọi animation/transition | — | LI 7.0 | thêm: cài đặt "Motion" của app (`data-motion="reduce"`) cũng tắt (CLAUDE.md) |
| G18 | `pagehide` → `endPending()` (hủy hẹn giờ, `speechSynthesis.cancel()`) | — | AR 2.4, LI 3.3 | thật: dừng micro, hủy suy luận, dừng TTS/phát lại khi `pagehide`/ẩn trang (A10) |
| G19 | `esc()` thoát HTML cho mọi chữ động | — | UI 4.4 | React render text, không `dangerouslySetInnerHTML` cho transcript (§7.4) |
| G20 | `<html lang="en-GB">`, tiêu đề tab "Little Explorer · Local Speaking Coach — Design preview" | — | UI 6.2 | app giữ `lang="en-GB"` và tiêu đề sẵn có — **L4** |

## Speaking home (H) — trạng thái S22

| ID | Phần tử | Chữ / giá trị | Xây ở | Chế độ thật |
|---|---|---|---|---|
| H01 | Tag | "Speaking garden" | UI 3.2 | như design |
| H02 | h1 (margin-top 10) | "Let’s talk, {name}!" | UI 3.2 | như design |
| H03 | Dòng phụ | "Practise a few cards. Speak, listen and try again." | UI 3.2 | như design |
| H04 | Nút `.secondary` | "⚙ Speaking setup" → Setup | UI 3.2 | qua cổng phụ huynh — **L2** |
| H05 | Khối `.subtle .between`: b "Continue speaking", small "Card {n} of 5 · {group}", nút `.primary` "Continue →" | — | UI 3.2 | số thẻ thật của vòng đang dở (bản nháp); không có vòng dở → cùng khối, trỏ thẻ 1 của vòng kế tiếp (UI-D3) |
| H06 | Lưới `.grid` 2 cột, ô `.game` bo 20, nền `--tile`, viền `#cfebe0`, padding 20, min-height 142, emoji 42px, b 19px, p 14px | — | UI 3.2 | như design |
| H07 | Ô 🖼️ "Picture Detective" · "Look at a picture and say a sentence." · `#edf8ff` | — | UI 3.2 | vòng từ PW, P3, P5D, P6 (§3.5) |
| H08 | Ô 🎨 "Colours & Numbers" · "Say the colour you see." · `#fff6de` | — | UI 3.2 | vòng từ P2C, P2N, P2T |
| H09 | Ô 🦜 "Repeat After Me" · "Listen and practise words and plurals." · `#f6efff` | — | UI 3.2 | P5B, P5M, PW (nghe mẫu rồi nói) |
| H10 | Ô 🔬 "Little Scientist" · "Explain light, water and more." · `#e5f6ef` | — | UI 3.2 | PC1–3 |
| H11 | Ô 🏅 "Speaking Challenge" · "A mix of review cards." · `#fff6de` | — | UI 3.2 | 9 thẻ Speaking của Garden Quest hiện tại (§3.5) |
| H12 | Ghi chú small | "Full implementation also includes scripted Talk to Me rounds and all 27 speaking decks." | UI 3.2 | Preview: nguyên văn. Thật: thêm ô 💬 "Talk to Me" (P1, P4, P4R) cùng kiểu `.game`, và ghi chú thành nút "All 27 speaking decks" mở tab Speaking của Practice Garden — **L5** |

## Play (P)

| ID | Phần tử | Chữ / giá trị | Xây ở | Chế độ thật |
|---|---|---|---|---|
| P01 | Đầu thẻ `.between`: tag {group} | vd "Picture Detective" | UI 4.2 | tên trò chơi / nhóm của thẻ |
| P02 | small (margin-top 7) | "Card {n} of {N}" | UI 4.2 | như design |
| P03 | Tag xanh dương phải | "Local speaking coach" / "Speak together" | UI 4.2 | như design |
| P04 | Thanh tiến độ `.meter` margin-top 12, `role="progressbar" aria-label="Card position" aria-valuenow/min/max` | — | UI 4.2 | như design |
| P05 | Scene lưới 2 cột gap 24, margin-top 22 | — | UI 4.2 | như design |
| P06 | Khung tranh `.picture`: nền `#fffaf0`, viền 2px `#f4ead7`, bo 22, min-height 240, padding 20; ảnh max-height 270 | alt "Illustration for the speaking question" | UI 4.2 | ảnh thẻ từ dữ liệu; alt chung như design (không lộ đáp án, §6.5) |
| P07 | Ô màu `.colour` 130×130, viền trắng 8px, bóng `0 0 0 2px #e9dad4`, bo 25, `role="img" aria-label="Colour swatch"` | — | UI 4.2 | màu `swatch` của thẻ P2C |
| P08 | Khối chữ lớn `.big` 84px/950 `#168461` | vd "a foot" | UI 4.2 | trường `big` của thẻ |
| P09 | Khối khoa học `.science` 80px, `aria-hidden` | 🌱 | UI 4.2 | thẻ PC không có tranh |
| P10 | Ready: nút `.listen` (nền `#eaf6ff`, chữ `#1d608b`, viền `#d5e9f9`, căn trái) | "🔊 Listen to the question" | UI 4.2 | đọc câu hỏi bằng giọng English cục bộ (B06) |
| P11 | Ready: h2 câu hỏi `clamp(26px,3.15vw,38px)` | vd "Say one or two sentences." | UI 4.2 | `prompt` gốc của thẻ |
| P12 | Ready (AI): dòng | "When you are ready, tap the microphone." | UI 4.2 | như design |
| P13 | Ready (AI): nút `.primary.mic` min-height 76, bo 22, 22px, quả cầu `.orb` 43px viền `#ffffff8a` nền `#ffffff22` | "🎙️ Tap to speak" | UI 4.2 | xin quyền micro ở lần chạm này (A01) |
| P14 | Ready (AI): nút `.secondary` | "Speak together" | UI 4.2 | sang chế độ nói cùng người lớn |
| P15 | Ready (together): `.subtle.small` | "Speak together. Say your answer to a grown-up." | UI 4.2 | như design |
| P16 | Ready (together): nút `.primary.mic` | "I have spoken" | UI 4.2 | như design → S16 |
| P17 | Ready (together, AI sẵn): nút `.secondary` | "Use AI coach" | UI 4.2 | như design |
| P18 | Ready (AI chưa sẵn): nút `.secondary` | "Open speaking setup" | UI 4.2 | qua cổng phụ huynh — **L2** |
| P19 | Listening: h2 câu hỏi | — | UI 4.3 | như design |
| P20 | Listening: khối `.feedback.warm` `role="status"` | — | UI 4.3 | như design |
| P21 | Listening: tag warm | "● Listening… (simulated)" | UI 4.3 | Preview nguyên văn; thật "● Listening…" — **L6** |
| P22 | Listening: sóng `.wave` cao 52, 10 vạch rộng 6, bo 5, `#eb7955`, cao `12,27,44,33,17,48,31,41,25,12`px, `animation: wave .7s ease-in-out infinite alternate` (về `scaleY(.47)`), trễ `i×.08s`, `aria-hidden` | — | UI 4.3, AR 3.2 | như design; thật: thêm mức micro sống nhân chiều cao vạch (§3.2, §6.2) — **L7** |
| P23 | Listening: dòng | "Speak slowly and clearly." | UI 4.3 | như design |
| P24 | Listening: nút `.primary.mic` | "✓ Done speaking" | UI 4.3 | dừng thu, sang Checking |
| P25 | Listening: nút `.plain` | "Cancel" | UI 4.3 | dừng track, về Ready, không lưu |
| P26 | Checking: h2 | "Checking your answer…" | UI 4.3 | như design |
| P27 | Checking: khối `.feedback.blue` `role="status"`, spinner 18px viền 3px `#c7e6da` đỉnh `#0b8763` `spin .9s linear infinite` | — | UI 4.3 | như design |
| P28 | Checking: chữ cạnh spinner | "Local model simulation" | UI 4.3 | Preview nguyên văn; thật "Local speaking coach" — **L6** |
| P29 | Checking: dòng | "No recording is being processed in this preview." | UI 4.3 | Preview nguyên văn; thật "Your voice stays on this device." — **L6** |
| P30 | Checking: nút `.plain` | "Cancel" | UI 4.3 | hủy suy luận (stale), về Ready |
| P31 | Feedback: khối `.feedback` (xanh: verified; `.warm`: partial/retry; `.blue`: còn lại) `role="status"`, h3 27px | — | UI 4.4 | như design |
| P32 | Feedback: tag (★ khi verified; `.warm` khi khác verified) | "★ Verified" · "Keep practising" · "Try again" · "Needs a check" · "Parent check" · "Audio issue" (`statusNames`; "Skipped" dùng ở báo cáo) | UI 4.4 | như design |
| P33 | Feedback: tiêu đề + lời | verified "Great job!" + lời theo thẻ (vd "You described the picture!", "You named the colour!", "You remembered the plural!", "You named both things!"); partial "Almost there!" + gợi ý thẻ; retry "Let's try again." + gợi ý; uncertain "I couldn't check that." / "Say it once more, or ask a grown-up."; technical "Let's speak again." / "Move a little closer to the microphone."; parent-required "Thanks for sharing!" / "Ask a grown-up to check your action." (thẻ manual) hoặc "… your answer." (together) | UI 4.4, CE 3.3 | Lời theo thẻ lấy từ catalog English đã duyệt (§3.4, §6.1 bước 5) — dữ liệu prototype là mẫu; các lời §3.4 khác (vd "Good try!" / "Try a full sentence.", "Can you name one more?", "Look at the picture one more time.") cùng kiểu khối |
| P34 | Feedback: small + `.heard` (nền trắng, bo 10, 17px/750) | "Simulated recognised text" + “{text}” | UI 4.4 | Preview nguyên văn; thật "I heard" + chữ thật, chỉ ở thẻ an toàn (§3.4) — **L8** |
| P35 | Feedback: hàng 1 nút `.plain` | "🔊 Hear myself" | UI 4.4, AR 3.1 | phát lại bản thu mới nhất trong RAM |
| P36 | Feedback: hàng 1 nút `.plain` | "Show an example" / "Hide example" (prototype có khoảng trắng đầu) | UI 4.4 | mở trước khi đạt → `hintBeforeAttempt` (B03) |
| P37 | Feedback: hàng 2 | "Try again" (`.secondary` khi verified, `.primary` khi khác) · "Next →" (`.primary` khi verified, `.secondary` khi khác; ẩn khi Audio issue) | UI 4.4 | như design |
| P38 | Feedback (uncertain/technical): nút `.secondary` | "Speak together" | UI 4.4 | như design |
| P39 | Khối ví dụ `.subtle.stack`: small "One example", b ví dụ, nút `.plain` "🔊 Listen to the example" | vd "She's riding a horse. The horse is brown." | UI 4.4 | `example` của thẻ |
| P40 | Chân thẻ `.under` (viền trên `#dcebe8`, padding-top 16, margin-top 20), hàng `.controls` nút 15px: `.plain` "Save & exit" · `.plain` "Skip card" (tắt khi Listening/Checking) | — | UI 4.5 | như design |
| P41 | Dòng trạng thái `.statusline` 13px `#466680` min-height 24, `aria-live="polite"` | "Playing a local voice." · "Local English voice is unavailable in this preview." · "Replay is available in the real recorder, not this design preview." | UI 4.4, 6.1 | Preview nguyên văn; thật "Playing a local voice." · "Local English voice is unavailable on this device." · (Hear myself phát thật, không cần câu thứ ba) — **L9** |
| P42 | Aside "Review controls": h3 + small "Choose a card and a simulated speaking outcome."; danh sách `.option` (min-height 46 → app 48, **L15**; nền `#f6fafb`, viền `#e2edf0`, 14px; `.active` nền `#e2f5eb` viền `#a8d6c4` chữ `#146748`) mỗi thẻ "{icon} {group}" + id 12px | 🐴 Picture Detective P6-01 · 🎨 Colours & Numbers P2C-01 · 🦶 One or Many? P5M-02 · 🌱 Little Scientist PC1-04 · ✋ Little Scientist PC3-04 | UI 4.2, 6.1 | Preview nguyên văn (5 thẻ mẫu). Thật: cùng aside, h3 "Your cards", small "Choose a card.", danh sách thẻ của vòng — **L10** |
| P43 | Aside: `.divider` + h3 "Example response" + small "Used when you finish simulated recording." + 5 `.option` `aria-pressed`, tắt khi Checking: "Correct answer", "Incomplete answer", "Clear mismatch", "Unclear speech", "Microphone issue" | — | UI 6.1 | Chỉ ở preview (release không có kết quả giả, §12) — **L11** |
| P44 | Aside: `.subtle.small` | "Pronunciation scores are unavailable in the MVP. A separate acoustic model must be validated first." | UI 4.2 | như design, cả hai chế độ |

## Round finished (S) — trạng thái S18

| ID | Phần tử | Chữ | Xây ở | Chế độ thật |
|---|---|---|---|---|
| S1 | Tag (căn đầu) | "Round finished" | UI 5.1 | như design |
| S2 | h1 + dòng | "Well done, {name}! 🌱" · "You practised speaking. Every try helps you learn." | UI 5.1 | như design |
| S3 | 3 ô `.stat` (nền `#f4faf9`, viền `#dfede9`, bo 17, số 30px `--green`, nhãn 13px) | "Verified by AI" · "To practise" · "Needs a check" | UI 5.1, HP 2.1 | đếm theo §6.3 (thẻ, kết quả cuối) |
| S4 | `.subtle.small` | "AI-verified answers: {v} of {a} checked · {s} skipped. Pronunciation: Not available in this version." / "AI-verified answers: Not assessed · {s} skipped. …" | UI 5.1, HP 2.1 | như design (C06: "2 of 3 checked · 1 skipped") |
| S5 | Nút | `.primary` "Play again" · `.secondary` "Review my cards" · `.plain` "Home" | UI 5.1 | "Review my cards" mở Speaking report qua cổng phụ huynh — **L2** |
| S6 | Thẻ cuối → tóm tắt, vị trí về thẻ 1 | — | UI 4.5 | như design |

## Speaking report (R) — trạng thái S19–S21

| ID | Phần tử | Chữ | Xây ở | Chế độ thật |
|---|---|---|---|---|
| R01 | Tag | "For parents · demo" | HP 3.2, UI 6.1 | Preview nguyên văn; thật "For parents" — **L12** |
| R02 | h1 (margin-top 9) | "Speaking report" | HP 3.2 | như design |
| R03 | Dòng phụ | "{name} · This preview session" | HP 3.2 | Preview nguyên văn; thật "{name} · {khoảng lọc}" — **L12** |
| R04 | Nút `.secondary` | "Speaking settings" → Setup | HP 3.2 | mở mục Local Speaking Coach của Hub |
| R05 | 3 ô `.stat` + `.subtle.small` | như S3, S4 | HP 2.1 | như design |
| R06 | h3 | "Card results" | HP 3.2 | như design |
| R07 | Hàng `.entry` (viền `#dfe9ee`, bo 14, padding 12): b "{group} · {id}" | — | HP 3.2 | như design |
| R08 | small | "AI: {status}" / "Speaking together: {status}" + " · Example opened before success" | HP 3.2 | như design |
| R09 | small | "Parent: {mức}" / "Parent: Not assessed" | HP 3.3 | như design |
| R10 | Badge `.badge` 13px bo 10 (`.verified` `#ddf4e6/#136e49`; `.partial`,`.retry` `#fff0d5/#875808`; `.uncertain`,`.parent-required` `#e8f0fa`) | tên trạng thái | HP 3.2 | như design |
| R11 | 3 nút `.plain.small` (không có ở hàng Skipped) | "On my own" · "With help" · "Needs practice" | HP 3.3 | mỗi lần bấm ghi một bản ghi review mới (bất biến), giữ phán định AI (C04) |
| R12 | Trống: `.subtle` | "No cards yet. Complete a simulated round to see the report." | HP 3.2, UI 6.1 | Preview nguyên văn; thật "No cards yet. Complete a round to see the report." — **L12** |
| R13 | Khối Privacy `.subtle`: h3 "Privacy" + small | "The production design keeps voice processing on the device. Recordings are not saved. This preview keeps its fake results in memory only, separately for Maya and Alex." | HP 3.2 | Preview nguyên văn; thật "Your voice is processed on this device. Recordings are not saved." (§7.4) + "Results are kept separately for each player." — **L12** |
| R14 | Nút `.secondary` cuối | "Clear demo results" | HP 7.2, UI 6.1 | Preview nguyên văn; thật "Clear saved speaking text" (§7.3) — **L13** |
| R15 | Đếm theo bản ghi cuối mỗi thẻ (`counts()`) | — | HP 2.1 | §7.3: kết quả AI cuối của thẻ, tách lần đầu |
| R16 | Kết quả riêng từng người chơi | — | HP 1.1 (C02) | như design |

## Setup (U) — trạng thái S23–S26

| ID | Phần tử | Chữ | Xây ở | Chế độ thật |
|---|---|---|---|---|
| U01 | Tag | "For parents · setup preview" | LI 7.1, UI 6.1 | Preview nguyên văn; thật "For parents" — **L12** |
| U02 | h1 (margin-top 10) | "Local Speaking Coach" | LI 7.1 | như design |
| U03 | Dòng phụ | "Speech is processed on the device in the planned app. No paid API is required." | LI 7.1 | Preview nguyên văn; thật "Your voice is processed on this device. Recordings are not saved. No paid API is required." (§7.4) — **L12** |
| U04 | `.setting` (hàng, viền dưới `#e5edee`, padding 16/0, p 14px max 450): b "Enable local speaking" + p "Allow the child to use the local microphone coach." | — | LI 7.1 | như design (đồng ý theo hồ sơ) |
| U05 | Công tắc `.switch` 62×35 bo 32, nền `#dce8ea` / bật `#08a979`, núm trắng 23px, `role="switch" aria-label="Enable local speaking" aria-checked` | — | LI 7.1 | như design |
| U06 | Lưới 2 ô `.model` (viền `#dae9e9` bo 15 padding 15; `.active` viền 2px `#4ca98d`; nền trắng, chữ trái): strong 18px + small + tag blue | "Base English" · "Candidate for everyday practice." · "Tiny English" · "Candidate for lower-memory devices." · tag "Selected" / "Choose model" | LI 7.2 | như design; thêm dung lượng tải đo được (§3.2) — **L14**; thẻ chọn sẵn theo `devicePolicy` (Tiny ở p6-policy-1) — **L16** |
| U07 | Khối `.subtle.stack` "Offline model": b + tag | "Offline model" · "Ready (demo)" / "Not downloaded" (`.warm`) | LI 7.3 | Preview nguyên văn; thật "Ready" / "Not downloaded" / "Downloading…" / "Getting ready…" / "Couldn’t download" — **L14** |
| U08 | Dòng | "Actual model size and performance must be measured before release." | LI 7.3 | Preview nguyên văn; thật "Download size: {n} MB. It stays on this device until you remove it." — **L14** |
| U09 | Nút `.primary` (tắt khi coach tắt hoặc đã Ready) | "Simulate model download" | LI 7.3 | Preview nguyên văn; thật "Download model" + thanh `.meter` byte/% + "Cancel" khi đang tải (§5.1) — **L14** |
| U10 | Nút `.plain` | "Remove demo model" | LI 7.3 | Preview nguyên văn; thật "Remove offline model" (§7.4) |
| U11 | `.setting`: b "Microphone check" + p "Browser permission is required in the real app." + nút `.secondary` "Check microphone" | — | LI 7.4 | p thật "The browser will ask for permission."; nút xin quyền thật, hiện mức âm và kết quả trên dòng trạng thái — **L14** |
| U12 | `.setting`: b "Save recordings" + p "Off. Recordings will be temporary in-memory audio." + tag blue "Off" | — | LI 7.1 | như design (luôn Off ở MVP) |
| U13 | `.setting`: b "Pronunciation assessment" + p "Requires a validated acoustic model." + tag warm "Planned research" | — | LI 7.1, PR 5.1 | như design cho tới khi 6.8 đạt |
| U14 | `.statusline` `aria-live="polite"` | "No microphone is accessed in this design preview." | LI 7.4 | Preview nguyên văn; thật: kết quả kiểm micro ("Microphone works." / "Microphone is off. Ask a grown-up to allow the microphone." / "No microphone found.") |
| U15 | Nút `.primary` rộng hết | "Back to speaking →" | LI 7.1 | về Speaking home của người chơi đang chọn |
| U16 | Đổi model → `ready=false` | — | LI 7.2 | model của hồ sơ; Ready theo gói đã tải trên máy (B01) |
| U17 | Tắt công tắc → thẻ về Speak together, nút tải tắt | — | LI 7.1, UI 4.2 | tắt ngay attempt, dừng track, hủy worker (§7.4) |
| U18 | (spec) Lưu chữ nói an toàn | — | HP 7.1 | thêm hàng `.setting` "Save speaking text" + công tắc (Off) — **L14** |
| U19 | (spec) Xóa chữ đã lưu | — | HP 7.2 | thêm nút "Clear saved speaking text" (cùng R14) — **L14** |
| U20 | (spec) Lối vào Coach preview | — | UI 6.1 | thêm nút `.plain` "Open coach preview" — **L14** |

## Hành vi (B)

| ID | Hành vi prototype | Xây ở | Thật |
|---|---|---|---|
| B01 | Mỗi người chơi có `records`, `enabled`, `model`, `ready`, vị trí thẻ riêng | IC 2.3, LI 6.1, HP 1.1 | consent + model theo hồ sơ (`…:coach`), gói model theo máy (Cache Storage), bản ghi theo hồ sơ |
| B02 | Đổi người chơi → `resetCard()` | AR 2.1, LI 3.3 | epoch mới, hủy thu/suy luận, không lưu kết quả muộn (A03, A10, C02) |
| B03 | Mở ví dụ trước khi verified → `hintUsed` ("Example opened before success") | UI 4.4, HP 2.1 | `hintBeforeAttempt` / assistedByApp (C05) |
| B04 | `saveNext` không lưu khi Audio issue; Skip lưu "skipped" | UI 4.5 | technical-error không tính lần thử học (§6.2) |
| B05 | `saveExit`: ở Feedback thì lưu rồi về; ở Listening/Checking thì hủy rồi về | UI 4.5 | như design |
| B06 | `listen()`: giọng `localService` en-GB, không có thì English cục bộ khác, `rate .86`, `cancel()` trước khi nói | UI 4.2 | dùng `speak()` sẵn có của `src/audio.ts` với cùng quy tắc; không bao giờ trong lúc thu (D04) |
| B07 | Hẹn giờ giả 650 ms + token `run`/người chơi/thẻ/màn (kết quả muộn bị bỏ) | UI 6.1 (preview), LI 3.3 | thật: `VoiceContext` + epoch (A11) |
| B08 | `parentMark` ghi mức vào bản ghi cuối | HP 3.3 | review record mới, không sửa bản ghi (CLAUDE.md) |
| B09 | "Clear demo results" xóa kết quả giả | UI 6.1 | preview; thật xem R14 |
| B10 | Kết quả giả chỉ trong bộ nhớ | UI 6.1 | preview không ghi localStorage (e2e kiểm) |

## Kiểm tra độ phủ của inventory

- Mọi ID trên có cột "Xây ở" khác rỗng. `p6-coach-ui-games` task 9.2 chạy lại `design-shots.mjs` và so từng ID với app (preview + thật) bằng `npm run compare -- p6-…`; `p6-verification-pilot` task 2.4 ký xác nhận ở `acceptance.md`.
- Lệch L1–L16: xem `p6-coach-ui-games/design.md` mục "Lệch so với design (cần user duyệt)".
