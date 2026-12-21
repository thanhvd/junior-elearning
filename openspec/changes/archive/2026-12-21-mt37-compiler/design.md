# Design

## Context

Xem proposal.md. Plan gốc: `docs/PLAN-MOCK-TESTS-3-7.md` (408 dòng). Bốn change, làm tuần tự trên nhánh `mt37`:

| # | Change | Plan | Nội dung | Ước lượng |
|---|---|---|---|---|
| 1 | `mt37-compiler` | MT-0 + MT-1 | Kiểm kê, golden, schema, fact registry, compiler, validator, báo cáo | 1,5–2,5 ngày |
| 2 | `mt37-pack3` | MT-2 + MT-3 | Bộ 3 hoàn chỉnh (nội dung, tranh, 2 track TTS), registry, danh mục, panel phần, oral, tổng quan kết quả | 4–6 ngày |
| 3 | `mt37-packs-4-7` | MT-4 + MT-5 | Bộ 4–7 (8 track, tranh), Device check 14 track, offline, backup, Today/Hub, phiên bản | 5–8 ngày |
| 4 | `mt37-release` | MT-6 | Kiểm chứng, phiếu nghiệm thu, cổng nội dung/pilot, quyền công bố, công thức merge vào main | 1,5–2,5 ngày + thời gian chờ owner |

Bản đồ mọi yêu cầu của plan (§3–§9) sang task: `plan-map.md` cạnh tệp này.

Code hiện có liên quan (đã đọc):
- `src/content/types.ts`: `Content`, `Group` (match/colour/choice/write/spell/label), `OralCard`, `QuestRound` (Content + `cards` + `headings`).
- `src/content/check.ts`: `checkContent`, `checkKey`, `spellOrder`, `keyAnswers`, `checkLinks`.
- `src/content/practice.ts`: `lessons` (625 thẻ), `pictureWords()` (ảnh → từ), `testLinks`, bank `english.json`, `speaking.json`, `science.json`.
- `src/quest.ts`: `questBanks = { tests: [mockTest1, mockTest2, scienceMiniTest], … }` — không được thêm bộ mới.
- `scripts/build-offline.mjs`: quét literal `/content/….(jpg|png|webp|svg|gif|mp3)` trong `src/**/*.json|ts|tsx` (trừ test, fixtures), fail khi thiếu/thừa tệp ở `dist/content`.

## Goals / Non-Goals

**Goals:** compiler thuần + CLI; schema biên soạn; validator chặn build; fingerprint + novelty + coverage; golden regression; skeleton cả 5 bộ ở dry-run; quyết định chung cho cả 4 change.

**Non-Goals:** nội dung approved, tranh, MP3, đăng ký bộ đề vào app, UI.

## Decisions

### D1. Nơi đặt compiler: TypeScript thuần trong `src/content/mock-tests/compile.ts`
Hàm `compilePack(input): { english: Content; science: Content; oral: OralExam; provenance: Provenance[]; errors: string[] }` và `checkMockPacks(...)`. Không import vào code app (không vào bundle). CLI `scripts/generate-mock-tests.ts` chạy bằng `node` (Node 24 bỏ type có sẵn; repo đã dùng import `.ts`), đọc tệp bằng `fs`, ghi kết quả. `npm run mock-tests` = ghi; `npm run mock-tests -- --check` = so khớp; `--strict` = chỉ fact approved. Test `compile.test.ts` gọi compiler trong Vitest nên `npm run build` (chạy vitest trước) fail khi JSON đã commit khác kết quả biên dịch.
- Khác: `.mjs` thuần — bị loại vì test TS import `.mjs` không có kiểu; dùng thư viện template — bị loại (không thêm dependency).

