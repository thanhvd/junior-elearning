# Design

## Context

Xem proposal.md và quyết định chung trong `openspec/changes/archive/2026-12-21-mt37-compiler/design.md` ("Quyết định khi áp" 1–34, mục "Verify"; bản đồ plan: `plan-map.md` cạnh tệp đó; kiểm kê: `content-authoring/mock-tests/inventory.md`). Compiler, schema, validator đã có. Không có HTML design cho plan này: giao diện chuẩn là các màn hiện có (Tests.tsx `.testbook`, hộp Get ready `Ready.tsx`, Stage, `PracticeCard`/`Spoken` của chặng 7 Garden Quest, `Results`/`PracticeResults`, `History`) và các prototype PHASE-2/4/5 mà chúng khớp.

Điểm code đã đọc:
- `Tests.tsx` render `tests.slice(1)` với `COVERS` chỉ cho M1/M2 → giữ, thêm khu mới bên dưới.
- `App.tsx`: `contentOf(id)` = `tests.find` → `rounds` → quest; `openStage` → `setReady` cho mọi Content khác Discovery Garden; `tryAgain`, `startRound(id, parent, mode)`; màn `play` dùng `PracticeCard` khi `draft.practice`; `describe(d)` cho Today.
- `session.ts` `createDraft`: `'cards' in content` → `practice` với `rater: content.quest ? 'parent' : 'self'`.
- `Practice.tsx` `Spoken`: `split` (bố cục chặng Quest), `fixed` ("Rated by Parent"), nút "Show an example" khi chưa có `log.example`.
- `Results.tsx`: "Practise this skill" khi `testLinks[g.id]`; `History` nhận `Listed[]`.
- `build-offline.mjs` quét literal `/content/…` trong `src/**` → mọi đường dẫn tranh/MP3 phải là literal trong JSON sinh ra (compiler ghi đường dẫn đầy đủ).

## Goals / Non-Goals

**Goals:** bộ 3 hoàn chỉnh và duyệt; pipeline tranh + TTS chốt; registry + toàn bộ UI của plan §6.1; oral; test e2e đầy đủ cho bộ 3.

**Non-Goals:** bộ 4–7; Device check nhiều track; versioning v2; offline/backup ngoài kiểm hồi quy (ở `mt37-packs-4-7`).

## Decisions

### D1. Spike tranh trước khi dựng hàng loạt
`scripts/mock-art.ts` (chạy bằng `node`, không dependency): thư viện bộ phận (người: đầu/tóc/áo/quần, tư thế đứng/ngồi/chạy/nhảy/vẫy; đạo cụ cỡ lớn: sách mở, bút chì + giấy có dòng kẻ, bút màu + tranh màu, bóng, bàn, ghế, cửa sổ…; đồ vật L2 vùng tô trung tính) → SVG từ `content-authoring/mock-tests/scenes/m3-*.json`. Mỗi entity có `id` fact, `bbox` → `at`/`tag` vùng chạm theo tỉ lệ 0..1. Spike đầu: cảnh L1 M3; soát ở 1280 và 390 + zoom 2×; nếu hai hành động khó phân biệt → sửa đạo cụ trước khi làm cảnh khác. Ghi kết quả spike vào cuối tasks.md.

### D2. TTS: `tools/mock-audio/`
`package.json` riêng (`kokoro-js` 1.2.1 exact, lockfile), `make.mjs <pack>`: đọc `content-authoring/mock-tests/listening/m3-l{1,2}.json` (dòng: voice `bf_emma`/`bm_george`, text, factIds, pauseAfterSec), sinh WAV từng dòng, chèn im lặng bằng ffmpeg `apad`, ghép, `-ac 1 -ar 24000 -c:a libmp3lame -b:a 64k`, ghi `public/content/mock-tests/v1/m3/listen-{1,2}.mp3` và dòng `content-authoring/mock-tests/listening/tracks.json` (sha256, duration, voice, `tool: kokoro-js@1.2.1 + Kokoro-82M-v1.0-ONNX@1939ad2a`, `licence: Apache-2.0`, sceneVersion, scriptVersion, reviewer: null). Kiểm ngược: Whisper tiny.en có sẵn trong `public/models/` (hoặc qua `@huggingface/transformers` của repo) chép lại từng track, so với kịch bản (WER báo cáo trong `review-m3.md`); đo `volumedetect` (max < −1 dB). Kịch bản: intro → example → 5 lượt → lặp các lượt → kết thúc, câu theo mẫu nguồn ("What is she wearing?", "Where is …?", "What's he doing?", "Can you see …?"), mỗi câu mô tả liên kết fact. Mục tiêu 3–5 phút/track kể cả thời gian trả lời. `tools/mock-audio/node_modules/` vào `.gitignore`.

