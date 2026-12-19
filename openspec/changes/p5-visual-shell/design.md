# Design

## Context

- `App.tsx` điều khiển màn bằng `screen` (chuỗi). `'garden'` hiện render `Garden.tsx` = Today + 4 trò + khối Garden Quest + Practice Garden + ba đề. `onHome` của các màn trỏ về `'garden'`; Hub về `'garden'`.
- Ô "Learn/Garden Quest/Practice Tests" của PHASE-5 mở *các prototype khác* (`open3/open4/open2`): PHASE-5 là vỏ, PHASE-1..4 là các màn khu vực. PHASE-3 không có Discovery Garden; PHASE-2 không có Practice Garden.
- Prototype PHASE-5 có landing riêng (cáo nhỏ, cây tròn, "Learn, play and grow every day!"); PHASE-1..4 dùng chung landing có cáo cầm bản đồ.
- Tranh, token, trạng thái, `Backdrop`, `npm run compare` có từ `p5-visual-theme`. Checklist: `../archive/2026-12-19-p5-visual-theme/audit.md`.

## Goals / Non-Goals

**Goals:** màn chính và các màn khu vực khớp ảnh prototype (S01–S09, S24 của audit); điều hướng theo prototype; giữ nguyên hành vi, lưu trữ, e2e (chỉ đổi locator điều hướng).

**Non-Goals:** màn trong bài, kết quả, Parent Hub (`p5-visual-screens`); tính năng chỉ có trong prototype ("Speak together · 5 cards", liên kết "companion previews", Family trial, Print).

## Decisions

### D1. PHASE-5 là vỏ, PHASE-1..4 là màn khu vực
Home theo PHASE-5 home; Learn → Practice Garden (PHASE-3 home); Garden Quest → bản đồ (PHASE-4 home); Practice Tests → chọn đề (PHASE-2 home). Lý do: đúng hành vi ba ô của prototype.

### D2. Discovery Garden nằm dưới Learn qua banner
Practice Garden thêm banner "Discovery Garden · Four games · x/15" (cùng kiểu `.banner` của PHASE-3 dùng cho "Continue") mở màn Discovery Garden (PHASE-1 home). Lý do: không prototype nào đặt Discovery Garden vào PHASE-5; dùng lại thành phần sẵn có của PHASE-3 thay vì tự vẽ một màn "Learn" mới. Thay thế: ô thứ tư ở Home (lệch thiết kế 3 ô); tab thứ tư ở Practice Garden (tab là khu vực Speaking/English/Science).

### D3. Màn chào theo PHASE-1, không theo PHASE-5
Lý do: 4/5 prototype dùng chung landing PHASE-1 (cáo cầm bản đồ, "Let’s learn and explore!"), đây là bản người dùng so sánh và là chữ app đang dùng (e2e). Landing PHASE-5 bỏ qua.

### D4. Hai nền
`Backdrop` `home` (PHASE-5: mặt trời, mây elip, 2 đồi) cho Home; `scene` (PHASE-1..4) cho mọi màn khác. Parent Hub chuyển sang `home` ở `p5-visual-screens`.

### D5. Thẻ Today theo PHASE-5, giữ đủ quy tắc `today-plan`
Hàng `.next`: emoji theo loại bước (💬 nói, 📝 đề, 🗺️ quest, 🌼 ôn, 📚 luyện English/Science, 🎧 Discovery Garden) + tên + dòng lý do/tiến độ + nút chính ("Start today’s plan"/"Continue"/"Continue test"; không có khi "All done for today!"). Dưới hàng: "See all" khi ≥ 2 bài dở; "Today’s plan" là danh sách gọn tối đa 5 dòng (kiểu `.tag`-row của PHASE-5); hàng pill: "On my own"/"With a grown-up" (nút bật, `aria-pressed`) thay cho tag trang trí "No timer", và tag "Saved on this device"/"Session only". "For parents" rời khối Today lên đầu trang. Lý do: PHASE-5 chỉ vẽ một việc chính; spec `today-plan` vẫn đòi kế hoạch và hai chế độ, nên đặt chúng trong thẻ với kiểu của PHASE-5.