### D2. Dữ liệu biên soạn trong `content-authoring/mock-tests/` (repo private, không deploy)
- `blueprints.json`: `{ pack, title, theme, seed, templateVersion, english: { L1…R7 }, science: { A1…C3 }, oral: [{ slot, cards: [cardId…], heading }] }` theo bảng §4.1–§4.5.
- `facts.json`: `{ id, kind: 'scene'|'word'|'sentence'|'qa'|'science'|'oral', entity, attribute, value, domain?, source: { doc, where } | { bank } | { asset }, reviewer: string|null, status: 'draft'|'approved' }`. Ma trận tương thích R6 là fact `kind: 'qa'` (`value: [[q,a]…]`).
- `asset-registry.json`: `{ id, path, sha256, origin: 'self-made'|'reused', reusedFrom?, licence, tool?, facts: [factId], status }`.
- `listening/m{n}-l{1,2}.json`: kịch bản track (dòng: voice, text, factIds, pauseAfterSec) — dùng ở `mt37-pack3`.
- `out/`: `provenance.json` (itemId → generatedFrom[], sourceCardIds[], factIds[], templateId, contentVersion, reviewer, reuseReason), `review-m{n}.md` (thẻ review: prompt, khoá, tranh/audio, nguồn, phương án nhiễu), `novelty.md`, `coverage.md`, `baseline-fingerprints.json`.
- `deploy` chỉ build `dist/`; `build-offline.mjs` chỉ quét `src/`, nên thư mục này không bao giờ lên host.

### D3. Template có version (`templateId`), mỗi ý một template
| Task | Template | Đầu vào | Khoá |
|---|---|---|---|
| L1 | `listen-match-v1` | scene facts (6 người), 7 tên M1/M2, kịch bản | tên → người theo mapping độc nhất |
| L2 | `listen-colour-v1` | scene facts (6 vùng), màu | vùng → màu |
| R1 | `word-choice-v1` | word id có ảnh đã duyệt (`pictureWords`), nhiễu cùng nhóm | từ đúng, vị trí 4/4 theo seed |
| R2 | `spell-letters-v1` | word id | chữ xáo theo seed, khác thứ tự khoá |
| R3 | `picture-statement-v1` | fact tranh (entity, attribute, value) | ✓/✗ tính từ fact; câu sai đổi đúng một giá trị cùng miền |
| R4 | `mask-v1` | word id + mask trong blueprint | chữ thiếu |
| R5 | `word-order-v1` | câu E7/M1.R5 hoặc khung "The {object} is {position} the {landmark}." trên fact | một trật tự duy nhất, ≤10 thẻ |
| R6 | `qa-match-v1` | cặp E6/P4 + ma trận `qa` | perfect matching duy nhất |
| R7 | `shared-scene-yesno-v1` | scene facts của tranh lớn | YES/NO tính từ fact |
| A1–C3 | `science-bank-v1`, `plant-label-v1`, `bend-twist-v1` | exercise bank S1B… / item gốc S.* (có reuseReason) / tranh cây, bend–twist tự dựng | theo bank |
| O1–O9 | `oral-card-v1` | thẻ Learn theo id (O2 ghép hai thẻ như `joinOral` của Quest) | không khoá; rubric = `criterion` |

Ý sinh giữ kiểu `ChoiceItem`/`WriteItem`/`SpellItem`/`MatchGroup`… sẵn có; `source.where` ghi đúng "E · Page 4 · Structures · derived", không bịa số câu.

### D4. ID (plan §5.1)
pack `m3`; testId `mock-test-3-english`, `mock-test-3-science`, `mock-test-3-oral`; contentVersion `m3-en-v1`, `m3-sc-v1`, `m3-or-v1`; nhóm `M3.L1`…`M3.R7`, `M3.S.A1`…`M3.S.C3`; ý `M3.L1.01`; thẻ oral `M3.O1`…`M3.O9`. Asset `/content/mock-tests/v1/m3/<tên trung tính>` (ví dụ `scene-1.svg`, `listen-1.mp3`, `r3-2.svg`).

### D5. Fingerprint
`sha256(canonical({ skill, templateId, concept, fact, visual, key }))`, `concept` = word id/sense hoặc câu chuẩn hoá; `visual` = asset id (ảnh dùng lại giữ id gốc). Baseline cho M1/M2/Mini Test tính từ Content gốc (`concept` = prompt + khoá chuẩn hoá, `visual` = đường dẫn ảnh) → `out/baseline-fingerprints.json`. Novelty English = tỉ lệ ý R1–R7 có `(concept, visual, key)` không có trong baseline; < 80 % chỉ là cảnh báo trong báo cáo, cần ngoại lệ ghi tay trước release (plan §5.3).

