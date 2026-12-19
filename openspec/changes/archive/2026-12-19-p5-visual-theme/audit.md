# Audit giao diện: bản app hiện tại so với prototype PHASE-1..5

Ngày audit: 2026-12-19. Nguồn đối chiếu: `docs/PHASE-1..5.html` (bản thiết kế đã duyệt) và app trên `vite` dev (`http://localhost:5173`).
Ba change dùng audit này, áp theo thứ tự: `p5-visual-theme` → `p5-visual-shell` → `p5-visual-screens`. Mỗi dòng có cột **Task** trỏ tới task sửa (`theme 2.2` = task 2.2 của `p5-visual-theme`, `shell 3.1`, `screens 4.2`…).

## 0. Cách đo

- Chụp prototype bằng Playwright trên `file://…/docs/PHASE-N.html` (gõ tên "Mai", Enter, bấm qua các nút `data-do`/`data-action`), khung 1280×900 và 390×844; chụp app cùng luồng. Ảnh tạm của lần audit này nằm ở scratchpad phiên (không bền); task `theme 1.1` dựng lại công cụ `scripts/compare-screens.mjs` để mọi task chụp lại cặp ảnh vào `test-results/visual/`.
- CSS: trích khối `<style>` của từng prototype (bỏ `data:` base64), phân tích selector → khai báo, so với `src/styles.css` (Phụ lục A, sinh tự động).
- Trạng thái tương tác: `hover()`, `mouse.down()`, `focus()` rồi đọc `getComputedStyle` trước/sau (mục C).
- Tranh: liệt kê `data:` URI (ảnh nội dung) và các hàm vẽ SVG trong script (`hero`, `#sky`, `art`, `icons`, `landscape()`, `hill()`…), đo độ dài chuỗi.

## 1. Tóm tắt

| Hạng mục | Kết quả |
|---|---|
| Màn đã đối chiếu | 31 màn/trạng thái prototype (P1 14, P2 28 ảnh ≈ 12 màn, P3 11, P4 12, P5 20) với 29 ảnh app |
| Khác biệt lớn nhất | (1) Không có nền tranh (trời, mây, chim, đồi, cây, lối đi, hoa) ở mọi màn; (2) màn chính dồn mọi khối thành một trang dài thay cho Home 3 ô của PHASE-5; (3) bản đồ Garden Quest là danh sách nút thay cho bản đồ minh hoạ; (4) **không có trạng thái hover/nhấn/transition nào** (mọi nút "no change"); (5) Practice Garden thiếu bìa bài, tab có icon, khối "Try this first"; (6) Parent Hub là danh sách nút thay cho thanh bên + bảng của PHASE-5; (7) thẻ luyện tập (P3) bố cục khác hẳn |
| CSS | P1–P4: 446 selector, chỉ 66 trùng app; P5: 271 selector. 700 dòng khác biệt (Phụ lục A) |
| Keyframes | Prototype **không có** `@keyframes`; hiệu ứng = `transition: transform .15s, background-color .15s` (P1–P4) / `transform .15s, filter .15s` (P5) + `scrollIntoView`. App có 1 keyframe `sprout` (My garden, do spec `quest-rewards` yêu cầu) |
| Tranh vẽ bằng code | ≈ 39 KB SVG (cảnh nền P1–P4 14 KB, cáo cầm bản đồ 5,1 KB, 4 icon trò chơi 2,2 KB, 7 icon chặng 3,5 KB, hạt/hoa/cúp 1,2 KB, bản đồ quest 11,8 KB, nền + đồi P5 1,5 KB) |
| Ảnh raster mới | 2 bìa bài (S2D `b24` 45 KB, S3A `b28` 153 KB); 50/52 bìa còn lại đã có trong `public/content`. Bìa đề P2 dùng `beach.jpg`, `farm.jpg` đã có |
| Emoji (PHASE-5) | 💬 🌼 🗺️ 📝 🌱 🌻 🌷 📚 💾 ⚙️ 🔊 📊 🎯 ✅ — giữ emoji như thiết kế (aria-hidden) |

## 2. Danh mục màn (screen × prototype × app × khác biệt)

| # | Màn | Prototype (ảnh) | App hiện tại | Khác biệt chính | Task |
|---|---|---|---|---|---|
| S01 | Welcome (tạo hồ sơ) | PHASE-1 landing `p1-d-01` | `a-d-01` | Thiếu nền cảnh + cáo cầm bản đồ (`heroArt` 490×398); lưới 1,06fr/1fr; h1 61px có `text-shadow`; ô nhập có icon bút và vòng focus `#21b18419`; dấu ✓ trên avatar đã chọn (`.mark` tròn 26px); nút "Let’s go!" gradient + lip | theme 3.2, shell 1.2 |
| S02 | Who’s playing today? | `p1-d-14` | màn players | Thẻ người chơi `.person` nền `#f5f9fc`, viền `#deebef`, mũi tên; "Add a player" là `.action`; danh sách cuộn tối đa 34vh | shell 1.2 |
| S03 | Header | mọi prototype | header app | Logo 53px (P1–P4)/52px (P5); profile pill viền trắng 3px + bóng `0 4px 13px #173d5420` (P5); "For parents" luôn có ở P5; nút loa `.square` có lip | shell 1.1 |
| S04 | Home | PHASE-5 home `p5-d-02`, `p5-d-16` | `a-d-02` (trang dài) | Cần: thẻ TODAY ("Hello, Mai!", hàng `.next` icon + tên + mô tả + Start, tag), thẻ MY GARDEN (tranh emoji, 3 số), "CHOOSE AN ACTIVITY / What shall we do?" + 3 ô `.activity` (Learn, Garden Quest, Practice Tests); nền P5 (mặt trời, mây elip, 2 đồi) | shell 2.1–2.3 |
| S05 | Discovery Garden (4 trò) | PHASE-1 home `p1-d-02` | khối giữa `a-d-02` | Thẻ trò có icon vẽ (tai nghe, xe tải, khối A B, chậu hoa) 128px cao, viền mờ, lip `0 4px 0 #26445413`, bo 24px; banner tiến độ `#eefbf3` | shell 3.3 |
| S06 | Practice tests | PHASE-2 home `p2-d-02` | khối cuối `a-d-02` | Thẻ đề có tranh bìa (beach, farm, chậu hoa SVG), kicker môn, "Get ready →"; avatar + "GRADE 1 · TERM 1 / Pick a test, Mai!" + "My results"; link "For parents" | shell 3.1 |
| S07 | Practice Garden | PHASE-3 home `p3-d-02` | `a-d-08` | Thiếu: hàng đầu kicker + "Hello, Mai!" + pill hạt + "My history"; tab có icon, tab chọn nền ink; khối "Try this first" + bưu thiếp tranh xoay; chip nhảy chủ đề; thẻ `.book` có bìa 52 bài, hover `#effaf7` | shell 3.2 |
| S08 | Garden Quest map | PHASE-4 home `p4-d-02` | `a-d-10` | Thiếu bản đồ minh hoạ 780×520 + 7 điểm theo toạ độ %, icon chặng, vòng "Next" cam `#ffac12`, nhãn tên; thẻ "Stage n of 7" + Start quest; thẻ "My garden" (hạt/hoa/cúp) + Report + "My review list · n"; "How to play" | shell 3.4 |
| S09 | How to play | `p4-d-03` | không có | Hộp thoại hướng dẫn (chữ của P4) | shell 3.4 |
| S10 | Chặng Discovery Garden (match, colour, spell, label) | `p1-d-03..10` | `a-d-04..07` | Dòng đầu kicker + nums tròn 48px (đang chọn nền ink); cột bên 245px nền xám "Pick a name…"; ô chọn `.choice` 48px/17px bo 13px; chấm hotspot tròn ink 92% bóng mềm, phóng 1,07 khi hover, vòng vàng khi chọn; ô chữ 64×70 34px lip `#c2d8ea`; nhắc dạng toast đáy màn | screens 2.1–2.3 |
| S11 | Get ready | `p2-d-03/04/11/19` | `a-d-13..15` | Hộp P2: bảng phần/số câu, nút chế độ phân đoạn (No timer / 40 min), "Test my sound" xanh dương, "Start test" | screens 3.1 |
| S12 | Chặng đề thi (nghe, chọn, viết, xếp câu, tick/cross) | `p2-d-05..24` | `a-d-16` | Dòng đầu: kicker "MOCK TEST 1 · LISTENING · TASK 1" + thanh tiến độ + "0/48" + pill "No timer" + pill Home trên **một hàng**; thanh phát nhạc nền xám bo tròn; tranh căn giữa; cột chọn bên phải nền `#f5f9fc` | screens 2.1–2.4 |
| S13 | Check your work / Finish | `p2-d-10/18/26` | `a-d-17` | Danh sách dòng `.flat` có số "0/5" phải; "Finish test ✓" `.action`; "Back to test" ghost; backdrop blur 5px | screens 3.2 |
| S14 | Kết quả + My results | P1/P2 result, `p2-d-27` | `a-d-19/20` | Chưa chụp được kết quả prototype (cần làm đủ bài) → task chụp; CSS: `.score` 44px `#008361`, `.summary` gap 20px, `details` viền `#e0eaf0` 14×18 | screens 1.1, 3.3 |
| S15 | Chọn lượt luyện | `p3-d-04` (hộp thoại trên home) | `a-d-09`… (màn riêng) | P3 dùng hộp thoại "Numbers 1–20 / Round 1/2/3" | screens 4.1 |
| S16 | Thẻ luyện tập (nói / đóng) | `p3-d-03,05..08` | `a-d-09` | P3: tranh trái + câu hỏi phải, dòng "Say it out loud" có cáo, "Listen to the question" pill, "Show an example" `.action`, khối ví dụ xanh nhạt, 4 nút đánh giá dạng lưới, chân "Save & exit · No recording · Skip"; app: danh sách nút dọc | screens 4.2 |
| S17 | Chặng quest (tự chấm, Try It Out, Speaking) | `p4-d-04..09` | `a-d-11` | Kicker "STAGE 2 · WORD HUNT" + bar + "0/15" + pill "Map"; khối thẻ nền `#f5f9fc`; thẻ người lớn bên phải "WITH A GROWN-UP" | screens 5.1 |
| S18 | My review list | `p4-d-10` | màn review | Trống: hoa + "No cards due right now…" trên nền xanh nhạt; link "My results" | screens 5.2 |
| S19 | Report / My progress | `p4-d-11` | `a-d-26` | 3 ô Tried/Mastered/To review màu; "Stage history" có icon chặng; nút "My results", "Review cards" | screens 5.3 |
| S20 | My garden | không có màn riêng (thẻ ở `p4-d-02`) | `a-d-12` | Dùng icon hạt/hoa/cúp của P4 cho luống và tổng | screens 5.4 |
| S21 | Cổng phụ huynh | `p5-d-03` | `a-d-21` | Kicker "FOR PARENTS", h2 2 dòng, ô nhập rộng, nút "Open Parent Hub" gradient | screens 6.1 |
| S22 | Parent Hub | `p5-d-04..15` | `a-d-22..29` | P5: thẻ nav bên trái ("← Child home", mục có emoji, mục chọn nền `#e1f6ea` + vạch trái `#0b9873`) + thẻ panel (kicker "PARENT HUB · OVERVIEW", h2, mô tả, ô số liệu màu); app: danh sách nút rồi màn riêng | screens 6.2–6.3 |
| S23 | Settings | `p5-d-11` | `a-d-28` | Dòng cài đặt: tiêu đề + mô tả trái, điều khiển phải | screens 6.3 |
| S24 | Mobile 390×844 | `p*-m-02` | `a-m-01/02` | Prototype co 1 cột, nền vẫn hiện; bản đồ quest giữ toạ độ %; Home xếp 1 cột | mỗi task màn tương ứng + screens 7.1 |

## 3. Theme tokens (khác biệt chính; đủ chi tiết ở Phụ lục A)

