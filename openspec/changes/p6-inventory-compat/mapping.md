# Mapping PHASE-6 §8 → mã nguồn thật (mốc 6.0)

Đối chiếu ngày 20/12/2026 trên `main` (sau `c1ec134`). Codebase phẳng (`src/*.ts`, `src/screens/*.tsx`), không router (màn hình là union `Screen` trong `src/App.tsx`), không thư mục `features/`. Vì vậy mọi module Phase 6 đặt dưới **`src/speaking/`** (thay cho `src/features/speaking/coach/…` của §8), màn hình đặt cạnh các màn cũ ở `src/screens/Coach*.tsx`. Tài liệu kỹ thuật §8 đặt ở `docs/phase6/` → nằm trong thư mục change tương ứng (`docs/` bị gitignore vì chứa tài liệu gốc riêng tư).

Không cài hay cập nhật dependency ở mốc này (`npm ls --depth=0` ở `baseline.md`).

## 1. Module §8 → đường dẫn

| Module §8 | Đường dẫn thật | Change tạo | Trạng thái 6.0 |
|---|---|---|---|
| `coach/contracts.ts` | `src/speaking/contracts.ts` | p6-inventory-compat | **có** (kiểu §7.1 + giao diện §8) |
| (inventory, §4.1) | `src/speaking/inventory.ts` | p6-inventory-compat | **có** |
| (feature flag, §1.3) | `src/speaking/flag.ts` + `src/speaking/policy.json` | p6-inventory-compat | **có** (`enabled: false`) |
| `.../audio/capture.ts` | `src/speaking/audio/capture.ts` | p6-audio-recorder | dành chỗ |
| `.../audio/prepare.ts` | `src/speaking/audio/prepare.ts` | p6-audio-recorder | dành chỗ |
| `.../asr/modelManifest.ts` | `src/speaking/asr/modelManifest.ts` | p6-model-spike / p6-local-inference | dành chỗ |
| `.../asr/modelCache.ts` | `src/speaking/asr/modelCache.ts` | p6-local-inference | dành chỗ |
| `.../asr/asr.worker.ts` | `src/speaking/asr/asr.worker.ts` | p6-local-inference | dành chỗ |
| `.../asr/asrClient.ts` | `src/speaking/asr/asrClient.ts` | p6-local-inference | dành chỗ |
| `.../assessment/normalize.ts` | `src/speaking/assessment/normalize.ts` | p6-coverage-evaluation | dành chỗ |
| `.../assessment/rubrics.ts` | `src/speaking/assessment/rubrics.ts` | p6-coverage-evaluation | dành chỗ |
| `.../assessment/evaluate.ts` | `src/speaking/assessment/evaluate.ts` | p6-coverage-evaluation | dành chỗ |
| `.../assessment/policy.ts` | `src/speaking/assessment/policy.ts` (đọc `src/speaking/policy.json`) | p6-coverage-evaluation | dành chỗ |
| `.../game/coachController.ts` | `src/speaking/game/coachController.ts` | p6-coach-ui-games | dành chỗ |
| `.../game/CoachCard + Feedback` | `src/screens/Coach*.tsx` (React 19, cùng kiểu `src/screens/Practice.tsx`) | p6-coach-ui-games | dành chỗ |
| `.../storage/speakingAdapter.ts` | `src/speaking/speakingAdapter.ts` (placeholder trong bộ nhớ ở 6.0; nối `src/storage.ts` ở 6.5–6.6) | p6-inventory-compat → p6-coach-ui-games | **placeholder** |
| `.../reports/speakingMetrics.ts` | `src/speaking/reports/speakingMetrics.ts` | p6-history-parent-hub | dành chỗ |
| `.../content/speaking-rubrics.*` | `src/content/speaking-rubrics.json` (kiểm khi build như `checkContent`) | p6-coverage-evaluation | dành chỗ |
| `public/models/speaking/<revision>/` | `public/models/speaking/<revision>/` (tải khi build có SHA-256, liệt kê trong `dist/asset-manifest.json`) | p6-model-spike / p6-local-inference | dành chỗ |
| `tests/speaking/` | Vitest: `src/speaking/**/*.test.ts` (cạnh mã, như toàn repo); Playwright: `e2e/*.spec.ts`, fixture `e2e/fixtures/` | mọi change | **có** (`inventory`, `contracts`, `speakingAdapter`, `flag` test; `e2e/coach-flag.spec.ts`) |
| `docs/phase6/` | `openspec/changes/p6-*/` (mapping, baseline, benchmark, coverage, QA, privacy) | mọi change | **có** (tệp này + `baseline.md`) |

Mỗi hàng §8 có một đường dẫn. Thư mục con chỉ được tạo khi change sở hữu nó cần (không tạo file rỗng "cho sau").