### D6. Golden (C11)
`src/content/golden.test.ts`: SHA-256 canonical JSON của 4 Content gốc + `quest.json`; `buildQuest` với seed 1, 2, 3 (questNo 1, `seen` rỗng) → so với hash lưu trong test. `questBanks.tests` phải đúng 3 testId gốc.

### Quyết định khi áp (§10 của plan + quyết định của commander)

1. **Phạm vi:** 5 bộ đầy đủ, mỗi bộ English 48 + Science 30 + oral 9 → 390 ý chấm tự động + 45 thẻ oral. Không làm biến thể "chỉ English".
2. **Listening:** 10 MP3 mới tạo OFFLINE bằng TTS có quyền phân phối. Chọn **Kokoro-82M v1.0** (Apache-2.0), giọng en-GB `bf_emma` (người dẫn, hạng B-) + `bm_george` (người thứ hai, hạng C), chạy bằng `kokoro-js` 1.2.1 (Apache-2.0) trong `tools/mock-audio/` (package.json + lockfile riêng, không vào dependency của app), encode ffmpeg mono 24 kHz 64 kbps CBR. Pilot 2 track của Mock 3 trước (task `mt37-pack3` 3.x). Bằng chứng ở mục "Spike TTS" dưới. Giọng macOS `say` bị loại (giấy phép Apple cấm phân phối lại). Tự thu âm là lựa chọn sau này của owner (thay tệp, giữ kịch bản và timing). **Fallback §4.1:** bộ nào chưa có audio hợp lệ → "Reused listening", chỉ nội bộ, không phải bộ hoàn chỉnh, không được gắn Finished/không phát hành.
3. **Tranh:** tự dựng SVG từ fact data (giống cách SVG inline của `src/ui/art.ts`), hoặc dùng lại ảnh đã duyệt dưới `public/content` khi khớp word id/fact. Mọi fact tranh có ID; không đáp án trong tên tệp/alt/nhãn/live region. Đã spike một cảnh lớp học Mock 3 (mục "Spike tranh").
4. **Quyền công bố:** chỉ tài sản tự làm hoặc giấy phép dễ dãi vào bản build; không gì từ `docs/`. Owner ký cổng dữ liệu công khai/quyền trước khi merge `main` (`mt37-release`). Task cập nhật CLAUDE.md Privacy: `mt37-pack3` 6.3 và `mt37-packs-4-7` 5.4.
5. **Oral:** phụ huynh chấm. Phần oral là lượt riêng `mock-test-N-oral` (thẻ + rater=parent), không phụ thuộc Phase 6; Speaking Coach chỉ được gợi ý là luyện tập sau khi nộp, không bao giờ là giám khảo; không lưu giọng bé.
6. **Xung đột hard rule "Don't free-write new sentences/facts":** mọi ý do template tất định sinh trên bank + fact registry; mỗi fact có provenance ID và reviewer; validator fail khi ý thiếu provenance, trùng, hoặc thiếu dạng. Task 5.1 sửa CLAUDE.md: fact registry là nguồn hợp lệ, vẫn "never free-write".
7. **Git:** mọi việc mt37 trên nhánh `mt37` (tạo từ `origin/main`, push `git push origin mt37`). `.github/workflows/deploy.yml` chỉ chạy khi push `main` (đã kiểm: `on.push.branches: [main]`), nên push `mt37` không deploy. Không push mt37 lên main; owner commit main từ máy khác; cập nhật mt37 bằng **merge** `origin/main` (không rebase nhánh đã push, không force-push, không `--no-verify`). Live check của skill không áp dụng trên mt37: dùng `npm run release-check` cục bộ. Change release merge vào main chỉ sau khi owner duyệt, nên `mt37-release` không archive cho tới lúc đó.
8. **Số change:** 4 (bảng trên). `mt37-packs-4-7` không tách: phần nội dung lặp quy trình của bộ 3, phần tích hợp nhỏ. Release gate không trộn với change build.
9. **Đề gốc + Quest giữ nguyên hành vi:** golden test (D6, task 1.2) + regression e2e có sẵn chạy ở verify mỗi change.

Quyết định của planner:

10. **Registry trong app:** `src/content/index.ts` giữ nguyên `tests` (4 Content gốc, Tests.tsx và Quest không đổi); thêm `packTests` (10 Content) và `allTests = [...tests, ...packTests]` dùng ở `App.contentOf` và `evidence.ts` (task `mt37-pack3` 4.1).
11. **Oral = `OralExam extends Content { cards: OralCard[]; headings: string[]; pack: string }`**, mở bằng màn `play` sẵn có như chặng 7 Garden Quest (`Spoken` `split` + `fixed`), `createDraft` đặt `rater: 'parent'`; ở chế độ thi "Show an example" ẩn tới khi đã chấm (plan §3.3 "không hiển thị mẫu trước khi trả lời"); rubric trong "For grown-ups". Không đăng ký vào `lessons`, không vào Practice progress, My review list, Today plan, rewards (task `mt37-pack3` 5.x có test cho từng điểm).
12. **Science part mở bằng hộp Get ready sẵn có** (như Science Mini Test, không chọn chế độ, không kiểm loa) — giữ một luồng thống nhất; "trực tiếp màn hướng dẫn" của plan = hộp Get ready là màn hướng dẫn.
13. **Covers:** dùng tranh trang trí inline sẵn có (`gameArt`/art.ts, `aria-hidden`), không thêm tệp, không dùng tranh đề làm bìa (tránh xem trước tranh thi).
14. **Tổng quan kết quả của bộ:** mặc định lượt nộp mới nhất của từng phần, ghi ngày giờ en-GB; mỗi dòng mở kết quả lượt đó và "Other tries" mở My results lọc theo phần; không cộng điểm giữa các phần, không /87.
15. **testLinks mới** sinh vào `src/content/mock-tests/links.json` (group id → lesson ids), `practice.ts` gộp vào `testLinks`; `checkLinks` phải pass.
16. **Phiên bản:** asset theo `/content/mock-tests/v1/…`, không ghi đè; sửa lỗi nội dung → `v2` JSON + thư mục mới, giữ v1 để resume/review (task `mt37-packs-4-7` 4.x).
17. **Công cụ TTS nằm ngoài cây dependency của app:** `tools/mock-audio/` (package.json riêng, `node_modules` gitignored); build app không cần nó; MP3 đã encode được commit.
18. **Thử nghiệm toàn bộ đề bằng `keyAnswers`** chỉ trong test (không có nút điền đáp án trong production), cộng một luồng thao tác thật mỗi loại tương tác trên Chromium/WebKit (plan §9.2).

Quyết định của apply agent (21/12/2026):

