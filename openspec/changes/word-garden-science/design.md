# Design

## Context

Xem proposal.md (Why). Hiện trạng liên quan:

- `science.remember` (47 mục, `src/content/practice/science.json`) chỉ dùng cho thẻ oral "What does X mean?" (`wordMeaning` trong `src/content/practice.ts`). Spec `practice-content` cấm nghĩa tiếng Việt trong ngân hàng.
- Engine lượt luyện tập dùng lại được nguyên: `PracticeRound` (Content + `cards`) → `createDraft` tạo `practice` state → `PracticeCard` (Check, hint, explain, Skip) → `submit` tạo record có `cards` → `PracticeResults`. `contentOf(id)` trong `App.tsx` tra `tests` rồi map `rounds`.
- Các module khác lọc bản ghi theo `mode`: `progress.ts` (`mode === 'practice'`), `review.ts`/`report.ts`/`rewards.ts` (`mode === 'quest'`), `ParentHub` (`'practice'`). `evidence.ts` đọc mọi record có `cards` (trừ mock oral). `attempts.ts` gọi `cardRange(round)` khi `round && !quest && !exam` — sẽ lỗi với vòng không thuộc `lessons`.
- `Choice` (`src/screens/games.tsx`) chỉ có phương án chữ. `SpeakButton`/`speak()` đã có cho đọc to.
- `scripts/mock-art.ts` có bộ nét vẽ (rect, circle, path, person, plant, rock, cup, can, glassbottle, bent/twisted…) nhưng chạy như script gắn với scene/fact của Mock 3–7.
- Không có prototype cho khu mới; owner chọn ghép từ thành phần PHASE-3 đã duyệt.

## Goals / Non-Goals

**Goals:**
- Dùng lại engine lượt luyện tập, `Choice`, `Write`, banner, lesson card, `PracticeResults`; chỉ thêm thẻ Learn và phương án tranh.
- Mọi thẻ suy ra tất định từ `science.remember` + registry; build dừng khi dữ liệu thiếu.
- Lượt Word Garden không chạm vào progress/evidence/review/today/rewards nhờ một giá trị `mode` mới, không phải sửa từng module.

**Non-Goals:**
- Từ English/Speaking; lặp lại theo khoảng thời gian; Speaking Coach trong Word Garden; tranh động.

## Decisions

**D1 — Registry riêng `src/content/words/science.json`, không thêm trường vào `science.remember`.**
Dòng: `{ id, image, vi, source, reviewer, status, group?, alsoShows: string[], alt }`; mảng `opposites: [{ a, b, source }]`; `contentVersion` riêng (`words-science-v1`). Từ và nghĩa tiếng Anh luôn đọc từ `science.remember` qua `id`.
*Thay thế:* thêm `vi` vào `science.remember` — vi phạm `practice-content` ("Ngân hàng MUST NOT chứa nghĩa tiếng Việt") và làm đổi `contentVersion` của Practice Garden.

**D2 — Sinh nội dung trong `src/content/words.ts`, thuần.**
Xuất `wordLessons` (8 bài, bảng mã mục → bài cố định), `wordRounds: PracticeRound[]` (Play mỗi trò + Check), `wordRound(testId)` và `learnedWords(records)`. Mỗi vòng là `PracticeRound` với `testId` `words-science-{lesson}-{game}` / `…-check`, `lessonId` = mã bài Word Garden (`living`, `plants`, … `recycling`), `round: 1`, cờ `words: true`, chỉ thẻ `closed`. Trò → kiểu nhóm có sẵn: a, c, f → `choice` chữ; b, e → `choice` tranh; d → `write` với `mask`. Thứ tự phương án: sắp theo hash ổn định của `cardId + option` (không `Math.random`). Check: thẻ thứ i của bài lấy trò thứ `i mod k` trong danh sách trò từ đó có (theo thứ tự a…f), nên mọi bài trộn nhiều trò.
Mask (d): ẩn a, e, i, o, u trừ chữ đầu → "m_t_l"; bỏ từ có dấu cách hoặc "/" và từ không còn chữ nào để ẩn.
Nhiễu: lấy từ cùng bài theo thứ tự `science.remember` sau khi loại đáp án, từ trong cùng cặp (với a, c), từ nằm trong `alsoShows` của tranh câu hỏi (a, f) hoặc tranh nhiễu có `alsoShows` chứa đáp án (b); lấy hai đầu tiên theo hash. Trò e: ba tranh của nhóm của bài + một tranh nhóm kia (đáp án), câu hỏi theo nhóm của bài.
Gợi ý (sau lần sai) = nghĩa tiếng Anh của đáp án (với c: "Look at the picture again." nếu không có chữ nào khác hợp lệ); giải thích = "{word} — {meaning}". Không tiếng Việt.
*Thay thế:* JSON thẻ viết sẵn — trái quy tắc "dựng động từ dữ liệu".