### D3. Registry
`src/content/mock-tests/packs.json`: `[{ pack: 'm3', n: 3, title: 'School Day', english: 'mock-test-3-english', science: 'mock-test-3-science', oral: 'mock-test-3-oral', art: <chỉ số gameArt>, released: true }]`. `index.ts` thêm `packs`, `packTests` (English + Science), `oralExams` (OralExam), `allTests = [...tests, ...packTests]`. `App.contentOf` tìm `allTests` → `oralExams` → `rounds` → quest. `evidence.ts` dùng `allTests`. Title Content: "Mock Test 3 · English" / "· Science" / "· Speaking" (Today/History/Results dùng title sẵn có).

### D4. Oral trên màn `play`
`createDraft`: `rater: content.quest || 'pack' in content ? 'parent' : 'self'`. `PracticeCard`: `exam = 'pack' in round` → tiêu đề "Mock Test 3 · Speaking · Card i/9", heading `round.headings[i]`, nút về "Back" về panel bộ; `Spoken` thêm prop `exam` (ẩn "Show an example", mẫu chỉ hiện khi `level` đã có; `split` + `fixed`). Nút cuối "Finish speaking". `PracticeResults` cho record oral: "You finished Speaking!", đếm mức, mỗi thẻ chưa `own` có "Practise this" → `links.json[M3.O{k}]`, nút chính "Back to Mock Test 3". Loại oral khỏi: `progressOf` (chỉ thẻ thuộc `lessons` — thêm test), `reviewQueue` (`src/review.ts`: bỏ record có testId oral), Today plan (`planOf` không gợi ý bộ đề; `describe` vẫn cho "Continue"), rewards (chỉ quest).

### D5. Tổng quan kết quả của bộ
Màn `pack-results` trong `src/screens/MockPack.tsx`: thẻ `.card` như Results, tiêu đề "Mock Test 3 · School Day · Results", ba dòng `.person`-style như Check answers: tên phần, ngày giờ en-GB lượt mới nhất (`listAttempts`), điểm theo phần từ `record.score.sections` (English, Science) hoặc đếm mức (oral), nút "Open" → `showRound(attemptId, 'pack')`, "Other tries" → My results lọc theo testId; dòng chú thích "Each part is a separate try. Scores are not added up."; nút "Back to Mock Test 3". `RETURN` trong App thêm `pack: 'Back to Mock Test 3'`.

### D6. Compare (không có prototype riêng → so với màn gần nhất)
| Screen | proto (gần nhất) | app |
|---|---|---|
| `mt37-tests` | PHASE-2 kệ đề sau đăng nhập | Practice Tests cuộn tới "New mock tests" |
| `mt37-pack` | `tests-ready` (hộp thoại) | panel Mock Test 3 |
| `mt37-english-ready` | `tests-ready` | Get ready của English M3 |
| `mt37-science-ready` | `tests-ready-mini` | Get ready Science M3 |
| `mt37-stage-l1` | `test-m1-listening` | M3 L1 |
| `mt37-stage-r7` | `test-m1-reading` | M3 R7 |
| `mt37-oral` | `quest-speaking` (PHASE-4) | thẻ O1 chưa chấm |
| `mt37-oral-rated` | `quest-speaking` sau khi chấm | thẻ O1 đã chấm |
| `mt37-results` | `result-mini` | kết quả English M3 |
| `mt37-oral-results` | `practice-result` | kết quả oral M3 |
| `mt37-pack-results` | `result-mini` | tổng quan bộ |
Probe: card, dialog, `.testbook`, `.action`, `.flat`, `.ghost`, `.chip` ở rest/hover/pressed/focus — phải trùng màn gần nhất (cùng class, cùng token). Độ lệch bố cục (ba dòng phần, khu mới) là nội dung mới, không phải lệch style.

### UI inventory (plan §6.1–§6.3)

