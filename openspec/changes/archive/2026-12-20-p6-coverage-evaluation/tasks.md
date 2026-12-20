# Tasks

Trước khi áp: archive `p6-inventory-compat`, `p6-model-spike` (cần transcript fixture), nên archive `p6-audio-recorder`, `p6-local-inference` trước theo thứ tự. Phần tử design: lời phản hồi của inventory `openspec/changes/archive/2026-12-20-p6-coach-ui-games/design-inventory.md` P33 (catalog ở task 3.3). Ước lượng 14–22 giờ.

## 1. Schema và kiểm khi build (3–4 giờ)

- [x] 1.1 `src/speaking/assessment/rubrics.ts`: `RubricCriteria` union theo 9 kind (§7.1: khóa/alias, `expectedNumber`, `expectedPolarity`, `orderedSlots`, `requiredGroupCounts`/`requiredConceptIds` + `minDistinct`, `facts`, `rolePairs`, `manualReason`), `buildRubrics(lessons, overlay)` (D1), không phụ thuộc epoch
- [x] 1.2 `src/content/check.ts` (`checkContent`): thiếu/trùng id, criteria không khớp kind, kind lạ, `sourceRef`/canonical treo, sự thật riêng của bé (P1, đồ thật) mà mode `auto`, `draft` + `auto`, item inventory không có rubric → build lỗi có mã; test `src/content/content.test.ts` mỗi lỗi một ca (B15)

## 2. Nội dung rubric (4–6 giờ)

- [x] 2.1 `src/content/speaking-rubrics.json` + dựng theo bảng D2 cho 27 deck: P1, P2C, P2N, P2T, PW01–12 (207), P3, P4, P4R, P5B, P5M, P5W, P5D, P6, PC1–3; không chép ảnh hay câu hỏi (trỏ `itemId`)
- [x] 2.2 15 câu Science theo §4.3 (PC1-01 … PC3-05) với khái niệm lấy từ `parentCheck[].refs`; alias Science (sunlight, …) có lý do duyệt; PC3-02 language-only/parent, PC3-04 manual
- [x] 2.3 Mục "Cần duyệt" trong `review.md`: màu tranh P3-01/03/04 (không có trong dữ liệu), câu tương đương P6 ("The girl is on a horse"), alias gia đình (mum/mother, dad/father), ví dụ loud/quiet, hard/soft, reuse

## 3. Chuẩn hoá, bộ chấm, policy (4–6 giờ)