**D3 — `mode: 'words'` trên record.**
`attempts.ts`: `const words = 'words' in content` → `mode: 'words'`, giữ `lessonId`, không `cardRange`/`round` thứ tự; `cards` như lượt luyện tập. Thêm `'words'` vào union `mode`. `evidence.ts`: bỏ qua `r.mode === 'words'`. Không cần sửa `progress/review/report/rewards/ParentHub` vì chúng lọc `'practice'`/`'quest'`; test sẽ khóa điều này. `today.ts` đọc mọi record và bản nháp, nên `todayOf` lọc bỏ record `mode: 'words'` và bản nháp `words-…` (tìm thấy khi verify; App nạp bản nháp `words-` để vòng mở lại sau khi tải lại). Backup không kiểm `mode` nên không đổi.
*Thay thế:* `mode: 'practice'` + lọc theo tiền tố testId ở 6 module — nhiều chỗ sửa, dễ sót.

**D4 — Màn `words` trong `App.tsx` + `src/screens/Words.tsx`.**
`Screen` thêm `'words'`; `areaOf(testId)` trả `'words'` cho `words-`; `contentOf` tra thêm map `wordRounds`. `Words.tsx` gồm: danh sách bài (class lesson card PHASE-3), hộp chọn trò (dùng lại kiểu `Dialog` + hàng chọn của `RoundPicker`), và thẻ Learn. Vòng Play/Check mở bằng luồng `select(testId)` sẵn có → màn `play` với `PracticeCard`; `onHome` về `'words'` khi `testId` bắt đầu bằng `words-`. `PracticeResults`: tiêu đề "Word Garden · {bài} · {trò|Check}" khi `r.mode === 'words'` (không đọc `cardRange`), `onHome` về `'words'`, "Play again" mở lại vòng.
Banner: thêm `<button className="banner discovery-banner">` thứ hai trong `PracticeGarden` với `words`/`wordsTotal`/`onWords` props.
*Thay thế:* route riêng cho từng trò — thừa, engine đã có.

**D5 — Thẻ Learn: thành phần mới duy nhất, ghép từ token PHASE-3.**
Bố cục `.problem` (tranh trái, chữ phải; xếp dọc trên điện thoại), từ dùng kiểu `big` của thẻ oral, nghĩa tiếng Anh như `example`, dòng tiếng Việt `<p lang="vi" className="vi">` cỡ nhỏ hơn, màu chữ phụ; `SpeakButton text={word}`; nút Back/Next dùng `secondary`/`action`. Tiến độ "Word n of N" như thẻ luyện tập. Trạng thái thẻ chỉ giữ trong state React, không lưu.

**D6 — Phương án tranh và câu đọc to trong `Choice`.**
`ChoiceGroup.pictures?: Record<option, imagePath>`: có thì mỗi phương án render `<button className="chip choice answerOpt picture-opt" aria-label="Picture n">` chứa `<img alt="">` (tranh trang trí; nhãn ở nút). `ChoiceItem.say?: string`: có thì render `SpeakButton text={say} label="Listen"` trên phương án; `prompt` không chứa từ. Kết quả (`CardRow.answer`) ghi chữ của đáp án, nên màn kết quả và My results hiện được chữ sau khi chấm.
`check.ts`: thêm kiểm `pictures` có đủ khóa cho mọi phương án và tệp tồn tại.