| # | Phần tử / trạng thái | Chữ (en-GB) | Task |
|---|---|---|---|
| U1 | Tiêu đề khu dưới 3 thẻ gốc | kicker "Term 1 · More practice", h3 "New mock tests" | 5.1 |
| U2 | Thẻ bộ (`.testbook`) ×5 (bộ 3 trong change này, 4–7 khi phát hành) | "Mock Test 3 · School Day" … "Mock Test 7 · Little Explorers"; kicker "English · Science · Speaking"; small "x of 3 parts finished"; CTA "Choose a part" + mũi tên | 5.1, `mt37-packs-4-7` 2.4 |
| U3 | Bìa trang trí | tranh inline `gameArt`, `aria-hidden` | 5.1 |
| U4 | Panel chọn phần (dialog như Get ready) | h2 "Mock Test 3 · School Day"; nút "Close" | 5.2 |
| U5 | Dòng English | "English · 48 questions · 40 min or no timer"; khi dở "x/48 answered · n min left" | 5.2 |
| U6 | Dòng Science | "Science · 30 questions · No timer"; khi dở "x/30 answered" | 5.2 |
| U7 | Dòng Speaking | "Speaking · 9 cards · With a grown-up"; khi dở "x/9 done" | 5.2 |
| U8 | Trạng thái từng dòng | "Not started" / "In progress" / "Finished" (chip trạng thái như Device check `.state`) | 5.2 |
| U9 | Nút từng dòng | English/Science "Get ready" · "Continue"; Speaking "Start" · "Continue"; "Results" khi có lượt nộp | 5.2 |
| U10 | Dòng tổng | "x of 3 parts finished" (không phải điểm) | 5.2 |
| U11 | Lối tổng quan | "See pack results" (khi ≥1 phần nộp) | 5.4 |
| U12 | Readiness English | Get ready sẵn có: "With timer · 40 min" / "No timer", "Test my sound", "Start test" | 5.3 |
| U13 | Science vào | Get ready sẵn có không chế độ, "Start test" | 5.3 |
| U14 | Màn làm bài | Stage sẵn có, nút về "Home" về panel bộ (areaOf → tests + mở lại panel) | 5.3 |
| U15 | Lỗi media | trạng thái audioIssue sẵn có, không chấm sai | 5.3 (test) |
| U16 | Thẻ oral | header "Mock Test 3 · Speaking · Card i/9", heading slot ("About me" …), task trái, phải "With a grown-up", không "Show an example", "For grown-ups" (rubric), mức "On my own/With help/Needs practice/Not assessed", "Skip", "Rated by Parent", "Finish speaking" | 6.1 |
| U17 | Kết quả English/Science | Results sẵn có (Listening/Reading & Writing; Living things/Sound/Materials; wrong/blank; "Practise this skill"); nút chính "Back to Mock Test 3" | 5.5 |
| U18 | Kết quả oral | "You finished Speaking!", đếm mức, từng thẻ + "Rated by Parent", "Practise this", "Practise speaking" (Coach chỉ luyện, khi Coach bật) | 6.2 |
| U19 | Tổng quan bộ | "Mock Test 3 · School Day · Results"; ba dòng (ngày giờ, điểm phần / "Not started"), "Open", "Other tries", chú thích "Each part is a separate try. Scores are not added up.", "Back to Mock Test 3" | 5.4 |
| U20 | My results | dòng "Mock Test 3 · English/Science/Speaking", bộ lọc theo bộ | 5.6 |
| U21 | Today | "Continue" cho phần dở dùng title Content | 5.6 |
| U22 | Bố cục | lưới như `.testgrid` (3/2/1 cột ở 1280/820/390), panel xếp dọc ở ≤ 480 px, đích ≥ 48 px, Esc đóng, focus về thẻ, reduced motion, Extra large text | 5.7 |

Không có design HTML; mọi phần tử dùng thành phần sẵn có. Lệch so với D4/D5 khi áp: xem cuối tệp.

## Risks / Trade-offs

- [Giọng TTS nghe máy] → pilot 2 track, phụ huynh nghe thử (task thủ công 3.4); nếu không đạt: thử `bf_isabella`/`bm_fable`, rồi tự thu âm.
- [Cảnh SVG khó phân biệt] → spike D1 + soát zoom 2×, chỉnh đạo cụ trước.
- [Oral lẫn vào thống kê luyện tập] → test riêng cho `progressOf`, `reviewQueue`, Today, rewards.
- [Kích thước] → đo `dist/content` trước/sau, mục tiêu bộ 3 ≤ 6 MiB.

