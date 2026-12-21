# Tasks

Nhánh `mt37` (xem `mt37-compiler` design, quyết định 7): `git fetch origin && git merge origin/main` trước khi làm; không push `main`. Gate apply: `npm test`, `npx tsc -b`, `npx playwright test --project=chromium e2e/mock-packs.spec.ts e2e/tests.spec.ts <spec đã sửa>`. Compare (preview :4174, `APP_URL=http://localhost:4174`): các screen `mt37-*` ở cả hai cỡ, `--probe` ở 1280. Verify: `npm run release-check` cục bộ.

## 1. Fact và cảnh của bộ 3 (4–6 giờ)

- [ ] 1.1 Viết fact M3 vào `content-authoring/mock-tests/facts.json` theo plan §4.1–§4.5 và `inventory.md`: scene L1 lớp học (6 người: ví dụ + đang viết, đọc sách, vẽ, áo sơ mi đứng, ngồi cạnh bàn; 7 tên M1/M2, cặp tên–người khác đề gốc), L2 bàn học (6 vùng: ví dụ + pencil–blue, rubber–pink, ruler–green, bag–orange, book–purple), R7 tranh trường (số ghế, đồ dùng trên bàn, bé đang viết, màu áo, vật dưới ghế), 5 fact R3, ma trận `qa` R6, câu R5, cây A3 dạng A, C3 S3F[5,6] dạng A; mọi fact có `source` và `reviewer: null`, `status: draft`. Xác nhận: `npm run mock-tests -- --pack m3 --dry-run` không còn ô thiếu fact
- [ ] 1.2 **Spike tranh (design D1):** viết `scripts/mock-art.ts` + `content-authoring/mock-tests/scenes/m3-l1.json`, sinh `public/content/mock-tests/v1/m3/scene-1.svg`, xem ở 1280, 390 và zoom 2× (Playwright screenshot vào `openspec/changes/mt37-pack3/evidence/`, gitignored); sửa thư viện bộ phận tới khi 6 người phân biệt được chỉ bằng hành động/trang phục; ghi kết luận vào cuối tệp này. Xác nhận: SVG < 40 KB, không `<text|title|desc|script>`, vùng chạm `at` tính từ bbox entity
- [ ] 1.3 Dựng phần còn lại của bộ 3 bằng `scripts/mock-art.ts`: `scene-2.svg` (L2, vùng chưa tô trung tính, ví dụ đã tô), `scene-3.svg` (R7), `r3-1..5.svg` (hoặc ảnh `public/content/practice/…` đã duyệt khi fact là chính từ của ảnh), `plant-1.svg` (A3), `bend-1.svg`/`twist-1.svg` (C3); ghi vào `asset-registry.json` (sha256, origin self-made/reused, licence, facts). Xác nhận: `checkMockPacks` qua phần tên tệp/SVG; contact sheet mọi tranh M3 trong `evidence/`

## 2. Nội dung bộ 3 (3–4 giờ)

- [ ] 2.1 Chạy `npm run mock-tests -- --pack m3` → `src/content/mock-tests/mock-test-3-english.json`, `mock-test-3-science.json`, `mock-test-3-oral.json`, `links.json` (mọi nhóm M3.* và thẻ M3.O1–O9 → lesson thật theo plan §6.3: L1 → PW09/P4, L2 → P5W/P2C, R1 → EV1–EV4, R2 → E2, R3 → E8/EA, R4 → E3/E4, R5 → E7, R6 → E6/P4, R7 → E9/E5, S.* như Mini Test, O7–O9 → PC1–PC3). Xác nhận: `content.test.ts` thêm ma trận M3 [5,5,8,5,5,5,5,5,5] 10/38, 40 phút, `soundCheck`; Science [3,2,4,7,4,4,4,2] 9/11/10 không timer/audio; oral 9 thẻ (6 + 3); `keyAnswers` → 48/48 và 30/30; nộp rỗng → 48 và 30 blank; R1 khoá 4/4; R6 perfect matching duy nhất
- [ ] 2.2 Review 100 % bộ 3 trong `content-authoring/mock-tests/out/review-m3.md` (input, prompt, khoá, tranh/audio thật, nguồn, phương án nhiễu); sửa fact/blueprint tới khi không còn mục "Needs fix" mà agent tự giải quyết được; novelty R1–R7 trong `novelty.md` (≥ 80 % hoặc ghi ngoại lệ). Xác nhận: `npm run mock-tests -- --check` qua; các mục cần mắt người đánh dấu cho cổng nội dung (`mt37-release`)

## 3. Hai track nghe TTS (3–4 giờ)

