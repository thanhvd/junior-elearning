# Design

## Context

Xem proposal.md và quyết định chung trong `openspec/changes/archive/2026-12-21-mt37-compiler/design.md` ("Quyết định khi áp" 1–34, mục "Verify"; bản đồ plan: `plan-map.md` cạnh tệp đó; kiểm kê: `content-authoring/mock-tests/inventory.md`). Compiler, schema, validator đã có. Không có HTML design cho plan này: giao diện chuẩn là các màn hiện có (Tests.tsx `.testbook`, hộp Get ready `Ready.tsx`, Stage, `PracticeCard`/`Spoken` của chặng 7 Garden Quest, `Results`/`PracticeResults`, `History`) và các prototype PHASE-2/4/5 mà chúng khớp.

Điểm code đã đọc:
- `Tests.tsx` render `tests.slice(1)` với `COVERS` chỉ cho M1/M2 → giữ, thêm khu mới bên dưới.
- `App.tsx`: `contentOf(id)` = `tests.find` → `rounds` → quest; `openStage` → `setReady` cho mọi Content khác Discovery Garden; `tryAgain`, `startRound(id, parent, mode)`; màn `play` dùng `PracticeCard` khi `draft.practice`; `describe(d)` cho Today.
- `session.ts` `createDraft`: `'cards' in content` → `practice` với `rater: content.quest ? 'parent' : 'self'`.
- `Practice.tsx` `Spoken`: `split` (bố cục chặng Quest), `fixed` ("Rated by Parent"), nút "Show an example" khi chưa có `log.example`.
- `Results.tsx`: "Practise this skill" khi `testLinks[g.id]`; `History` nhận `Listed[]`.
- `build-offline.mjs` quét literal `/content/…` trong `src/**` → mọi đường dẫn tranh/MP3 phải là literal trong JSON sinh ra (compiler ghi đường dẫn đầy đủ).

## Goals / Non-Goals

**Goals:** bộ 3 hoàn chỉnh và duyệt; pipeline tranh + TTS chốt; registry + toàn bộ UI của plan §6.1; oral; test e2e đầy đủ cho bộ 3.

**Non-Goals:** bộ 4–7; Device check nhiều track; versioning v2; offline/backup ngoài kiểm hồi quy (ở `mt37-packs-4-7`).

## Decisions

### D1. Spike tranh trước khi dựng hàng loạt
`scripts/mock-art.ts` (chạy bằng `node`, không dependency): thư viện bộ phận (người: đầu/tóc/áo/quần, tư thế đứng/ngồi/chạy/nhảy/vẫy; đạo cụ cỡ lớn: sách mở, bút chì + giấy có dòng kẻ, bút màu + tranh màu, bóng, bàn, ghế, cửa sổ…; đồ vật L2 vùng tô trung tính) → SVG từ `content-authoring/mock-tests/scenes/m3-*.json`. Mỗi entity có `id` fact, `bbox` → `at`/`tag` vùng chạm theo tỉ lệ 0..1. Spike đầu: cảnh L1 M3; soát ở 1280 và 390 + zoom 2×; nếu hai hành động khó phân biệt → sửa đạo cụ trước khi làm cảnh khác. Ghi kết quả spike vào cuối tasks.md.

### D2. TTS: `tools/mock-audio/`
`package.json` riêng (`kokoro-js` 1.2.1 exact, lockfile), `make.mjs <pack>`: đọc `content-authoring/mock-tests/listening/m3-l{1,2}.json` (dòng: voice `bf_emma`/`bm_george`, text, factIds, pauseAfterSec), sinh WAV từng dòng, chèn im lặng bằng ffmpeg `apad`, ghép, `-ac 1 -ar 24000 -c:a libmp3lame -b:a 64k`, ghi `public/content/mock-tests/v1/m3/listen-{1,2}.mp3` và dòng `content-authoring/mock-tests/listening/tracks.json` (sha256, duration, voice, `tool: kokoro-js@1.2.1 + Kokoro-82M-v1.0-ONNX@1939ad2a`, `licence: Apache-2.0`, sceneVersion, scriptVersion, reviewer: null). Kiểm ngược: Whisper tiny.en có sẵn trong `public/models/` (hoặc qua `@huggingface/transformers` của repo) chép lại từng track, so với kịch bản (WER báo cáo trong `review-m3.md`); đo `volumedetect` (max < −1 dB). Kịch bản: intro → example → 5 lượt → lặp các lượt → kết thúc, câu theo mẫu nguồn ("What is she wearing?", "Where is …?", "What's he doing?", "Can you see …?"), mỗi câu mô tả liên kết fact. Mục tiêu 3–5 phút/track kể cả thời gian trả lời. `tools/mock-audio/node_modules/` vào `.gitignore`.

