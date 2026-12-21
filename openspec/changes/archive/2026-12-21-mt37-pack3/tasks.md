# Tasks

Nhánh `mt37` (xem `mt37-compiler` design, quyết định 7): `git fetch origin && git merge origin/main` trước khi làm; không push `main`. Gate apply: `npm test`, `npx tsc -b`, `npx playwright test --project=chromium e2e/mock-packs.spec.ts e2e/tests.spec.ts <spec đã sửa>`. Compare (preview :4174, `APP_URL=http://localhost:4174`): các screen `mt37-*` ở cả hai cỡ, `--probe` ở 1280. Verify: `npm run release-check` cục bộ.

## 1. Fact và cảnh của bộ 3 (4–6 giờ)

- [x] 1.1 Viết fact M3 vào `content-authoring/mock-tests/facts.json` theo plan §4.1–§4.5 và `inventory.md`: scene L1 lớp học (6 người: ví dụ + đang viết, đọc sách, vẽ, áo sơ mi đứng, ngồi cạnh bàn; 7 tên M1/M2, cặp tên–người khác đề gốc), L2 bàn học (6 vùng: ví dụ + pencil–blue, rubber–pink, ruler–green, bag–orange, book–purple), R7 tranh trường (số ghế, đồ dùng trên bàn, bé đang viết, màu áo, vật dưới ghế), 5 fact R3, ma trận `qa` R6, câu R5, cây A3 dạng A, C3 S3F[5,6] dạng A; mọi fact có `source` và `reviewer: null`, `status: draft`. Xác nhận: `npm run mock-tests -- --pack m3 --dry-run` không còn ô thiếu fact
- [x] 1.2 **Spike tranh (design D1):** viết `scripts/mock-art.ts` + `content-authoring/mock-tests/scenes/m3-l1.json`, sinh `public/content/mock-tests/v1/m3/scene-1.svg`, xem ở 1280, 390 và zoom 2× (Playwright screenshot vào `openspec/changes/mt37-pack3/evidence/`, gitignored); sửa thư viện bộ phận tới khi 6 người phân biệt được chỉ bằng hành động/trang phục; ghi kết luận vào cuối tệp này. Xác nhận: SVG < 40 KB, không `<text|title|desc|script>`, vùng chạm `at` tính từ bbox entity
- [x] 1.3 Dựng phần còn lại của bộ 3 bằng `scripts/mock-art.ts`: `scene-2.svg` (L2, vùng chưa tô trung tính, ví dụ đã tô), `scene-3.svg` (R7), `r3-1..5.svg` (hoặc ảnh `public/content/practice/…` đã duyệt khi fact là chính từ của ảnh), `plant-1.svg` (A3), `bend-1.svg`/`twist-1.svg` (C3); ghi vào `asset-registry.json` (sha256, origin self-made/reused, licence, facts). Xác nhận: `checkMockPacks` qua phần tên tệp/SVG; contact sheet mọi tranh M3 trong `evidence/`

## 2. Nội dung bộ 3 (3–4 giờ)

- [x] 2.1 Chạy `npm run mock-tests -- --pack m3` → `src/content/mock-tests/mock-test-3-english.json`, `mock-test-3-science.json`, `mock-test-3-oral.json`, `links.json` (mọi nhóm M3.* và thẻ M3.O1–O9 → lesson thật theo plan §6.3: L1 → PW09/P4, L2 → P5W/P2C, R1 → EV1–EV4, R2 → E2, R3 → E8/EA, R4 → E3/E4, R5 → E7, R6 → E6/P4, R7 → E9/E5, S.* như Mini Test, O7–O9 → PC1–PC3). Xác nhận: `content.test.ts` thêm ma trận M3 [5,5,8,5,5,5,5,5,5] 10/38, 40 phút, `soundCheck`; Science [3,2,4,7,4,4,4,2] 9/11/10 không timer/audio; oral 9 thẻ (6 + 3); `keyAnswers` → 48/48 và 30/30; nộp rỗng → 48 và 30 blank; R1 khoá 4/4; R6 perfect matching duy nhất
- [x] 2.2 Review 100 % bộ 3 trong `content-authoring/mock-tests/out/review-m3.md` (input, prompt, khoá, tranh/audio thật, nguồn, phương án nhiễu); sửa fact/blueprint tới khi không còn mục "Needs fix" mà agent tự giải quyết được; novelty R1–R7 trong `novelty.md` (≥ 80 % hoặc ghi ngoại lệ). Xác nhận: `npm run mock-tests -- --check` qua; các mục cần mắt người đánh dấu cho cổng nội dung (`mt37-release`)