| Token / phần tử | Prototype P1–P4 | Prototype P5 | App | Sửa | Task |
|---|---|---|---|---|---|
| `--green` | `#008363` | `#08785f` | `#008363` | Giữ P1–P4; thêm `--green-5:#08785f` cho thành phần P5 | theme 2.1 |
| `--accent` | `#07a979` | — | thiếu | Thêm | theme 2.1 |
| `--sun` | `#ffbf32` | `#ffbf3f` | thiếu | Thêm | theme 2.1 |
| `--soft`/`--muted` | `#536e83` / hint `#5d7488` | `--muted:#5d7488` | `--soft:#536e83` | Thêm `--muted` | theme 2.1 |
| `--line`, `--mint`, `--sky`, `--coral`, `--paper`, `--shadow` | — | `#dbe8ef`, `#dff7ea`, `#dff6ff`, `#ff7655`, `#fff`, `0 8px 0 #cfe4dc,0 18px 40px #15435e1f` | thiếu | Thêm cho thành phần P5 | theme 2.1 |
| Font | `700 17px/1.45 ui-rounded,"Avenir Next","Trebuchet MS",system-ui` | `700 1rem/1.45` cùng họ | như P1 | Giữ | — |
| h1 / h2 / h3 | h2 `clamp(26px,3.1vw,38px)`, h3 22px, letter-spacing `-.035em`, lh 1.18 | h1 `clamp(2rem,4.5vw,3.7rem)`, h2 `clamp(1.55rem,3vw,2.35rem)`, h3 1.25rem, lh 1.16 | h2 `clamp(24px,3vw,36px)`, `-0.03em`, h3 không đặt | Theo P1–P4; Home/Hub dùng cỡ P5 trong class riêng | theme 2.1 |
| `.brand` | 33px max, `-.055em`, logo 53px | 1.9rem, 950, logo 52px | 31px, logo 48px | Theo P1–P4 | theme 2.1 |
| `.kicker` | 14px/900, `.08em` | .78rem/950, `.09em` | 15px, `.04em` | Theo P1–P4; `.kicker` trong Home/Hub theo P5 | theme 2.1 |
| Nút gốc | nền trong suốt, padding 0; bề mặt do `.pill/.flat/.square/.light` (`#ffffffef`, viền trắng 2px, `0 4px 0 #24557219`) | `#f2f7fa`, padding 10×17, bo 16, 850 | nền `#ffffffef` + padding 0 20px cho mọi nút | Tách: nút gốc trong suốt, bề mặt theo class | theme 2.2 |
| `.action` | `linear-gradient(#11b983,#03a673)`, lip `0 5px 0 #007c5a`, 56px, 20px/900, `-.015em`; login 63px/23px | `.primary`: `linear-gradient(#13b984,#049d70)`, lip `0 5px 0 #057758` | `#008363` phẳng, lip `#005d46`, 60px, 800 | Theo prototype | theme 2.2 |
| `.listen` | `#315fd0`, lip `0 4px #21459b`, 54px | — | lip `0 5px 0 #1f3f8f`, 60px, 20px | Theo prototype | theme 2.2 |
| `.card` | bo 36, `0 8px 0 #d3e6df,0 20px 42px #174e6630`, padding `clamp(24px,3.1vw,45px)` | bo 28, nền `#fffffff5`, viền trắng 1px, `--shadow`, padding `clamp(19px,3vw,34px)` | bo 32, padding `clamp(22px,3vw,42px)` | P1–P4 mặc định; `.card` của Home/Hub theo P5 | theme 2.4 |
| Ô nhập | `.entry` (viền `#d6e4ec`, nền `#f7fafc`, icon), `:focus-within` vòng `0 0 0 4px #21b18419` + viền `--accent` | `.field` | viền trên `input` | Bọc `.entry` + vòng focus | theme 2.4 |
| dialog | `min(560px,94%)`, padding 30, `0 22px 90px #0a20364d`, backdrop `#0f385c66` + `blur(5px)` | tương tự | 520px, backdrop `#183a5380`, không blur | Theo prototype | theme 2.4 |
| `.notice` | `#fff1c8`, chữ `#79460d`, giữa, 15px, padding 8 | `#fff5d5`/`#714f0c` | `#fff3d6`, trái | Theo P1–P4 | theme 2.4 |
| Toast | `#toast` cố định đáy, nền ink, bo 20, `0 5px 20px #183a5350`, padding 14×23 | `.toast` tương tự | chữ trạng thái nằm trong màn | Hiện nhắc nhanh dạng toast | theme 2.4 |
| Nền trang | `#sky` cố định: gradient `178deg,#93ddff,#d3f7ff 46%,#fff9d6 78%` + SVG cảnh | `.sky`: gradient `#9fe1ff,#e3f9ff 41%,#fffbdc` + mặt trời, mây elip, 2 đồi | chỉ gradient | Thêm Backdrop 2 biến thể | theme 3.2 |
| Header | padding 24px 0, min-height 100 | `.wrap` 94%/1180 | padding 18px | Theo prototype | theme 2.1, shell 1.1 |
| `main` | padding `24px 0 64px` | `18px 0 64px` | `12px 0 64px` | Theo P1–P4 | theme 2.1 |
| `.grid` gap | 20px | 18px | 14px | Theo prototype | theme 2.1 |

## 4. Trạng thái tương tác (đo bằng computed style)

Giá trị prototype đo được (1280×900). App: **mọi phần tử đo đều "no change"** khi hover/nhấn, `transition: all 0s`.