## Migration Plan

Không đổi dữ liệu cũ; bộ 3 chỉ thêm testId mới. Chưa vào main (nhánh `mt37`).

## Quyết định khi áp (agent A, tasks 1.1–3.3)

1. **C3 dùng ảnh ngân hàng S3F-05/06** (`science-bank-v1`, như Mini Test dạng A) thay vì tự vẽ `bend-1.svg`/`twist-1.svg`: ảnh thật đã duyệt cho "bent/twisted" rõ hơn hình vẽ tay, và task 1.1 đã ghi "C3 S3F[5,6] dạng A".
2. **R5 và R6.04 thay bằng fact riêng** (`m3-r5-*`, `m3-r6-jump`): bản blueprint gốc dùng E7-05/E6-05 "Can you kick a ball?" lộ khoá R4 *kick* và trùng nhau; E7-02 trùng gần nguyên văn R6 "She is wearing a pink dress." Câu mới lấy từ E/P (nguồn ghi trong fact).
3. **"table" thay "desk"**: "desk" không có trong ngân hàng E/P; "table" có (PW04, P5 "on a table"). Alt `scene-2` = "A table with school things, a bag and a chair."
4. **Thứ tự ô A3** [leaf, flower, roots, stem] (ô 1–4 theo vị trí trên tranh), khác thứ tự Mini Test để không thuộc lòng vị trí.
5. **Id vùng chạm trung tính** (`p1…p6`, `t1…t6`, `s1…s4` = phần cuối `fact.entity`); nhãn mô tả ("Girl writing on the board", "Pencil", "Box 1") như đề gốc M1/M2; nhãn L1 không chứa tên, nhãn L2 không chứa màu.
6. **`scripts/mock-art.ts`**: vẽ SVG thuần từ `scenes/*.json` + fact (người nhìn thẳng với tư thế/tay/đạo cụ, đồ vật hình học), ném lỗi khi một fact của cảnh không được vẽ, khi có thẻ/id cấm hoặc > 40 KB; ghi `spot.at` vào `facts.json` và mục `asset-registry.json` (sha256, facts, alt; đổi sha → `draft`). Thêm vào `tsconfig.json` `include` để `tsc -b` kiểm.
7. **TTS**: `kokoro-js` không nhận revision → ghim bằng `env.remotePathTemplate = '{model}/resolve/<rev>/'`; voices `.bin` đi kèm kokoro-js được so sha với revision ONNX đã ghim, khác → dừng. Tốc độ 0,9 (rõ hơn cho trẻ 6 tuổi, vẫn trong 3–5 phút). Peak chuẩn hoá −3 dBFS. MP3 không metadata (`-map_metadata -1`, không ID3/Xing): tệp chỉ chứa âm thanh.
8. **WER**: Whisper tiny.en (bản `public/models/` đã ghim) nhận từng đoạn nói tách theo khoảng lặng ≥ 0,6 s; chạy cả track theo cửa sổ 30 s làm Whisper bỏ trọn cửa sổ quanh pause 8 s (WER giả 0,7). Kết quả ghi vào `listening/tracks.json` và mục "Listening scripts" của `review-m3.md`.
9. **Kiểm track/kịch bản trong compiler** (`checkTracks`, `checkScripts`, `runAll({ listening })`): mỗi MP3 dưới thư mục bộ đề có dòng `tracks.json` đủ trường và sha256 khớp (lỗi nêu đường dẫn MP3); mỗi kịch bản chỉ nhắc fact của tranh nhóm, nói đủ fact khoá + ví dụ, và mỗi dòng nói đúng giá trị fact của nó. CLI và test "committed JSON" truyền `listening`, nên `npm run build` (vitest) thất bại khi thiếu.
10. **`make.mjs` tự ghi mục registry MP3** (`m3-listen-1/2`: sha256, facts = factIds của kịch bản, licence Apache-2.0 + kịch bản tự viết, `draft` khi sha đổi) và dùng `process.exitCode` (gọi `process.exit` làm onnxruntime-node crash lúc thoát trên macOS).
11. **`content.test.ts`** thêm M3 vào tập "ships only files some content uses" bằng import JSON trực tiếp cho tới khi task 4.1 đưa bộ vào `allTests` (agent B đổi sang `allTests`).