## 2. Điểm tích hợp thật

| Điểm | File | Ghi chú cho Phase 6 |
|---|---|---|
| Router | `src/App.tsx` (`type Screen = 'welcome' \| 'players' \| … \| 'report'`, state `screen`) | Coach thêm giá trị `Screen` mới; flag Off → không có lối vào |
| Store | `src/storage.ts` (`PREFIX = 'hk1:v1:'`, `createStore`, revision đa tab, `quarantine`, `discard`, `probeStorage`) | `speakingAdapter` ghi qua `store.write` (một lần, không ghi đè) |
| Hồ sơ | `src/profiles.ts` (`Profile`, `newId`, `normalizeName`) | consent theo hồ sơ ở `hk1:v1:{profileId}:coach` |
| Practice round | `src/content/practice.ts` (`lessons`, `practiceRound`, `bankIds`), `src/session.ts` (`OralLog`, `Rater`, `outcome`), `src/attempts.ts` (`AttemptRecord.cards`) | 27 deck Speaking = nguồn của inventory |
| Thẻ nói | `src/screens/Practice.tsx` → `Spoken` (dòng ~424; Self/Parent: On my own / With help / Needs practice / Not assessed / Skipped) | Coach là đường thứ ba, không đổi `Spoken` |
| Garden Quest | `src/quest.ts`, `src/content/quest.json` (chặng 7, 9 thẻ Speaking), `src/screens/Quest.tsx`, `src/screens/Stage.tsx` | `inQuest` trong inventory |
| Review | `src/review.ts`, `src/evidence.ts` (`ItemEvent`, `ReviewRecord`), `src/screens/Review.tsx` | AI evidence riêng ở 6.6 |
| Thưởng | `src/rewards.ts` (`gardenOf`), `src/screens/MyGarden.tsx` | idempotent ở 6.6 |
| Backup | `src/backup.ts` (`checkBackup` = bộ đọc, `exportBackup`, `applyRestore`, `schemaVersion: 1`), `src/screens/Backup.tsx` | v2 ở 6.6; fixture v1: `e2e/fixtures/p6-baseline-backup.json` |
| Log | `src/log.ts` (`hk1:v1:log`, `LogCode`) | mã lỗi micro/model thêm ở 6.2–6.3, không nội dung lời nói |
| Today | `src/today.ts`, `src/screens/Today.tsx` | không đổi ở MVP trừ khi PHASE-6.html có |
| Parent Hub | `src/screens/ParentHub.tsx` (`Section`, `HubShell`) | mục Setup (6.3), Speaking report (6.6) |
| Settings | `src/settings.ts` (`hk1:v1:settings`, theo trình duyệt) | consent **không** ở đây (theo hồ sơ) |
| Service worker | `public/sw.js`, `src/offline.ts`, `scripts/build-offline.mjs` (`dist/asset-manifest.json`) | gói model là cache riêng, chỉ khi phụ huynh bấm tải |
| CSP | `vite.config.ts` (meta chỉ khi build) | worker/WASM ở 6.3 |
| Host | `deploy/nginx.conf`, `deploy/headers.conf`, `deploy/README.md`, `scripts/deploy.sh`, `scripts/auto-deploy.sh` | `Permissions-Policy: microphone=(self)` ở 6.3 |
| Đối chiếu thiết kế | `scripts/compare-screens.mjs` (`npm run compare`) | thêm màn Coach vào `SCREENS` ở 6.5 |
| Cổng phát hành | `scripts/release-check.sh` (`npm run release-check`) | có bước checksum tài liệu (mục 4) |

## 3. Lệnh test cụ thể

| Mục đích | Lệnh |
|---|---|
| Unit (Vitest, mọi `src/**/*.test.ts`) | `npm test` |
| Unit của Phase 6 | `npx vitest run src/speaking` |
| Kiểu | `npx tsc -b` |
| Build (= test + tsc + vite build + asset manifest) | `npm run build` |
| E2E (chromium + webkit trên dev :5173, offline trên preview :4173) | `npx playwright test` (= `npm run e2e`) |
| E2E flag Off | `npx playwright test e2e/coach-flag.spec.ts` |
| Cổng phát hành (build, dist, CSP, Playwright, OpenSpec, checksum tài liệu) | `npm run release-check` |
| OpenSpec | `openspec validate --all --strict` |
| So giao diện | `npm run build && npx vite preview --port 4174` rồi `APP_URL=http://localhost:4174 npm run compare -- <screen…>` |
| Live | `scripts/deploy.sh --check https://junior-elearning.thanhvu.work` |

## 4. Checksum tài liệu Phase 1–5