| Phần tử | Lúc nghỉ (prototype) | Hover | Nhấn (`:active`) | App | Task |
|---|---|---|---|---|---|
| Mọi `button:enabled` (P1–P4) | `transition: transform .15s, background-color .15s` | `translateY(-2px)` | `translateY(2px)` | không | theme 2.3 |
| Mọi `button` (P5) | `transition: transform .15s, filter .15s` | `translateY(-2px)` + `brightness(1.02)` | `translateY(1px)` | không | theme 2.3 |
| `.action` | gradient, lip 5px | + `brightness(1.04)` | lip còn `0 2px #007c5a` | không | theme 2.3 |
| `.primary` (P5) | lip `0 5px 0 #057758` | `brightness(1.02)` | lip `0 2px 0 #057758` | không | theme 2.3 |
| `.flat`, `.choice` (app: `.chip`), pill "My results" | `#f5f9fc` / trắng | nền `#eaf7ff` | như hover | không | theme 2.3 |
| `.choice.current` / `.num.current` | — | — | — | app: viền xanh 3px (`aria-current`) | nền ink `#193958`, chữ trắng | theme 2.3 |
| `.num.done` | `#def9ed`, chữ `#00785b`, viền `#a8e6cf` | | | `#e2f6ec` | theme 2.3 |
| `.choice.taken:not(.current)` | `#dcf9ea`, chữ `#086647` | | | không | theme 2.3 |
| Hotspot `.dot` | tròn ink 92%, `0 2px 6px #102d5266` | `scale(1.07)` | `scale(1.07)` | không | theme 2.3, screens 2.2 |
| `.dot.picked` | vòng `0 0 0 4px #ffbf39` | | | khác | theme 2.3 |
| `.dot:disabled` (ví dụ) | `#687b88`, opacity 1 | | | khác | theme 2.3 |
| `.truck.picked` (Listen and Colour) | outline 3px `#193958` offset 3 | | | khác | theme 2.3 |
| `.tile.letter:disabled` | opacity .28 | | | .48 | theme 2.3 |
| `.tab[aria-pressed=true]` (P3) | nền `#193958`, chữ trắng, `0 4px 0 #0002` | | | không có tab icon | theme 2.3, shell 3.2 |
| `.book` (thẻ bài P3) | lip `0 4px 0 #e2edf4` | nền `#effaf7` | | không | theme 2.3 |
| `.node` (điểm bản đồ P4) | | `translate(-50%,-48%) scale(1.035)` | `translate(-50%,-41%)` | không có bản đồ | shell 3.4 |
| `.node.next .coin` | outline 4px `#ffac12` offset 2; nhãn nền `#163e65` chữ trắng | | | viền `#e0a800` 4px quanh dòng | shell 3.4 |
| `.won .coin` | nhãn/số nền `#008260` chữ trắng, viền `#e7fff3` | | | ✓ icon | shell 3.4 |
| `.activity` (P5) | trắng, viền `--line`, lip `0 4px 0 #dce9ef`, 130px | lift + brightness | 1px | không | theme 2.3, shell 2.3 |
| `.side button.current` (Hub P5) | `#e1f6ea`, chữ `#057455`, `inset 4px 0 #0b9873` | | | không | screens 6.2 |
| `.pick[aria-pressed=true]` | viền `--accent`; dấu ✓ tròn `.mark` | lift | press | viền xanh, không lift | theme 2.3, shell 1.2 |
| `:focus-visible` | outline 4px `#216add` offset 3 (P5 `#245fde`) | | | 4px `--focus` (#216add) | giữ | — |
| `button:disabled` | opacity .48, không lift (P5 `transform:none`) | | | .48 | theme 2.3 |
| Giảm chuyển động | P1–P4: `transition:none`; P5: thêm `animation:none`, `scroll-behavior:auto` | | | app tắt transition + animation | thêm: hover/nhấn không dịch chuyển | theme 2.5 |

## 5. Hoạt ảnh và hiệu ứng

| Hiệu ứng | Prototype | App | Ghi chú / Task |
|---|---|---|---|
| Keyframes (bounce, confetti, stars, wiggle, chuyển màn) | **không có** trong cả 5 prototype | không | Không thêm (thiết kế không có) |
| Nhấc/nhấn nút | transition 150 ms | không | theme 2.3 |
| Đổi nền khi hover | transition `background-color .15s` | không | theme 2.3 |
| Thanh tiến độ | `.bar>div` `#0bbb80`, bo 30, cao 12 (không animate) | `ProgressBar` | theme 2.4 (màu, cao, bo) |
| Phản hồi đúng/chưa đúng (P3/P4 luyện tập) | chữ `.good #007957` / `.bad #ae4429` + icon, không hoạt ảnh | chữ | screens 4.2 (bố cục khối phản hồi) |
| Toast nhắc ("Pick a name first." …) | xuất hiện/ẩn sau 3,2 s | chữ trạng thái trong màn | theme 2.4 |
| Cuộn tới câu/thẻ | `scrollIntoView` (P1–P4), `scroll-behavior:smooth` (P5) | không | screens 2.1 (cuộn tới ô câu hiện tại trên mobile; tắt smooth khi giảm chuyển động) |
| Chỉ báo đang phát | nút Listen đổi chữ/icon (play/stop) | có | giữ |
| "Next" trên bản đồ | vòng cam tĩnh, không pulse | viền | shell 3.4 |
| Vườn lớn lên | không có màn vườn; số + icon tĩnh | `sprout` 500 ms (spec `quest-rewards`) | Giữ, tắt khi giảm chuyển động (đã có) |
| Âm hiệu ứng | `AudioContext` 600→840 Hz khi xác nhận | có (settings `effects`) | giữ |

## 6. Icon và tranh minh hoạ

| Thứ | Prototype | App | Task |
|---|---|---|---|
| Bộ icon nét (18 path: arr, back, check, edit, sound, off, people, shield, close, down, home, zoom, out, undo, clock, plus, play, stop) | giống nhau P1–P4 | đủ + 4 icon thêm (leaf, flower, star, chart) | giữ |
| Logo, 4 avatar | P1 | giống (đã trích) | giữ |
| Cáo cầm bản đồ (Welcome) | `hero` 490×398 | thiếu | theme 3.1, shell 1.2 |
| Cảnh nền P1–P4 | `#sky` SVG 1440×900 | thiếu | theme 3.1–3.2 |
| Nền P5 (mặt trời, mây, đồi) + đồi landing | `.sky` SVG, `hill()` 620×330 | thiếu | theme 3.1–3.2 |
| 4 icon trò chơi (tai nghe, xe tải, khối A B, chậu hoa) | `art[0..3]` | thiếu | theme 3.1, shell 3.3 |
| Icon tab Practice Garden (Speaking/English/Science) | `art[0]`, `art[2]`, `art[3]` | thiếu | shell 3.2 |
| Bìa 52 bài luyện | ảnh thẻ chọn tay (`cover`) | tranh đầu tiên hoặc icon | shell 3.2 |
| Thumbnail không có bìa | About Me = avatar cáo, Colours = ô màu, Numbers = "12", còn lại = icon tab | icon | shell 3.2 |
| Bìa đề P2 | `beach.jpg`, `farm.jpg`, chậu hoa SVG | không | shell 3.1 |
| 7 icon chặng quest | `icons[0..6]` | không | theme 3.1, shell 3.4 |
| Hạt / hoa / cúp | `seedIcon`, `flowerIcon`, `trophy` | icon leaf/flower/star | theme 3.1, shell 3.4, screens 5.4 |
| Bản đồ quest | `landscape()` 780×520 + `positions` | không | theme 3.1, shell 3.4 |
| Emoji P5 (activity, Today icon, Hub nav, garden art) | emoji | không | shell 2.x, screens 6.2 |
| Minh hoạ trạng thái trống | P4 queue: hoa; P5 overview: 🌱 | chữ | screens 5.2, 6.2 |

## 7. Từng trò chơi / bài

| Dạng | Prototype | App | Khác biệt | Task |
|---|---|---|---|---|
| Listen and Match (P1 G1, M1/M2 L1, quest S1) | tranh + chấm chữ cái; cột phải 245px: Listen xanh, lưới tên 2 cột, Zoom in / Clear, "Example · Kim" | tranh + chip tên 4 cột ngang | lưới 2 cột, cột 245px nền xám, chấm tròn ink | screens 2.2 |
| Listen and Colour | tranh nét + xe; cột phải: lưới 6 ô màu tròn | chip màu có chữ 2 cột | ô màu tròn `.paint`, `.choice.current .paint` viền trắng | screens 2.2 |
| Spell the Word | tranh dê giữa, 4 ô trống + 4 ô chữ 64×70 lip, "Start over" | ô 60×60, layout 2 cột | căn giữa 1 cột, kích thước ô | screens 2.2 |
| Label the Plant | tranh + 4 ô nhãn có số tròn; cột phải "Parts of a plant" | tương tự, viền khác | kiểu ô nhãn + số | screens 2.2 |
| Choice / Living or non-living (Science, M1/M2 R&W) | tranh lớn giữa trong khối `#f5f9fc`, 2 nút `answerOpt` dưới tranh | tranh trái + nút phải | bố cục dọc, `.answerOpt.current #224a78` | screens 2.3 |
| Write / missing letters / sentence tiles | ô viết + bàn phím chữ | có | kiểu ô, tile | screens 2.3 |
| Tick or cross / YES-NO | 2 nút vuông ✓ ✗ / YES NO dưới tranh | có | kích thước, vị trí | screens 2.3 |
| TrackPlayer (đề nghe) | thanh xám bo tròn: play, thời gian, thanh trượt, loa, "Full recording · …" | nút Play + thời gian | kiểu thanh | screens 2.4 |
| Timer | pill "No timer"/"39:12" vàng nhạt trên hàng đầu | chữ riêng | pill | screens 2.4 |
| Thẻ luyện nói | xem S16 | | | screens 4.2 |
| Thẻ luyện đóng (E/S) | tranh + 2–4 lựa chọn, "Check", phản hồi 2 bước | có | bố cục P3 | screens 4.2 |
| Try It Out / Speaking (quest) | thẻ trái + khối "WITH A GROWN-UP" phải | dọc | screens 5.1 |

## 8. Chữ và bố cục nhỏ

Quy tắc: chữ đã có trong spec (đã duyệt, có e2e) giữ nguyên; chữ thuần trình bày (kicker, tiêu đề khối, nhãn trang trí) theo prototype; câu đề giữ nguyên văn.

| Chỗ | Prototype | App | Quyết định | Task |
|---|---|---|---|---|
| Home kicker/tiêu đề | "TODAY" / "Hello, Mai!" / "Pick a short activity and start your garden." | "Today" / "Hi, Mai!" | Theo P5 | shell 2.1 |
| Home khối hoạt động | "CHOOSE AN ACTIVITY" / "What shall we do?"; ô "Learn — Speaking, English and Science lessons", "Garden Quest — A seven-stage mixed challenge", "Practice Tests — Two English tests and one Science test" | không có | Theo P5 | shell 2.3 |
| Thẻ vườn | "MY GARDEN" / "Ready to grow" (chưa có gì) / "Keep growing!" | không | Theo P5 | shell 2.2 |
| "Speak together · 5 cards" + "Full activities open in the companion previews." | P5 | — | Bỏ: chỉ có trong prototype (liên kết sang bản xem trước) | — |
| Tests | "GRADE 1 · TERM 1" / "Pick a test, Mai!" / "Get ready" | "Practice tests" | Theo P2; tên đề giữ theo nội dung ("Science Mini Test") | shell 3.1 |
| Practice Garden | "PRACTICE GARDEN" / "Hello, Mai!" / "TRY THIS FIRST" / "Play now" | "Practice Garden" | Theo P3; dòng số thẻ giữ chữ spec "{n} cards · {x}/{y} rounds done" | shell 3.2 |
| Quest | "MIXED CHALLENGE · GRADE 1" / "Let’s explore, Mai!" / "My adventure map" / "n / 7 stages" / "Tap any stage. Take a break anytime." | "Garden Quest" | Theo P4; trạng thái điểm giữ chữ spec | shell 3.4 |
| Hub | "← Child home", "PARENT HUB · OVERVIEW", "Mai’s learning" | "Back to Garden" | "Child home" (từ "Garden" không còn là tên màn) | screens 6.2 |
| Nút về trong bài | "Home" (về màn của khu vực) | "Home" (về Garden) | Giữ chữ "Home", đích = màn khu vực | shell 4.1 |
| Pill | `.pill` 49px bo 30, 16px | nút thường | Theo prototype | theme 2.2 |
| Tag (P5) | `.tag` bo 20, `#eaf5fb`, 0.82rem, `#385c76` | không | Theo P5 | shell 2.1, screens 6.2 |

## Phụ lục A. So khác CSS tự động (prototype → app)

Bảng ánh xạ task cho từng nhóm selector của phụ lục (mọi dòng thuộc đúng một nhóm):

| Nhóm selector | Task |
|---|---|
| `:root`, `html`, `body`, `h1–h3`, `p`, `svg`, `.ic`, `.brand*`, `header`, `main`, `.wrap`, `.row`, `.between`, `.grid`, `.cols`, `.kicker`, `.muted`, `small`, `.center`, `.top`, `#sky`, `.sky` | theme 2.1, 3.2 |
| `button*`, `.action*`, `.primary*`, `.pill`, `.flat`, `.square`, `.light`, `.ghost`, `.outline`, `.listen`, `.profile` | theme 2.2–2.3 |
| `.card`, `.entry*`, `input`, `dialog*`, `.notice`, `#toast`/`.toast`, `.bar*`, `.banner`, `.tag`, `details`, `summary` | theme 2.4 |
| `@media (prefers-reduced-motion…)`, `body.reduce` | theme 2.5 |
| `.landing`, `.hero*`, `.heroArt`, `.login`, `.label`, `.avatars`, `.avatar`, `.pick`, `.mark`, `.hint`, `.people`, `.person` | shell 1.2 |
| `.today`, `.next*`, `.garden`, `.garden-art*`, `.stats`, `.quick*`, `.activity*`, `.pills`, `.hill` | shell 2.1–2.3 |
| `.home`, `.title*`, `.lesson*`, `.cols` (Discovery Garden) | shell 3.3 |
| `.tests`, `.test*`, `.cover*` (P2 home) | shell 3.1 |
| `.tabs`, `.tab*`, `.feature*`, `.postcard*`, `.jump*`, `.shelf*`, `.library`, `.book*`, `.thumb*`, `.seeds`, `.paint` (thumb) | shell 3.2 |
| `.trailbox`, `.landscard`, `.map`, `.land`, `.node*`, `.coin*`, `.pct`, `.footmap`, `.now`, `.gardenStats`, `.gardenrow*` | shell 3.4 |
| `.board`, `.nums`, `.num*`, `.work`, `.zoom*`, `.side`, `.choice*`, `.choices`, `.dot*`, `.truck*`, `.paint*`, `.tile*`, `.slots`, `.plant*`, `.bottom`, `.taskhead`, `.example`, `.prompt`, `.good`, `.bad` | screens 2.1–2.3 |
| `.player*`, `.track*`, `.clock`, `.timer*`, `.audio*` | screens 2.4 |
| `.ready*`, `.modes*`, `.check*`, `.summary`, `.score*`, `.result*`, `.history*`, `.badge*` | screens 3.1–3.3 |
| `.deck*`, `.round*`, `.play*`, `.visual*`, `.stage*`, `.say*`, `.model*`, `.rate*`, `.levels`, `.feedback*`, `.stamp*` (P3) | screens 4.1–4.2 |
| `.oral*`, `.seal*`, `.queue*`, `.progress*`, `.report*`, `.rows*` (P4) | screens 5.1–5.4 |
| `.side*`, `.panel*`, `.metric*`, `.callout*`, `.setting*`, `.skill*`, `.review-card*`, `.history-row*`, `.parent-shell`, `#gate`, `.field` (P5) | screens 6.1–6.3 |
| `@media (max-width…)` của các nhóm trên | task của nhóm đó, kiểm ở 390×844 |
| Selector chỉ thuộc tính năng không làm (P5 `.trial*`, `.device*`, `.backup*`, `print`) | ngoài phạm vi (Family trial, Print không có trong spec; Backup/Device check thuộc `p5-backup-restore`, `p5-device-offline` — dùng các selector này khi làm hai change đó) |


## P1-P4 (PHASE-4 superset): 450 selectors, 71 shared with app, 379 missing in app
### Shared selectors with differing declarations
- `:root`: --sun: proto `#ffbf32` / app `—`; --accent: proto `#07a979` / app `—`
- `body`: font: proto `700 17px/1.45 ui-rounded,"Avenir Next","Trebuchet MS",system-ui,sans-serif` / app `700 17px/1.45 ui-rounded, "Avenir Next", "Trebuchet MS", system-ui, sans-serif`; background: proto `#d9f6ff` / app `linear-gradient(178deg, #93ddff 0%, #d3f7ff 46%, #fff9d6 78%) fixed`; min-height: proto `100svh` / app `calc(100svh / var(--z))`
- `button`: padding: proto `0` / app `0 20px`; background: proto `none` / app `#ffffffef`; transition: proto `transform .15s,background-color .15s` / app `—`
- `button:disabled`: opacity: proto `.48` / app `0.48`
- `button:focus-visible`: outline: proto `4px solid #216add` / app `4px solid var(--focus)`
- `input:focus-visible`: outline: proto `4px solid #216add` / app `4px solid var(--focus)`
- `h1`: letter-spacing: proto `-.035em` / app `-0.03em`
- `h2`: letter-spacing: proto `-.035em` / app `-0.03em`; font-size: proto `clamp(26px,3.1vw,38px)` / app `clamp(24px, 3vw, 36px)`
- `h3`: letter-spacing: proto `-.035em` / app `—`; line-height: proto `1.18` / app `—`
- `.brand`: letter-spacing: proto `-.055em` / app `-0.05em`; line-height: proto `1.18` / app `—`; font-size: proto `clamp(21px,2.3vw,33px)` / app `clamp(21px, 2.3vw, 31px)`
- `.action`: font-weight: proto `900` / app `—`; letter-spacing: proto `-.015em` / app `—`; line-height: proto `1.18` / app `—`; background: proto `linear-gradient(#11b983,#03a673)` / app `var(--green)`; box-shadow: proto `0 5px 0 #007c5a` / app `0 5px 0 #005d46`; color: proto `white` / app `#fff`; min-height: proto `56px` / app `60px`; padding: proto `10px 24px` / app `—`
- `.ic`: vertical-align: proto `middle` / app `—`
- `header`: width: proto `min(92%,1330px)` / app `min(92%, 1330px)`; padding: proto `24px 0` / app `18px 0`; min-height: proto `100px` / app `—`
- `.row`: gap: proto `12px` / app `10px`
- `.profile`: display: proto `flex` / app `—`; align-items: proto `center` / app `—`; gap: proto `12px` / app `—`; background: proto `#fff` / app `—`; padding: proto `4px 15px 4px 5px` / app `0 14px 0 6px`; border-radius: proto `40px` / app `30px`; max-width: proto `280px` / app `calc(46vw / var(--z))`
- `.brand em`: color: proto `#007956` / app `var(--green)`
- `.square`: background: proto `#ffffffef` / app `—`; box-shadow: proto `0 4px 0 #24557219` / app `—`; border: proto `2px solid white` / app `—`; min-width: proto `50px` / app `—`
- `main`: width: proto `min(92%,1120px)` / app `min(92%, 1120px)`; padding: proto `24px 0 64px` / app `12px 0 64px`
- `.landing`: grid-template-columns: proto `1.06fr 1fr` / app `1fr`; gap: proto `5%` / app `28px`; min-height: proto `calc(100svh - 110px)` / app `—`; padding: proto `18px 0 55px` / app `—`; max-width: proto `1120px` / app `—`
- `.hero`: position: proto `relative` / app `—`; display: proto `flex` / app `—`; flex-direction: proto `column` / app `—`; align-items: proto `center` / app `—`; gap: proto `5px` / app `—`
- `.hero h1`: font-size: proto `clamp(39px,4.45vw,61px)` / app `clamp(36px, 4.4vw, 58px)`; line-height: proto `1.12` / app `—`; letter-spacing: proto `-.045em` / app `—`; text-shadow: proto `0 3px 0 #fff9` / app `—`; position: proto `relative` / app `—`
- `.hero h1 b`: font-weight: proto `900` / app `—`; color: proto `#00835c` / app `var(--green)`
- `.card`: border-radius: proto `36px` / app `32px`; box-shadow: proto `0 8px 0 #d3e6df,0 20px 42px #174e6630` / app `0 8px 0 #d3e6df, 0 20px 42px #174e6630`; padding: proto `clamp(24px,3.1vw,45px)` / app `clamp(22px, 3vw, 42px)`; position: proto `relative` / app `—`
- `.login`: display: proto `grid` / app `—`; gap: proto `23px` / app `—`; padding: proto `clamp(28px,3.3vw,46px)` / app `—`
- `.label`: font-weight: proto `800` / app `—`
- `.entry input`: min-width: proto `0` / app `—`; border: proto `0` / app `2px solid #d6e4ec`; outline: proto `0` / app `—`; color: proto `var(--ink)` / app `—`; background: proto `none` / app `#f7fafc`
- `.avatars`: gap: proto `9px` / app `10px`
- `.avatar`: background: proto `var(--bg)` / app `—`; width: proto `46px` / app `42px`; height: proto `46px` / app `42px`; grid-template-columns: proto `100%` / app `—`; grid-template-rows: proto `100%` / app `—`
- `.pick`: min-height: proto `0` / app `—`; width: proto `21%` / app `—`; max-width: proto `86px` / app `90px`; position: proto `relative` / app `—`; padding: proto `3px` / app `6px`
- `.pick[aria-pressed=true]`: border-color: proto `var(--accent)` / app `var(--green)`
- `.mark`: right: proto `-3px` / app `—`; bottom: proto `0` / app `—`; border-radius: proto `50%` / app `12px`; background: proto `var(--accent)` / app `#04644e`; border: proto `2px solid white` / app `—`; color: proto `white` / app `#fff`; width: proto `26px` / app `—`; height: proto `26px` / app `—`; display: proto `grid` / app `—`; place-items: proto `center` / app `—`
- `.hint`: justify-content: proto `center` / app `—`; gap: proto `7px` / app `8px`; font-size: proto `14px` / app `15px`; font-weight: proto `650` / app `—`; color: proto `#5d7488` / app `var(--soft)`
- `.ghost`: color: proto `var(--green)` / app `—`; padding: proto `0 10px` / app `—`
- `.person`: padding: proto `12px 16px` / app `—`; border-radius: proto `19px` / app `—`; background: proto `#f5f9fc` / app `—`; border: proto `2px solid #deebef` / app `2px solid var(--border)`; justify-content: proto `start` / app `flex-start`; overflow-wrap: proto `anywhere` / app `—`
- `.grid`: gap: proto `20px` / app `14px`
- `.title`: gap: proto `20px` / app `16px`; margin-bottom: proto `22px` / app `—`
- `.banner`: padding: proto `22px` / app `20px`; gap: proto `20px` / app `16px`; margin: proto `20px 0 24px` / app `—`
- `.lesson`: justify-content: proto `start` / app `flex-start`; padding: proto `18px` / app `16px 20px`; gap: proto `18px` / app `—`; border: proto `2px solid #14283c0a` / app `—`; border-radius: proto `24px` / app `—`; min-height: proto `128px` / app `96px`; box-shadow: proto `0 4px 0 #26445413` / app `none`
- `.lesson small`: display: proto `block` / app `—`; margin-top: proto `6px` / app `—`
- `.kicker`: font-size: proto `14px` / app `15px`; letter-spacing: proto `.08em` / app `0.04em`; font-weight: proto `900` / app `—`
- `.board`: padding: proto `25px 32px` / app `—`
- `.nums`: align-items: proto `center` / app `—`
- `.num`: border-radius: proto `50%` / app `—`; width: proto `48px` / app `—`; border: proto `2px solid var(--border)` / app `—`; background: proto `#fff` / app `—`; position: proto `relative` / app `—`
- `.num.done`: background: proto `#def9ed` / app `#e2f6ec`; color: proto `#00785b` / app `—`; border-color: proto `#a8e6cf` / app `—`
- `.work`: grid-template-columns: proto `minmax(0,1fr) 245px` / app `1fr`; gap: proto `22px` / app `20px`; align-items: proto `center` / app `—`
- `.zoom`: overflow: proto `auto` / app `—`; max-height: proto `65vh` / app `—`; overscroll-behavior: proto `contain` / app `—`; border-radius: proto `16px` / app `12px`; background: proto `white` / app `none`
- `.listen`: background: proto `#315fd0` / app `var(--blue)`; box-shadow: proto `0 4px #21459b` / app `0 5px 0 #1f3f8f`; min-height: proto `54px` / app `60px`
- `.choice`: background: proto `white` / app `—`; border: proto `2px solid var(--border)` / app `—`; border-radius: proto `13px` / app `—`; padding: proto `3px 9px` / app `—`; min-height: proto `48px` / app `60px`; font-size: proto `17px` / app `20px`
- `.tile`: font-size: proto `34px` / app `28px`; width: proto `64px` / app `60px`; height: proto `70px` / app `60px`; font-weight: proto `900` / app `—`; border-radius: proto `16px` / app `—`; background: proto `#fff` / app `—`; border: proto `2px solid #bed2e6` / app `2px solid var(--border)`; box-shadow: proto `0 4px #c2d8ea` / app `—`
- `dialog`: padding: proto `30px` / app `28px`; width: proto `min(560px,94%)` / app `min(calc(92vw / var(--z)), 520px)`; box-shadow: proto `0 22px 90px #0a20364d` / app `—`; max-height: proto `90svh` / app `calc(100svh / var(--z) - 32px)`
- `dialog::backdrop`: background: proto `#0f385c66` / app `#183a5380`; backdrop-filter: proto `blur(5px)` / app `—`
- `.summary`: margin: proto `16px 0` / app `—`; gap: proto `20px` / app `10px 20px`
- `.score`: font-size: proto `44px` / app `clamp(36px, 5vw, 44px)`; color: proto `#008361` / app `var(--green)`
- `details`: border: proto `2px solid #e0eaf0` / app `2px solid var(--border)`; padding: proto `14px 18px` / app `4px 18px`
- `summary`: min-height: proto `40px` / app `48px`; line-height: proto `2.2` / app `—`
- `summary b`: float: proto `right` / app `—`
- `.bad`: color: proto `#ae4429` / app `var(--warn)`
- `.notice`: background: proto `#fff1c8` / app `#fff3d6`; color: proto `#79460d` / app `—`; text-align: proto `center` / app `—`; padding: proto `8px` / app `14px 20px`; font-size: proto `15px` / app `—`
- `.prompt`: font-size: proto `clamp(20px,2vw,26px)` / app `22px`; font-weight: proto `800` / app `—`; line-height: proto `1.25` / app `—`
- `.example`: background: proto `#eaf9ec` / app `#f3f7fa`; padding: proto `16px 17px 4px` / app `8px 14px`; border-radius: proto `20px` / app `14px`
- `.passage`: padding: proto `20px 24px` / app `12px 16px`; font-size: proto `19px` / app `—`; text-align: proto `left` / app `—`; background: proto `#fff7de` / app `#fffbea`; color: proto `#284563` / app `—`; border-radius: proto `18px` / app `14px`; max-width: proto `760px` / app `—`; font-weight: proto `650` / app `—`
### Selectors only in prototype
- `button:hover:enabled` {transform:translateY(-2px)}
- `button:active:enabled` {transform:translateY(2px)}
- `summary:focus-visible` {outline:4px solid #216add;outline-offset:3px}
- `#sky` {position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:-1;background:linear-gradient(178deg,#93ddff 0%,#d3f7ff 46%,#fff9d6 78%)}
- `#sky>svg` {width:100%;height:100%}
- `.inline` {display:flex;align-items:center;gap:12px}
- `.group` {display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center}
- `.brand>svg` {width:53px;height:53px}
- `.light` {background:#ffffffef;box-shadow:0 4px 0 #24557219;padding:0 20px;border:2px solid white}
- `.pill` {background:#ffffffef;box-shadow:0 4px 0 #24557219;padding:0 20px;border:2px solid white;border-radius:30px;min-height:49px;font-size:16px}
- `.flat` {background:#f5f9fc;box-shadow:none;padding:0 20px;border:2px solid var(--border)}
- `.pill .ic` {width:21px}
- `.heroArt` {width:96%;max-height:50vh;min-height:270px;filter:drop-shadow(0 8px 0 #1347480a)}
- `.login h2` {font-size:clamp(28px,2.65vw,39px);text-align:center}
- `.entry` {display:flex;align-items:center;gap:13px;padding:0 18px;border:2px solid #d6e4ec;background:#f7fafc;border-radius:17px;color:#7890a3}
- `.entry:focus-within` {box-shadow:0 0 0 4px #21b18419;border-color:var(--accent)}
- `.entry input::placeholder` {color:#8195a8;font-weight:600}
- `.mark svg` {width:16px}
- `.login .action` {min-height:63px;font-size:23px;gap:15px}
- `.action:hover:enabled` {filter:brightness(1.04)}
- `.action:active:enabled` {box-shadow:0 2px #007c5a}
- `.center` {text-align:center}
- `.muted` {font-size:15px;color:var(--soft);font-weight:700}
- `small` {font-size:15px;color:var(--soft);font-weight:700}
- `.hint .ic` {width:18px;height:18px}
- `.flat:hover` {background:#eaf7ff}
- `.choice:hover` {background:#eaf7ff}
- `.profile span.name` {overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
- `.people` {display:grid;gap:12px;max-height:34vh;overflow:auto}
- `.person>svg` {margin-left:auto}
- `.cols` {grid-template-columns:repeat(2,minmax(0,1fr))}
- `.top` {margin-bottom:23px}
- `.top h2` {overflow-wrap:anywhere}
- `.home` {max-width:970px}
- `.title p` {margin-top:7px}
- `.title>.avatar` {height:82px;width:82px}
- `.title .flat` {margin-left:auto}
- `.banner>div` {flex:1}
- `.bar>div` {height:100%;background:#0bbb80;border-radius:30px}
- `.lesson>svg:first-child` {width:75px;height:75px}
- `.lesson>svg:last-child` {margin-left:auto}
- `.lesson b` {display:block;font-size:21px;letter-spacing:-.03em}
- `.board h2` {font-size:30px}
- `.board .top` {margin-bottom:12px}
- `.meta` {display:flex;align-items:center;gap:10px;font-size:15px;margin-bottom:4px}
- `.meta>span` {color:#5d768d}
- `.num.current` {color:white;background:var(--ink);border-color:var(--ink)}
- `.choice.current` {color:white;background:var(--ink);border-color:var(--ink)}
- `.pic` {position:relative;isolation:isolate;width:100%}
- `.pic img` {width:100%;height:auto;display:block;border-radius:15px}
- `.zoom.big .pic` {min-width:1020px}
- `.zoom.big` {outline:2px solid var(--border)}
- `.dot` {position:absolute;transform:translate(-50%,-50%);border:3px solid white;background:#214576eb;box-shadow:0 2px 6px #102d5266;color:#fff;min-height:0;min-width:36}
- `.dot:before` {content:"";position:absolute;inset:-7px}
- `.dot:hover:enabled` {transform:translate(-50%,-50%) scale(1.07)}
- `.dot:active:enabled` {transform:translate(-50%,-50%) scale(1.07)}
- `.dot.filled` {background:#008365}
- `.dot.picked` {box-shadow:0 0 0 4px #ffbf39}
- `.dot:disabled` {opacity:1;background:#687b88}
- `.dot.truck` {width:7.7%;min-width:33px;height:7.3%;padding:0;background:transparent;border:2px dashed #3d83bc;box-shadow:none;border-radius:9px}
- `.truck.colored` {border-style:solid;border-color:var(--paint);background:var(--paint);mix-blend-mode:multiply}
- `.truck.picked` {outline:3px solid #193958;outline-offset:3px}
- `.controls` {display:grid;gap:12px;background:#f4f8fb;border-radius:22px;padding:16px}
- `.options` {display:grid;gap:8px;grid-template-columns:1fr 1fr}
- `.choice.taken:not(.current)` {background:#dcf9ea;color:#086647}
- `.paint` {width:32px;height:32px;display:grid;place-items:center;border-radius:50%;border:1px solid #0002;color:white}
- `.choice.current .paint` {box-shadow:0 0 0 2px #fff}
- `.tools` {display:flex;flex-wrap:wrap;gap:8px;align-items:center}
- `.tools button` {flex:1;font-size:15px;padding:0 5px}
- `.tools .ic` {width:20px}
- `.help` {display:flex;justify-content:space-between;gap:14px;align-items:center;margin-bottom:15px}
- `.help p` {font-size:16px}
- `.help .ghost` {white-space:nowrap}
- `.bottom` {border-top:2px solid #e8f0f4;padding-top:17px;margin-top:20px;display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap}
- `.bottom small` {margin-right:auto}
- `.spell` {display:grid;justify-items:center;gap:20px;background:#f6fbff;border-radius:24px;padding:20px}
- `.goat` {width:160px;height:145px;object-fit:contain;mix-blend-mode:multiply}
- `.tile.letter` {background:#ffe3a0;border-color:#ffc750;box-shadow:0 4px #eaaa33}
- `.tile.void` {box-shadow:none;border-style:dashed}
- `.tile.letter:disabled` {opacity:.28}
- `dialog .between` {margin-bottom:16px}
- `dialog h2` {font-size:27px}
- `dialog li` {margin-bottom:9px}
- `dialog .grid` {gap:12px}
- `dialog p` {font-size:16px}
- `.history` {display:flex;padding:16px 18px;border:2px solid var(--border);justify-content:space-between;text-align:left;width:100%;margin:14px 0;border-radius:20px;backgrou}
- `.history b` {margin-left:auto}
- `#toast` {position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:10;background:var(--ink);color:white;box-shadow:0 5px 20px #183a5350;border-radius:20px;p}
- `#toast:empty` {display:none}
- `@media(max-width:950px) header` {padding:15px 0;min-height:80px}
- `@media(max-width:950px) .landing` {gap:3%;min-height:calc(100svh - 86px)}
- `@media(max-width:950px) .heroArt` {width:110%}
- `@media(max-width:950px) .hero h1` {font-size:4.4vw}
- `@media(max-width:950px) .label` {font-size:17px}
- `@media(max-width:950px) .login` {padding:26px;gap:17px}
- `@media(max-width:950px) .board` {padding:23px}
- `@media(max-width:950px) .work` {grid-template-columns:minmax(0,1fr) 206px;gap:14px}
- `@media(max-width:950px) .controls` {padding:12px}
- `@media(max-width:950px) .lesson` {padding:14px;gap:12px}
- `@media(max-width:950px) .lesson>svg:first-child` {width:60px;height:60px}
- `@media(max-width:950px) .lesson b` {font-size:19px}
- `@media(max-width:950px) .dot` {font-size:14px;min-width:32px;height:32px;padding:0 5px}
- `@media(max-width:760px) header` {width:93%;min-height:70px;gap:6px;padding:12px 0}
- `@media(max-width:760px) .brand` {font-size:20px;gap:5px}
- `@media(max-width:760px) .brand>svg` {width:39px;height:39px}
- `@media(max-width:760px) .brand span` {line-height:1.02}
- `@media(max-width:760px) .brand em` {display:block}
- `@media(max-width:760px) .pill` {min-height:48px;width:48px;padding:0}
- `@media(max-width:760px) .square` {min-height:48px;width:48px;padding:0}
- `@media(max-width:760px) .pill span` {display:none}
- `@media(max-width:760px) header .row` {gap:6px}
- `@media(max-width:760px) .profile` {max-width:45vw;font-size:14px;gap:4px;padding-right:9px}
- `@media(max-width:760px) .profile .avatar` {width:38px;height:38px}
- `@media(max-width:760px) .profile .ic` {width:16px}
- `@media(max-width:760px) main` {width:94%;padding:14px 0 45px}
- `@media(max-width:760px) .landing` {display:flex;flex-direction:column;justify-content:center;gap:8px;padding:12px 0 34px;min-height:calc(100svh - 74px)}
- `@media(max-width:760px) .hero` {width:100%;max-width:490px;flex-direction:row;text-align:left;justify-content:center;gap:0}
- `@media(max-width:760px) .hero h1` {font-size:clamp(24px,6.65vw,36px);max-width:55%;line-height:1.12}
- `@media(max-width:760px) .heroArt` {min-height:0;width:46%;height:auto;margin-left:-4%;max-height:180px}
- `@media(max-width:760px) .card` {border-radius:26px;padding:20px}
- `@media(max-width:760px) .login` {width:96%;padding:24px;gap:17px}
- `@media(max-width:760px) .login h2` {font-size:27px}
- `@media(max-width:760px) .label` {margin-bottom:6px}
- `@media(max-width:760px) .entry input` {height:52px;font-size:18px}
- `@media(max-width:760px) .login .action` {min-height:56px;font-size:20px}
- `@media(max-width:760px) .mark` {width:23px;height:23px}
- `@media(max-width:760px) .hint` {font-size:13px}
- `@media(max-width:760px) .cols` {grid-template-columns:1fr}
- `@media(max-width:760px) .work` {grid-template-columns:1fr}
- `@media(max-width:760px) .grid` {gap:12px}
- `@media(max-width:760px) .lesson` {min-height:97px}
- `@media(max-width:760px) .title` {flex-wrap:wrap;gap:10px;margin-bottom:15px}
- `@media(max-width:760px) .banner` {flex-wrap:wrap;gap:10px;margin:12px 0 20px;padding:17px}
- `@media(max-width:760px) .top` {flex-wrap:wrap;gap:10px}
- `@media(max-width:760px) .bottom` {flex-wrap:wrap;gap:10px;margin-top:14px;padding-top:13px}
- `@media(max-width:760px) .help` {flex-wrap:wrap;gap:10px;margin-bottom:10px}
- `@media(max-width:760px) .summary` {flex-wrap:wrap;gap:10px;padding:15px}
- `@media(max-width:760px) .title .avatar` {display:none}
- `@media(max-width:760px) .title .flat` {margin:0}
- `@media(max-width:760px) .banner>div` {flex-basis:100%}
- `@media(max-width:760px) .banner>.action` {flex-basis:100%}
- `@media(max-width:760px) .board h2` {font-size:24px}
- `@media(max-width:760px) .help .ghost` {padding:0}
- `@media(max-width:760px) .board` {padding:16px}
- `@media(max-width:760px) .controls` {grid-template-columns:1fr;gap:10px}
- `@media(max-width:760px) .options` {grid-template-columns:repeat(3,1fr)}
- `@media(max-width:760px) .options.four` {grid-template-columns:repeat(2,1fr)}
- `@media(max-width:760px) .tools` {justify-content:center}
- `@media(max-width:760px) .tools button` {flex:none;padding:0 15px}
- `@media(max-width:760px) .choice` {font-size:16px}
- `@media(max-width:760px) .nums` {gap:6px}
- `@media(max-width:760px) .num` {width:45px;min-height:45px}
- `@media(max-width:760px) .bottom .action` {font-size:16px;padding:9px 14px}
- `@media(max-width:760px) .bottom small` {order:-1;width:100%;text-align:center}
- `@media(max-width:760px) .bottom .flat` {padding:0 11px}
- `@media(max-width:760px) .dot` {font-size:12px;min-width:26px;height:27px;border-width:2px;padding:0 4px}
- `@media(max-width:760px) .dot:before` {inset:-4px}
- `@media(max-width:760px) .dot.truck` {min-width:26px;min-height:19px}
- `@media(max-width:760px) .spell` {padding:12px 6px}
- `@media(max-width:760px) .tile` {width:13vw;max-width:60px;height:60px}
- `@media(max-width:760px) .group` {gap:9px}
- `@media(max-width:760px) .score` {font-size:36px}
- `@media(max-width:760px) dialog` {padding:22px}
- `@media(max-width:760px) .kicker` {font-size:12px}
- `@media(max-width:760px) .meta` {font-size:13px}
- `@media(max-width:760px) .history` {font-size:15px}
- `@media(max-width:760px) .title h2` {font-size:25px}
- `@media(prefers-reduced-motion:reduce) *` {transition:none!important}
- `.testgrid` {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
- `.shelf` {padding:clamp(20px,3vw,38px)}
- `.shelf h2` {font-size:clamp(25px,3vw,38px);overflow-wrap:anywhere}
- `.testbook` {border-radius:24px;border:2px solid var(--border);padding:9px 9px 21px;background:#fff;text-align:left;display:flex;flex-direction:column;align-items:stretch;ju}
- `.testbook .cover` {border-radius:16px;width:100%;height:clamp(125px,13vw,175px);overflow:hidden;background:#daefdb;display:grid;place-items:center}
- `.cover img` {height:100%;width:100%;object-fit:cover;display:block}
- `.cover svg` {height:92%;width:auto}
- `.testbook .body` {padding:5px 9px 0;display:grid;gap:7px;flex:auto}
- `.testbook .body b` {font-size:24px;line-height:1.2;letter-spacing:-.04em}
- `.testbook .body>span:last-child` {align-self:end;margin-top:8px;font-size:17px;color:var(--green)}
- `.pilltime` {font-size:18px;display:flex;gap:6px;align-items:center;padding:8px 12px;border-radius:15px;background:#fff2cf;white-space:nowrap;font-variant-numeric:tabular-nu}
- `.testtop` {display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
- `.testtop .bar` {margin:0;flex:1;min-width:68px}
- `.testtop .flat` {font-size:16px;padding:0 12px}
- `.taskhead` {margin:19px 0;display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap}
- `.taskhead h2` {font-size:clamp(22px,2.4vw,30px)}
- `.taskhead .nums` {flex-wrap:wrap;gap:5px}
- `.taskhead .num` {font-size:16px;min-height:48px;min-width:48px}
- `.problem` {display:grid;justify-items:center;gap:18px;padding:18px 10px;background:#f4f9fd;border-radius:22px;text-align:center}
- `.figure` {height:clamp(150px,24vh,230px);width:100%;max-width:390px;object-fit:contain;border-radius:20px;mix-blend-mode:multiply}
- `.answerOpt` {padding:10px 18px;min-width:92px;font-size:21px;overflow-wrap:anywhere}
- `.answerOpt.current` {background:#224a78}
- `.ex` {background:#fff6da;border-radius:13px;padding:9px 16px;margin:10px 0;font-size:16px;color:#745420}
- `.mainimg` {max-width:785px;margin:auto;display:block;position:relative}
- `.mainimg img` {width:100%;display:block}
- `.mainimg.tall` {max-width:430px}
- `.big .mainimg` {min-width:920px}
- `.word` {letter-spacing:.12em;font-size:clamp(25px,3.5vw,38px);font-weight:900;overflow-wrap:anywhere}
- `.field` {color:#143b61;background:white;border:2px solid #adc5d9;padding:10px 12px;border-radius:14px;font-size:24px;text-align:center;width:min(290px,100%)}
- `.gridlist` {display:grid;gap:9px}
- `.gridlist button` {width:100%;margin:0;justify-content:space-between;text-align:left;flex-wrap:wrap;font-size:16px}
- `.gridlist b` {white-space:nowrap}
- `.audiobox` {background:#f2f8fd;padding:12px;border-radius:20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:15px}
- `.audiobox audio` {max-width:100%;min-width:190px;flex:1;height:42px}
- `.audiobox button` {font-size:16px;padding:0 12px}
- `.scrollhint` {font-size:15px}
- `.mainimg .dot` {transform:translate(-50%,-50%)}
- `.mainimg .dot:active:enabled` {transform:translate(-50%,-50%)}
- `.mainimg .dot:hover:enabled` {transform:translate(-50%,-50%)}
- `.linehelp` {width:100%;height:100%;top:0;left:0;position:absolute;pointer-events:none}
- `select` {padding:8px;font:inherit;border:1px solid #c3d9ea;border-radius:10px}
- `dialog .flat` {padding:8px 12px}
- `#brief .choice` {padding:10px}
- `.clockLow` {color:#922800;background:#ffe2d7}
- `.mini` {font-size:15px;min-height:44px;padding:6px 12px}
- `.reviewitem` {padding:14px 0;border-top:1px solid #dee7ec}
- `.reviewitem img` {width:155px;max-height:110px;object-fit:contain;height:96px;max-width:46%}
- `.reviewitem p` {font-size:16px;overflow-wrap:anywhere}
- `@media(max-width:900px) .testgrid` {gap:10px}
- `@media(max-width:900px) .testbook .body b` {font-size:20px}
- `@media(max-width:900px) .testbook .body` {padding:3px}
- `@media(max-width:900px) .answerOpt` {font-size:18px}
- `@media(max-width:900px) .board` {padding:18px}
- `@media(max-width:900px) .bottom` {flex-wrap:wrap}
- `@media(max-width:900px) .testtop .row` {gap:6px}
- `@media(max-width:760px) .testgrid` {grid-template-columns:1fr;gap:16px}
- `@media(max-width:760px) .testbook` {display:grid;grid-template-columns:34% minmax(0,1fr);align-items:center;padding:9px;gap:12px;text-align:left}
- `@media(max-width:760px) .testbook .cover` {height:118px}
- `@media(max-width:760px) .testbook .body` {gap:4px}
- `@media(max-width:760px) .testbook .body b` {font-size:21px}
- `@media(max-width:760px) .testbook .body>span:last-child` {margin:0}
- `@media(max-width:760px) .cover svg` {max-width:98%;max-height:90%}
- `@media(max-width:760px) .shelf` {padding:16px}
- `@media(max-width:760px) .taskhead` {gap:10px;margin:12px 0}
- `@media(max-width:760px) .taskhead .num` {width:40px;min-height:42px}
- `@media(max-width:760px) .taskhead .nums` {gap:5px}
- `@media(max-width:760px) .testtop .bar` {display:none}
- `@media(max-width:760px) .testtop` {gap:8px}
- `@media(max-width:760px) .testtop .kicker` {width:100%}
- `@media(max-width:760px) .testtop .flat` {font-size:14px;padding:0 9px}
- `@media(max-width:760px) .testtop .row` {flex-wrap:wrap}
- `@media(max-width:760px) .pilltime` {font-size:15px}
- `@media(max-width:760px) .word` {font-size:26px}
- `@media(max-width:760px) .answerOpt` {padding:9px 13px}
- `@media(max-width:760px) .problem` {padding:14px 7px;gap:12px}
- `@media(max-width:760px) .problem .tile` {min-width:36px;font-size:24px;max-width:42px;height:50px}
- `@media(max-width:760px) .problem .group` {gap:6px}
- `@media(max-width:760px) .audiobox` {gap:6px}
- `@media(max-width:760px) .mainimg .dot` {font-size:12px}
- `@media(max-width:760px) .shelf .flat` {padding:0 12px}
- `main.home` {max-width:1140px;padding-top:8px}
- `.trailbox` {display:grid;grid-template-columns:minmax(0,2.1fr) minmax(290px,1fr);gap:23px;align-items:start}
- `.trailbox .card` {padding:24px;border-radius:30px}
- `.landscard` {padding:20px 20px 9px!important}
- `.landscard>.between` {padding:0 6px}
- `.map` {isolation:isolate;position:relative;aspect-ratio:780/520;border-radius:24px;margin:14px 0 5px;overflow:hidden;background:#c0ebb2;container-type:inline-size}
- `.map .land` {position:absolute;width:100%;height:100%}
- `.pct` {background:#e5f7ec;color:#10744c;padding:7px 14px;border-radius:25px;font-size:15px}
- `.node` {position:absolute;display:flex;flex-direction:column;gap:7px;transform:translate(-50%,-45%);border-radius:22px;white-space:nowrap;min-width:48px;min-height:48px}
- `.node:hover:enabled` {transform:translate(-50%,-48%) scale(1.035)}
- `.node:active:enabled` {transform:translate(-50%,-41%)}
- `.node b` {letter-spacing:-.025em;font-size:clamp(12px,2.27cqw,17px);border-radius:24px;background:#fff;color:#1c4254;line-height:1.22;padding:4px 11px;box-shadow:0 3px 0 }
- `.coin` {display:grid;place-items:center;position:relative;height:clamp(49px,10.7cqw,88px);aspect-ratio:1;border:5px solid white;background:#fff4d4;border-radius:100%;bo}
- `.coin>svg` {width:75%;height:75%}
- `.node:nth-child(odd) .coin` {background:#e2f5ff}
- `.coin i` {position:absolute;background:#153d66;color:white;font-size:clamp(12px,2.45cqw,17px);font-style:normal;display:grid;place-items:center;top:-10%;left:-15%;border:}
- `.coin .ic` {width:90%;height:90%}
- `.node.next .coin` {outline:4px solid #ffac12;outline-offset:2px}
- `.node.next b` {background:#163e65;color:white}
- `.won .coin i` {background:#008260;color:white}
- `.won b` {background:#008260;color:white}
- `.won .coin` {border-color:#e7fff3}
- `.footmap` {gap:7px}
- `.footmap .ghost` {padding:0;font-size:15px;white-space:nowrap}
- `.footmap small` {font-size:14px}
- `.now` {display:grid;gap:15px}
- `.now .row>svg` {width:60px;height:60px}
- `.now h3` {font-size:25px}
- `.now .ghost` {min-height:48px}
- `.gardenStats` {display:grid;gap:14px}
- `.gardenrow` {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center}
- `.counts` {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;text-align:center;margin:20px 0 14px}
- `.gardenrow>div` {background:#f1f8fa;border-radius:16px;padding:12px 3px;display:grid;justify-items:center;gap:2px}
- `.counts>div` {background:#f1f8fa;border-radius:16px;padding:12px 3px;display:grid;justify-items:center;gap:2px}
- `.gardenrow svg` {width:40px;height:40px}
- `.gardenrow b` {font-size:22px}
- `.gardenrow small` {font-size:14px}
- `.gardenrow>div:nth-child(2)` {background:#fff0ed}
- `.gardenrow>div:nth-child(3)` {background:#fff6d5}
- `.gardenStats .ghost` {padding:0}
- `.banner>svg` {width:62px;height:62px}
- `.twoscores` {display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px}
- `.twoscores>div` {border-radius:18px;padding:17px;background:#e7f8f1}
- `.twoscores>div+div` {background:#e7f1ff}
- `.twoscores h2` {font-size:clamp(20px,3vw,30px)}
- `.counts>div:nth-child(2)` {background:#e8f8e4}
- `.counts>div:nth-child(3)` {background:#fff4d5}
- `.trend` {display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-height:70px;justify-content:space-between;border-top:1px solid #ddeaf0;padding:10px 0}
- `.trend span` {display:flex;align-items:center;gap:9px;flex-wrap:wrap}
- `.trend>div` {display:flex;align-items:center;gap:9px;flex-wrap:wrap}
- `.trend span>svg` {width:36px}
- `.trend .flat` {padding:0 14px}
- `.reviewlog` {margin:24px 0 12px}
- `.activity` {display:grid;grid-template-columns:1.25fr 1fr;gap:18px;align-items:center;margin:24px 0}
- `.activity>div` {text-align:center;display:grid;gap:15px;justify-items:center;min-width:0}
- `.activity>div:first-child` {padding:19px 16px;background:#f3f9fe;border-radius:25px}
- `.activity h3` {color:#087558}
- `.activity .prompt` {color:var(--ink);font-size:clamp(20px,2.1vw,25px);line-height:1.35}
- `.visuals` {display:flex;justify-content:center;gap:10px;max-width:100%;width:100%}
- `.visuals>div` {min-width:0;flex:1}
- `.visuals img` {width:100%;height:clamp(130px,18vw,220px);object-fit:contain;mix-blend-mode:multiply}
- `.ratings` {display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}
- `.ratings .choice` {padding:8px 6px}
- `.example p` {color:#276048}
- `.dots i` {height:44px;width:44px;border-radius:50%;box-shadow:0 0 0 2px #b4c8d6}
- `.problem .tile` {min-width:48px}
- `.home summary` {line-height:1.55;min-height:44px}
- `.home h2` {overflow-wrap:anywhere}
- `.problem>div>.zoom:not(.big) .mainimg` {max-width:650px}
- `@media(max-width:950px) .trailbox` {grid-template-columns:minmax(0,1fr);gap:19px}
- `@media(max-width:950px) .trailbox aside` {grid-template-columns:repeat(2,minmax(0,1fr))}
- `@media(max-width:950px) .trailbox .card` {padding:18px}
- `@media(max-width:950px) .now .row>svg` {width:48px}
- `@media(max-width:950px) .now h3` {font-size:22px}
- `@media(max-width:950px) .landscard` {padding:16px 16px 7px!important}
- `@media(max-width:950px) .now .action` {padding:8px 11px;font-size:17px}
- `@media(max-width:950px) .gardenStats .flat` {padding:8px 11px;font-size:17px}
- `@media(max-width:760px) .activity` {grid-template-columns:1fr;gap:13px}
- `@media(max-width:760px) .activity>div` {gap:10px}
- `@media(max-width:760px) .activity>div:first-child` {padding:14px 12px}
- `@media(max-width:760px) .visuals img` {max-height:159px}
- `@media(max-width:760px) .landscard>.between` {padding:0 2px}
- `@media(max-width:760px) .resultsbtn.pill` {width:auto;padding:0 12px;font-size:15px}
- `@media(max-width:760px) .board .bottom` {gap:6px}
- `@media(max-width:760px) .board .bottom button` {padding:0 9px;font-size:15px}
- `@media(max-width:760px) .now .row>svg` {width:44px;height:44px}
- `@media(max-width:760px) .trend .flat` {padding:5px 9px}
- `@media(max-width:760px) .taskhead h2` {font-size:23px}
- `@media(max-width:760px) .home .top` {margin-bottom:14px}
- `@media(max-width:760px) .passage` {font-size:17px;padding:15px}
- `@media(max-width:760px) .twoscores` {gap:9px}
- `@media(max-width:760px) .twoscores>div` {padding:11px}
- `@media(max-width:760px) .home .card` {padding:18px}
- `@media(max-width:760px) .home summary b` {float:none;display:block}
- `@media(max-width:760px) .home details` {padding:12px 14px}
- `@media(max-width:760px) .home details .action` {font-size:17px;padding:8px 14px}
- `@media(max-width:620px) .trailbox aside` {grid-template-columns:1fr;gap:16px}
- `@media(max-width:620px) .landscard` {padding:13px 9px 5px!important}
- `@media(max-width:620px) .landscard h3` {font-size:19px}
- `@media(max-width:620px) .pct` {font-size:13px;padding:6px 10px}
- `@media(max-width:620px) .footmap small` {font-size:12px}
- `@media(max-width:620px) .footmap .ghost` {font-size:13px;gap:4px}
- `@media(max-width:620px) .coin` {border-width:3px}
- `@media(max-width:620px) .coin i` {width:48%;height:48%}
- `@media(max-width:620px) .node b` {padding:3px 6px}
- `@media(max-width:620px) .node` {gap:5px}
- `@media(max-width:620px) .map` {aspect-ratio:1.12}
- `@media(max-width:620px) .land` {height:100%;width:100%}
- `@media(max-width:620px) .gardenStats` {gap:8px}
- `@media(max-width:620px) .now` {gap:10px}
- `@media(max-width:620px) .gardenrow>div` {padding:9px;display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:4px}
- `@media(max-width:620px) .home .top h2` {font-size:24px}
- `@media(max-width:620px) .home .top>div` {min-width:0}
- `@media(max-width:620px) .home .top` {flex-wrap:wrap}
- `@media(max-width:620px) .home .bottom` {gap:9px}
- `@media(max-width:620px) .home .bottom button` {font-size:16px;padding:6px 13px}
- `@media(max-width:620px) .counts>div` {font-size:14px}
- `@media(max-width:620px) .gardenrow svg` {width:32px;height:32px}
- `@media(max-width:620px) .gardenrow small` {width:100%}
- `@media(max-width:620px) .now p` {font-size:16px}
- `@media(max-width:620px) .now .ghost` {width:100%}
- `@media(max-width:390px) .landscard h3` {font-size:17px}
- `@media(max-width:390px) .node b` {font-size:11px}
- `@media(max-width:390px) .node .coin` {height:46px}
- `@media(max-width:390px) .footmap small` {max-width:58%}
- `@media(max-width:390px) .home .top h2` {font-size:22px}
- `@media(max-width:390px) .home .top>div` {max-width:100%}
- `@media(max-width:390px) .ratings .choice` {font-size:15px}
- `@media(max-width:390px) .board .bottom` {justify-content:center}
- `@media(max-width:390px) .counts>div` {font-size:13px}
- `@media(max-width:390px) .home .bottom button` {font-size:15px;padding:6px 9px}

## PHASE-5: 265 selectors, 38 shared with app, 227 missing in app
### Shared selectors with differing declarations
- `:root`: --muted: proto `#5d7488` / app `—`; --green: proto `#08785f` / app `#008363`; --mint: proto `#dff7ea` / app `—`; --line: proto `#dbe8ef` / app `—`; --sky: proto `#dff6ff` / app `—`; --sun: proto `#ffbf3f` / app `—`; --coral: proto `#ff7655` / app `—`; --blue: proto `#4778dc` / app `#315fd0`; --paper: proto `#fff` / app `—`; --shadow: proto `0 8px 0 #cfe4dc,0 18px 40px #15435e1f` / app `—`; --scale: proto `1` / app `—`
- `html`: font-size: proto `calc(16px * var(--scale))` / app `—`; scroll-behavior: proto `smooth` / app `—`
- `body`: min-height: proto `100svh` / app `calc(100svh / var(--z))`; font: proto `700 1rem/1.45 ui-rounded,"Avenir Next","Trebuchet MS",system-ui,sans-serif` / app `700 17px/1.45 ui-rounded, "Avenir Next", "Trebuchet MS", system-ui, sans-serif`; background: proto `linear-gradient(#9fe1ff 0,#e3f9ff 41%,#fffbdc 100%)` / app `linear-gradient(178deg, #93ddff 0%, #d3f7ff 46%, #fff9d6 78%) fixed`; overflow-x: proto `hidden` / app `—`
- `button`: padding: proto `10px 17px` / app `0 20px`; border-radius: proto `16px` / app `17px`; background: proto `#f2f7fa` / app `#ffffffef`; font-weight: proto `850` / app `800`; gap: proto `8px` / app `9px`; transition: proto `transform .15s,filter .15s` / app `—`; max-width: proto `100%` / app `—`
- `button:disabled`: opacity: proto `.45` / app `0.48`; transform: proto `none` / app `—`
- `button:focus-visible`: outline: proto `4px solid #245fde` / app `4px solid var(--focus)`
- `input:focus-visible`: outline: proto `4px solid #245fde` / app `4px solid var(--focus)`
- `h1`: letter-spacing: proto `-.035em` / app `-0.03em`; line-height: proto `1.16` / app `1.18`; font-size: proto `clamp(2rem,4.5vw,3.7rem)` / app `—`
- `h2`: letter-spacing: proto `-.035em` / app `-0.03em`; line-height: proto `1.16` / app `1.18`; font-size: proto `clamp(1.55rem,3vw,2.35rem)` / app `clamp(24px, 3vw, 36px)`
- `h3`: letter-spacing: proto `-.035em` / app `—`; line-height: proto `1.16` / app `—`; font-size: proto `1.25rem` / app `22px`
- `p`: color: proto `var(--muted)` / app `var(--soft)`
- `.wrap`: width: proto `min(94%,1180px)` / app `—`; margin: proto `auto` / app `—`; min-width: proto `0` / app `—`
- `.brand`: gap: proto `10px` / app `9px`; font-size: proto `clamp(1.2rem,2.2vw,1.9rem)` / app `clamp(21px, 2.3vw, 31px)`; font-weight: proto `950` / app `900`; letter-spacing: proto `-.05em` / app `-0.05em`
- `.brand svg`: width: proto `52px` / app `48px`; height: proto `52px` / app `48px`
- `.between`: gap: proto `10px` / app `12px`
- `.profile`: display: proto `flex` / app `—`; align-items: proto `center` / app `—`; gap: proto `10px` / app `—`; background: proto `#fff` / app `—`; border: proto `3px solid #fff` / app `—`; padding: proto `4px 13px 4px 5px` / app `0 14px 0 6px`; border-radius: proto `40px` / app `30px`; box-shadow: proto `0 4px 13px #173d5420` / app `—`; max-width: proto `250px` / app `calc(46vw / var(--z))`
- `.tabs`: align-items: proto `center` / app `—`; gap: proto `10px` / app `8px`
- `.status`: display: proto `flex` / app `—`; align-items: proto `center` / app `—`; gap: proto `10px` / app `—`; justify-content: proto `flex-end` / app `—`
- `.avatar`: font-size: proto `26px` / app `—`; background: proto `var(--av,#ffe4b6)` / app `—`
- `.ghost`: background: proto `#fff` / app `none`; color: proto `var(--green)` / app `—`; border: proto `2px solid #fff` / app `2px solid var(--border)`
- `main`: padding: proto `18px 0 64px` / app `12px 0 64px`; overflow-wrap: proto `anywhere` / app `—`
- `.card`: background: proto `#fffffff5` / app `#fff`; border: proto `1px solid #fff` / app `—`; border-radius: proto `28px` / app `32px`; padding: proto `clamp(19px,3vw,34px)` / app `clamp(22px, 3vw, 42px)`; box-shadow: proto `var(--shadow)` / app `0 8px 0 #d3e6df, 0 20px 42px #174e6630`
- `.grid`: gap: proto `18px` / app `14px`
- `.landing`: min-height: proto `calc(100svh - 105px)` / app `—`; grid-template-columns: proto `1.1fr .9fr` / app `1fr`; gap: proto `5%` / app `28px`
- `.login`: display: proto `grid` / app `—`; gap: proto `20px` / app `—`; min-width: proto `0` / app `—`; margin-top: proto `20px` / app `—`
- `.label`: margin-bottom: proto `8px` / app `10px`
- `.notice`: background: proto `#fff5d5` / app `#fff3d6`; color: proto `#714f0c` / app `—`; padding: proto `12px 16px` / app `14px 20px`; text-align: proto `center` / app `—`; overflow-wrap: proto `anywhere` / app `—`
- `.hero`: display: proto `grid` / app `—`; grid-template-columns: proto `1.35fr .65fr` / app `—`; gap: proto `20px` / app `—`; margin-bottom: proto `22px` / app `—`; min-width: proto `0` / app `—`
- `.today`: display: proto `grid` / app `—`; gap: proto `18px` / app `—`; overflow: proto `hidden` / app `—`; position: proto `relative` / app `—`; background: proto `linear-gradient(145deg,#effcf4,#fff)` / app `#fffbea`; min-height: proto `265px` / app `—`; min-width: proto `0` / app `—`
- `.kicker`: letter-spacing: proto `.09em` / app `0.04em`; font-size: proto `.78rem` / app `15px`; font-weight: proto `950` / app `—`; line-height: proto `1.4` / app `—`
- `.summary`: display: proto `grid` / app `flex`; grid-template-columns: proto `repeat(4,minmax(0,1fr))` / app `—`; gap: proto `12px` / app `10px 20px`; margin: proto `18px 0` / app `—`
- `.bar`: background: proto `#dfeaf0` / app `#d7e8e8`; border-radius: proto `20px` / app `30px`
- `.person`: border: proto `2px solid var(--line)` / app `2px solid var(--border)`; background: proto `#f7fbfd` / app `—`; min-width: proto `0` / app `—`
### Selectors only in prototype
- `body.reduce *` {scroll-behavior:auto!important;transition:none!important;animation:none!important}
- `textarea` {font:inherit;color:inherit}
- `select` {font:inherit;color:inherit}
- `button:hover` {transform:translateY(-2px);filter:brightness(1.02)}
- `button:active` {transform:translateY(1px)}
- `textarea:focus-visible` {outline:4px solid #245fde;outline-offset:3px}
- `select:focus-visible` {outline:4px solid #245fde;outline-offset:3px}
- `[tabindex]:focus-visible` {outline:4px solid #245fde;outline-offset:3px}
- `small` {font-size:.86rem;color:var(--muted)}
- `.sky` {position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
- `.sky svg` {width:100%;height:100%}
- `.header` {min-height:88px;display:flex;justify-content:space-between;align-items:center;gap:12px;overflow-wrap:anywhere;flex-wrap:wrap;padding-block:10px}
- `.pills` {display:flex;align-items:center;gap:10px;overflow-wrap:anywhere;flex-wrap:wrap}
- `.checks` {display:flex;align-items:center;gap:10px;overflow-wrap:anywhere;flex-wrap:wrap}
- `.metric-head` {display:flex;align-items:center;gap:10px;overflow-wrap:anywhere;flex-wrap:wrap;min-width:0}
- `.profile b` {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
- `.primary` {background:linear-gradient(#13b984,#049d70);color:#fff;box-shadow:0 5px 0 #057758;font-size:1.05rem}
- `.primary:active` {box-shadow:0 2px 0 #057758}
- `.outline` {background:#fff;border:2px solid var(--line)}
- `.danger` {color:#a2372b;background:#fff1ee;border:2px solid #ffd5cd}
- `.round` {width:50px;padding:0;border-radius:50%;background:#fff}
- `.cols` {grid-template-columns:repeat(2,minmax(0,1fr))}
- `.three` {grid-template-columns:repeat(3,minmax(0,1fr))}
- `.welcome` {display:grid;gap:18px;min-width:0}
- `.welcome h1 span` {color:var(--green)}
- `.hill` {width:100%;max-height:340px}
- `.field` {width:100%;min-height:56px;border:2px solid var(--line);border-radius:15px;padding:10px 15px;background:#f8fbfd}
- `.pets` {display:flex;gap:10px;justify-content:space-between}
- `.pet` {width:22%;padding:5px;aspect-ratio:1;border-radius:50%;font-size:2rem;border:3px solid transparent}
- `.pet[aria-pressed=true]` {border-color:var(--green);background:#e7f8f0}
- `.today:after` {content:"";position:absolute;width:230px;height:230px;border-radius:50%;background:#bdebd1;right:-82px;bottom:-110px}
- `.today>*` {position:relative;z-index:1}
- `.today h1` {font-size:clamp(2rem,3.6vw,3rem)}
- `.today p` {max-width:580px}
- `.next` {display:flex;gap:14px;align-items:center;background:#edf6ff;border-radius:20px;padding:15px;overflow-wrap:anywhere;flex-wrap:wrap;min-width:0}
- `.next .bigicon` {font-size:2.5rem}
- `.next>div` {flex:1;min-width:0}
- `.garden` {background:linear-gradient(#fff9dc,#fff);display:grid;align-content:space-between;gap:16px;text-align:center;min-width:0}
- `.garden-art` {height:142px;position:relative;overflow:hidden;border-radius:22px;background:linear-gradient(#bdeaff 0 47%,#78cc79 47%)}
- `.garden-art span` {position:absolute;font-size:3rem;bottom:13px}
- `.garden-art span:nth-child(1)` {left:14%}
- `.garden-art span:nth-child(2)` {left:42%;font-size:4rem}
- `.garden-art span:nth-child(3)` {right:11%}
- `.stats` {display:grid;grid-template-columns:repeat(3,1fr);gap:8px;min-width:0}
- `.stats div` {border-radius:16px;background:#f5fafc;padding:10px 3px}
- `.stats b` {display:block;font-size:1.35rem}
- `.quick` {margin-top:22px}
- `.quick-head` {margin-bottom:14px}
- `.activity` {justify-content:flex-start;text-align:left;min-height:130px;background:#fff;border:2px solid var(--line);box-shadow:0 4px 0 #dce9ef;padding:17px;gap:15px;min-wi}
- `.activity>span` {font-size:2.4rem;background:#edf8f2;border-radius:18px;width:67px;height:67px;display:grid;place-items:center;flex:none}
- `.activity>div` {min-width:0}
- `.activity small` {display:block;margin-top:5px}
- `.activity .go` {margin-left:auto;font-size:1.4rem;color:var(--green)}
- `.parent-shell` {display:grid;grid-template-columns:235px minmax(0,1fr);gap:20px;align-items:start}
- `.side` {position:sticky;top:14px;display:grid;gap:7px;padding:16px;min-width:0;max-width:100%}
- `.side button` {justify-content:flex-start;background:transparent;color:#3e5b70}
- `.side button.current` {background:#e1f6ea;color:#057455;box-shadow:inset 4px 0 #0b9873}
- `.side .back` {background:#fff;border:2px solid var(--line);margin-bottom:10px}
- `.panel` {min-width:0}
- `.panel-title` {margin-bottom:20px;align-items:flex-start}
- `.sample` {display:inline-block;border-radius:20px;padding:5px 9px;background:#fff0cb;color:#78500b;font-size:.76rem;text-transform:uppercase;letter-spacing:.06em}
- `.metric` {border-radius:20px;padding:17px;background:#edf7ff;min-width:0}
- `.metric:nth-child(2)` {background:#e8f8ed}
- `.metric:nth-child(3)` {background:#fff4d8}
- `.metric:nth-child(4)` {background:#fff0ee}
- `.metric b` {display:block;font-size:1.8rem}
- `.metric small` {display:block;margin-top:4px}
- `.callout` {background:#eefaf3;border-radius:20px;padding:17px;display:flex;align-items:center;gap:15px;margin:17px 0}
- `.callout>span` {font-size:2.2rem}
- `.callout>div` {flex:1;min-width:0}
- `.skill` {padding:15px 0;border-top:1px solid var(--line);min-width:0}
- `.metric-head b` {min-width:130px}
- `.metric-head small` {margin-left:auto;margin:0}
- `.bar i` {display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#13aa7b,#64cb72)}
- `.bar.warn i` {background:linear-gradient(90deg,#ff9b45,#ffc54c)}
- `.tag` {display:inline-block;border-radius:20px;background:#eaf5fb;padding:4px 9px;margin:4px 3px 0 0;font-size:.82rem;color:#385c76}
- `.tag.due` {background:#fff0d0;color:#805307}
- `.tag.help` {background:#ffe9e4;color:#973f31}
- `.review-card` {display:flex;align-items:center;gap:14px;border:2px solid var(--line);border-radius:18px;padding:14px;margin:11px 0;background:#fff;overflow-wrap:anywhere}
- `.trial-row` {display:flex;align-items:flex-start;gap:14px;border:2px solid var(--line);border-radius:18px;padding:14px;margin:11px 0;background:#fff;cursor:pointer}
- `.device-row` {display:flex;align-items:center;gap:14px;border:2px solid var(--line);border-radius:18px;padding:14px;margin:11px 0;background:#fff}
- `.history-row` {display:flex;align-items:center;gap:14px;border:2px solid var(--line);border-radius:18px;padding:14px;margin:11px 0;background:#fff;overflow-wrap:anywhere}
- `.review-card .icon` {font-size:2rem}
- `.review-card>div` {flex:1;min-width:0}
- `.trial-row>div` {flex:1;min-width:0}
- `.device-row>div` {flex:1;min-width:0}
- `.history-row>div` {flex:1;min-width:0}
- `.review-card button` {white-space:nowrap}
- `.review-card p` {font-size:.92rem}
- `.section` {margin-top:25px}
- `.section h3` {margin-bottom:10px}
- `.trial-row input[type=checkbox]` {width:24px;height:24px;flex:none;margin-top:4px;accent-color:var(--green)}
- `.trial-row.done` {background:#effaf3;border-color:#bde8cf}
- `.notes` {width:100%;min-height:120px;resize:vertical;border:2px solid var(--line);border-radius:15px;padding:12px;background:#fbfdfe;margin-top:12px}
- `.drop` {border:3px dashed #bfd5e1;border-radius:22px;padding:14px;text-align:center;background:#f7fbfd}
- `.drop input` {max-width:100%;margin:15px auto;width:100%}
- `.preview` {margin-top:18px;background:#eef8ff;border-radius:20px;padding:17px}
- `.warning` {background:#fff3d6;color:#73510d;border-radius:18px;padding:14px;margin:14px 0}
- `.state` {border-radius:20px;padding:5px 10px;font-size:.8rem}
- `.pass` {background:#ddf7e8;color:#086a49}
- `.manual` {background:#fff0c9;color:#76500b}
- `.fail` {background:#ffe3dd;color:#9d392d}
- `.device-row .state` {margin-left:auto;white-space:nowrap}
- `.setting` {padding:15px 0;border-top:1px solid var(--line);overflow-wrap:anywhere;flex-wrap:wrap}
- `.setting select` {min-height:48px;border:2px solid var(--line);border-radius:14px;background:#fff;padding:8px}
- `.empty` {text-align:center;padding:36px 15px}
- `.empty .emoji` {font-size:3.8rem;margin-bottom:9px}
- `.empty p` {margin:7px auto 17px;max-width:510px}
- `.modal` {border:0;border-radius:27px;padding:28px;width:min(530px,93vw);box-shadow:0 25px 80px #0c2c4650;color:var(--ink);max-height:92svh}
- `.modal::backdrop` {background:#173a5866;backdrop-filter:blur(4px)}
- `.modal form` {display:grid;gap:15px}
- `.modal .content` {display:grid;gap:15px}
- `.modal .close` {position:absolute;right:13px;top:13px}
- `.modal h2` {padding-right:40px}
- `.modal menu` {display:flex;justify-content:flex-end;gap:10px;padding:0;margin:7px 0 0}
- `.toast` {position:fixed;z-index:20;left:50%;bottom:20px;transform:translateX(-50%);background:#193958;color:#fff;border-radius:18px;padding:12px 20px;box-shadow:0 9px 30}
- `.toast:empty` {display:none}
- `.player-list` {display:grid;gap:10px;margin-top:20px}
- `.person .arrow` {margin-left:auto}
- `.privacy` {font-size:.82rem;display:flex;align-items:flex-start;gap:7px;color:var(--muted)}
- `@media print body` {background:#fff}
- `@media print .sky` {display:none!important}
- `@media print .header` {display:none!important}
- `@media print .side` {display:none!important}
- `@media print .no-print` {display:none!important}
- `@media print .toast` {display:none!important}
- `@media print .parent-shell` {display:block}
- `@media print .card` {box-shadow:none;border:1px solid #ccc;break-inside:auto}
- `@media print .panel` {width:100%}
- `@media(max-width:900px) .landing` {grid-template-columns:1fr;gap:18px}
- `@media(max-width:900px) .welcome` {grid-template-columns:1fr 1fr;align-items:center;display:grid}
- `@media(max-width:900px) .hill` {max-height:190px}
- `@media(max-width:900px) .hero` {grid-template-columns:1fr}
- `@media(max-width:900px) .garden` {grid-template-columns:1fr 1fr;text-align:left}
- `@media(max-width:900px) .garden-art` {height:120px}
- `@media(max-width:900px) .parent-shell` {grid-template-columns:1fr}
- `@media(max-width:900px) .side` {position:static;display:flex;overflow-x:auto;padding-bottom:5px;flex-wrap:wrap;gap:6px}
- `@media(max-width:900px) .side button` {white-space:normal;font-size:.9rem}
- `@media(max-width:900px) .side .back` {margin:0}
- `@media(max-width:900px) .summary` {grid-template-columns:repeat(2,1fr)}
- `@media(max-width:650px) .header` {min-height:72px;gap:6px}
- `@media(max-width:650px) .brand span` {font-size:1.05rem;max-width:80px;line-height:1.05}
- `@media(max-width:650px) .brand svg` {width:34px;height:42px}
- `@media(max-width:650px) .header .ghost span` {display:block}
- `@media(max-width:650px) .landing` {min-height:auto;grid-template-columns:minmax(0,1fr)}
- `@media(max-width:650px) .welcome` {display:block;text-align:center}
- `@media(max-width:650px) .welcome h1` {font-size:2.35rem}
- `@media(max-width:650px) .hill` {margin:auto}
- `@media(max-width:650px) .card` {border-radius:23px}
- `@media(max-width:650px) .hero` {gap:14px;grid-template-columns:minmax(0,1fr)}
- `@media(max-width:650px) .today` {min-height:0}
- `@media(max-width:650px) .garden` {display:grid;grid-template-columns:1fr}
- `@media(max-width:650px) .three` {grid-template-columns:1fr}
- `@media(max-width:650px) .cols` {grid-template-columns:1fr}
- `@media(max-width:650px) .activity` {min-height:96px;padding:12px;gap:10px}
- `@media(max-width:650px) .activity>span` {width:55px;height:55px;font-size:2rem}
- `@media(max-width:650px) .parent-shell` {gap:12px}
- `@media(max-width:650px) .side` {margin:0;padding:9px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
- `@media(max-width:650px) .side button` {padding:8px;font-size:.83rem}
- `@media(max-width:650px) .summary` {gap:8px}
- `@media(max-width:650px) .metric` {padding:13px;min-width:0}
- `@media(max-width:650px) .metric b` {font-size:1.25rem}
- `@media(max-width:650px) .panel-title` {flex-wrap:wrap}
- `@media(max-width:650px) .review-card` {align-items:flex-start;flex-wrap:wrap}
- `@media(max-width:650px) .device-row` {align-items:flex-start;flex-wrap:wrap}
- `@media(max-width:650px) .history-row` {align-items:flex-start;flex-wrap:wrap}
- `@media(max-width:650px) .review-card button` {width:100%}
- `@media(max-width:650px) .profile` {max-width:44vw;padding:2px}
- `@media(max-width:650px) .profile b` {display:none}
- `@media(max-width:650px) .modal` {padding:25px 20px}
- `@media(max-width:650px) .modal menu` {flex-direction:column-reverse}
- `@media(max-width:650px) .modal menu button` {width:100%}
- `@media(prefers-reduced-motion:reduce) *` {scroll-behavior:auto!important;transition:none!important}
- `.header .ghost span` {display:inline}
- `.activity>.go` {width:auto;height:auto;background:transparent}
- `.cols>div` {min-width:0}
- `.section .sample` {margin:10px 0}
- `.skill summary` {cursor:pointer;min-height:48px;line-height:1.55}
- `.skill[open]` {background:#f5fbff;padding:16px;border-radius:16px}
- `.skill .evidence` {margin-top:12px}
- `.evidence` {background:#eef8ff;padding:16px;border-radius:15px;display:grid;gap:8px}
- `.evidence img` {width:100%;max-height:220px;object-fit:contain;mix-blend-mode:multiply}
- `.miniPicture` {width:100%;max-height:220px;object-fit:contain;mix-blend-mode:multiply;border-radius:18px}
- `.question` {max-width:680px;margin:10px auto;display:grid;gap:18px;text-align:center}
- `.question .miniPicture` {height:220px}
- `.question .example` {background:var(--mint);border-radius:18px;padding:18px;display:grid;gap:14px}
- `.track` {padding:14px;background:#f3f8fd;min-width:0;border-radius:18px}
- `.track audio` {width:100%;margin-top:12px;display:block}
- `.track img` {width:100%;height:150px;object-fit:contain}
- `.track summary` {cursor:pointer;padding:12px 0}
- `.track[open] img` {height:auto}
- `.track details[open] img` {height:auto}
- `.trial-row .kicker` {margin-top:6px}
- `.small-info` {font-size:.88rem;color:var(--muted);margin-top:12px}
- `.side.current` {color:var(--green)}
- `.question .grid` {min-width:0}
- `.question>*` {min-width:0}
- `.evidence summary` {min-height:48px;cursor:pointer;line-height:1.55}
- `.trial-row input` {min-height:30px;min-width:30px}
- `.stats small` {font-size:.8rem}
- `.parent-shell select` {max-width:100%}
- `#gateError` {color:#973f31}
- `.shortcuts` {margin-top:12px;flex-wrap:wrap;justify-content:center}
- `.linkbox` {display:grid;gap:10px}
- `.linkbox a` {display:block;padding:16px;text-decoration:none;font-weight:850;text-align:center;background:var(--green);border-radius:16px;color:white}
- `@media(max-width:900px) .grid.cols` {grid-template-columns:1fr}
- `@media(max-width:650px) .brand` {gap:3px}
- `@media(max-width:650px) .header .ghost` {font-size:.88rem;padding:7px 9px}
- `@media(max-width:650px) .header .row` {gap:6px}
- `@media(max-width:650px) .callout` {flex-wrap:wrap}
- `@media(max-width:650px) .next` {flex-wrap:wrap}
- `@media(max-width:650px) .status` {flex-wrap:wrap}
- `@media(max-width:650px) .callout>div` {min-width:120px}
- `@media(max-width:650px) .next>div` {min-width:120px}
- `@media(max-width:650px) .next button` {width:100%}
- `@media(max-width:650px) .callout button` {width:100%}
- `@media(max-width:650px) .modal .close` {top:8px;right:8px}
- `@media(max-width:650px) .question h2` {font-size:1.4rem}
- `@media(max-width:650px) .drop` {padding:9px}
- `@media(max-width:650px) .grid.cols>.card` {padding:12px}
- `@media(max-width:650px) .row` {flex-wrap:wrap}
- `@media(max-width:650px) .between` {flex-wrap:wrap}
- `@media print button` {display:none!important}
- `@media print .skill` {break-inside:avoid}
- `@media print .history-row` {break-inside:avoid}
- `@media print .review-card` {break-inside:avoid}
- `@media print .trial-row` {break-inside:avoid}

## 9. Trạng thái sau `p5-visual-screens` (2026-12-19)

Các dòng gắn `screens` ở trên đã xử lý như sau. Ảnh đối chiếu: `npm run compare` → `test-results/visual/<màn>.png` và `<màn>-m.png` (1280×900 và 390×844). Kích thước điện thoại: `e2e/theme.spec.ts` ("restyled screens fit 390×844 / 360×740").

| Dòng | Trạng thái | Ảnh / ghi chú |
|---|---|---|
| S10 Discovery (4 trò) | Đã sửa: kicker + nums 48px, cột `.side` 245px, ô `.choice`, chân "n/N done" | `game-colour`; nums 48px trên mobile (prototype 45px) để đủ vùng chạm |
| S11 Get ready | Đã sửa: bảng phần, nút chế độ, "Test my sound", "Start test"; tiêu đề là tên bài | `tests-ready-mini` |
| S12 Chặng đề thi | Đã sửa: một hàng đầu (kicker, bar, đếm, timer pill, Home), khối `.problem`, `.bottom` | `test-mini`, `test-m1-listening`, `test-m1-reading`; dòng hướng dẫn giữ dưới tiêu đề (một hướng dẫn mỗi màn) |
| S13 Check your work | Đã sửa: dòng `.flat` có "n/m", "Finish test", "Back to test" | `check-discovery`, `test-check` |
| S14 Kết quả + My results | Đã sửa: `.score`, `.summary`, `details`, hàng phần | `result-discovery`, `result-mini`, `history`; "Practise this skill" chỉ app có, đặt cạnh dòng |
| S15 Chọn lượt luyện | Đã sửa: hộp thoại trên màn hiện tại | `practice-rounds` |
| S16 Thẻ luyện (nói/đóng) | Đã sửa: tranh trái + cột nói, "Say it out loud" có cáo, Listen pill, "Show an example", khối ví dụ, 4 mức, khối phản hồi | `practice-speak`, `practice-speak-example`, `practice-closed`, `practice-result`, `practice-progress`; nhãn "Example", chip người chấm thay dropdown |
| S17 Chặng quest | Đã sửa: hàng đầu kicker + bar + đếm + Map; thẻ trái + "With a grown-up" phải | `quest-stage`, `quest-listening`, `quest-tick`, `quest-yesno`, `quest-lab`, `quest-speaking`, `quest-seal`; Skip giữ ở chân thẻ |
| S18 My review list | Đã sửa: trạng thái trống có hoa | `review` |
| S19 Report | Đã sửa: 3 ô số (tổng các chặng), "Stage history" có icon chặng | `report` |
| S20 My garden | Đã sửa: icon hạt/hoa/cúp của P4 cho luống và ba ô tổng | `my-garden`; luống giữ màu đất |
| S21 Cổng phụ huynh | Đã sửa: kicker "For parents", nút gradient | `gate` |
| S22 Parent Hub | Đã sửa: một màn, nav trái ("Child home", emoji, mục chọn `#e1f6ea` + vạch `#0b9873`) + panel (kicker, h2, mô tả) | `hub-overview`, `hub-plan`, `hub-results`; tên người chơi là tag riêng (kicker viết hoa làm mất dấu); mobile: nav cuộn ngang thay lưới 2 cột |
| S23 Settings | Đã sửa: dòng tiêu đề + mô tả trái, điều khiển phải | `hub-settings`; chip thay `<select>` |
| S24 Mobile 390×844 | Đã sửa cho mọi màn trên | ảnh `-m.png`; e2e 390×844 và 360×740 không cuộn ngang, nút ≥ 48px |
| §4 `.dot`, `.side button.current` | Đã sửa | `game-colour`, `hub-*` |
| §5 phản hồi luyện tập, cuộn tới câu | Đã sửa: khối `.feedback` (good/chưa đúng), nums `scrollIntoView` (tắt smooth khi giảm chuyển động) | `practice-closed`, `test-*-m` |
| §6 hạt/hoa/cúp, emoji Hub, trạng thái trống | Đã sửa | `my-garden`, `hub-overview`, `review` |
| §7 từng trò (match, colour, spell, label, choice, write, tick/YES-NO, TrackPlayer, timer, thẻ nói/đóng, Try It Out) | Đã sửa | `game-colour`, `test-*`, `quest-*`, `practice-*`; thanh TrackPlayer chỉ để nhìn (không tua); nhãn chỉ "Full recording" |
| §8 "Child home" | Đã sửa | `hub-*` |
| Phụ lục A selector `screens` | Đã thêm kiểu cho các nhóm có dùng trong app; selector chỉ có trong prototype mà app không có phần tử tương ứng (ví dụ `.deck*`, `.stamp*`, `.metric*`, `.callout*`) bỏ qua có chủ đích | |