**D7 — Tranh: `scripts/art-kit.ts` dùng chung + `scripts/word-art.ts`.**
Chuyển hằng và hàm nét vẽ (INK, PAINT, rect, circle, ellipse, path, poly, line, group, person, plantSvg, đồ vật trong `T`) từ `mock-art.ts` sang `art-kit.ts` và `import` lại; chạy lại `mock-art.ts` và `git diff --exit-code public/content/mock-tests` phải sạch. `word-art.ts` vẽ một SVG 600×450 nền trắng bo góc cho mỗi mục, theo bảng `id → hàm vẽ`, ghi vào `public/content/words/science/v1/{slug}.svg`. Từ trừu tượng vẽ thành cảnh một khung: grow (cây nhỏ → cây lớn, mũi tên), hear (tai + sóng âm), sound/sound source (trống + sóng), loud/quiet (sóng to/nhỏ, khoảng cách), near/far away (trẻ gần/xa cái trống), stretch/compress/elastic (dây chun dài / lò xo nén / dây chun hai trạng thái), litter (rác cạnh thùng), reuse (chai thành chậu cây), recycle (thùng với ký hiệu ba mũi tên), light (mặt trời chiếu cây), water (bình tưới). Không chữ trong tranh.
Người duyệt: tác giả (agent) xem từng tranh qua ảnh chụp, ghi `reviewer: "Claude"` + `status: approved`; owner xem lại là bước thủ công trong `acceptance.md` (owner cho phép làm theo đề xuất, 2026-12-24).
*Thay thế:* chép code vẽ sang file mới — trùng lặp; mở rộng `mock-art.ts` — trộn hai nguồn dữ liệu khác nhau vào một script.

**D8 — So giao diện bằng màn tương ứng PHASE-3.**
Thêm vào `SCREENS` của `compare-screens.mjs`: `wg-banner` (Learn có banner ↔ PHASE-3 practice garden), `wg-lessons` (↔ danh sách bài PHASE-3), `wg-learn` (↔ thẻ oral PHASE-3), `wg-play-picture` (↔ thẻ choice PHASE-3), `wg-results` (↔ kết quả luyện tập PHASE-3). So để khớp token, khoảng cách, trạng thái hover/pressed (`--probe`); khác biệt về nội dung là chủ ý.

**D9 — Ngoại lệ tiếng Việt.**
Chỉ `Words.tsx` (thẻ Learn) đọc `vi`. Test e2e quét chữ mọi thẻ Play/Check không có ký tự tiếng Việt có dấu. CLAUDE.md Hard rules: "All UI text is English … except the Vietnamese meaning on Word Garden Learn cards (verbatim from the booklet, `lang="vi"`, never read aloud; owner 2026-12-24)".

## Risks / Trade-offs

- [Tranh tự vẽ sai nghĩa hoặc nhập nhằng (ví dụ "dull" vs "smooth")] → `alsoShows` trong registry + kiểm build; agent xem từng tranh; owner xem lại trong `acceptance.md`.
- [Thẻ (b) cần giọng máy; iPad không có giọng tiếng Anh thì trò không chơi được] → thẻ vẫn trả lời được (Skip), banner/Check vẫn có trò khác; Device check đã có mục English voice.
- [Tách `art-kit.ts` làm đổi tranh Mock 3–7] → bắt buộc `git diff --exit-code` sau khi chạy lại `mock-art.ts`; `asset-manifest` SHA-256 không đổi.
- [`PracticeResults`/`PracticeCard` có nhánh giả định `lessons` (cardRange, scienceTalk, testLinks)] → nhánh `mode === 'words'` trước các nhánh đó; test đơn vị cho record và e2e mở kết quả.
- [Mã vòng `words-` va chạm với kiểm `testId.startsWith('practice-')` ở nơi khác] → tìm mọi `startsWith('practice-')`/`areaOf` khi làm, thêm nhánh `words-`.
- [Bài Recycling chỉ ba từ, trò (a) luôn cùng ba phương án] → chấp nhận; đúng dữ liệu.

## Migration Plan

Không có dữ liệu cũ cần chuyển. Phát hành bằng push lên `main` (auto-deploy). Rollback: revert commit. Record `mode: 'words'` còn trên thiết bị: bản cũ đọc chúng trong My results như lượt luyện tập có `cards` nhưng không có `cardRange`. Khi làm phải kiểm My results của bản hiện tại với record không `cardRange` (không được lỗi); nếu bản cũ lỗi, rollback phải giữ lại một bản vá nhỏ bỏ qua `mode: 'words'` trong `listAttempts` thay vì revert hẳn.
