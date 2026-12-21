# Design

## Context

Xem proposal.md, quyết định chung trong design của `mt37-compiler` (1–18) và D1–D6 + UI inventory của `mt37-pack3` (`openspec/changes/archive/2026-12-21-mt37-pack3/design.md`, gồm mục "Verify": `released`/`shownPacks`, bundle, bài học pipeline). Mọi pipeline (compiler, `scripts/mock-art.ts`, `tools/mock-audio/`, review sheet, registry, panel, oral) đã có; change này lặp nội dung cho bộ 4–7 và làm tích hợp.

Code đã đọc:
- `src/screens/DeviceCheck.tsx`: `RECORDINGS = [mockTest1, mockTest2].flatMap(...)` (label "Mock Test N · Task k"), `lengths` tải metadata mọi bản khi mở mục.
- `src/offline.ts` `saveForOffline` lặp nhóm `content` của `asset-manifest.json` → tài nguyên mới vào tự động nếu là literal trong JSON (build-offline quét).
- `src/backup.ts` `recordOk`/`remap`: draft/attempt chung theo hình dạng, không theo testId → kỳ vọng không cần sửa, chỉ cần test.
- `src/App.tsx` `contentOf(id)` không xét `contentVersion`.

## Goals / Non-Goals

**Goals:** bộ 4–7 đã review; 14 track trên Device check; offline/backup/Hub/Today đúng; khoá phiên bản.

**Non-Goals:** sign-off, pilot trẻ, merge main.

## Decisions

### D1. Năm checkpoint mỗi bộ
allocate (fact + blueprint) → author (cảnh SVG + kịch bản + track) → compile (`npm run mock-tests -- --pack mN`) → review 100 % (`review-mN.md`) → freeze (fact approved bởi reviewer ở cổng owner; trước đó `status: draft` và bộ chưa `released` nếu owner chưa duyệt — xem D5). Mỗi bộ commit riêng để verify dễ đọc.

### D2. Device check nhóm theo đề
`RECORDINGS` sinh từ `[mockTest1, mockTest2, ...packTests.filter(english)]`, nhóm theo Content; Mock Test 1/2 mở sẵn (giữ hành vi cũ), Mock Test 3–7 trong `<details>` thu gọn; `lengths` chỉ đo khi nhóm mở (`preload="metadata"` trên phần tử được tạo lúc mở). Nhãn "Mock Test N · Task k" giữ nguyên dạng.

### D3. Phiên bản
`packs.json` mỗi phần có `versions: ['m4-en-v1', …]`; `index.ts` giữ map `(testId, contentVersion) → Content`; `contentOf(id, version?)` của App: bản nháp/lượt mở bằng `draft.contentVersion`; lượt mới dùng bản cuối. Phiên bản không có → thông báo "This test was updated. Your answers are kept." + nút "Save a backup file" (dùng `Backup` sẵn có), không xoá/không ghi đè bản nháp. Trong change này chỉ có v1; test dùng fixture v2 giả trong Vitest/e2e.

### D4. Test phụ thuộc số lượng
`e2e/tests.spec.ts` (đếm thẻ), `e2e/device.spec.ts` (4 → 14 khối, có nhóm thu gọn): sửa có chủ đích, giữ mọi assertion hành vi đề gốc; số `expect(` không giảm.

### D5. Bộ chưa được owner duyệt
`released: false` trong `packs.json` ẩn thẻ khỏi danh mục nhưng nội dung vẫn được test. Bộ thiếu audio hợp lệ → "Reused listening" chỉ nội bộ (không bật `released`) theo fallback §4.1.

### D6. Compare
`mt37-tests-all` (5 thẻ), `mt37-device` (proto `hub-device` PHASE-5; app Device check với nhóm Mock Test 3–7 mở một nhóm), `mt37-stage-l1-m6` (proto `test-m1-listening`; app M6 L1); chạy lại `mt37-pack`, `mt37-oral`, `mt37-pack-results` với bộ 7.

## Risks / Trade-offs

- [Khối lượng nội dung lớn, agent tự review] → review sheet + đánh dấu mục cần mắt người cho cổng nội dung `mt37-release`; không tự duyệt fact (reviewer = owner).
- [Kích thước > 50 MiB] → đo manifest sau mỗi bộ; giảm kích thước SVG/MP3 trước khi giảm chất lượng.
- [Device check chậm với 14 track] → D2 chỉ tải khi mở.