### D6. Emoji như thiết kế
Ô hoạt động (📚 🗺️ 📝), tranh vườn (🌱 🌻 🌷), icon Today là emoji `aria-hidden`. Lý do: đúng prototype, 0 byte. Đánh đổi: hình emoji khác nhau theo hệ điều hành (gia đình dùng iPad/iPhone — giống ảnh prototype chụp trên macOS).

### D7. Nút "Home" trong bài về màn khu vực
`App.tsx` giữ `area` của bài đang mở (`discovery | tests | practice | quest`) khi mở từ màn khu vực hoặc Today (suy từ `testId`: `discovery-garden` → discovery, `mock-*`/`science-mini-test` → tests, `practice-*` → practice, `quest-s*` → quest). `onHome` của Stage/PracticeCard/Results trỏ về màn đó; Hub "về" trỏ Home. Logo = nút "Little Explorer home" (tên khác "Home" để locator `exact` không va). Lý do: prototype dùng "Home" = màn chính của phase; spec "Khung màn chặng"/"Khung màn thẻ" đã có nút "Home" — giữ chữ, đổi đích.

### D8. Bản đồ quest: SVG nền + nút định vị theo %
`questMapSvg` (780×520, `preserveAspectRatio="none"`) làm nền một khung tỉ lệ 3:2; 7 nút `.node` đặt `left/top` theo `stagePositions` (%), `transform: translate(-50%,-50%)` như prototype. Nhãn điểm: tên + dòng trạng thái nhỏ (spec đòi trạng thái bằng chữ; prototype chỉ có tên — lệch có chủ đích). "Next": vòng `#ffac12` + nhãn nền `#163e65` + chữ "Next" trong tên truy cập và dòng trạng thái. Trên 390 px: bản đồ co theo chiều rộng, nhãn rút còn tên (trạng thái vẫn trong tên truy cập và hiện dưới bản đồ dạng danh sách ẩn khi ≥ 700 px) để giữ 48 px và không chồng nhau — kiểm bằng e2e.

### D9. "Report" của thẻ My garden trên bản đồ
PHASE-4 đặt "Report" (màn tiến độ của bé) ở thẻ My garden. Trong app, Report là màn của phụ huynh (`parent-report`, về Parent Hub). → Vị trí đó là nút "See my garden" mở màn My garden (tên khác tiêu đề thẻ "My garden"); Report vẫn mở từ Parent Hub. Lý do: không đổi spec `parent-report`; bé vẫn có lối tới vườn.

### D10. Bìa bài luyện là dữ liệu trình bày
`src/content/practice/covers.json` `{ lessonId: "/content/practice/<tệp>" }` do `scripts/extract-phase3-assets.mjs` sinh từ `decks[].cover` của PHASE-3 (khớp bằng hash ảnh như script hiện tại; 50 ảnh đã có, ghi thêm `b24` → `s2d-cover.jpg`, `b28` → `s3a-cover.jpg`). `practice.ts` xuất `coverOf(lesson)` = bìa → tranh đầu tiên → `null` (icon: P1 avatar cáo, P2C ô màu, P2N "12", còn lại icon tab). `contentFiles` tính bìa là tệp dùng để kiểm tra tệp thừa vẫn qua. Lý do: bìa là lựa chọn thiết kế, không suy ra được từ dữ liệu; không chạm thẻ/đáp án.

### D11. Màn chọn đề
Bìa: Mock 1 `beach.jpg`, Mock 2 `farm.jpg` (có sẵn trong `public/content`), Science = `gameArt[3]` (chậu hoa) trên nền `#dff0dd`. Tên đề lấy từ nội dung ("Science Mini Test"); prototype ghi "Mini Test" — giữ tên nội dung vì e2e và Results dùng.

### D12. Copy
Chữ trong spec giữ nguyên; kicker/tiêu đề trình bày theo prototype (audit mục 8). Bỏ "Speak together · 5 cards" và dòng "Full activities open in the companion previews." (chỉ có nghĩa trong prototype).

