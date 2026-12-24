# Acceptance — word-garden-science

## Tranh (task 2.3)

- 47 SVG tự vẽ (`npm run word-art`), 600×450, tổng ≈ 200 KB, không tệp nào > 40 KB, không `<text|title|desc|script>`.
- Xem bằng contact sheet (Playwright, 1840 px) hai vòng. Sửa ở vòng 2: bốn tranh bộ phận cây (ngọn bị cắt → hạ đất xuống y 330), grow (thu nhỏ), hard/soft (bàn tay to hơn), rigid (thêm hai tay và mũi tên uốn để ra nghĩa "khó uốn"), recycle (ba mũi tên vòng thay tam giác rời).
- Người duyệt trong registry: `Claude` (xem ảnh chụp). **Owner xem lại trên thiết bị thật: chưa làm** (không chặn phát hành, owner cho phép 2026-12-24).
- `alsoShows` ghi theo những gì tranh cho thấy: ví dụ hard (hòn đá + tay ấn) → rough, dull; shiny (thìa lấp lánh) → hard, smooth; rigid (viên gạch) → strong; stretch ↔ elastic.

## So với thiết kế (task 7.1)

`npm run compare -- wg-banner wg-lessons wg-learn wg-play-picture wg-results` (1280 + mobile), `--probe` cho wg-lessons, wg-learn, wg-play-picture. Ảnh trong `test-results/visual/wg-*.png` đã xem.

- Sửa: nút Listen trên thẻ Learn dùng kiểu xanh đậm của `.listen` nhưng nhận hover nền nhạt của `.practice-card .listen:hover` → chữ trắng trên nền nhạt. Nay dùng kiểu nút Listen nhạt như thẻ luyện tập PHASE-3 (`.learn-word .listen`); probe: nền, chữ, viền, cao 48 px khớp.
- Khác biệt chủ ý:
  - wg-lessons: thẻ bài là `.book` có ba nút Learn/Play/Check (prototype không có màn này; ghép từ thẻ bài PHASE-3 + nút `.action`), nên thẻ cao hơn (149 vs 98 px). Dòng probe `play` so nút Play nhỏ với ô bài to của prototype — không cùng thành phần.
  - wg-learn: thẻ Learn không có trong prototype; dùng khung thẻ luyện tập PHASE-3 (kicker, thanh tiến độ, Back/Next). Kicker dài hơn ("Materials · Word 1 of 8").
  - wg-play-picture: ba ô tranh thay ô chữ; khung, nút Check, Skip giống thẻ Choose one. Không có "Save & exit" (giống mọi vòng Practice của app: Home ở đầu thẻ).
  - wg-results: dùng `PracticeResults` sẵn có của app (bốn ô đếm, Review the cards, Home/Play again), không có hạt giống (Word Garden không cho hạt, design D3).

## Gate (task 7.4, 2026-12-24)

- `npx tsc -b`: sạch. `npm test`: 714 passed, 2 skipped (48 tệp). `content.test.ts` "ships only files…" nay tính tranh Word Garden.
- `npx playwright test` (chromium, webkit, offline): 705 passed. Fixture `e2e/fixtures/p6-flag-off-screens.json` thêm đúng một dòng "Word GardenScience words · 0/47" (banner mới trên màn Learn).
- `e2e/word-garden.spec.ts`: 8/8 trên chromium và webkit.
- `npm run build`: content 546 tệp 42.6 MB (thêm 47 SVG).
- `npm run release-check`: mọi bước qua; bước OpenSpec `--strict` lúc đầu báo hai requirement dài > 500 ký tự trong `word-garden-content` → tách thành "Ngân hàng Science không đổi", "Trò chọn từ…", "Trò điền chữ…", "Phương án nhiễu và đáp án"; `openspec validate --all --strict` 59/59.