### D3. Registry
`src/content/mock-tests/packs.json`: `[{ pack: 'm3', n: 3, title: 'School Day', english: 'mock-test-3-english', science: 'mock-test-3-science', oral: 'mock-test-3-oral', art: <chỉ số gameArt>, released: true }]`. `index.ts` thêm `packs`, `packTests` (English + Science), `oralExams` (OralExam), `allTests = [...tests, ...packTests]`. `App.contentOf` tìm `allTests` → `oralExams` → `rounds` → quest. `evidence.ts` dùng `allTests`. Title Content: "Mock Test 3 · English" / "· Science" / "· Speaking" (Today/History/Results dùng title sẵn có).

### D4. Oral trên màn `play`
`createDraft`: `rater: content.quest || 'pack' in content ? 'parent' : 'self'`. `PracticeCard`: `exam = 'pack' in round` → tiêu đề "Mock Test 3 · Speaking · Card i/9", heading `round.headings[i]`, nút về "Back" về panel bộ; `Spoken` thêm prop `exam` (ẩn "Show an example", mẫu chỉ hiện khi `level` đã có; `split` + `fixed`). Nút cuối "Finish speaking". `PracticeResults` cho record oral: "You finished Speaking!", đếm mức, mỗi thẻ chưa `own` có "Practise this" → `links.json[M3.O{k}]`, nút chính "Back to Mock Test 3". Loại oral khỏi: `progressOf` (chỉ thẻ thuộc `lessons` — thêm test), `reviewQueue` (`src/review.ts`: bỏ record có testId oral), Today plan (`planOf` không gợi ý bộ đề; `describe` vẫn cho "Continue"), rewards (chỉ quest).

### D5. Tổng quan kết quả của bộ
Màn `pack-results` trong `src/screens/MockPack.tsx`: thẻ `.card` như Results, tiêu đề "Mock Test 3 · School Day · Results", ba dòng `.person`-style như Check answers: tên phần, ngày giờ en-GB lượt mới nhất (`listAttempts`), điểm theo phần từ `record.score.sections` (English, Science) hoặc đếm mức (oral), nút "Open" → `showRound(attemptId, 'pack')`, "Other tries" → My results lọc theo testId; dòng chú thích "Each part is a separate try. Scores are not added up."; nút "Back to Mock Test 3". `RETURN` trong App thêm `pack: 'Back to Mock Test 3'`.

### D6. Compare (không có prototype riêng → so với màn gần nhất)
| Screen | proto (gần nhất) | app |
|---|---|---|
| `mt37-tests` | PHASE-2 kệ đề sau đăng nhập | Practice Tests cuộn tới "New mock tests" |
| `mt37-pack` | `tests-ready` (hộp thoại) | panel Mock Test 3 |
| `mt37-english-ready` | `tests-ready` | Get ready của English M3 |
| `mt37-science-ready` | `tests-ready-mini` | Get ready Science M3 |
| `mt37-stage-l1` | `test-m1-listening` | M3 L1 |
| `mt37-stage-r7` | `test-m1-reading` | M3 R7 |
| `mt37-oral` | `quest-speaking` (PHASE-4) | thẻ O1 chưa chấm |
| `mt37-oral-rated` | `quest-speaking` sau khi chấm | thẻ O1 đã chấm |
| `mt37-results` | `result-mini` | kết quả English M3 |
| `mt37-oral-results` | `practice-result` | kết quả oral M3 |
| `mt37-pack-results` | `result-mini` | tổng quan bộ |
Probe: card, dialog, `.testbook`, `.action`, `.flat`, `.ghost`, `.chip` ở rest/hover/pressed/focus — phải trùng màn gần nhất (cùng class, cùng token). Độ lệch bố cục (ba dòng phần, khu mới) là nội dung mới, không phải lệch style.

### UI inventory (plan §6.1–§6.3)