## Quyết định khi áp (agent B, tasks 4–7)

12. **Registry** `src/content/mock-tests/packs.json` viết tay (bộ 3: `art: 2` = tranh chữ A B của `gameArt`, hợp "School Day"); test "committed JSON" của compiler bỏ qua `packs.json` (không phải đầu ra compiler). `packOf(testId)` trong `index.ts` là nguồn duy nhất để biết một phần thuộc bộ nào.
13. **Heading thẻ oral theo thẻ** (`headingOf` trong `compile.ts`, sửa lỗi O4 agent A nêu): slot hai kỹ năng lấy tên theo thẻ thật — O3 "Name it" / "First sound" (P5B), O4 "One or many" (P5M) / **"Where is it?"** (P5W, đúng tên mục nguồn P5), O5 "Ask and answer" / "Role play" (P4R). Sinh lại `mock-test-3-oral.json` (O4 = "Where is it?"), `--check` qua; review sheet dùng cùng hàm.
14. **Record oral** dùng `mode: 'untimed'` (không thêm mode mới vào `AttemptRecord`), không `lessonId`/`cardRange`, có `cards` như vòng luyện. Loại khỏi thống kê ở gốc: `progressOf` chỉ đọc `mode === 'practice'`; `itemEvents` bỏ testId `mock-test-N-oral`; `reviewQueue`, `gardenOf`, Report chỉ đọc quest; `planOf` chỉ gợi ý bài Learn. Mỗi chỗ có test riêng.
15. **Panel** = `Dialog` của Get ready + hàng `.device-row` và chip `.state` của Device check (U8): Finished = `.state.pass`, In progress = `.state.manual`, Not started = `.state.todo` (modifier mới, chỉ dùng giá trị sẵn có: nền `#f5f9fc` của `.person`, chữ `var(--muted)`). Dòng chính là chữ đúng U5–U7 ("English · 48 questions · 40 min or no timer"); dòng phụ chỉ khi dở ("5/48 answered · 39 min left", "x/30 answered", "x/9 done"). Nút chính `.action`, "Results" `.ghost`, "See pack results" `.flat`. Panel không tạo draft; Get ready đóng → panel hiện lại; Esc/Close → focus về thẻ bộ (`data-pack`, cả khi panel mở lại sau một phần).
16. **Làm lại một phần** từ panel ("Get ready" khi đã Finished) tạo lượt mới có `parentAttemptId` = lượt mới nhất của phần đó; Speaking "Start" cũng nối như vòng luyện. `fromAttempt` ("Practise this skill") không bao giờ gắn vào draft oral.
17. **Về panel**: "Home" trong Stage và trên thẻ oral, nút chính kết quả ("Back to Mock Test N", cả khi mở từ panel/tổng quan) → Practice Tests với panel mở; panel tự đóng khi rời các màn của bộ (Home, Learn, Hub…). "Home" ở màn kết quả về Practice Tests (vùng của đề, như đề gốc).
18. **Tổng quan bộ** dùng hàng `.device-row` (mỗi hàng có hai nút "Open" + "Other tries", không thể là nút `.person`), ngày giờ `when()` en-GB, điểm theo phần từ `score.sections`, Speaking = `tallyText` các mức; không tổng, không /87.
19. **"Other tries"** mở My results với bộ lọc "Mock Test N" (cả ba phần của bộ, mỗi dòng ghi tên phần) — U20 chỉ có bộ lọc theo bộ, không có lọc theo từng phần. Bộ lọc "Tests" gồm cả ba phần của bộ; "Speaking" vẫn chỉ là vòng Learn.
20. **Thẻ oral chế độ thi**: kicker "Mock Test 3 · Speaking · Card i/9", heading slot, `split` + `fixed` ("Rated by Parent", không chip Self/Parent), không "Show an example", câu mẫu chỉ hiện khi thẻ đã có mức (thẻ Skipped cũng không hiện mẫu); "Finish speaking" vừa là nút cuối khi đủ 9 thẻ vừa là nút kết thúc sớm (hộp "Finish speaking?" như "Finish stage"). Coach không bao giờ hiện trên thẻ thi.
21. **Kết quả oral**: "You finished Speaking!", đếm 5 mức, "Review the cards" mở sẵn, mỗi thẻ chưa "On my own" có "Practise this" → bài đầu của `links.json[M3.Ok]`; "Practise speaking" chỉ khi Coach nghe được cho bé (`coachOn`) và mở khu Coach (luyện, không chấm phần thi).
22. **Bundle**: nội dung bộ 3 (3 JSON + links) nằm trong entry vì `contentOf` đồng bộ như M1/M2 (+4,33 kB gzip: 158,79 → 163,12 kB); `MockPack.tsx` (panel + tổng quan) là chunk lazy riêng 1,31 kB gzip. Khi thêm bộ 4–7 nên cân nhắc nạp JSON bộ theo yêu cầu.
23. **Compare**: `--probe` có thêm trạng thái `focus` (focus bằng script, không click → `:focus-visible`); các screen `mt37-*` theo bảng D6.