## Migration Plan

Chỉ thêm testId và tài nguyên mới; backup cũ vẫn khôi phục. Rollback trước khi merge: bỏ commit trên `mt37`.

## Quyết định khi áp

Agent A (mục 1–2). Mọi fact, tranh, track vẫn `draft`, `reviewer: null`; bộ 4–7 `released: false`.

**Quy tắc chung tự đặt**
- Không từ khoá R2/R4 nào của một bộ xuất hiện trong chữ viết R3/R5/R6/R7 cùng bộ (từ R1 được phép, chỉ để đọc). Ngoại lệ chỉ trong audio: m4 "hen" ở L1; m7 "square", "triangle" ở L2. Ngoại lệ chữ: E6-07 "bedroom" trong R6 của m5 (bank).
- Câu vị trí R3/R7 ghim `false: 'on'` vì "between"/"behind" đọc mơ hồ trong tranh.
- R3/R7 đúng–sai: bộ lẻ R3 3 đúng / R7 2 đúng, bộ chẵn ngược lại (compiler chọn).
- Thứ tự C3: m4 [bent, twisted], m5 [twisted, bent], m6 [bent, twisted], m7 [twisted, bent].
- Bìa (`art`): m3 = 2, m4 = 1, m5 = 3, m6 = 0, m7 = 2 (chỉ có 4 bìa `gameArt`; m7 lặp m3, khác tên và tiêu đề).
- Tên L1 lấy từ M1/M2; cặp tên–hành động khác đề gốc và khác các bộ khác.
- `crossPack` (2.3, C08) trong compiler: ý trùng (prompt, tranh, khoá) với đề gốc hoặc bộ trước MUST có `reuseReason` (provenance hoặc task trong blueprint; `EnglishSpec.reuseReason` mới); tranh/track nghe trùng byte (sha256) với đề khác → lỗi build. Danh sách trùng ở cuối `novelty.md` ("Across packs"). Fixture của `compile.test.ts` chuyển sang tranh/track m3 thật và ghi `reuseReason` cho R6/A3/C3 (fixture dùng tranh và cặp gốc).
- Lý do trùng B1 m4–m7 sửa thành "the booklet pictures and Mini Test items are shared between packs" (cũ nói sai "the Mini Test item").

**Bộ 4 · A Day on the Farm**
- R7.02 "The cat is on the tractor" (câu tractor–tree đã là R5 E7-08); R7.04 "The goat is under the tree" (nguồn không có "eat"); R7.05 false "clapping" (không "running": chứa khoá R4 "run").
- R3 con vật là dog thay donkey (dễ nhận). R5 Let's/Can tránh hen, lamb. L1 ví dụ clapping (jumping trùng goat).

**Bộ 5 · At Home**
- L1 ví dụ Nick sitting, distractor Dan.
- R3: ball in the box (nguồn E Pages 6–7 · Exercise 5, không phải "2A · Toys"); living room (false kitchen; tránh "bedroom" chứa khoá R4 "bed"); two windows (P4 dòng 15); big teddy vs chair (false small); girl sleeping (false reading a book).
- R5: Where are the cats? / There is a clock on the wall. / They are in the kitchen. / What can you do? (P1-06); ví dụ "I can run.".
- R6 fact What’s she doing? / She’s reading a story ("story" lấy từ PW11 "reading stories"); ma trận còn "What can you see?" ↔ "It’s a tractor." nhưng ghép vẫn duy nhất.
- R7: lamp next to the sofa, four chairs, book on the table, girl sitting on the sofa (false sleeping; tranh đặt y=508, s=0.95 để đọc là ngồi), orange box.
- O6 tranh mới `o6.svg`, alt "A room in a home."; C3 dạng C [twisted paper, bent ruler]; câu "There are two chairs" là P4 dòng 14.
- Vẽ: `room-living room` (bỏ `room-bedroom` không dùng), `paper-twisted` (dải sóng có tai), người ngủ tóc dài.

