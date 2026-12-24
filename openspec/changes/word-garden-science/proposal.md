# Proposal

## Why

47 từ vựng Science (`science.remember`) hiện chỉ xuất hiện dưới dạng thẻ nói "What does X mean?" do phụ huynh chấm: không có tranh, không có bước học trước, không có trò tự chấm. Bé cần một nơi riêng để **học từ mới** (nhìn tranh, nghe, đọc nghĩa, có nghĩa tiếng Việt như trong booklet) rồi luyện bằng các trò ngắn, trước kỳ thi cuối kỳ 1.

## What Changes

- **Word Garden** — khu mới trong Learn, mở bằng một banner ngay dưới banner Discovery Garden (cùng kiểu `discovery-banner`), hiện "Science words · x/47".
- **8 bài theo mục booklet:** Living things (U1A, 5) · Plant parts (U1C+U1D, 6) · Sound (U2A, 7) · Materials (U3A, 8) · Properties (U3C, 6) · More properties (U3D, 7) · Changing shapes (U3F, 5) · Recycling (U3G, 3) = 47 từ.
- **Mỗi bài: Learn → Play → Check.**
  - Learn: thẻ học (tranh to + từ + nghĩa tiếng Anh + nghĩa tiếng Việt nguyên văn booklet + nút Listen), không chấm, không lưu.
  - Play: sáu trò sinh từ dữ liệu — (a) nhìn tranh chọn từ, (b) nghe từ chạm tranh, (c) đọc nghĩa chọn từ, (d) điền chữ thiếu, (e) tranh nào không cùng nhóm, (f) tìm từ trái nghĩa.
  - Check: một vòng trộn, mỗi từ một thẻ; "đã thuộc" = đúng ngay lần đầu ở lần Check gần nhất có từ đó.
- **47 tranh SVG màu tự vẽ** (một tranh một từ) dưới `/content/words/science/v1/`, sinh bằng script từ bộ nét vẽ của `scripts/mock-art.ts` (tách thành bộ dùng chung).
- **Registry từ Science** `src/content/words/science.json`: mỗi từ có tranh, nghĩa tiếng Việt, nguồn booklet, người duyệt, nhóm (cho trò e) và danh sách từ tranh "cũng cho thấy" (để không ra phương án nhập nhằng); 8 cặp trái nghĩa, mỗi cặp có nguồn booklet.
- **Tương tác choice mở rộng:** phương án có thể là tranh (trò b, e); ý có thể có câu đọc to (trò b).
- **Lưu kết quả riêng:** mỗi vòng Play/Check là một attempt dùng khóa sẵn có (`…:attempt:{id}`, `…:draft:{testId}`), `mode: 'words'`; không tính vào Practice progress, bằng chứng ý, My review list, Today's plan, hạt/hoa/sticker. Có trong My results (bộ lọc Science) và backup như mọi attempt.
- **Ngoại lệ ngôn ngữ (owner đồng ý 2026-12-24):** nghĩa tiếng Việt chỉ hiện trên thẻ Learn, gắn `lang="vi"`, không bao giờ đọc to, không xuất hiện trong câu hỏi hay phương án. CLAUDE.md ghi ngoại lệ này.

## Capabilities

### New Capabilities
- `word-garden-content`: registry từ Science (tranh, nghĩa tiếng Việt, nhóm, cặp trái nghĩa, nguồn, người duyệt), sinh bài/thẻ/vòng tất định từ `science.remember` + registry, kiểm tra khi build.
- `word-garden`: khu Word Garden trong Learn: banner, danh sách bài, thẻ Learn, vòng Play/Check, kết quả, tiến độ "đã thuộc", tách khỏi tiến độ luyện tập và phần thưởng.

### Modified Capabilities
- `interactions/choice`: phương án là tranh; ý có nút nghe câu đọc to.
- `item-evidence`: vòng Word Garden không phải bằng chứng ý.
- `results-history`: dòng vòng Word Garden trong My results và bộ lọc Science.

## Impact

- Mã: mới `src/content/words.ts`, `src/content/words/science.json`, `src/screens/Words.tsx`, `scripts/word-art.ts`, `scripts/art-kit.ts` (tách từ `mock-art.ts`, đầu ra mock không đổi byte nào); sửa `src/content/types.ts`, `src/content/check.ts`, `src/screens/games.tsx` (Choice), `src/screens/Practice.tsx` (banner, PracticeCard/PracticeResults nhận vòng Word Garden), `src/App.tsx` (màn `words`), `src/attempts.ts` (mode `words`), `src/evidence.ts`, `src/screens/Results.tsx`, `src/styles.css`, `scripts/compare-screens.mjs`, `scripts/build-offline.mjs` nếu cần, e2e mới `e2e/word-garden.spec.ts`.
- Tài nguyên public mới: 47 SVG (ước ≈ 0,2–0,4 MiB), không ảnh từ `docs/`, không MP3. Re-check công khai trong CLAUDE.md Privacy.
- Không khóa lưu trữ mới, không dependency mới, không đổi đề gốc, Quest, Practice Garden hay Mock Test 3–7.
- Ngoài phạm vi: từ vựng English/Speaking (sau), đưa từ sai vào My review list/Today, phần thưởng cho Word Garden, Speaking Coach trong Word Garden.