## 3. Hai track nghe TTS (3–4 giờ)

- [x] 3.1 Tạo `tools/mock-audio/package.json` (`kokoro-js` 1.2.1 exact) + lockfile + `make.mjs` theo design D2; thêm `tools/mock-audio/node_modules/` vào `.gitignore`; ghi `content-authoring/mock-tests/listening/LICENCES.md` (Kokoro-82M Apache-2.0 rev `f3ff3571…`, ONNX rev `1939ad2a…`, kokoro-js/phonemizer Apache-2.0, espeak-ng GPL-3.0 chỉ là công cụ, lưu ý dữ liệu huấn luyện). Xác nhận: `npm --prefix tools/mock-audio ci` và `node tools/mock-audio/make.mjs --help` chạy; `npm ls` ở gốc không có kokoro-js
- [x] 3.2 Viết kịch bản `content-authoring/mock-tests/listening/m3-l1.json`, `m3-l2.json` (intro → example → 5 lượt → lặp → kết thúc, mỗi dòng có factIds, pause cố định), chạy `node tools/mock-audio/make.mjs m3` → `public/content/mock-tests/v1/m3/listen-1.mp3`, `listen-2.mp3` + `tracks.json`. Xác nhận: mono, 64 kbps, 3–5 phút mỗi track, max volume < −1 dB; kiểm ngược Whisper tiny.en ghi WER vào `review-m3.md`; validator: mọi factId của kịch bản trùng key nhóm L1/L2
- [x] 3.3 Kiểm build: thêm vào `checkMockPacks` (hoặc `content.test.ts`) điều kiện mỗi MP3 bộ mới có dòng `tracks.json` đủ trường và sha256 khớp tệp; `npm run build` qua (`build-offline` không báo thiếu/thừa). Xác nhận: xoá tạm `licence` một dòng → test thất bại nêu đường dẫn
- [ ] 3.4 **Thủ công (owner/phụ huynh):** nghe trọn hai track M3, đối chiếu tranh, đánh dấu giọng/tốc độ/pause đạt hay cần đổi giọng hoặc tự thu âm; ghi kết quả cuối tệp này. Không chặn apply. *(Chưa làm — việc của owner; agent apply để trống, xem “Track nghe M3” cuối tệp.)*

## 4. Registry và mở phần (2–3 giờ)

- [x] 4.1 `src/content/mock-tests/packs.json` + `src/content/index.ts` (`packs`, `packTests`, `oralExams`, `allTests`; `tests` giữ nguyên) theo design D3; `App.contentOf` và `src/evidence.ts` dùng `allTests`/`oralExams`; `src/session.ts` `createDraft` rater Parent cho `OralExam`. Xác nhận: `golden.test.ts` vẫn qua; `session.test.ts` thêm ca draft oral có `practice.rater === 'parent'`; `evidence.test.ts` thêm ca record M3 cho item events đúng
- [x] 4.2 `src/content/practice.ts` gộp `links.json` vào `testLinks`; `content.test.ts`/`practice.test.ts` gọi `checkLinks` trên `allTests` + oral. Xác nhận: xoá tạm một liên kết M3 → test nêu mã nhóm

## 5. UI danh mục, panel, kết quả (5–7 giờ)