19. **CLI chạy bằng `node` thuần + `runnerImport` của Vite** (`scripts/generate-mock-tests.ts`): Node 24 không import được JSON không có import attribute, mà `practice.ts` import bank JSON; Vite đã cài nên không thêm dependency. `tsconfig.json` thêm script vào `include` để `tsc -b` kiểm.
20. **Schema fact mở rộng nhỏ:** thêm `frame` (câu R3/R7 có `{value}`, lấy từ cấu trúc nguồn) và `spot` (`label`, `at`, `tag?` cho L1/L2/A3). Liên kết tranh ↔ fact qua `asset-registry.json` `facts` (đúng D2). `facts.json`/`asset-registry.json` có dạng `{ sample, facts|assets }`; `sample` không được nạp.
21. **Nhóm mới chép khung của nhóm cùng task** trong Mock 1 (L1–R7) hoặc Mini Test (A1–C3): type, section, title, instruction, options, labels, bank → dùng lại chữ en-GB đã duyệt. Nguồn nhóm ghi "· format"; ý template ghi nguồn của fact/thẻ + "· derived", không có số câu; ý Science lấy từ bank giữ nguồn thật của item.
22. **Giá trị sai R3/R7:** miền suy ra từ bank (colour, position, shape, count 1–10, material); seed chọn và bỏ giá trị làm sai is/are; miền khác (hành động, quần áo…) phải ghi `false` trong slot.
23. **Mẫu đúng/sai:** bộ lẻ R3 3 ✓ + R7 2 YES, bộ chẵn ngược lại → xen kẽ giữa các bộ và giữa R3/R7; vị trí câu sai theo seed.
24. **R6 luôn cần fact ma trận tương thích** (`qa`, `compatible`) do người duyệt viết, kể cả khi 5 cặp đều từ bank; validator đếm perfect matching (= 1), cộng luật câu trả lời ngắn Yes/No ("Yes, I can." hợp mọi "Can …?"), và ví dụ không được hợp câu hỏi nào.
25. **R5 "một trật tự":** đếm số thứ tự thẻ cho ra đúng khoá (= 1) và kiểm is/are bằng regex (ghi `ponytail:`); hai câu khác chữ đều đúng ngữ pháp vẫn là việc của người duyệt.
26. **Prompt chứa khoá:** lỗi build với bài viết (C1/C3); với bài chọn chỉ cảnh báo ⚠ trong review sheet vì đó là chữ nguồn (S2D "A loud alarm", Mini Test "A quiet whisper").
27. **C1 word bank** = đủ 8 vật liệu của S3B (plan "không cắt còn đúng các đáp án").
28. **Bộ nào được ghi:** bộ đủ ô + mọi fact approved, hoặc `--pack`, hoặc bộ đã có JSON commit (để `--check` và test tiếp tục canh). `links.json` luôn được ghi (`{}` khi chưa có bộ) để `mt37-pack3` import được. Lỗi ở bộ được chọn → không ghi gì, exit 1.
29. **Báo cáo `out/` được commit** (repo private, không deploy), tính cả trên phần đã biên dịch ("so far"); novelty theo bộ ba D5 (prompt/mask, tranh, khoá) + cột thông tin "cùng từ khoá với M1/M2".
30. **15 PC đúng một lần** khi các blueprint có đủ 15 ô O7–O9; tập con chỉ cấm lặp.
31. `src/quest.ts` export `rng` và `joinOral` (không đổi hành vi; golden qua; bundle build ra cùng hash `index-B2dXYM3z.js`).
32. Thẻ oral id `M3.O1`…; O1 criterion cố định "…with their own answer. Any true answer is right."; O6 prompt "Look and describe."; sound check dùng `/content/sound-check.mp3` có sẵn.
33. R1 nhiễu: seed chọn trong cùng nhóm bank (EV1…, PW…, E4), cùng dạng mạo từ, không trùng từ chấm R1/R2/R4 của bộ; ghi đè được bằng `distractors`.
34. Thay thế ứng viên và gap list: `content-authoring/mock-tests/inventory.md` (ví dụ m5 C1 bỏ prompt S3G vì lộ vật liệu, cần 4 tranh mới).

## Spike TTS (21/12/2026, scratchpad, không commit)

- Mô hình: `hexgrad/Kokoro-82M` revision `f3ff3571791e39611d31c381e3a41a3af07b4987`, card ghi `license: apache-2.0`, "This is an Apache-licensed model… can be deployed anywhere from production environments to personal projects". ONNX: `onnx-community/Kokoro-82M-v1.0-ONNX` revision `1939ad2a8e416c0acfeecc08a694d14ef25f2231` (`apache-2.0`), `model_quantized.onnx` 92 361 116 byte.
- Giọng British (VOICES.md): `bf_emma` B-, `bf_isabella` C, `bm_george` C, `bm_fable` C, `bm_lewis` D+, `bf_alice`/`bf_lily`/`bm_daniel` D. Chọn `bf_emma` + `bm_george`.
- Dữ liệu huấn luyện (card): public domain, audio Apache/MIT, **audio tổng hợp từ TTS đóng của nhà cung cấp lớn**, nhãn IPA. Không có điều khoản hạn chế đầu ra. Rủi ro: điều khoản của nhà cung cấp đóng ràng buộc người huấn luyện, không phải người dùng đầu ra; ghi rõ để owner ký ở cổng quyền.
- Công cụ: `kokoro-js` 1.2.1 Apache-2.0; `phonemizer` 1.2.1 Apache-2.0 (bọc espeak-ng GPL-3.0 dạng WASM, chỉ dùng như công cụ offline; GPL không áp lên âm thanh đầu ra).
- Chạy thử: 4 câu (hướng dẫn, hỏi–đáp, tô màu, vị trí) sinh trong ≈ 10 s CPU, WAV 24 kHz; ghép + pause 1,5 s, encode `-ac 1 -ar 24000 -b:a 64k` → 21,6 s, 170 KB, max −3,7 dB (không clip), mean −23,3 dB. Kiểm ngược bằng Whisper tiny.en: cả 4 câu nhận đúng từng chữ ("Where is the bag? It is under the chair."; "color" là chính tả Mỹ của ASR). Ước 10 track × 4 phút × 64 kbps ≈ 19 MiB.
- Loại: Piper — giọng en-GB có giấy phép khác nhau theo dataset (nhiều giọng chỉ phi thương mại/nghiên cứu), kém rõ; macOS `say` — Apple cấm phân phối lại.

