# Design

## Context

- Tranh, token, trạng thái, toast, `Backdrop`, `npm run compare` từ `p5-visual-theme`; điều hướng theo khu vực và nút "Home" về màn khu vực từ `p5-visual-shell`.
- Màn bên trong đã có bố cục gần prototype (thẻ trên nền) nhưng lệch chi tiết (audit S10–S23). CSS prototype cho các màn này nằm trong Phụ lục A của audit theo nhóm selector `.board/.nums/.work/.side/.choice/.dot/.tile/.player/.ready/.summary/.deck/.play/.oral/.queue/.side/.panel…`.
- Prototype không có `@keyframes`; phản hồi đúng/sai là chữ màu + icon.
- Kết quả của PHASE-1/2 chỉ hiện sau khi làm đủ bài: audit chưa có ảnh kết quả prototype.
- Parent Hub hiện là danh sách nút (`HubMenu`) mở các màn riêng với nút "Parent Hub"; spec `results-history` và `parent-hub` nói tới "nút về".

## Goals / Non-Goals

**Goals:** mỗi màn trong bài, hộp thoại, kết quả, Practice, quest, Hub khớp ảnh prototype ở 1280×900 và 390×844; giữ hành vi và e2e.

**Non-Goals:** tính năng chỉ có trong prototype (Hub "Skills", "Family trial", "Print"; "Sample progress"); Backup và Device check (hai change sau dùng kiểu bảng này).

## Decisions

### D1. Chụp kết quả prototype bằng cách điền đủ bài qua script
`compare-screens.mjs` thêm luồng prototype "fill": PHASE-1 bấm lần lượt đáp án đầu tiên của mỗi câu (`data-do` `pick:`/`target:`/`letter:`/`question:`) tới 15/15 rồi `submit` → `finish`; PHASE-2 dùng `jump:`/`answer` tương tự cho Science Mini Test (30 câu, ngắn nhất). Lý do: không đọc mã prototype để giả trạng thái; chụp đúng màn thật. Nếu một bước không bấm được, script ghi rõ và chụp tới bước cuối đạt được.

### D2. Khung chặng một hàng đầu
Dòng đầu = `kicker` + `.bar` + "x/N" + pill đồng hồ (khi đề có chế độ) + pill "Home"/"Map" như PHASE-2/4; tiêu đề chặng + `.nums` bên phải; vùng làm bài `.work` lưới `minmax(0,1fr) 245px` với cột `.side` nền `#f5f9fc`; chân `.bottom`. Trên ≤ 700 px xếp dọc, `.nums` cuộn ngang trong hàng của nó (không cuộn trang). Chữ và thứ tự nút theo spec "Khung màn chặng" (giữ "Check my work", "Next task").

### D3. Dạng trò dùng lại thành phần hiện có
Chỉ đổi markup/class để khớp prototype (`.choice` lưới 2 cột cho tên, `.paint` tròn cho màu, `.tile` 64×70, ô nhãn có số tròn, `.answerOpt` dưới tranh cho chọn/tick/YES-NO). Hotspot giữ vùng chạm 48 px, phần nhìn thấy 36 px như prototype (`::before`). Không đổi logic `games.tsx`/`PictureBoard`.

### D4. Hộp chọn lượt
`RoundPicker` thành `Dialog` trên Practice Garden (như PHASE-3 `open:`), tiêu đề = tên bài; đóng trả tiêu điểm về thẻ bài (spec `practice-round` "Chọn lượt"). Màn `'rounds'` bỏ.

### D5. Thẻ luyện tập theo PHASE-3
Đầu thẻ: nút "Home" (icon mũi tên trái + chữ, vị trí nút ← của PHASE-3; spec "Khung màn thẻ" giữ chữ "Home"), kicker "{khu vực} · Round n", tên bài, "n/m", thanh tiến độ. Thân: tranh trái (dọc: trên), cột phải: dòng "Say it out loud" có avatar cáo (thẻ nói), câu hỏi lớn, pill "Listen to the question", "Show an example" `.action`, khối ví dụ nền xanh nhạt, lưới 2×2 bốn mức đánh giá, "Rated by Self/Parent" dạng chip. Chân: "No recording" giữa, "Skip" phải. Thẻ đóng: lựa chọn `.choice` + "Check", phản hồi trong thẻ (`.good`/`.bad` + icon). PHASE-3 có thêm "Save & exit" ở chân — bỏ vì "Home" đã lưu và về (tránh hai nút cùng việc).

### D6. Parent Hub một màn có thanh mục
`ParentHub` render `nav.side` + `section.panel`; mục là state trong Hub (không đổi `screen` của App), mục chọn có `aria-current="page"`. Emoji như PHASE-5 cho mục trùng tên (📊 Overview, 🌼 Review plan, 📝 Results, ⚙️ Settings); mục chỉ có ở app: 🌱 Practice progress, 🗺️ Quest report, ℹ️ About. Results/Practice progress/Quest report render component hiện có ở "chế độ Hub" (ẩn nút về riêng). Kết quả mở từ một dòng là màn đầy đủ như hiện có, nút chính về đúng mục (bảng `RETURN` thêm `results`, `progress`). Trên ≤ 760 px thanh mục thành hàng cuộn ngang phía trên bảng. Nền `home`. Lý do: đúng `p5-d-04..11`; spec đã sửa ở `parent-hub`, `results-history`.

