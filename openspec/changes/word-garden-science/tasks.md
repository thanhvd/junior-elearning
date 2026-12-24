# Tasks

Làm trên `main` (owner yêu cầu push vào nhánh chính sau verify; mỗi push lên `main` tự deploy). `git pull --rebase` trước khi push. Gate apply: `npm test`, `npx tsc -b`, `npx playwright test --project=chromium e2e/word-garden.spec.ts e2e/practice*.spec.ts`, `npm run compare -- wg-*` (+ `--mobile`, `--probe`), `npm run release-check`.

## 1. Bộ nét vẽ dùng chung (1 giờ)

- [x] 1.1 Tách hằng và hàm vẽ của `scripts/mock-art.ts` sang `scripts/art-kit.ts` (design D7), `mock-art.ts` import lại. Xác nhận: chạy lại `mock-art.ts` cho m3–m7 rồi `git diff --exit-code public/content/mock-tests content-authoring/mock-tests` sạch

## 2. Registry và 47 tranh (6–10 giờ)

- [x] 2.1 Tạo `src/content/words/science.json` (design D1): 47 dòng theo `science.remember`, `vi` chép nguyên văn dòng Remember của booklet (đọc `word/document.xml` của `docs/Grade_1_Science_Semester_1_Review_Booklet.docx`), `source` = `S/{where}`, `group` (`material` cho 8 từ U3A, `plant part` cho roots/stem/leaf/flower), `alsoShows`, `alt` không nêu đáp án; 8 cặp `opposites` với nguồn booklet; `status: draft` cho tới khi tranh được xem. Xác nhận: script nhỏ đối chiếu 47/47 `vi` với booklet in ra 0 khác biệt
- [x] 2.2 Viết `scripts/word-art.ts` + script `npm run word-art`, vẽ 47 SVG 600×450 vào `public/content/words/science/v1/{slug}.svg` theo bảng `id → hàm vẽ` (design D7), không `<text|title|desc|script>`, mỗi tệp < 40 KB. Xác nhận: 47 tệp, grep không có thẻ cấm, tổng < 1 MiB
- [x] 2.3 Xem từng tranh: contact sheet Playwright (8 bài) ở 1× và 2× vào `test-results/words/` (gitignored); sửa tới khi mỗi tranh chỉ rõ một từ và `alsoShows` liệt kê đủ từ khác tranh cho thấy; đặt `reviewer: "Claude"`, `status: approved`. Xác nhận: contact sheet không còn tranh nhập nhằng; ghi danh sách tranh đã sửa vào `acceptance.md`

## 3. Sinh nội dung và kiểm build (4–5 giờ)

- [x] 3.1 Thêm vào `src/content/types.ts`: `ChoiceGroup.pictures?`, `ChoiceItem.say?`, `PracticeRound.words?: true`; `mode` thêm `'words'` trong `src/attempts.ts`. Xác nhận: `npx tsc -b` qua
- [x] 3.2 Viết `src/content/words.ts` (design D2): 8 bài, sáu trò, vòng Play và Check, mask, nhiễu theo `alsoShows`/cặp, thứ tự theo hash ổn định, gợi ý/giải thích tiếng Anh, `learned(records)`. Xác nhận: `src/content/words.test.ts` — Plant parts đúng 6 từ theo thứ tự; metal → "m_t_l"; Sound không có thẻ (d) cho "sound source"/"far away"; không bài nào ngoài Materials/Plant parts có trò (e); hard không có nhiễu rough/dull/rigid/strong/stone; mỗi thẻ ≥ 3 phương án, không trùng, đúng một đáp án; Check mỗi bài đủ mỗi từ một thẻ; sinh hai lần bằng nhau; không thẻ nào chứa `vi`; `learned` theo lượt Check gần nhất, Play không tính
- [x] 3.3 `src/content/check.ts`: kiểm Word Garden (spec "Kiểm tra Word Garden chặn build": thiếu/thừa dòng, `draft`, thiếu `vi`/`source`/`reviewer`, tệp tranh thiếu, cặp sai, khóa `pictures` thiếu) + `scripts/build-offline.mjs` báo SVG thừa trong `content/words/`. Xác nhận: test đặt tạm một dòng `draft` / xóa một tệp → lỗi nêu mã mục; `npm run build` qua

## 4. Ghi bản ghi và tách khỏi tiến độ (1–2 giờ)

- [x] 4.1 `src/attempts.ts`: vòng `words` → `mode: 'words'`, `lessonId`, `cards`, không `cardRange` (design D3); `src/evidence.ts` bỏ qua `mode === 'words'`. Xác nhận: `attempts.test.ts` ca record Word Garden; `evidence.test.ts` ca Check có thẻ `U1C-stem` không đổi bằng chứng; `progress.test.ts`/`today`/`rewards` thêm một record `words` không đổi kết quả
- [x] 4.2 Kiểm mọi chỗ đọc `cardRange`, `lessons.find(...)!`, `startsWith('practice-')` với record/vòng `words` (Results.tsx, Practice.tsx, ParentHub.tsx, App.tsx, today.ts). Xác nhận: test My results với record `words` không lỗi và hiện "Word Garden · Materials · Check"