## Spike tranh (21/12/2026, scratchpad, không commit)

Sinh một cảnh L1 lớp học Mock 3 (6 người: ví dụ vẫy tay, viết, đọc, vẽ, áo sơ mi đứng, ngồi) chỉ từ mảng fact → SVG 4,8 KB, render 1120×520 bằng Playwright. Kết quả: khả thi, nhẹ, toạ độ vùng chạm tính được từ chính fact (không lệch). Vấn đề: "viết" và "vẽ" với đạo cụ nhỏ khó phân biệt ở cỡ tablet → cần thư viện bộ phận dùng chung (người, tư thế, đạo cụ cỡ lớn, giấy có chữ nguệch ngoạc vs tranh màu), và checklist "dấu hiệu hành động" + soát ở zoom 2×. Quyết định: `scripts/mock-art.ts` sinh SVG tĩnh từ `content-authoring/mock-tests/scenes/*.json` vào `public/content/mock-tests/v1/m{n}/`, cùng nguồn sinh `at`/`tag` của vùng chạm; SVG không có text/title/desc/script/href ngoài, id chỉ dạng `e1…`.

## Risks / Trade-offs

- [Template sinh câu không tự nhiên] → mọi câu mới qua review sheet + cổng nội dung thủ công (`mt37-release`); câu E/P sẵn có được ưu tiên.
- [Novelty < 80 % vì bank hẹp] → báo cáo + ngoại lệ ghi tay; không thêm từ khó để tăng novelty (§5.3).
- [Kokoro dùng audio tổng hợp từ TTS đóng khi huấn luyện] → ghi trong cổng quyền; phương án tự thu âm thay tệp giữ nguyên kịch bản/timing.
- [Tranh tự dựng kém rõ] → spike đầu tiên của `mt37-pack3` là cảnh L1 + soát zoom 2× trước khi dựng phần còn lại.
- [Compiler lớn] → mỗi template là hàm nhỏ có test riêng; skeleton dry-run báo đủ ô trước khi soạn nội dung.

## Migration Plan

Không đổi dữ liệu người dùng. Rollback = bỏ nhánh `mt37` (chưa vào main).

## Verify (21/12/2026)

Kiểm hoài nghi, không tin báo cáo apply.

**Golden (C11):** sửa tạm một trường của từng tệp (`discovery-garden.json`, `mock-test-1.json`, `mock-test-2.json`, `science-mini-test.json`, `quest.json`) → đúng test của tệp đó fail và nêu tên tệp; đổi hằng số `rng` của `src/quest.ts` → ba snapshot seed 1–3 fail; đổi khoá các ý Mock 1 → tệp + ba snapshot fail. Hoàn lại, `git diff` sạch. Golden băm JSON chuẩn hoá (khoảng trắng, thứ tự khoá không tính): spec delta sửa "từng byte" thành "nội dung (JSON chuẩn hoá)" cho khớp. Golden không băm tệp tranh/MP3 của đề gốc (ghi chú cho `mt37-pack3`: tài sản mới chỉ nằm dưới `/content/mock-tests/v1/`).

**Đầu dò hard rule:** fact thiếu nguồn, trùng id, sai reviewer/status, bank/asset không tồn tại → `checkRegistry` chặn, `runAll` không ghi gì; thiếu task → "m4 English: R5 missing"; thiếu phương án nhiễu R1 (id không có) → lỗi + 7/8 ý; nhiễu trùng khoá → `checkContent` + cân bằng 4/4 chặn; đáp án lộ ở tên tệp/alt/nhãn → chặn; `--strict` từ chối fact draft. CLAUDE.md diff đúng hai dòng (hard rule + bảng), giữ "Don't free-write".