- [x] 5.1 `src/screens/Tests.tsx`: dưới `.testgrid` gốc thêm khu "New mock tests" (U1–U3) render `packs` đã `released` bằng `.testbook` sẵn có ("Mock Test 3 · School Day", "English · Science · Speaking", "x of 3 parts finished", "Choose a part"). Xác nhận: `e2e/tests.spec.ts` thêm E01 (3 thẻ gốc + khu mới, không 10 thẻ rời); hành vi 3 thẻ gốc không đổi (các assertion cũ giữ nguyên)
- [x] 5.2 Panel chọn phần trong `src/screens/MockPack.tsx` (dialog như `Ready.tsx`): U4–U10, trạng thái từ `drafts` + `listAttempts`, mở không chạy đồng hồ. Xác nhận: `e2e/mock-packs.spec.ts`: "Not started" ×3 → làm 5 ý English timed → "In progress · 5/48 answered · n min left" + "Continue" → nộp → "Finished" + "Results" + "1 of 3 parts finished"
- [x] 5.3 Nối phần với luồng sẵn có (U12–U15): English/Science → `openStage(testId)` (hộp Get ready), Speaking → màn `play`; nút về trong bài và nút chính kết quả quay về panel bộ (`areaOf` + mở lại panel). Xác nhận: `mock-packs.spec.ts` E02 (M3 English timed và no timer; kiểm loa trước Start; `keyAnswers` → 48/48; nộp rỗng 48 blank; không hint), E03 (Science 30/30, 30 blank, 9/11/10), E04 (sửa một ý mỗi nhóm → wrong/blank/total đúng), E05 (reload giữa lượt timed: deadline giữ nguyên; hết giờ tự nộp một lần), E06 (MP3 lỗi lúc start → không bắt đầu đồng hồ; lỗi giữa lượt → audioIssue)
- [x] 5.4 Tổng quan kết quả của bộ (U11, U19, design D5) trong `MockPack.tsx`; `RETURN.pack` trong `App.tsx`. Xác nhận: `mock-packs.spec.ts` E07: hai lượt English + một Science ở hai ngày (đặt `Date.now` trong test) → tổng quan dùng lượt English mới nhất, ghi hai ngày, không có tổng; "Other tries" mở My results lọc đúng
- [x] 5.5 Kết quả English/Science (U17): `Results.tsx` dùng `testLinks` mới, nút chính "Back to Mock Test 3". Xác nhận: E10: sai M3.R4 → "Practise this skill" mở E3; quay lại kết quả không đổi
- [x] 5.6 My results và Today (U20–U21): `History` hiện dòng "Mock Test 3 · English/Science/Speaking", thêm bộ lọc theo bộ (`results-history`); `describe(d)` cho phần dở. Xác nhận: `e2e/results.spec.ts` ca lọc Mock Test 3; `today.test.ts` draft M3 English hiện "Continue" với title đúng, `planOf` không gợi ý phần bộ đề
- [x] 5.7 Bố cục/truy cập (U22) trong `src/styles.css` chỉ dùng token/class sẵn có; thêm `mt37-tests`, `mt37-pack`, `mt37-english-ready`, `mt37-science-ready`, `mt37-stage-l1`, `mt37-stage-r7`, `mt37-pack-results`, `mt37-results` vào `SCREENS` của `scripts/compare-screens.mjs` (proto = màn gần nhất theo design D6). Xác nhận: `npm run compare -- <các screen> ` và `--mobile`, `--probe` ở 1280: style card/dialog/nút trùng màn gần nhất; kiểm tay 1280×900, 820, 390×844, 360×740, Extra large, reduced motion, bàn phím (Esc đóng panel, focus về thẻ) trên Chromium và WebKit

## 6. Oral (3–4 giờ)