### Quyết định khi áp (apply)
- 51 bài có bìa trong `covers.json` (không phải 52): bìa `EM` của prototype không ứng với bài nào trong app; 8 bài không có bìa (P1, P2C, P2N, P2T, E1, E6, E7, E8) dùng tranh đầu tiên / hình thay thế.
- Đầu trang giữ kiểu P1 ở mọi màn (nút loa `.square` + pill "For parents" + `.profile`), lấy viền trắng 3px và bóng của P5 cho `.profile`; dưới 760px pill chỉ còn icon (giữ `aria-label`), dưới 650px `.profile` chỉ còn avatar (tên ở `aria-label`). Chữ Large/Extra large dưới 480px: logo chỉ còn dấu (ẩn chữ) để đầu trang không cuộn ngang.
- "View progress"/"See results" ở thẻ chặng mở/đóng danh sách tóm tắt quest đang có (mặc định mở như trước, không thêm màn mới).
- Chip nhảy chủ đề của tab Science bỏ "Science talk" vì banner Science talk ngay dưới đã có nút đó.
- Kết quả chặng quest "Home" vẫn về Home; "Home" ở My results về Home; Hub "Back to Garden" về Home.
- Đổi màn thì cuộn lên đầu trang (như prototype).
- Đoạn cuối "How to play" thay bằng "Your work is saved on this device." (đoạn prototype nói về bản xem trước).
- "On my own"/"With a grown-up" của Today là hai pill `.toggle` `aria-pressed` (PHASE-5), giữ nhóm "Who is playing?".
- Banner Discovery Garden ở Practice Garden là một nút cả banner (vùng chạm lớn, một hành động).
- Trên điện thoại (≤699px) nhãn trạng thái dưới mỗi điểm bản đồ ẩn, thay bằng danh sách 7 chặng ngay dưới bản đồ (`aria-hidden`; tên nút điểm vẫn đọc đủ trạng thái) để nhãn không chồng nhau.
- (verify) Nút mở My garden ở thẻ "My garden" (Home và bản đồ) tên "See my garden" để không trùng tiêu đề thẻ; Report vẫn chỉ ở Parent Hub.
- (verify) Chữ Large/Extra large phóng cả trang (`zoom` 1.15/1.3): bản đồ chuyển sang bố cục điện thoại theo bề rộng bố cục (≤ 803/909 px), và trên điện thoại điểm bản đồ giữ cỡ hiển thị như chữ thường (coin ≥ 48 px) để không chồng nhau — e2e `shell.spec.ts` ở 360 px cho cả hai cỡ chữ. Ở 320 px với Extra large còn chạm nhẹ hai nhãn (ngoài khung hỗ trợ 360).
- (verify) Thẻ "My garden" ở Home khi thẻ Today dài (kế hoạch nhiều bước): tranh và số ở trên, nút ở đáy, không giãn đều khoảng trống.
- Tiến độ quest ở Home không còn dòng "n of 7 stages finished" (ô Garden Quest theo PHASE-5 chỉ có câu cố định); số chặng xong xem ở "n / 7 stages" trên bản đồ — e2e chuyển assertion sang đó.

## Risks / Trade-offs

- [Nhiều e2e bắt đầu bằng "Hi, {tên}!" và bấm thẻ trò/đề ở màn chính] → helper chung trong `e2e/helpers.ts` (`newPlayer` chờ "Hello, {tên}!"; `openDiscovery`, `openTests`, `openLearn`, `openQuest`); chỉ sửa bước điều hướng, assertion giữ nguyên; đếm số `expect(` mỗi tệp trước/sau bằng nhau.
- [Bản đồ trên điện thoại chồng nhãn] → D8 + e2e đo hộp nút không giao nhau ở 360×740.
- [Thẻ Today dài hơn prototype khi kế hoạch có 5 bước] → danh sách gọn 1 dòng/bước; so ảnh với `p5-d-02` và `p5-d-16`.
- [Emoji khác hệ điều hành] → chấp nhận (D6).
- [2 ảnh bìa thêm ≈ 197 KB] → ghi vào bảng tệp của `deploy/README.md`; chính sách public + noindex không đổi.

## Migration Plan

Không có dữ liệu mới; khóa lưu trữ không đổi. Deploy như thường; rollback bằng bản trước.