**Lỗi tìm thấy và sửa** (mỗi lỗi một test fail trên code cũ, qua sau khi sửa; `compile.test.ts` +7 test):
1. `shortFits` đọc "can’t" thành động từ "ca" (regex lười `\w+?` trước `n't`), "won’t" thành "wo", và "Yes, I am." không hợp "Are you …?" → "No, I can’t." không được tính hợp câu "Can …?" khác, `matchings` đếm thiếu, nhóm R6 có hai cách ghép vẫn qua. Sửa: bảng `SHORT_VERB` (ca→can, wo→will, am→are).
2. `agreement()` báo sai "The dress/glass/bus is …" (danh từ số ít tận cùng s) → chặn câu đúng; bỏ sót "I is", "I are", "The children is". Sửa: loại đuôi ss/us, thêm I và vài số nhiều bất quy tắc (vẫn là danh sách từ, `ponytail:`).
3. Cùng một fact cho hai ô của một phần (hai câu R7 về cùng fact, hoặc R3 và R7) không bị chặn: một ý lộ đáp án ý kia, fingerprint khác nhau nên lọt. Sửa: `claimSlots` — mỗi fact (kể cả fact ví dụ L1/L2) chỉ một ô mỗi phần; `checkRegistry` chặn hai fact cùng entity + attribute.
4. Lộ đáp án qua id vùng chạm (`data-spot` trong DOM, id lấy từ `entity`) và qua từ cùng gốc (`twist.svg` cho khoá "twisted", "root" cho "roots") không bị chặn. Sửa: kiểm cả id vùng chạm; từ ≥ 4 chữ là tiền tố của khoá hoặc ngược lại cũng tính.
5. `--strict` và luật tự ghi bộ đề chỉ xét fact, bỏ qua tranh `status: draft`. Sửa: compiler ghi lại tài sản đã dùng (`Compiled.assets`); tranh draft bị strict từ chối và bộ đề không tự được ghi.
6. reviewer chỉ có khoảng trắng được coi là đã duyệt. Sửa: `trim()`.
7. `npm run build` fail ở `build-offline`: chú thích `AssetEntry.path` trong `compile.ts` ghi nguyên đường dẫn `/content/mock-tests/v1/m3/scene-1.svg`, mà `build-offline.mjs` coi mọi đường dẫn `/content/…` đầy đủ trong `src/` (trừ test) là tệp đang dùng → "missing from dist/content". Apply chỉ chạy `vite build` nên không thấy; release-check bắt được. Sửa: viết đường dẫn trong chú thích thành từng phần. Sau sửa build ra đúng build id `6f78976ffd7a` của bản live và cùng `index-B2dXYM3z.js`.

**Đã kiểm, không phải lỗi:** xoá tệp cũ của CLI chỉ chạm `src/content/mock-tests/mock-test-N-{english,science,oral}.json` (thử với `mock-test-1.json`, `notes.json`, `.bak` trong thư mục đó: không bị chạm; `src/content/mock-test-1.json`/`-2.json` md5 không đổi; `--check` không xoá gì, báo tệp thừa và exit 1). Luật `runAll`: bộ được chọn = `--pack`, bộ đã có JSON commit, hoặc bộ sạch + mọi fact/tranh approved; bất kỳ lỗi nào ở bộ được chọn → không ghi gì. Tokeniser bỏ "yes"/"the" và từ ≤ 2 chữ: khoá R3/R7 là ✓/YES, khoá R6 còn lại động từ ("can"), khoá vị trí 2 chữ ("on", "in") chỉ xuất hiện trong câu R3/R7 có khoá ✓/✗ — không khoá thật nào lọt. Hai lần `npm run mock-tests` → `git status` không đổi; `--check` qua. Skeleton vẫn 85/130 (19/18/15/17/16).

**App không đổi:** `src/content/index.ts` (`tests`) không đổi, không UI, `quest.ts` chỉ thêm `export`. Bundle và `dist/` kiểm trong release-check dưới.

**release-check:** thêm bước `npm run mock-tests -- --check` (JSON bộ đề và báo cáo `out/` khớp compiler; test vitest chỉ so JSON, không so báo cáo) và chặn `content-authoring` trong `dist/`. Rẻ (< 1 s).