## 5. Tương tác Choice (1–2 giờ)

- [x] 5.1 `src/screens/games.tsx` Choice: phương án tranh (`aria-label="Picture n"`, `<img alt="">`, ký hiệu chọn + `aria-pressed`, ≥ 48 px) và nút "Listen" cho `say` (design D6); CSS `.picture-opt` trong `src/styles.css` theo token PHASE-3. Xác nhận: e2e chọn tranh 3 bằng chuột và bằng Tab+Enter; chữ của `say` không có trong DOM trước khi thẻ xong

## 6. Màn Word Garden (5–7 giờ)

- [x] 6.1 `src/screens/Practice.tsx`: banner thứ hai "Word Garden · Science words · x/47" dưới Discovery Garden; `src/App.tsx`: màn `words`, `areaOf`, `contentOf` tra `wordRounds`, `onHome` của `PracticeCard`/`PracticeResults` về `words` cho `words-`. Xác nhận: e2e hồ sơ mới thấy "0/47", chạm banner mở Word Garden, Home về Learn
- [x] 6.2 `src/screens/Words.tsx`: danh sách 8 bài ("x of n words", Learn/Play/Check), hộp chọn trò (chỉ trò có thẻ), thẻ Learn (tranh, từ, nghĩa, `<p lang="vi">`, Listen, Back/Next, "Word n of N", "Play now" ở thẻ cuối) (design D4, D5). Xác nhận: e2e bài Sound có 5 trò không có "Odd one out"; Learn rigid hiện "khó uốn" với `lang="vi"`; không lưu khóa nào khi chỉ lướt Learn
- [x] 6.3 `PracticeResults` cho `mode: 'words'`: tiêu đề "Word Garden · {bài} · {trò|Check}", "Play again" mở lại vòng với mã lượt mới. Xác nhận: e2e chơi hết Check bài Recycling, kết quả đúng tiêu đề, "Play again" tạo lượt mới; banner tăng theo số First try
- [x] 6.4 Hành vi lượt luyện tập trong Word Garden: sai rồi đúng (gợi ý → Corrected), tải lại giữa Check mở đúng thẻ, Skip. Xác nhận: e2e các scenario của spec `word-garden` "Vòng Play và Check dùng thẻ luyện tập"

## 7. Đối chiếu, tài liệu, phát hành (2–3 giờ)

- [x] 7.1 Thêm `wg-banner`, `wg-lessons`, `wg-learn`, `wg-play-picture`, `wg-results` vào `scripts/compare-screens.mjs` (design D8); chạy ở 1280 và `--mobile`, `--probe` ở 1280; sửa CSS tới khi token, khoảng cách, trạng thái nhấn khớp PHASE-3. Xác nhận: ảnh trong `test-results/visual/` xem xong, ghi khác biệt chủ ý vào `acceptance.md`
- [x] 7.2 E2E bảo vệ: quét mọi thẻ Play/Check của cả 8 bài không có ký tự tiếng Việt có dấu; Practice progress, Today và số hạt không đổi sau một Check; restore backup có lượt Word Garden hiện trong My results (bộ lọc Science, không ở Tests). Xác nhận: `npx playwright test --project=chromium e2e/word-garden.spec.ts` và `--project=webkit` qua
- [x] 7.3 CLAUDE.md: Status (Word Garden), bảng "Where things are" (`src/content/words/`, `scripts/word-art.ts`), Hard rules ngoại lệ tiếng Việt (design D9), Privacy re-check (47 SVG tự vẽ, không ảnh `docs/`, không MP3; kích thước `dist/content`). Xác nhận: đọc lại diff CLAUDE.md
- [x] 7.4 Gate đầy đủ: `npm test`, `npx tsc -b`, `npx playwright test` (chromium, webkit, offline), `npm run release-check`. Xác nhận: tất cả qua; ghi kết quả vào `acceptance.md`
- [ ] 7.5 Commit, `git pull --rebase origin main`, push `main`; chờ auto-deploy rồi mở https://junior-elearning.thanhvu.work kiểm banner Word Garden và một thẻ Learn. Xác nhận: trang live có banner, `asset-manifest.json` chứa 47 tệp `content/words/science/v1/`

## Workflow follow-up

- Owner xem lại 47 tranh và nghĩa tiếng Việt trên thiết bị thật (ghi vào `acceptance.md`, không chặn phát hành).
- `/opsx:verify` rồi `/opsx:archive` sau khi push.
