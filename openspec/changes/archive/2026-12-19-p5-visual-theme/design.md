# Design

## Context

- `src/styles.css` (295 dòng) tự viết, chỉ 66/446 selector trùng prototype; không có `transition`, `:hover`, `:active` (audit mục 4). `src/ui/art.ts` đã có logo, 4 avatar, 18 path icon trích từ PHASE-1 (giữ nguyên).
- Tranh của prototype **không phải ảnh**: được vẽ bằng hàm JS lúc chạy (`cloud()`, `tree()`, `bloom()`, `hero`, `art`, `icons`, `landscape()`, `hill()`), nên phải chạy trang để lấy chuỗi SVG cuối.
- `docs/` bị `.gitignore`; script đọc `docs/` chỉ chạy ở máy dev, đầu ra được commit (như `extract-phase*-assets.mjs`).
- App đặt `html[data-motion="reduce"]` và có `@media (prefers-reduced-motion)` tắt transition/animation.
- Lớp CSS app khác tên prototype ở vài chỗ: ô chọn là `.chip` (prototype `.choice`), hotspot của `PictureBoard`, nút câu `.num` với `aria-current="step"` (prototype `.num.current`).

## Goals / Non-Goals

**Goals:** token và trạng thái tương tác khớp prototype đến giá trị computed (audit mục 3–4); tranh trang trí dùng chung cho hai change sau; công cụ so ảnh/đo style dùng được cho mọi task giao diện.

**Non-Goals:** bố cục màn (shell, screens); keyframe mới; đổi tên class hàng loạt trong TSX.

## Decisions

### D1. Token gốc theo PHASE-1..4, token phụ cho thành phần PHASE-5
Bốn prototype P1–P4 dùng chung một bộ CSS gốc và phủ mọi màn chơi; P5 chỉ phủ Home và Parent Hub với giá trị hơi khác (`--green #08785f`, card bo 28). → `:root` lấy P1–P4; thêm `--green-5`, `--muted`, `--line`, `--mint`, `--coral`, `--shadow-5`, `--scale` và áp chúng trong class của Home/Hub (`.home5 .card`, `.hub …`). Lý do: một hệ chính, khác biệt P5 nằm gọn trong màn của nó. Thay thế đã cân nhắc: lấy P5 làm gốc (sai lệch ở mọi màn chơi); hai stylesheet theo màn (trùng lặp).

### D2. Nút gốc trong suốt, bề mặt do class
Prototype: `button{background:none;padding:0;transition:transform .15s,background-color .15s}`; bề mặt từ `.pill/.flat/.square/.light/.ghost/.action/.listen`. App hiện cho mọi nút nền trắng + padding. → Đổi về mô hình prototype và gán class bề mặt cho nút đang dựa vào nền mặc định (tìm bằng `rg "<button" src/screens`; nút không class nhận `.flat` hoặc `.pill` theo vị trí trong prototype tương ứng). Lý do: hover/active và lip chỉ đúng khi bề mặt khớp class prototype.

### D3. Ánh xạ class thay vì đổi tên
Thêm selector cặp trong CSS (`.chip, .choice`, `.num[aria-current="step"], .num.current`) thay vì đổi tên class trong TSX và e2e. Lý do: diff nhỏ, e2e dựa vào role/tên không đổi.

### D4. Trạng thái tương tác
Áp đúng audit mục 4: `button:hover:enabled{transform:translateY(-2px)}`, `button:active:enabled{transform:translateY(2px)}`, `.action:hover{filter:brightness(1.04)}`, `.action:active{box-shadow:0 2px #007c5a}`, nền hover `#eaf7ff`/`#effaf7`, `.num.current` nền ink, `.dot` `scale(1.07)`, `.dot.picked` vòng `#ffbf39`, thành phần P5 `brightness(1.02)` + `translateY(1px)`. Phần tử định vị bằng `transform` (hotspot, điểm bản đồ) giữ `translate(-50%,-50%)` trong rule hover như prototype. Giảm chuyển động: thêm `transform:none` cho `:hover/:active` dưới `@media (prefers-reduced-motion)` và `html[data-motion="reduce"]` (prototype chỉ tắt transition; spec `display-settings` yêu cầu tắt mọi chuyển động nên tắt cả nhấc/lún).