Phase 6 không sửa các tệp này (PHASE-6 §1). `scripts/release-check.sh` so SHA-256 bên dưới với `docs/` (bỏ qua khi máy không có `docs/`). Định dạng như `shasum -a 256`.

<!-- docs-checksums:begin -->
```
3fda6aed3eeeb230287a7ea41e6228566a0de1889116bf2514f5d0bf982a2ae7  docs/PLAN.md
cb292720be402a2a926e1c8bf5abdc6d0a24ebae7b04f99b8a326fe6a7cb3f6e  docs/PHASE-1.md
ef4cf8e995912ba3e01f9f5b0eaeb1bc88e285f3d89913f4059c383bfdbdda78  docs/PHASE-2.md
1b81d67957178370990b0b153405988f3ba9a55ca074f18d48ea85946a3ac186  docs/PHASE-3.md
0e2cc961e254dbbb336f7a197c9cef59ed0764c8222022e9f8b17a67d8a5832b  docs/PHASE-4.md
e2adf8ca1c19c7c8b46afbd641ff0d2d192e50b300b74bf27645b01d9f42f19c  docs/PHASE-5.md
394ed4667d4d49c67ebaa3fc26cc2278fa58910538ee9ce2c99421cad2a3f5ea  docs/PHASE-1.html
73b36a1dd4009663ef59b8aade5b28c46afe61ea85ce1463295087ac5eb0c690  docs/PHASE-2.html
27f85a17cce123aec973575588bded310dd4cb3f283cfb7e3d2aa25ecb2c0080  docs/PHASE-3.html
7ae2372135810695ca00db3243534e3d5394ccd50e86b0d3646b20d7a60b2756  docs/PHASE-4.html
d74b8bddfa66c9552c8591f9a57be877befddfcac398749e06e47807b1b20d80  docs/PHASE-5.html
```
<!-- docs-checksums:end -->

## 5. Cần duyệt

### P4R-05 (thẻ thiếu so với PHASE-3.html)

**Bằng chứng.**
- `docs/PHASE-3.html`, mảng `decks`, mục `"code": "P4R"` (byte ≈ 11 070 034): năm thẻ; thẻ thứ năm `{"q": "Ask a new question about an animal.", "a": "Is it a cow? No, it isn’t.", "pic": "", "id": "P4R-05"}`; `"ranges": [[0, 5]]` (một vòng 5 thẻ).
- `docs/1A Semester 1 Speaking Revision.docx` (`word/document.xml`): mục "Mini speaking activities" có ba hoạt động (Food shop, Mime a hobby, My day); cuối bảng "4. Ask and answer – Sentence patterns" có dòng "Make your own questions. / Change the food, action, animal or object. Practise both yes and no answers."; bảng có hàng "Is it a cow? | Yes, it is. / No, it isn’t.".
- Phase 3 (`openspec/changes/archive/2026-12-19-p3-practice-banks/design.md` D10) đã bỏ thẻ này: "ba hoạt động mini + 'Make your own questions…' nguyên văn; nguyên mẫu tự tách thêm 'Ask a new question about an animal.'" → app có 4 thẻ P4R, tổng Speaking 319.

**Kết luận.** P4R-05 dựng được từ nguồn mà không bịa: hoạt động "đổi con vật" có trong dòng "Change the food, action, animal or object. Practise both yes and no answers."; câu mẫu "Is it a cow? Yes, it is. / No, it isn’t." là hàng nguyên văn của bảng (lấy từ ngân hàng `speaking.patterns`, không chép lại chữ); lời nhắc "Ask a new question about an animal." là câu cố định nguyên văn của thiết kế đã duyệt (PHASE-3.html), cùng loại với các lời nhắc cố định khác ("Look and say the word.", "What colour is it?"). Không gắn tranh (nguyên mẫu `pic: ""`; gắn tranh bò sẽ thành câu đúng/sai theo tranh). Theo luật của chủ dự án "không tự ý bỏ gì của thiết kế", thẻ được **thêm** (commit riêng "Add the missing Speaking card P4R-05"): Speaking 320 = baseline PHASE-6 §4.1, `baselineDiff()` rỗng. Câu mẫu giữ cả "Yes" và "No" như nguồn ("Practise both yes and no answers"), khác nguyên mẫu (chỉ "No, it isn’t.") theo đúng quy ước D10 "P4 câu mẫu nguyên văn". Phụ huynh có thể bỏ lại bằng cách revert commit đó.

**Sau khi thêm.** 320 id Speaking của app trùng, đúng thứ tự, với 320 id trong mảng `decks` của PHASE-3.html (đối chiếu một lần bằng script trên `docs/`; test không đọc `docs/`). `baselineDiff()` = `[]`.