- [ ] 3.1 Tạo `tools/mock-audio/package.json` (`kokoro-js` 1.2.1 exact) + lockfile + `make.mjs` theo design D2; thêm `tools/mock-audio/node_modules/` vào `.gitignore`; ghi `content-authoring/mock-tests/listening/LICENCES.md` (Kokoro-82M Apache-2.0 rev `f3ff3571…`, ONNX rev `1939ad2a…`, kokoro-js/phonemizer Apache-2.0, espeak-ng GPL-3.0 chỉ là công cụ, lưu ý dữ liệu huấn luyện). Xác nhận: `npm --prefix tools/mock-audio ci` và `node tools/mock-audio/make.mjs --help` chạy; `npm ls` ở gốc không có kokoro-js
- [ ] 3.2 Viết kịch bản `content-authoring/mock-tests/listening/m3-l1.json`, `m3-l2.json` (intro → example → 5 lượt → lặp → kết thúc, mỗi dòng có factIds, pause cố định), chạy `node tools/mock-audio/make.mjs m3` → `public/content/mock-tests/v1/m3/listen-1.mp3`, `listen-2.mp3` + `tracks.json`. Xác nhận: mono, 64 kbps, 3–5 phút mỗi track, max volume < −1 dB; kiểm ngược Whisper tiny.en ghi WER vào `review-m3.md`; validator: mọi factId của kịch bản trùng key nhóm L1/L2
- [ ] 3.3 Kiểm build: thêm vào `checkMockPacks` (hoặc `content.test.ts`) điều kiện mỗi MP3 bộ mới có dòng `tracks.json` đủ trường và sha256 khớp tệp; `npm run build` qua (`build-offline` không báo thiếu/thừa). Xác nhận: xoá tạm `licence` một dòng → test thất bại nêu đường dẫn
- [ ] 3.4 **Thủ công (owner/phụ huynh):** nghe trọn hai track M3, đối chiếu tranh, đánh dấu giọng/tốc độ/pause đạt hay cần đổi giọng hoặc tự thu âm; ghi kết quả cuối tệp này. Không chặn apply

## 4. Registry và mở phần (2–3 giờ)

- [ ] 4.1 `src/content/mock-tests/packs.json` + `src/content/index.ts` (`packs`, `packTests`, `oralExams`, `allTests`; `tests` giữ nguyên) theo design D3; `App.contentOf` và `src/evidence.ts` dùng `allTests`/`oralExams`; `src/session.ts` `createDraft` rater Parent cho `OralExam`. Xác nhận: `golden.test.ts` vẫn qua; `session.test.ts` thêm ca draft oral có `practice.rater === 'parent'`; `evidence.test.ts` thêm ca record M3 cho item events đúng
- [ ] 4.2 `src/content/practice.ts` gộp `links.json` vào `testLinks`; `content.test.ts`/`practice.test.ts` gọi `checkLinks` trên `allTests` + oral. Xác nhận: xoá tạm một liên kết M3 → test nêu mã nhóm

## 5. UI danh mục, panel, kết quả (5–7 giờ)