### D7. Report và My garden theo PHASE-4
Report dùng bố cục "My progress" của PHASE-4 (3 ô Tried/Mastered/To review màu `#f5f9fc`/`#e6f7ea`/`#fff4d9`, danh sách "Stage history" có `stageIcons`) nhưng giữ chữ và quy tắc của `parent-report`. My garden: luống dùng `seedIcon`, tổng hoa `flowerIcon`, sticker `trophyIcon`; giữ `sprout` (spec `quest-rewards`), tắt khi giảm chuyển động.

### D8. Thanh nghe và đồng hồ
TrackPlayer: thanh nền `#f1f5f8` bo tròn, nút play/pause tròn, thời gian, thanh trượt, nhãn "Full recording · {câu mở đầu}" như PHASE-2; giữ mọi điều khiển và tên truy cập hiện có (`audio-playback`). Đồng hồ: pill vàng nhạt "No timer"/"mm:ss" trong dòng đầu; "5 minutes left" vẫn qua vùng thông báo.

## Ảnh kết quả

Luồng fill (D1) trong `scripts/compare-screens.mjs` chạy được trên cả hai prototype. Tên ảnh theo tên màn của script: `p1-result` → `result-discovery`, `p1-history` → `history`, `p2-result` → `result-mini`, `p2-check` → `test-check` (thêm `check-discovery`). Thông số `.score` của prototype: 44px, `rgb(0, 131, 97)`, `.summary` `#ebf9f0` padding 20px, `details` bo 18px.

## Quyết định khi áp (apply)

- Thanh tiến độ của TrackPlayer chỉ để nhìn (không phải thanh tua); hành vi phát giữ nguyên.
- Nhãn bản ghi chỉ là "Full recording": dữ liệu không có câu mở đầu, và nhãn dài trùng chữ với nút ví dụ trong e2e.
- Cục tẩy vẫn là một chip trong danh sách; Zoom chuyển vào hàng công cụ cột `.side`.
- `.num` giữ 48px trên mobile (prototype 45px) để đủ vùng chạm.
- Chân màn Discovery hiện "n/N done" như PHASE-1.
- `Dialog` có `heading`: Get ready giữ tên truy cập "Get ready" và hiện tên bài làm tiêu đề như PHASE-2.
- Nút phụ trong Check your work là "Back to test" như PHASE-2.
- Dòng hướng dẫn vẫn nằm dưới tiêu đề chặng (spec yêu cầu một hướng dẫn mỗi màn).
- PHASE-4 chặng 3 và 4 chỉ báo "Some activities are missing" khi chưa bấm `start:0`; `scripts/compare-screens.mjs` bấm `start:0` rồi về bản đồ, nên `quest-tick`/`quest-yesno` có ảnh tham chiếu.
- Kết quả: "Practise this skill" (chỉ app có) đặt cạnh dòng nhiệm vụ ở ≥ 760px để danh sách gọn như prototype; trên mobile xếp dưới dòng.
- Kết quả bài thi: dòng thứ hai của khối tóm tắt là "{chế độ} · Took n min" (giữ chữ "Took" của spec).
- Chọn lượt luyện là hộp thoại mở đè lên màn hiện tại (Learn hoặc Practice progress); mỗi dòng lượt giữ số thẻ và pill Start/Continue; Escape/Close trả focus về thẻ bài.
- Thẻ luyện giữ kicker "{bài} · Card i/n" (chữ của spec), câu hỏi là h2 ở hàng đầu, thêm "i / n" aria-hidden như PHASE-3.
- Nhãn khối ví dụ là "Example" (ngắn hơn "One example"); người chấm chọn bằng chip, không dùng dropdown; "How did it go?" hiện chữ.
- Thẻ đóng: Check rồi Next ở cùng một ô giữa thẻ để focus bàn phím không rơi.
- Không thêm "Save & exit" (D5: lưu sau mỗi hành động, nút Home/Map đủ).
- Thẻ nói của quest dùng khung PracticeCard với bố cục chia đôi (thẻ trái + "With a grown-up" phải); Skip giữ ở chân thẻ thay vì "Skip this card".
- Report: ba ô Tried/Mastered/To review là tổng số của các chặng.
- Parent Hub: kicker "Parent Hub · {mục}" + tag tên người chơi (không viết hoa để giữ dấu tiếng Việt); trong Hub, Results và Practice progress có tiêu đề "Results"/"Practice progress".
- Mobile Hub: nav là một hàng cuộn ngang (theo tasks), không phải lưới 2 cột của PHASE-5, để panel lên sớm hơn.
- Settings dùng chip thay cho `<select>` (vùng chạm lớn, đã có e2e).
- Luống My garden giữ màu đất; thêm ba ô tổng (hạt / hoa / sticker) với icon P4.
- YES/NO và tick/cross trên một tranh chung (Story Time, đề R&W) giữ câu + nút ở cột `.side` bên phải tranh trên màn rộng (PHASE-4 đặt dưới tranh): câu và nút nằm trong một khung nhìn, không phải cuộn; trên mobile xếp dưới tranh như prototype.
- Hub Overview khi chưa có vòng nào: khối trống có 🌱 như PHASE-5 (không có nút "Add sample progress" vì app không tạo dữ liệu mẫu).

