# Tasks

Nhánh `mt37` (design "Quyết định khi áp" 7): `git fetch origin && git merge origin/main` trước khi làm và trước mỗi push; push `git push origin mt37`; không push `main`, không force-push, không `--no-verify`. Gate apply: `npm test`, `npx tsc -b`; không có UI nên không compare. Verify: `npm run release-check` cục bộ (không live check).

## 1. MT-0: kiểm kê và golden (3–4 giờ)

- [x] 1.1 Viết `content-authoring/mock-tests/inventory.md`: với mỗi bộ 3–7 và mỗi ô của plan §4.1–§4.5, id thật trong bank (`english.json` words/exercises, `speaking.json` entries/patterns/describe, `science.json` exercises S1B…S3G, parentCheck PC1–PC3, thẻ Learn PW01–PW12/P5B/P5M/P5W/P4/P4R/P6), ảnh đã duyệt dùng được (`pictureWords()` trong `src/content/practice.ts`), và danh sách tranh/MP3 phải tự dựng (asset gap list: 10 cảnh nghe, 5 R7, 25 R3, 5 cây, 10 bend/twist, ảnh từ còn thiếu); ghi mọi thay thế ứng viên theo §4.2 "sàng lọc" kèm lý do; ghi baseline: số test vitest, số `expect(` trong `e2e/`, kích thước `dist/content`. Xác nhận: mọi ô của 5 bộ có ít nhất một ứng viên hoặc nằm trong gap list
- [x] 1.2 Viết `src/content/golden.test.ts` (design D6): SHA-256 canonical JSON của `discovery-garden.json`, `mock-test-1.json`, `mock-test-2.json`, `science-mini-test.json`, `quest.json`; `buildQuest` seed 1/2/3 → hash cố định; `questBanks.tests` đúng `['mock-test-1','mock-test-2','science-mini-test']`. Xác nhận: test qua; sửa tạm một ký tự trong `mock-test-1.json` thì test thất bại nêu tệp đó, hoàn lại thì qua

## 2. Schema biên soạn và fact registry (3–4 giờ)

- [x] 2.1 Định nghĩa kiểu trong `src/content/mock-tests/compile.ts` (`Blueprint`, `Fact`, `AssetEntry`, `Provenance`, `OralExam extends Content { cards: OralCard[]; headings: string[]; pack: string }`) theo design D2–D4; thêm `OralExam` vào `src/content/types.ts` để app dùng ở `mt37-pack3`. Viết `content-authoring/mock-tests/blueprints.json` đủ 5 bộ theo plan §4 (tiêu đề "School Day", "A Day on the Farm", "At Home", "Play and Sports", "Little Explorers"; seed cố định; R1/R2/R4 theo §4.2; R3/R5/R6/R7 slot theo §4.3; Science theo §4.4; O1–O9 theo §4.5 với id thẻ thật), `facts.json` và `asset-registry.json` rỗng có schema mẫu. Xác nhận: `npx tsc -b` qua; test schema trong `compile.test.ts` bắt blueprint thiếu `seed`, fact thiếu `source` hoặc `reviewer` key
- [x] 2.2 Hàm đọc và kiểm registry: fact id duy nhất, `source` hợp lệ (doc ∈ E/P/S/M1/M2 + where, hoặc bank id tồn tại, hoặc asset id tồn tại), `status` ∈ draft/approved, asset có `sha256` khớp tệp, `licence` không rỗng, `origin` self-made/reused. Xác nhận: `compile.test.ts` có ca lỗi cho từng điều kiện, mỗi lỗi nêu id

## 3. Compiler và template (5–7 giờ)

- [x] 3.1 Template English L1, L2, R1, R2, R4 (design D3): `listen-match-v1`, `listen-colour-v1`, `word-choice-v1` (vị trí khoá 4/4 theo seed), `spell-letters-v1` (xáo theo seed, khác thứ tự khoá), `mask-v1` (mask khớp từ, ≤3 chỗ trống trừ từ dài có trong nguồn). Ý sinh dùng kiểu `MatchGroup`/`ColourGroup`/`ChoiceGroup`/`SpellGroup`/`WriteGroup` sẵn có. Xác nhận: `compile.test.ts` dựng bộ fixture nhỏ (fact giả trong test) → `checkContent` qua, `keyAnswers` cho đủ điểm, R1 có 4 khoá ở A và 4 ở B
- [x] 3.2 Template R3, R5, R6, R7: truth value tính từ fact, câu sai đổi đúng một giá trị cùng `domain`, mẫu 2/3 hoặc 3/2 và xen kẽ giữa các bộ; `word-order-v1` kiểm một trật tự duy nhất (dùng `spellOrder` của `check.ts`), is/are hoà hợp, ≤10 thẻ; `qa-match-v1` đếm perfect matching trên ma trận `qa` phải = 1. Xác nhận: ca âm tính trong `compile.test.ts`: hai câu trả lời hợp một câu hỏi → lỗi; câu "The ball is under the chair." với fact `on` → khoá ✗; thẻ ghép được hai câu → lỗi
- [x] 3.3 Template Science (`science-bank-v1` lấy item exercise theo `S1B[n]`…, item gốc `S.*` bắt buộc có `reuseReason`; `plant-label-v1`; `bend-twist-v1`; ngân hàng từ C1 đầy đủ như Mini Test) và oral (`oral-card-v1`: chép thẻ Learn theo id, O2 ghép hai thẻ như `joinOral` của `src/quest.ts`, O6 prompt trung tính "Look and describe.", heading theo slot "About me", "Colours and numbers", "Name it", "One or many", "Ask and answer", "Describe a picture", "Living things", "Sound", "Materials"). Xác nhận: test: Science fixture ra [3,2,4,7,4,4,4,2]; 15 PC dùng đúng một lần trên 5 blueprint; O1 có `criterion` không ép "Ben"/"7"/"bananas"
- [x] 3.4 `checkMockPacks(packs, originals, fileExists)`: ma trận (C01–C04), provenance mọi ý, fingerprint trùng trong phần (design D5), không lộ đáp án qua tên tệp/alt/label/nhãn vùng chạm, SVG không có `<text|title|desc|script>`/href ngoài, testId/item id không va chạm với 4 Content gốc. Xác nhận: `compile.test.ts` một ca âm tính cho mỗi luật, thông báo nêu mã ý