- [ ] 5.1 `src/screens/Tests.tsx`: dưới `.testgrid` gốc thêm khu "New mock tests" (U1–U3) render `packs` đã `released` bằng `.testbook` sẵn có ("Mock Test 3 · School Day", "English · Science · Speaking", "x of 3 parts finished", "Choose a part"). Xác nhận: `e2e/tests.spec.ts` thêm E01 (3 thẻ gốc + khu mới, không 10 thẻ rời); hành vi 3 thẻ gốc không đổi (các assertion cũ giữ nguyên)
- [ ] 5.2 Panel chọn phần trong `src/screens/MockPack.tsx` (dialog như `Ready.tsx`): U4–U10, trạng thái từ `drafts` + `listAttempts`, mở không chạy đồng hồ. Xác nhận: `e2e/mock-packs.spec.ts`: "Not started" ×3 → làm 5 ý English timed → "In progress · 5/48 answered · n min left" + "Continue" → nộp → "Finished" + "Results" + "1 of 3 parts finished"
- [ ] 5.3 Nối phần với luồng sẵn có (U12–U15): English/Science → `openStage(testId)` (hộp Get ready), Speaking → màn `play`; nút về trong bài và nút chính kết quả quay về panel bộ (`areaOf` + mở lại panel). Xác nhận: `mock-packs.spec.ts` E02 (M3 English timed và no timer; kiểm loa trước Start; `keyAnswers` → 48/48; nộp rỗng 48 blank; không hint), E03 (Science 30/30, 30 blank, 9/11/10), E04 (sửa một ý mỗi nhóm → wrong/blank/total đúng), E05 (reload giữa lượt timed: deadline giữ nguyên; hết giờ tự nộp một lần), E06 (MP3 lỗi lúc start → không bắt đầu đồng hồ; lỗi giữa lượt → audioIssue)
- [ ] 5.4 Tổng quan kết quả của bộ (U11, U19, design D5) trong `MockPack.tsx`; `RETURN.pack` trong `App.tsx`. Xác nhận: `mock-packs.spec.ts` E07: hai lượt English + một Science ở hai ngày (đặt `Date.now` trong test) → tổng quan dùng lượt English mới nhất, ghi hai ngày, không có tổng; "Other tries" mở My results lọc đúng
- [ ] 5.5 Kết quả English/Science (U17): `Results.tsx` dùng `testLinks` mới, nút chính "Back to Mock Test 3". Xác nhận: E10: sai M3.R4 → "Practise this skill" mở E3; quay lại kết quả không đổi
- [ ] 5.6 My results và Today (U20–U21): `History` hiện dòng "Mock Test 3 · English/Science/Speaking", thêm bộ lọc theo bộ (`results-history`); `describe(d)` cho phần dở. Xác nhận: `e2e/results.spec.ts` ca lọc Mock Test 3; `today.test.ts` draft M3 English hiện "Continue" với title đúng, `planOf` không gợi ý phần bộ đề
- [ ] 5.7 Bố cục/truy cập (U22) trong `src/styles.css` chỉ dùng token/class sẵn có; thêm `mt37-tests`, `mt37-pack`, `mt37-english-ready`, `mt37-science-ready`, `mt37-stage-l1`, `mt37-stage-r7`, `mt37-pack-results`, `mt37-results` vào `SCREENS` của `scripts/compare-screens.mjs` (proto = màn gần nhất theo design D6). Xác nhận: `npm run compare -- <các screen> ` và `--mobile`, `--probe` ở 1280: style card/dialog/nút trùng màn gần nhất; kiểm tay 1280×900, 820, 390×844, 360×740, Extra large, reduced motion, bàn phím (Esc đóng panel, focus về thẻ) trên Chromium và WebKit

## 6. Oral (3–4 giờ)

- [ ] 6.1 Thẻ oral chế độ thi (U16, design D4): `Spoken` prop `exam` (không "Show an example", mẫu chỉ sau khi chấm), `PracticeCard` header/heading/"Finish speaking". Xác nhận: `mock-packs.spec.ts` E08: chấm 4 thẻ, rời, "Continue" mở thẻ 5 với 4 mức còn; không có câu mẫu trước khi chấm; không `getUserMedia` (spy); compare `mt37-oral`, `mt37-oral-rated`
- [ ] 6.2 Kết quả oral (U18): `PracticeResults` cho record oral, "Practise this" theo `links.json`, "Practise speaking" chỉ khi Coach bật (luyện tập, không chấm). Xác nhận: e2e thẻ O9 "With help" → nút tới PC3; compare `mt37-oral-results`
- [ ] 6.3 Loại oral khỏi thống kê: `src/progress.ts` (`progressOf`), `src/review.ts` (`reviewQueue`), `src/today.ts`, `src/rewards.ts`. Xác nhận: `progress.test.ts`, `review.test.ts`, `today.test.ts`, `rewards.test.ts` mỗi tệp một ca record `mock-test-3-oral` với "Needs practice" → không đổi kết quả
- [ ] 6.4 E09 profile + multi-tab: `mock-packs.spec.ts` hai hồ sơ A/B làm M3 English và oral không lẫn draft/attempt; hai tab sửa cùng draft → thông báo out-of-date sẵn có. Xác nhận: spec qua trên Chromium

## 7. Tài liệu và gate (1 giờ)

- [ ] 7.1 CLAUDE.md: Status (bộ 3 trên nhánh mt37, chưa phát hành); Privacy: thêm câu re-check công khai cho bộ 3 (≈ N SVG tự dựng + 2 MP3 TTS Kokoro-82M Apache-2.0 dưới `/content/mock-tests/v1/m3/`, không đáp án trong tên tệp, không gì từ `docs/`, quyết định cuối ở cổng owner `mt37-release`); Storage contract: phần oral dùng `…:draft:mock-test-N-oral` / `…:attempt:` sẵn có, rater Parent, không audio; "Where things are": `tools/mock-audio/`, `scripts/mock-art.ts`. Xác nhận: `git diff CLAUDE.md` chỉ các dòng đó
- [ ] 7.2 Gate apply: `npm test`, `npx tsc -b`, Playwright Chromium các spec đã sửa; ghi số test và số `expect(` (không giảm) cuối tệp này; đo `dist/content` trước/sau. Commit trên `mt37`, không push

## Workflow follow-up

- Verify độc lập (compare lại cùng screen, probe hint leak, oral không lẫn thống kê), archive (sync spec), `npm run release-check` cục bộ, `git push origin mt37`.
