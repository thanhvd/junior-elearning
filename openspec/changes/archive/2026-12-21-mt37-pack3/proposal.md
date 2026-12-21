# Proposal

## Why

Sau `mt37-compiler`, cần một bộ thử nghiệm hoàn chỉnh để chốt định dạng nội dung, tranh, MP3 và luồng sản phẩm trước khi làm hàng loạt. Change này là MT-2 + MT-3 của `docs/PLAN-MOCK-TESTS-3-7.md`: Mock Test 3 "School Day" đủ 48 + 30 + 9, hai track nghe TTS đầu tiên, và khu "New mock tests" với panel chọn phần, phần oral do phụ huynh chấm và tổng quan kết quả của bộ — một luồng MVP hoàn chỉnh, không hồi quy đề gốc.

## What Changes

- **Nội dung bộ 3:** fact registry + scene facts cho M3, biên dịch `mock-test-3-english.json` (48), `mock-test-3-science.json` (30), `mock-test-3-oral.json` (9), `links.json`; review 100 % trong `review-m3.md`.
- **Tranh bộ 3** (spike chất lượng trước): `scripts/mock-art.ts` sinh SVG tĩnh từ `content-authoring/mock-tests/scenes/*.json` → `public/content/mock-tests/v1/m3/` (cảnh L1, L2, R7, cây A3, R3, bend/twist C3); ảnh từ R1/R2/R4 và Science dùng lại `public/content/practice/…` / `science-mini-test/…` đã duyệt.
- **Hai track nghe M3** bằng Kokoro-82M (Apache-2.0) qua `tools/mock-audio/` (dependency riêng, không vào app), mono 64 kbps; manifest track (SHA-256, thời lượng, giọng, giấy phép, sceneVersion, scriptVersion, reviewer).
- **Registry trong app:** `packs.json` + `packTests`/`allTests`/`oralExams` trong `src/content/index.ts`; `App.contentOf`, `evidence.ts` đọc `allTests`; `tests` và Quest không đổi.
- **UI:** Practice Tests giữ 3 thẻ gốc, thêm khu "New mock tests" (thẻ bộ đề), panel chọn phần (English/Science/Speaking, trạng thái Not started/In progress/Finished, "x of 3 parts finished"), Get ready sẵn có cho English/Science, phần oral trên màn `play` (chế độ thi: mẫu ẩn tới khi chấm, rater Parent), Results sẵn có với "Practise this skill", tổng quan kết quả của bộ (không cộng điểm), dòng My results theo bộ/phần.
- **Oral:** lượt riêng `mock-test-3-oral`, không vào Practice progress, My review list, Today plan hay phần thưởng; không micro, không lưu giọng.
- CLAUDE.md: Status, Privacy (re-check công khai cho MP3 + SVG mới), Storage contract (testId oral).
- Compare: `mt37-tests`, `mt37-pack`, `mt37-english-ready`, `mt37-science-ready`, `mt37-stage-l1`, `mt37-stage-r7`, `mt37-oral`, `mt37-oral-rated`, `mt37-results`, `mt37-oral-results`, `mt37-pack-results`.

## Capabilities

### New Capabilities
- `mock-pack-content`: nội dung các bộ đề mới khi chạy trong app: ba phần mỗi bộ, gói nghe tự dựng, tài nguyên theo phiên bản, manifest track.
- `mock-pack-catalogue`: khu "New mock tests", panel chọn phần, trạng thái phần, tổng quan kết quả của bộ.
- `mock-oral-assessment`: phần Speaking của bộ đề do phụ huynh chấm, lượt riêng, không ảnh hưởng điểm hay luyện tập.

### Modified Capabilities
- `app-shell`: "Màn Practice tests" có thêm khu "New mock tests".
- `practice-links`: mọi nhóm của bộ đề mới có bài luyện liên kết.
- `results-history`: dòng và bộ lọc cho phần của bộ đề mới.

## Impact

- Mã: `src/content/index.ts`, `types.ts`, `practice.ts`, `check.ts`, `src/content/mock-tests/*.json`, `src/App.tsx`, `src/screens/Tests.tsx`, `src/screens/Practice.tsx`, `src/screens/Results.tsx`, mới `src/screens/MockPack.tsx`, `src/session.ts`, `src/attempts.ts`, `src/evidence.ts`, `src/progress.ts`, `src/review.ts`, `src/today.ts`, `src/styles.css`, `scripts/mock-art.ts`, `tools/mock-audio/**`, `scripts/compare-screens.mjs`, `e2e/mock-packs.spec.ts`, `e2e/tests.spec.ts`.
- Tài nguyên public mới: ≈ 25–35 SVG + 2 MP3 (≈ 3–5 MiB) dưới `/content/mock-tests/v1/m3/`.
- Không khoá lưu trữ mới (draft/attempt theo testId sẵn có). Không dependency mới cho app (công cụ TTS nằm trong `tools/mock-audio/`).
- Ngoài phạm vi: bộ 4–7, Device check 14 track, offline/backup/versioning (`mt37-packs-4-7`), sign-off (`mt37-release`).