## Lệch so với design (cần user duyệt)

- **D4 nút về của thẻ oral**: D4 ghi "Back", app dùng "Home" (như U14 của Stage): chân thẻ đã có nút "Back" (thẻ trước); hai nút "Back" cùng tên trên một thẻ gây nhầm cho bàn phím và trình đọc màn hình (hard rule: dùng được bằng bàn phím, một chỉ dẫn mỗi màn).
- **D5 hàng tổng quan**: D5 ghi "`.person`-style"; app dùng `.device-row` vì mỗi hàng có hai nút (`.person` là một nút, không chứa nút khác được).
- ~~**D5 "Other tries" lọc theo testId**: app lọc theo bộ (U20)~~ — **đảo lại ở verify**: không hard rule nào buộc; "Other tries" mở My results với chip riêng của phần ("Mock Test 3 · English", chỉ hiện khi mở từ đây), chip "Mock Test 3" vẫn có.

## Verify (agent verify, 2026-12-21)

Compare trên bản build có `VITE_MOCK_DRAFTS=1` (preview :4174), `--probe` ở 1280 + ảnh 390; so với màn gần nhất (D6) và so với baseline của chính màn gốc đó (cùng prototype ↔ app gốc):

| Screen | Dòng lệch | Baseline màn gốc | Kết luận |
|---|---|---|---|
| `mt37-tests` | 14 | `tests` 7 | 7 dòng chung (h2/kicker width, brand, logo, header, main, card); 7 dòng mới = chiều cao `.testbook`/grid/kicker/b vì "English · Science · Speaking" và "Mock Test 3 · School Day" xuống 2 dòng ở thẻ 1/3 cột — nội dung, không lệch style (màu, viền, bóng, hover/pressed/focus trùng) |
| `mt37-pack` | 6 | `tests-ready` 5 | `dialog .action` của proto là "Start test" bị khoá (opacity .48, chờ Test my sound), của panel là "Get ready" — khác phần tử, không lỗi; dialog/close/backdrop trùng |
| `mt37-english-ready` | 6 | `tests-ready` 5 | trùng baseline (padding `.listen`, chiều cao dialog có sẵn); "Start test" khoá tới khi Test my sound xong, như M1/M2 |
| `mt37-science-ready` | 2 | `tests-ready-mini` 0 | chỉ chiều rộng/chiều cao h2 (tiêu đề dài hơn) |
| `mt37-stage-l1` | 10 | `test-m1-listening` 11 | trùng baseline (`.spot` 48 px trong suốt thay chấm 36 px của proto — sẵn có) |
| `mt37-stage-r7` | 7 | `test-m1-reading` 4 | thêm width h2/kicker/bar/answer do chữ YES/NO và tiêu đề — nội dung |
| `mt37-oral` | 2 | `quest-speaking` 2 | trùng baseline (card padding/kicker) |
| `mt37-oral-rated` | 9 | — | proto chặng 7 không chấm được ("fill: stopped at rate", lỗi bước proto sẵn có): so sánh vô nghĩa, kiểm bằng ảnh + e2e |
| `mt37-results` | 7 | `result-mini` 7 | trùng baseline |
| `mt37-oral-results` | 8 | `practice-result` 8 | trùng baseline (+ chiều cao vì "Review the cards" mở sẵn) |
| `mt37-pack-results` | 10 | `result-mini` 7 | chỉ width/height (bố cục mới ba dòng); `.action`/`.ghost`/`.flat` cùng style ở mọi trạng thái |