**Bộ 6 · Play and Sports**
- L1 ví dụ Alice sitting, distractor Jill; bố cục lại (Lucy sau-trái, Tom trước-phải, bỏ cây phải) để quả bóng Tom ném không rơi gần Lucy (catch). Soát 360 px và 2×: năm hành động bóng phân biệt, không thêm chữ.
- R3: kick (false catching), girl wearing a cap (false a dress), cat under the chair (false on), five balls, "They are socks" (false shoes).
- R7: girl running (false sitting; jumping là khoá R4), ball under the tree (false on), green T-shirt, three birds (thay balls để "the ball" duy nhất), boy clapping (false running).
- R5: Can you catch a ball? / He is playing football. / What is she doing? / I am wearing a T-shirt. / They are flying a kite. (không "They are running." – trùng M3.R5.05); ví dụ "We are in the park.".
- R6: fact kick; "How many dogs are there? / There are two dogs." (không "chairs": là M1.R6).
- A2 tranh biến thể tree, lion; C3 dạng D [bent pipe cleaner, twisted rope]. R2 boots, nose lặp từ R1 m4/m5 (chọn từ → đánh vần, kỹ năng khác; có reuseReason).

**Bộ 7 · Little Explorers**
- L1 ví dụ Sue sitting (Nick sitting lặp cặp m5), distractor Nick; "Kim is not next to the tent" → thêm `next: 'tent'`.
- R3: "It is a rectangle." (false star; cùng mẫu R3 m3 vì từ hình đã dùng ở R1/R2), boy cutting paper (false clapping), "It is a crayon." (false book), blue book, puppet in the box (false on). Vẽ bút sáp mới (đầu tù, băng giấy, không tẩy) vì bút cũ giống bút chì.
- R5: Let’s make a puppet. (tránh "tent", khoá R4) / What shape is the box? / She is making a crown. / The book is on the table. / What is she making?; ví dụ "I like drawing.".
- R6: EA-06; fact hình "It’s a diamond." (không "square": khoá R2; không "star": trùng M1.R6.03); "Where is the bag? It’s under the chair."; P4-09/0; P4-16/0; ví dụ P4-04/0.
- R7: four crayons (thay hình), girl making a puppet (false drawing a picture), purple bag (thay màu tam giác), book next to the box (false on), boy drawing a picture (false cutting paper).
- C1 biến thể wood chair, metal can, T-shirt, glass cup; C2 rock, glass cup, socks, plastic bag; C3 dạng E [twisted cloth, bent wire] (vẽ `wire-bent`, `cloth-twisted`).

**Cần mắt người ở cổng `mt37-release`**
- m4 R6 ví dụ "He is wearing a blue shirt."; m5 C1 chai thuỷ tinh vs nhựa; cốc thuỷ tinh m7; cô bé ngồi R7 m5; dải giấy xoắn m5, dây thừng m6, vải và dây thép m7; bút sáp nhỏ trong cảnh R7 m7.
- Cảnh báo "⚠ the prompt says the key" (lời nguồn) ở R6 (vd "Is there a lamp?" → "Yes, there is.") và B2 ("A quiet ticking clock").
- WER kiểm ngược Kokoro 0,013–0,042 (mỗi track ghi trong review-mN.md); mọi câu nghe cần nghe lại.

## Quyết định khi áp (agent B, mục 3–5)