### D5. Tranh trích bằng Playwright, lưu thành chuỗi trong `src/ui/art.ts`
`scripts/extract-art.mjs` mở `docs/PHASE-1/4/5.html` bằng Chromium của `@playwright/test` (đã cài), `page.evaluate` lấy: `#sky` innerHTML (P1), `hero`, `art[0..3]`, `icons[0..6]`, `seedIcon`, `flowerIcon`, `trophy`, `landscape()`, `positions` (P4), `.sky` innerHTML và `hill()` (P5); đổi `id` trong SVG thành tiền tố riêng (`le-field`…), bỏ `class=""` thừa, ghi `src/ui/art.ts` cùng logo/avatar/icon hiện có (byte-equal). Lý do: tranh là SVG nhỏ (≈ 39 KB), nằm trong bundle JS thì offline và cache theo hash sẵn (không phải sửa danh sách precache của `p5-device-offline`), không thêm tệp vào `public/` nên kiểm tra tệp thừa của `public/content` không đổi. Thay thế: tệp `.svg` trong `public/art/` (thêm request, phải thêm vào precache và vào kiểm tra tệp thừa). Đánh đổi: +10–12 KB gzip JS.

### D6. `Backdrop` hai biến thể
`<Backdrop variant="scene" | "home" />` render một `div` cố định `inset:0; z-index:-1; pointer-events:none; aria-hidden` chứa SVG `preserveAspectRatio="none"`, gradient nền như prototype. App chọn `home` cho Home và Parent Hub, `scene` cho mọi màn khác (hai change sau gắn theo màn; change này gắn `scene` mặc định). Body bỏ gradient riêng.

### D7. Toast cho lời nhắc hiện có
`Toast` (một `p role="status" aria-live="polite"` cố định đáy, ẩn khi rỗng, tự xoá sau 3,2 s như prototype). Các dòng `.status`/`aria-live` hiện có trong `games.tsx` chuyển nội dung sang toast; chữ không đổi. Thông báo phản hồi của thẻ luyện tập (`.feedback`) giữ trong thẻ (prototype P3 cũng để trong thẻ).

### D8. Công cụ so sánh
`scripts/compare-screens.mjs [tên…] [--mobile] [--probe]`: danh sách màn khai báo trong file (tên → prototype + các bước `data-do`/`data-action`, app + các bước theo role), chụp hai ảnh rồi ghép cạnh nhau bằng một trang HTML tạm → `test-results/visual/<tên>[-m].png`; `--probe` in computed style (`transform`, `filter`, `box-shadow`, nền, `transition`, bo, cỡ chữ) của các cặp selector ở trạng thái nghỉ/hover/nhấn → `test-results/visual/<tên>.json`. Không có `docs/` → in "docs/ not found, skipped" và thoát 0. Không vào CI build. Hai change sau thêm màn vào danh sách.

## Risks / Trade-offs

- [Đổi nút gốc sang trong suốt làm vài nút mất nền] → task 2.2 quét mọi `<button>` không class, so ảnh từng màn hiện có trước/sau.
- [Transform hover làm lệch hotspot định vị bằng transform] → rule riêng giữ `translate(-50%,-50%)`; e2e chạm hotspot hiện có phải xanh.
- [Lời nhắc chuyển sang toast làm e2e tìm chữ trong màn hỏng] → toast vẫn là `role="status"` cùng chữ; locator theo chữ vẫn thấy.
- [SVG id trùng khi hai tranh cùng hiện] → đổi id có tiền tố khi trích; test kiểm id duy nhất.
- [Prototype thay đổi sau này] → chạy lại `npm run extract-art`; diff `art.ts` cho thấy thay đổi.