| # | Phần tử / trạng thái | Chữ (en-GB) | Task |
|---|---|---|---|
| U1 | Tiêu đề khu dưới 3 thẻ gốc | kicker "Term 1 · More practice", h3 "New mock tests" | 5.1 |
| U2 | Thẻ bộ (`.testbook`) ×5 (bộ 3 trong change này, 4–7 khi phát hành) | "Mock Test 3 · School Day" … "Mock Test 7 · Little Explorers"; kicker "English · Science · Speaking"; small "x of 3 parts finished"; CTA "Choose a part" + mũi tên | 5.1, `mt37-packs-4-7` 2.4 |
| U3 | Bìa trang trí | tranh inline `gameArt`, `aria-hidden` | 5.1 |
| U4 | Panel chọn phần (dialog như Get ready) | h2 "Mock Test 3 · School Day"; nút "Close" | 5.2 |
| U5 | Dòng English | "English · 48 questions · 40 min or no timer"; khi dở "x/48 answered · n min left" | 5.2 |
| U6 | Dòng Science | "Science · 30 questions · No timer"; khi dở "x/30 answered" | 5.2 |
| U7 | Dòng Speaking | "Speaking · 9 cards · With a grown-up"; khi dở "x/9 done" | 5.2 |
| U8 | Trạng thái từng dòng | "Not started" / "In progress" / "Finished" (chip trạng thái như Device check `.state`) | 5.2 |
| U9 | Nút từng dòng | English/Science "Get ready" · "Continue"; Speaking "Start" · "Continue"; "Results" khi có lượt nộp | 5.2 |
| U10 | Dòng tổng | "x of 3 parts finished" (không phải điểm) | 5.2 |
| U11 | Lối tổng quan | "See pack results" (khi ≥1 phần nộp) | 5.4 |
| U12 | Readiness English | Get ready sẵn có: "With timer · 40 min" / "No timer", "Test my sound", "Start test" | 5.3 |
| U13 | Science vào | Get ready sẵn có không chế độ, "Start test" | 5.3 |
| U14 | Màn làm bài | Stage sẵn có, nút về "Home" về panel bộ (areaOf → tests + mở lại panel) | 5.3 |
| U15 | Lỗi media | trạng thái audioIssue sẵn có, không chấm sai | 5.3 (test) |
| U16 | Thẻ oral | header "Mock Test 3 · Speaking · Card i/9", heading slot ("About me" …), task trái, phải "With a grown-up", không "Show an example", "For grown-ups" (rubric), mức "On my own/With help/Needs practice/Not assessed", "Skip", "Rated by Parent", "Finish speaking" | 6.1 |
| U17 | Kết quả English/Science | Results sẵn có (Listening/Reading & Writing; Living things/Sound/Materials; wrong/blank; "Practise this skill"); nút chính "Back to Mock Test 3" | 5.5 |
| U18 | Kết quả oral | "You finished Speaking!", đếm mức, từng thẻ + "Rated by Parent", "Practise this", "Practise speaking" (Coach chỉ luyện, khi Coach bật) | 6.2 |
| U19 | Tổng quan bộ | "Mock Test 3 · School Day · Results"; ba dòng (ngày giờ, điểm phần / "Not started"), "Open", "Other tries", chú thích "Each part is a separate try. Scores are not added up.", "Back to Mock Test 3" | 5.4 |
| U20 | My results | dòng "Mock Test 3 · English/Science/Speaking", bộ lọc theo bộ | 5.6 |
| U21 | Today | "Continue" cho phần dở dùng title Content | 5.6 |
| U22 | Bố cục | lưới như `.testgrid` (3/2/1 cột ở 1280/820/390), panel xếp dọc ở ≤ 480 px, đích ≥ 48 px, Esc đóng, focus về thẻ, reduced motion, Extra large text | 5.7 |

Không có lệch so với design (không có design HTML; mọi phần tử dùng thành phần sẵn có).

## Risks / Trade-offs

- [Giọng TTS nghe máy] → pilot 2 track, phụ huynh nghe thử (task thủ công 3.4); nếu không đạt: thử `bf_isabella`/`bm_fable`, rồi tự thu âm.
- [Cảnh SVG khó phân biệt] → spike D1 + soát zoom 2×, chỉnh đạo cụ trước.
- [Oral lẫn vào thống kê luyện tập] → test riêng cho `progressOf`, `reviewQueue`, Today, rewards.
- [Kích thước] → đo `dist/content` trước/sau, mục tiêu bộ 3 ≤ 6 MiB.

## Migration Plan

Không đổi dữ liệu cũ; bộ 3 chỉ thêm testId mới. Chưa vào main (nhánh `mt37`).