1. **Nạp lười nội dung bộ đề (lệnh commander 1): làm.** `src/content/packContent.ts` import 15 JSON thành một chunk; `index.ts` giữ registry (`packs`, `shownPacks`, `packOf`, `partTitle`) trong entry, `packTests`/`oralExams`/`allTests` rỗng (ngoài 4 đề gốc) tới khi `loadPacks()` điền vào tại chỗ (một lần; lỗi tải cho thử lại). Chờ chunk ở: panel bộ (`PackPanel` lazy = chunk MockPack + `loadPacks()`, tức là preload khi mở bộ), Device check (khi mở nhóm), `enter()` khi người chơi có draft của một phần bộ (để Today/Continue/đồng hồ thấy draft). Không cần chờ ở My results/Overview/Pack results: lượt nộp tự mang tiêu đề và điểm; `partTitle` thay `contentOf(id).title` cho "Other tries" và bộ lọc phần. Đề gốc vẫn tĩnh, mọi đường đồng bộ của đề gốc không đổi. ≈ 90 dòng. **Entry: 665,28 kB / 174,19 kB gzip → 564,33 kB / 161,52 kB gzip** (−12,7 kB gzip); chunk `packContent` 103,1 kB / 15,1 kB gzip (vào shell của service worker như mọi chunk). Test: `content.test.ts` (module mới chưa nạp chỉ có đề gốc, `loadPacks` một lần), các test Vitest dùng bộ đề `await loadPacks()` hoặc import `packContent.ts`; m3 được tìm theo `testId`, không theo vị trí `[0]`.
2. **D3 phiên bản.** Không thêm `versions` vào `packs.json`: danh sách phiên bản là `versions` trong `packContent.ts` (thêm v2 sau v1, giữ v1); `versionOf(list, testId, version?)` thuần (không version → bản cuối; version lạ → `undefined`). `contentOf` của App: phần bộ đề có draft → đúng `contentVersion` của draft, lượt mới → bản cuối (một chỗ, mọi đường act/submit/expire/describe/Stage đi qua). Draft có phiên bản không còn: không nạp vào `drafts`, không `upgradeDraft`, không ghi đè; Notice "This test was updated. Your answers are kept." + "Save a backup file" (mẫu Notice của "can't save") khi người chơi có draft như vậy, và bấm phần đó trong panel mở Dialog cùng lời + "Save a backup file" thay vì Get ready (không có đường nào tạo lượt mới đè lên draft). Không thêm khoá lưu trữ (không chép sang khoá phụ như quest) nên phần đó chờ tới khi bản build có lại phiên bản đó; dữ liệu vẫn xuất được. Đề gốc giữ hành vi cũ (`upgradeDraft`).
3. **Home (lệnh 3).** `testsLine(n)` ở `Home.tsx`: n = số bộ đang hiện (`shownPacks`); 0 → "Two English tests and one Science test" (PHASE-5, build deploy hiện nay), 5 → "Seven English, six Science and five Speaking tests". Fixture `e2e/fixtures/p6-flag-off-screens.json` sửa đúng dòng này (dev server hiện 5 bộ). `offline-prod.spec` kiểm build deploy giữ lời PHASE-5.
4. **Device check (D2).** Mock Test 1/2 như cũ (đo độ dài khi mở mục). Mỗi bộ đang hiện là một `<details>` đóng trong mục mới "New mock test recordings", tiêu đề "Mock Test N · Title"; mở lần đầu mới nạp chunk + đo metadata hai track của bộ đó; khối dùng lại đúng khối `.recording` (Start/Middle/End, tranh, "This recording didn’t load."). Mở/đóng nhóm dừng âm; phát khối khác dừng khối trước (một phần tử audio). Kiểu nhóm dùng lại mẫu `details` của task trong Results (▶ xoay, hover, tắt chuyển động khi reduce). Dòng "Learning recordings" và tag "Listen to all … recordings": "four" khi không bộ nào hiện (build deploy = PHASE-5), "14" khi 5 bộ hiện.
5. **Backup (4.2):** `backup.ts` không sửa — test không lộ lỗi. Fixture cũ = `e2e/fixtures/p6-baseline-backup.json` (v1, trước mt37).
6. **Parent Hub (4.3):** không sửa mã. Review plan không có dòng nào của bộ đề (ý bộ đề không vào My review list/Practice progress theo `mt37-pack3`); test kiểm Review plan cũng không lộ đáp án.
7. **Offline E12 (4.1):** chạy trên build deploy (project `offline-prod`); build này ẩn bộ draft nên lượt `mock-test-5-english` là một draft đặt sẵn, mở từ Today (cùng Stage, tệp, service worker). Không thêm test "build mới không hỏng draft cũ/không tự reload": đã có ở `e2e/offline.spec.ts` (adoptWorker) và không phụ thuộc bộ đề.
8. **Quét lộ khoá (4.5):** `keyWords(g)` (`check.ts`): khoá của mỗi ý dạng chữ (chữ nhãn, màu, lựa chọn, chính tả), bỏ id vùng chạm (p1/t1/s1) và khoá một ký tự (✓/✗/chữ cái). Vitest quét `alt`/`label` trong JSON mọi phần; E02 quét DOM mỗi màn chưa trả lời (alt, title, data-*, aria-label khác chữ hiện trên nút). Màn tranh (match/colour/label) chỉ quét trước lần chạm đầu (sau đó tranh hiện chính câu trả lời của bé).
9. **Tài sản draft trong dist (lệnh 2):** chấp nhận trên `mt37`; bước release ghi ở `openspec/changes/mt37-release/tasks.md` 1.4 (release-check sẽ chặn tệp/JSON của bộ chưa phát hành; không thêm bây giờ).