Kiểm tay (script Playwright, Chromium + WebKit, 1280/820/390/360, chữ normal + Extra large, reduced motion): không tràn ngang, mọi nút panel ≥ 48 px, Esc đóng panel và focus về thẻ bộ, `.testbook` transition 0s khi reduce. Lưới bộ đề 3/3/1/1 cột ở 1280/820/390/360 — đúng bằng `.testgrid` gốc (U22 ghi 3/2/1 là ước lượng; giữ lưới sẵn có).

**Lỗi tìm thấy và sửa** (commit "Fix … found in mt37-pack3 verify"):
1. **Learn hiện phần Speaking của bộ đề như vòng luyện dở**: `latestPractice` trong `App.tsx` lấy mọi draft có `practice`, nên banner "Continue" của Practice Garden hiện "Mock Test 3 · Speaking · 1 of 9 cards done" — oral lẫn vào luyện tập. Sửa: bỏ draft thuộc bộ (`packOf`). Test: E08 kiểm Learn không có, Today vẫn có "Continue" (U21).
2. **Nút Close của hộp thoại rơi xuống dòng dưới tiêu đề dài** ở 390/360 ("Mock Test 3 · School Day"), khác prototype (Close luôn ở góc phải). Sửa gốc trong CSS dùng chung: hàng tiêu đề của `Dialog` không xuống dòng. Test: "the part panel on a phone" (Chromium + WebKit).
3. **Lệch D5 "Other tries" bị đảo** (xem mục lệch): lọc theo phần. Test E07 cập nhật + My results mở cách khác không có chip phần.
4. **Bộ đề draft lộ ra build deploy**: `released: true` trong khi mọi fact/tranh/track còn `draft`, `reviewer: null` → nếu merge main, bộ 3 chưa duyệt hiện trên site. Quyết định: `released` = owner duyệt ở cổng `mt37-release`; bộ 3 về `released: false`; `shownPacks` (index.ts) hiện bộ chưa phát hành chỉ trên dev server hoặc build `VITE_MOCK_DRAFTS=1` (nhánh mt37 vẫn thử được); khu "New mock tests" ẩn khi không có bộ nào. Test: `compile.test.ts` thất bại khi một bộ `released` còn fact/tranh draft hoặc track chưa có reviewer; `offline-prod.spec` kiểm build deploy chỉ hiện các bộ released. Ở `mt37-release`: duyệt nội dung → đổi `status/reviewer` → `released: true`.
5. Thiếu e2e cho "Practise speaking": thêm "the Speaking part with the Coach on" (thẻ thi không có "Tap to speak", không gọi micro, nút mở Coach, không ghi `speak:`).
6. Test evidence thêm `mock-test-7-oral` (bị loại) và `mock-test-12-english` (không bị loại).

**Lệch giữ lại:** D4 "Home" (Back trùng tên với nút thẻ trước; "Home" = quy ước nút về khu của vòng trong CLAUDE.md và U14); D5 `.device-row` (một hàng có hai nút, `.person` là nút nên không chứa nút khác).

**Bundle:** entry +4,33 kB gzip là 3 JSON bộ 3 + `links.json` import tĩnh qua `allTests`/`oralExams` (đề gốc M1/M2/Mini cũng tĩnh). `contentOf`, `describe` (Today), `enter` (nạp draft), evidence, tiêu đề My results đều đồng bộ, nên nạp lười cần đổi các hàm đó sang async — không phải "thay đổi nhỏ"; giữ. Bộ 4–7 (≈ +17 kB) nên cân nhắc tách JSON bộ thành chunk nạp trước khi vào người chơi.

**Nội dung:** trong app (Chromium) trả lời đúng khoá 5 ý mỗi nhóm (nhóm < 5 ý: tất cả) → English 45/48 (3 blank), Science 28/30 (2 blank), khớp số ý đã trả lời; DOM của L1/L2/R7: `data-spot` p1…/t1…, nhãn "Person A…"/"Thing 1…" xáo trộn, alt trung tính, không thuộc tính nào chứa đáp án. MP3: 217,7 s / 230,5 s, mono 24 kHz 64 kbps; đầu/giữa/cuối mean −24…−27 dB, max −3,4…−4,6 dB; câu đầu là ví dụ "Sue … clapping" = vùng ví dụ p6, câu cuối "Matt" = p5 (khoá). Không chạy lại Whisper (WER của apply: 0,007 / 0,018).