### Khi verify (p5-visual-screens verify)

- Listen and Colour bỏ vòng vàng `current`: app lưu màu theo đồ vật nên vòng chỉ có thể lấy từ `items[q].ref` (phía đáp án) — chỉ ra đồ vật của câu đang làm trước khi nộp. Prototype vẽ vòng ở chỗ bé đã đặt cho câu đó; Listen and Match giữ vòng vì nó nằm ở người bé đã gắn tên. e2e `interactions.spec.ts`.
- `Dialog` trả focus về nút đã mở khi đóng bằng Escape/Close (nếu cha chưa đặt focus): trước đó Check your work mất focus về `body` ở cả Chromium và WebKit. e2e `exam.spec.ts`.
- Chữ Extra large ở 360×740: lưới tên/từ `.options` dùng `auto-fill minmax(80px, 1fr)` (3 cột như PHASE-1, 2 cột khi chữ to) và không ngắt giữa từ; số câu trong Get ready không xuống dòng; thanh nghe cho thanh tiến độ xuống hàng thay vì tràn ra ngoài. e2e `theme.spec.ts`.
- Nút Skip ở chân thẻ luyện: nâng/nhấn như PHASE-3 (bỏ `transform: none` và nền khi hover).
- Giữ các quyết định khi áp còn lại: lệch đều có lý do (48 px, dữ liệu không có câu mở đầu, lưu sau mỗi hành động, chip thay `<select>` cho vùng chạm, spec giữ chữ).

## Risks / Trade-offs

- [Hub thành một màn làm hỏng e2e đi qua "Parent Hub" back] → đổi locator sang thanh mục; kịch bản "không hỏi lại cổng" giữ assertion.
- [Script điền đủ bài prototype dễ gãy] → D1 ghi bước lỗi và vẫn chụp; ảnh kết quả là tham chiếu, không chặn task nếu prototype không cho nộp (ghi lại trong task).
- [Cột `.side` 245px chật ở 768–900 px] → breakpoint xếp dọc ở ≤ 900 px như prototype (kiểm `@media` trong Phụ lục A).
- [Bỏ "Save & exit"] → lệch nhỏ có chủ đích, ghi ở D5.

## Migration Plan

Không đổi dữ liệu. Deploy như thường; rollback bằng bản trước.

### Sau archive: lộ câu hỏi qua dấu "answered" (sửa riêng, trước p5-backup-restore)

- Colour, Match và Label lưu đáp án theo đồ vật/tên/ô, không theo câu. Trước khi nộp, số câu chỉ hiện **số lượng**: có n thứ đã tô/gắn thì n số đầu sáng (`shownAnswered` trong `src/session.ts`; `scoring.ts` giữ nguyên, điểm không đổi). Áp cho thanh số câu, ô mở chặng (`firstOpenQuestion`), "n/N" của từng task trong Check your work / All tasks, "n left" trước khi nộp, thanh tiến độ, thẻ bài (Tests, Today, bản đồ Quest).
- Đếm **mọi** thứ đã tô/gắn, kể cả thứ không thuộc câu nào (Dan, Bill, xe trong cây), tối đa bằng số câu: nếu không, tô xe trong cây mà số đếm không tăng cũng là gợi ý. Hệ quả: "All questions answered" có thể hiện khi một câu thật còn trống; điều đó chỉ lộ ra sau khi nộp (được phép).
- Áp cho đề gốc (Mock 1, Mock 2, Science) và các chặng Garden Quest. Discovery Garden (PHASE-1) giữ tiến độ theo ý vì PHASE-1 §"Tách tiến độ và điểm" định nghĩa "tiến độ là số ý có câu trả lời" và có e2e P07; Practice Garden không dùng Stage (thẻ có phản hồi riêng).
- Listen and Match: vòng `current` chỉ còn ở Discovery Garden. Ở đề, vòng chỉ hiện khi tên đã gắn trùng `items[q].ref`, tức là cho biết tên nào thuộc câu đang làm (thay quyết định "Match giữ vòng" ở trên).
- Kết quả sau khi nộp giữ nguyên (đúng/sai/trống theo từng câu). e2e `tests.spec.ts` ("a coloured lorry never shows which question it belongs to before submit"), Vitest `session.test.ts`.