- [x] 6.1 Thẻ oral chế độ thi (U16, design D4): `Spoken` prop `exam` (không "Show an example", mẫu chỉ sau khi chấm), `PracticeCard` header/heading/"Finish speaking". Xác nhận: `mock-packs.spec.ts` E08: chấm 4 thẻ, rời, "Continue" mở thẻ 5 với 4 mức còn; không có câu mẫu trước khi chấm; không `getUserMedia` (spy); compare `mt37-oral`, `mt37-oral-rated`
- [x] 6.2 Kết quả oral (U18): `PracticeResults` cho record oral, "Practise this" theo `links.json`, "Practise speaking" chỉ khi Coach bật (luyện tập, không chấm). Xác nhận: e2e thẻ O9 "With help" → nút tới PC3; compare `mt37-oral-results`
- [x] 6.3 Loại oral khỏi thống kê: `src/progress.ts` (`progressOf`), `src/review.ts` (`reviewQueue`), `src/today.ts`, `src/rewards.ts`. Xác nhận: `progress.test.ts`, `review.test.ts`, `today.test.ts`, `rewards.test.ts` mỗi tệp một ca record `mock-test-3-oral` với "Needs practice" → không đổi kết quả
- [x] 6.4 E09 profile + multi-tab: `mock-packs.spec.ts` hai hồ sơ A/B làm M3 English và oral không lẫn draft/attempt; hai tab sửa cùng draft → thông báo out-of-date sẵn có. Xác nhận: spec qua trên Chromium

## 7. Tài liệu và gate (1 giờ)

- [x] 7.1 CLAUDE.md: Status (bộ 3 trên nhánh mt37, chưa phát hành); Privacy: thêm câu re-check công khai cho bộ 3 (≈ N SVG tự dựng + 2 MP3 TTS Kokoro-82M Apache-2.0 dưới `/content/mock-tests/v1/m3/`, không đáp án trong tên tệp, không gì từ `docs/`, quyết định cuối ở cổng owner `mt37-release`); Storage contract: phần oral dùng `…:draft:mock-test-N-oral` / `…:attempt:` sẵn có, rater Parent, không audio; "Where things are": `tools/mock-audio/`, `scripts/mock-art.ts`. Xác nhận: `git diff CLAUDE.md` chỉ các dòng đó
- [x] 7.2 Gate apply: `npm test`, `npx tsc -b`, Playwright Chromium các spec đã sửa; ghi số test và số `expect(` (không giảm) cuối tệp này; đo `dist/content` trước/sau. Commit trên `mt37`, không push

## Workflow follow-up

- Verify độc lập (compare lại cùng screen, probe hint leak, oral không lẫn thống kê), archive (sync spec), `npm run release-check` cục bộ, `git push origin mt37`.

## Kết luận spike tranh (task 1.2, design D1)

**Đạt.** `scripts/mock-art.ts` dựng `scene-1.svg` (30,5 KB, không `<text|title|desc|script>`, không tham chiếu ngoài) từ `scenes/m3-l1.json` + fact. Sáu người phân biệt được chỉ bằng hành động/đồ vật ở 760 px, 360 px và 360 px zoom 2× (`evidence/scene-1-760.png`, `scene-1-360.png`, `scene-1-360-zoom2.png`, `contact-sheet.png`; gitignored):
- p1 đang viết: đứng trước bảng xanh có nét phấn trắng, tay cầm phấn giơ lên bảng;
- p2 đọc sách: ngồi trên đệm, sách mở trên tay;
- p3 vẽ: đứng cạnh giá vẽ có tranh mặt trời/hoa, tay cầm bút sáp đỏ;
- p4 áo sơ mi, đứng: bạn trai duy nhất đứng, áo sơ mi dài tay có cổ và cúc;
- p5 ngồi cạnh bàn: bạn trai ngồi ghế xanh ngay cạnh bàn;
- p6 (ví dụ) vỗ tay: hai tay chụm trước ngực.
Ở 360 px chấm 36 px che phần cẳng chân (điểm chạm đặt ở chân, không che đồ vật nhận diện); đồ vật vẫn thấy rõ. Điểm `at` tính từ hình người (chân − 22·s, người nhảy − 60·s), vật = tâm bbox, ô cây = tâm ô. Cả 9 tranh M3 qua cùng kiểm (< 40 KB, cấm thẻ/id gợi đáp án); `minBoardWidth` theo khoảng cách nhỏ nhất giữa các chấm.

## Track nghe M3 (tasks 3.2–3.4)