- [x] 3.1 `normalize.ts` (D3) + `normalize.test.ts` (contraction theo ngữ cảnh, số 1–20 hai chiều, thirteen ≠ three, filler, nháy cong, giữ phủ định)
- [x] 3.2 `evaluate.ts` (D4) cho 9 kind + `policy.ts` (cohort guard, abstain) — thuần; test: không import worker/DOM/storage (`grep` trong test)
- [x] 3.3 `feedback.ts`: catalog English theo §3.4 (Great job!/You got it!; Good try!/Try a full sentence.; Almost there!/Can you name one more?; Let's try again./Look at the picture one more time.; Let's speak again./Move a little closer to the microphone.; I couldn't check that./Say it once more, or ask a grown-up.; Thanks for sharing!/Ask a grown-up to check your answer.; Speaking coach is getting ready./You can speak together while we get it ready.; Microphone is off./Ask a grown-up to allow the microphone.; Hear your voice./Listen to your answer and the example.) + lời theo thẻ của inventory P33 (You described the picture!, You named the colour!, You remembered the plural!, You named both things!, Ask a grown-up to check your action.) và gợi ý theo thẻ lấy từ dữ liệu; test mỗi `feedbackKey` có chữ en-GB, không có "%", "score", "/ʃ/"

## 4. Ca B01–B15 (2–3 giờ)

- [x] 4.1 `src/speaking/assessment/evaluate.test.ts` với fixture nguyên văn §4.4 và §11.2: B01 (Red / It's red / The colour is red → đúng), B02 (Not red, blue → không verified), B03 (Three, 3 đúng; thirteen khác), B04 (mum/mother, dad/father, grey/gray đúng ngữ cảnh, không thêm khái niệm), B05 (two feet / two foots; fish/fishes theo bài; không sửa text), B06 (I don't like apples ≠ I like apples; trợ động từ yes/no), B07 (She riding a horse + sentence-required → grammar `needs-model`; prompt mở chấm riêng), B08 (P5D-01 đảo A/B → không verified), B09 (P5W cục tẩy thật, P6-05 → không suy nội dung), B10 (PC1-03 đủ 4 phần đảo thứ tự → verified; thiếu leaf → partial), B11 (PC3-01 wood ×2 + glass, paper → 3 khác nhau, partial), B12 (PC1-04 light, not water → không pass; PC3-04 đọc tên động tác → parent-required), B13 (P1-01 → parent-required, không transcript), B14 (từ hợp lệ ngoài alias; câu hai ý mâu thuẫn → uncertain), B15 (draft, id trùng/thiếu, model-policy mismatch → auto tắt, kiểm tra báo lỗi); mỗi parser có ca positive, negative, uncertain, alias, phủ định; cohort rỗng → mọi verified thành uncertain

## 5. Báo cáo phủ và duyệt (2–3 giờ)

- [x] 5.1 `src/speaking/coverage.test.ts`: luôn kiểm 100% item có phân loại, 15/15 PC, 207/207 PW, không item vừa thiếu vừa auto, mọi rubric auto có ít nhất một ví dụ đúng và một sai được test; với `COVERAGE_REPORT=1` ghi `openspec/changes/p6-coverage-evaluation/coverage.md` (itemId, deck, kind, mode, status, valid examples, invalid examples, version, reviewer, chênh lệch baseline)
- [x] 5.2 Duyệt máy (D5 bước 1): đối chiếu khóa với `docs/*.pdf`/`*.docx` cho mọi rubric suy từ bank; ghi `reviewedBy: "source-check"` hoặc lý do giữ draft
- [ ] 5.3 **Thủ công (chủ dự án):** xem `review.md` + `coverage.md`, ký các mục "Cần duyệt" (D5 bước 2); agent cập nhật `status`/`reviewedBy: "owner"` theo chữ ký; mục chưa ký giữ nguyên mức
  - **Còn mở khi archive (việc thủ công của chủ dự án, không chặn archive):** 22 dòng trong bảng "Cần duyệt" của `review.md` (thư mục archive này). Cho tới khi ký, 17 rubric `draft` (P3-01/03/04, 14 câu PC) là Parent check, alias draft không dùng; không có gì draft được tự chấm (`rubric-draft-auto` chặn build). Sau khi ký, agent sửa `src/content/speaking-rubrics.json` và chạy lại `COVERAGE_REPORT=1 npx vitest run src/speaking/coverage.test.ts` (ghi `coverage.md` vào thư mục archive).

## 6. Hiệu chỉnh tổng hợp (1–2 giờ)

- [x] 6.1 Chạy transcript held-out của `test-results/bench/*.json` (6.1) qua `evaluate` (D6): precision verified, false rejection, coverage theo họ; tách lỗi transcript (ASR sai chữ) và lỗi luật (luật sai với chữ đúng) trong bảng của `coverage.md`; 0 verified trên im lặng/ồn/adversarial
- [x] 6.2 `src/speaking/policy.json` `cohorts` mức `pilot` (`evidence: "synthetic"`, `allow: ['verified','partial']`) cho họ đạt; `policyVersion` tăng; test: họ không có cohort → uncertain

## 7. Kết thúc

- [x] 7.1 `npm test`, `npm run build`, `npm run e2e` xanh; `COVERAGE_REPORT=1 npx vitest run src/speaking/coverage.test.ts` sinh `coverage.md`