## 4. CLI, báo cáo và skeleton (3–4 giờ)

- [x] 4.1 `scripts/generate-mock-tests.ts` + script `"mock-tests": "node scripts/generate-mock-tests.ts"` trong `package.json`: ghi `src/content/mock-tests/mock-test-{n}-english.json`, `-science.json`, `-oral.json`, `links.json` chỉ cho bộ có đủ fact approved hoặc khi `--pack m3`; `--check` so byte với tệp đã commit; `--strict` từ chối fact draft; `--dry-run` chỉ in. Xác nhận: chạy hai lần liên tiếp → `git status` không đổi (C07); test trong `compile.test.ts` so tệp đã commit với kết quả biên dịch (fail khi lệch)
- [x] 4.2 Báo cáo `content-authoring/mock-tests/out/`: `baseline-fingerprints.json` từ M1/M2/Mini Test, `novelty.md` (tỉ lệ R1–R7 khác M1/M2, danh sách dùng lại + reuseReason, unique facts/visuals Science), `coverage.md` (nguồn/topic/skill/bộ, nhóm P chưa phủ + lesson liên kết), `provenance.json`, `review-m{n}.md` (thẻ review). Xác nhận: test trên fixture: báo cáo có đúng số dòng và không đếm ví dụ/phương án nhiễu
- [x] 4.3 Chạy `npm run mock-tests -- --dry-run` trên blueprint đủ 5 bộ: in mọi ô thiếu fact/asset (skeleton đúng ma trận cả 5 bộ). Lưu kết quả vào cuối `inventory.md` mục "Skeleton". Xác nhận: đủ 5 × (9 + 8 + 9) ô được liệt kê, không ô nào bị bỏ qua im lặng

## 5. Tài liệu (30 phút)

- [x] 5.1 Sửa CLAUDE.md: hard rule "Build tests, games and lessons dynamically from source data" thêm câu: các bộ Mock Test 3–7 sinh bằng template có version trên bank + fact registry `content-authoring/mock-tests/facts.json` (mỗi fact có nguồn và reviewer, chỉ fact approved được ship, validator chặn ý thiếu provenance/trùng/thiếu dạng); giữ nguyên "Don't free-write new sentences/facts". Thêm dòng `content-authoring/mock-tests/` + `src/content/mock-tests/` vào bảng "Where things are". Xác nhận: `git diff CLAUDE.md` chỉ đổi các dòng đó
- [x] 5.2 Gate: `npm test`, `npx tsc -b`; ghi số test vitest trước/sau vào cuối tệp này. Commit trên `mt37`, không push (verify push)

## Workflow follow-up

- Verify + archive change này (sync spec `mock-pack-authoring`, `content-catalog`), `npm run release-check` cục bộ, `git push origin mt37`.

## Gate apply (21/12/2026)

- Vitest: trước 44 tệp, 566 passed + 2 skipped → sau 46 tệp, 627 passed + 2 skipped (+ `golden.test.ts` 9, `compile.test.ts` 52).
- `npx tsc -b`: qua. `npm run mock-tests -- --check`: 10 tệp khớp (chưa bộ nào được ghi: chưa có fact). `--dry-run`: 85/130 ô biên dịch được (m3 19, m4 18, m5 15, m6 17, m7 16), 45 ô còn thiếu fact/tranh, liệt kê trong `inventory.md` mục Skeleton.
- `expect(` trong `src e2e scripts`: 3559 → 3674. Không chạm e2e, không có UI, không compare.
- Bundle: `vite build` trước/sau cho cùng `index-B2dXYM3z.js` (554 774 byte); compiler không vào bundle.