| Track | Thời lượng | Max / mean | WER Whisper tiny.en | Kích thước |
|---|---|---|---|---|
| `m3/listen-1.mp3` (L1) | 217,7 s | −3,5 / −25,8 dB | 0,007 (269 từ) | 1,74 MB |
| `m3/listen-2.mp3` (L2) | 230,5 s | −3,4 / −26,2 dB | 0,018 (224 từ) | 1,84 MB |

Mono, 64 kbps, 24 kHz, giọng `bf_emma` + `bm_george`, tốc độ 0,9, pause cố định (0,7 s trong lượt, 8 s sau mỗi lượt). Lỗi Whisper còn lại chỉ là "greens"/"what's a name"/"color of the" (từ ngắn), mọi tên và màu khoá đều nghe đúng. **3.4 chưa làm:** owner nghe trọn hai track với tranh mở, ghi đạt/cần đổi giọng/tự thu ở đây và điền `reviewer` trong `listening/tracks.json`.

## Mục cần mắt người (cổng nội dung `mt37-release`)

1. Toàn bộ fact và 11 tệp M3 còn `status: draft`, `reviewer: null` (cố ý; duyệt ở cổng).
2. Nghe hai MP3 (3.4) và xem 9 SVG ở cỡ thật, nhất là `scene-1` ở 390 px.
3. M3.R6.04 "Can you jump?" → "Yes, I can." bị review đánh ⚠ "prompt says the key" (chữ *can*): cùng dạng đề gốc M1 ("Can you kick a ball?"), giữ.
4. M3.S.B2.03 "A loud alarm" → Loud (⚠ cùng lý do): câu nguyên văn ngân hàng Science (S U2C/p8), giữ.
5. M3.S.C2.01 "Cotton" và .02 "Metal spoon" dùng chung ảnh `s3c-01.jpg` (ngân hàng Science sẵn có, không thuộc phạm vi bộ 3).
6. M3.O4 heading "One or many" nhưng thẻ là P5W (vị trí "Where’s the rubber?"); plan §O4 cho phép "One or many / position", heading là hằng `HEADINGS` của compiler.
7. R7.02 "There is a bag on the table." (NO) và R7.05 "There is a bag under a chair." (YES) cùng nhắc *bag*; cả hai kiểm được bằng tranh, không lộ đáp án qua chữ, nhưng nên nhìn lại.
8. Training-data caveat của Kokoro-82M (`listening/LICENCES.md`).

## Apply tasks 4–7 (agent B)

- Quyết định 12–23 và lệch D4/D5 ở cuối `design.md`.
- Gate (targeted): `npm test` 46 tệp, 656 qua + 2 skip; `npx tsc -b` sạch; `npm run build` qua (build-offline: content 429 tệp 28,5 MB); `npm run mock-tests -- --check` 13 tệp đúng. Playwright Chromium: `mock-packs.spec.ts` 10/10, `tests.spec.ts` + `results.spec.ts` 51/51, hồi quy `quest`/`practice`/`shell`/`theme` 58/58. Không chạy toàn bộ suite, WebKit hay `release-check` (việc của verify).
- `expect(`: 3730 → 3955.
- Entry gzip 158,79 → 163,12 kB (+4,33 kB: JSON bộ 3 trong entry, quyết định 22); `MockPack` lazy 1,31 kB gzip. `dist/content` không đổi so với commit agent A (bộ 3 đã có sẵn tệp).
- Kiểm tay (preview :4174, script Playwright, Chromium + WebKit, 360×740 / 820×1180 / 1280×900, chữ Extra large, reduced motion): panel không tràn, mọi nút ≥ 48 px, ba dòng xếp dọc ở 360, Enter mở / Esc đóng panel và focus về thẻ bộ. Ở 390/360 nút Close xuống dòng dưới tiêu đề dài "Mock Test 3 · School Day" (hành vi sẵn có của `Dialog` với tiêu đề dài, không đổi component).
- Chưa làm (thủ công): 3.4 nghe track; 5.7 thử trên iPad/iPhone thật.