## Migration Plan

Chỉ CSS/TSX trình bày; deploy như thường. Rollback = deploy bản trước; dữ liệu trên máy không đổi.

## Quyết định khi áp (apply)

- Chấm hotspot: vùng chạm 48 px (luật ≥ 48), chấm nhìn thấy 36 px như prototype vẽ bằng `::before` (inset 6px); màu qua biến `--fill`.
- Định vị chấm/nhãn trên tranh bằng thuộc tính `translate` thay cho `transform`, nên `transform` của hover/nhấn (`scale(1.07)`) cộng thêm chứ không đè vị trí; bỏ được rule riêng giữ `translate(-50%,-50%)`.
- `.chip` (= `.choice` prototype) padding `3px 16px` thay `3px 9px`: app còn xếp chip thành hàng ngang, chưa có lưới 2 cột; về `3px 9px` khi `screens 2.2` dựng lưới.
- `.listen` thêm padding `0 20px` (prototype luôn full-width; app có nút Listen/Play nằm trong hàng).
- `.flat:hover`/`.chip:hover` chỉ khi `:enabled` (prototype đổi nền cả nút vô hiệu; nút vô hiệu không nên phản hồi).
- Không thêm `--scale` (P5): app đã có `--z` cho cỡ chữ. Token P5 khác và rule thành phần P5 nằm dưới class `.p5`; `p5-visual-shell` gắn `.p5` lên `<main>` của Home/Hub.
- Toast giữ class `status` (e2e cũ tìm `.status`) và thêm `role="status"`; lời nhắc lặp lại cùng chữ vẫn hiện lại nhờ bộ đếm `at`.
- Dấu ✓ trên avatar đã chọn dùng class `.tick` (`.mark` của app là nhãn trên tranh).
- Nút không class nhận `.flat`; "For parents" ở header nhận `.pill`; Back / All tasks / Clear của chặng đổi `ghost` → `flat` như hàng đáy prototype. Các `ghost` khác giữ (chữ xanh, không nền, như prototype).
- `details` padding `9px 18px` (summary giữ min-height 48 px cho chạm; tổng cao ≈ prototype 66 px).
- `.notice` thành dải toàn chiều ngang như prototype; `.notice.inline` (trong Results/Practice) giữ bo 14px.
- `.dot.picked`, `.truck.picked`: app không có trạng thái "đã chọn chấm trước" (luồng là chọn tên rồi chạm chấm) → không áp; nếu `screens 2.2` thêm trạng thái đó thì dùng vòng `0 0 0 4px #ffbf39` / outline `#193958`.
- Chấm đã có tên/chữ (match, label) nhận `.done` = nền `#008365` như `.dot.filled` của prototype; `.filled` của app vẫn là chấm đã tô màu.
- (verify) Ô chọn đang chọn (`.chip[aria-pressed=true]`) giữ nền ink khi hover (trước đó hover đè thành `#eaf7ff` với chữ trắng); hàng `.person` trong hộp thoại (Check your work = `.flat` của prototype) đổi nền `#eaf7ff` khi hover.
- (verify, để lại cho `screens`) Chấm trên tranh Mock Test (PHASE-2 `.mainimg .dot`) không phóng to khi hover; app dùng chung `PictureBoard` với Discovery nên vẫn `scale(1.07)`.

## Đo bundle

`vite build`, gzip -9 của `assets/index-*.js`: trước 129 069 B (452 223 B thô), sau 131 486 B (467 629 B thô) → **+2,4 KB gzip** (CSS 4 014 → 5 496 B). Vite tree-shake các tranh chưa dùng: change này chỉ dùng `sceneSvg` (+ `homeSkySvg` qua `Backdrop`). Toàn bộ phần tranh sinh ra nén còn ≈ 6,3 KB gzip, nên khi hai change sau dùng hết vẫn dưới ngưỡng +15 KB. `dist/` không có tệp mới (danh sách tệp, bỏ hash, trùng hệt trước/sau).
