# Design

## Context

- Sau 6.0–6.6: Coach đầy đủ sau flag; `policy.json` `enabled: false`, cohorts mức `pilot` (tổng hợp); test tự động phủ phần lớn A/B/C/D; ảnh thiết kế + inventory + lệch L1–L16.
- Cách Phase 5 làm cổng phát hành: `p5-release-gate/acceptance.md` (bảng ca, cột evidence, mục thủ công ký sau), `npm run release-check`, `deploy.sh --check`.
- Gia đình dùng iPad (Safari) — đã pass ở Phase 5; máy dev macOS Chrome/Safari.

## Goals / Non-Goals

**Goals:** mỗi ca có actual + evidence thật; số đo có mẫu số; phát hành an toàn, tắt được ngay.

**Non-Goals:** chứng nhận độ chính xác phổ quát (§11.1: "chỉ dùng trong gia đình"); 6.8.

## Decisions

### D1. Ba loại dòng trong `acceptance.md`

`auto` (test chạy trong `npm run e2e`/`npm test`, evidence = tên test + output), `auto-synthetic` (chạy trên fixture tổng hợp; đạt ở đây **không** thay dòng giọng thật), `manual` (thiết bị thật/bé/phụ huynh; ký sau, ghi ngày). Một ca có thể có cả hai dòng (vd A04 Chromium tự động + Safari iPad thủ công). Không dòng nào ghi Pass khi chưa chạy.

### D2. Kiểm mạng toàn luồng

`e2e/coach-release.spec.ts` (build `VITE_COACH=1`, model thật nếu có, không thì seam giả chỉ cho phần UI): ghi mọi request từ mở app → bật Coach → tải model → vòng 5 thẻ → báo cáo → backup; khẳng định: mọi URL cùng origin; không request nào có body (POST/PUT) ngoài không có; không query string chứa profileId/tên; không request trong lúc thu/nhận dạng. Kèm kiểm `localStorage` (không khóa có giá trị > 64 KB, không `data:audio`, không `blob:`, không chữ thô khi tắt lưu chữ), Cache Storage (chỉ `le-shell-*`, `le-content`, `le-model-*`, `le-speaking-*`), tệp backup (D6 của 6.6).

### D3. 20 thẻ liên tiếp

Cùng spec: 20 thẻ (seam giả + một số thẻ model thật nếu có), sau mỗi thẻ kiểm: không track micro nào `live` khi đã rời thẻ (stub `getUserMedia` đếm), số worker ≤ 1 (đếm `Worker` constructor), không object URL chưa revoke (đếm create/revoke), heap tăng < ngưỡng ghi lại. Đổi model, tắt Coach giữa chừng, xoá cache model giữa chừng (D05) → không treo, dữ liệu học còn.

### D4. Benchmark held-out và quyết định cohort

- Tổng hợp: chạy tập held-out của `fixtures/voice/utterances.json` qua pipeline thật + bộ chấm; báo precision verified, false rejection, coverage, latency theo họ/model/runtime/thiết bị, có mẫu số và số bị loại (§11.1 "Cách chạy benchmark").
- Giọng thật (thủ công): 60–100 câu khác nhau, có đồng ý của gia đình, phát/ghi cục bộ, không commit; người duyệt gán nhãn kín trước khi chạy; tách dev/held-out; báo như trên. Mẫu ít hoặc thiếu ca sai → ghi "pilot insufficient".
- Quyết định: họ đạt (precision ≥ 95%, false rejection ≤ 5%, coverage ≥ 80%, 0 verified trên im lặng/ồn) trên giọng thật → cohort `evidence: "family"`, có thể thêm `retry` nếu false rejection đạt; họ không đạt → bỏ khỏi cohorts (thành uncertain/manual). Không hạ ngưỡng.

### D5. Rollout

1. `policy.json` `enabled: true` (consent mọi hồ sơ vẫn Off → không ai thấy CTA AI), version `1.1.0-rc.1`, push → auto-deploy, `deploy.sh --check` PASS.
2. Phụ huynh bật Coach cho một hồ sơ, tải model đã benchmark cho iPad, giữ Speak together.
3. Pilot 3–7 ngày, mỗi ngày một vòng 5–8 thẻ luân phiên màu/số, từ, tranh, hỏi đáp, Science; nhật ký `pilot-log.md` (câu bị hiểu sai, số lần thử lại, thời gian chờ, chỗ phản hồi khó hiểu); không ép bé.
4. Sửa blocker/critical; cập nhật policy/manifest; ghi chú phát hành.
5. Rollback: `enabled: false` + push (hoặc bỏ cohort của một họ); dữ liệu đã ghi vẫn còn: mục Hub Speaking ẩn khi flag tắt, bản ghi nằm yên trong localStorage và đi theo backup, hiện lại khi bật; các màn Phase 1–5 không đọc chúng nên không đổi. Không bao giờ rollback bằng xoá localStorage.

## Risks / Trade-offs

- [Không đủ câu giọng bé có đồng ý] → ghi "pilot insufficient", chỉ giữ cohort họ câu đóng nếu số tổng hợp + quan sát pilot không có false accept; còn lại manual.
- [Pilot làm bé mệt] → không ép, dừng sớm được; ghi số ngày thực tế.

## Quyết định khi áp

### D6. Chủ dự án duyệt bật flag ngày 2026-12-20 (rollout bước 1)

Lúc đầu change này chỉ chuẩn bị (chờ 3.1/3.2, 2.2 và ký rubric). Ngày 2026-12-20 chủ dự án duyệt bật Coach trên live ngay (bước 1 của D5): `policy.json` `enabled: true`, `package.json` `1.1.0-rc.1`, `deploy/README.md` "Release Phase 6 — Speaking Coach" (ghi chú phát hành + Stop and roll back), `CLAUDE.md` Status/Privacy. Đồng ý theo hồ sơ vẫn Off cho mọi người chơi, nên không bé nào thấy nút AI hay hộp xin micro tới khi người lớn bật cho hồ sơ đó; các bước 2–5 (bật cho một hồ sơ, pilot, sửa lỗi, diễn tập rollback) vẫn thủ công và chờ 3.1/3.2, 2.2, ký rubric (`openspec/changes/archive/2026-12-20-p6-coverage-evaluation/review.md` §3). Giữ test hành vi flag Off (rollback một commit): `?coach=0` trên dev server (chỉ `import.meta.env.DEV`, bị bỏ khỏi build) cho `e2e/coach-flag.spec.ts` (Chromium + WebKit, cùng fixture màn hình như trước); `offline-prod` chạy bản deploy (giờ flag On) và khẳng định thêm không có lời gọi micro nào trước khi bấm. Không thêm `VITE_COACH=0`: release-check/deploy.sh vẫn từ chối mọi `VITE_COACH` và `VITE_COACH_FAKE`.

### D7. Cohort sau benchmark held-out tổng hợp (task 2.3): `p6-policy-3`

Chạy lại ở revision hiện tại trên Chromium WASM **và WebKit WASM** (cả hai là lớp `desktop-wasm` của cohort: Chrome và Safari trên máy dev; p6-coverage-evaluation chỉ đo Chromium): `BENCH_DIR=… node scripts/bench-speaking.mjs --only chromium-wasm --set heldout --evaluate`, rồi `--only webkit-wasm --set heldout`, rồi `--evaluate` đọc cả hai. Trên Chromium cả 7 cohort của `p6-policy-2` đạt. Trên WebKit hai cohort **không đạt** coverage ≥ 80 %: Base English · colour (decided 3/5 = 60 %) và Tiny English · number (decided 4/6 = 67 %); precision vẫn 100 % và 0 verified trên im lặng/ồn. Theo spec "Cohort tự chấm theo số đo" (họ không đạt MUST trả uncertain/manual, không hạ ngưỡng) hai cohort đó bị **bỏ**; `policyVersion` → `p6-policy-3`; 5 cohort còn lại (tiny picture, tiny language, base number, base picture, base language) đạt trên cả hai trình duyệt. Thẻ màu giờ luôn "Needs a check" (không còn cohort colour nào); số chỉ tự chấm với Base. Test: `evaluate.test.ts` › "the real policy.json (p6-policy-3…)", `coverage.test.ts` › calibration "every cohort of policy.json passes on the held-out set of its model" (giờ kiểm mọi trình duyệt có kết quả), `contracts.test.ts` › "feature flag". `coachController.test.ts` thêm một cohort thử (Base · colour) cục bộ để máy trạng thái vẫn có thẻ Verified, không phụ thuộc hiệu chỉnh sống. e2e có thẻ màu Verified trên desktop chuyển sang thẻ số/tranh hoặc "Needs a check".

Bằng chứng tổng hợp **không bao giờ** nâng cohort lên `evidence: "family"` và không mở `retry` (D4 cần giọng thật = task 2.2 thủ công); `coverage.test.ts` › "pilot level, synthetic evidence, verified/partial only" giữ điều đó. Mẫu số nhỏ (≤ 7 câu mỗi họ): mọi số ở đây là **pilot insufficient** theo §11.1. Số đo đầy đủ: `benchmark.md`.

Ghi chú độ trễ: Base English trên Chromium WASM 1 luồng (máy dev) có median ấm 2542 ms > mục tiêu 2 s (P95 2671 ms ≤ 5 s); Tiny English 1149 ms đạt. `devicePolicy` mặc định Tiny ở mọi lớp máy, Base chỉ khi phụ huynh chọn. WebKit tương tự (Base 2506 ms, Tiny 1118 ms). Độ trễ không phải ngưỡng cohort (D4) nên các cohort Base còn lại giữ nguyên; ghi "Fail (Base, median)" ở §2 và để chủ dự án quyết khi có số iPad (3.1).

### D8. `--set heldout` chạy cả bộ quality; `--evaluate`

Im lặng/ồn là một điều kiện của quyết định held-out (D4), nên `bench/speaking.ts` chạy thêm bộ `quality` khi `set=heldout`. `scripts/bench-speaking.mjs --evaluate` chạy `src/speaking/coverage.test.ts` (cùng `calibrate()` với rubric và policy thật, không viết lại) trên kết quả Chromium WASM và ghi bảng vào `--out`; `BENCH_DIR` chọn thư mục kết quả (Playwright xoá `test-results/`). Báo cáo có thêm dòng tổng held-out và độ trễ.

### D9. release-check: coverage ghi ra tệp tạm

`COVERAGE_REPORT=1` vốn ghi đè `coverage.md` đã archive của p6-coverage-evaluation. Thêm `COVERAGE_OUT`: release-check ghi báo cáo vào tệp tạm, kiểm dòng "320 items (inventory 320; baseline diff: none), 15/15 PC, 207/207 PW", rồi xoá. `policy.json` kiểm hai lớp: `parsePolicy` trong `contracts.test.ts` (chạy cùng bước) và một kiểm nhanh bằng node (model trong lock, device có trong `devicePolicy`, `allow` hợp lệ). `deploy.sh --check` vốn đã có dòng model (type, size, immutable, noindex), CSP worker và `Permissions-Policy`, nên `-- --live` chỉ cần chạy nó (không lặp).

### D10. "Needs a check": ô của prototype và chỉ số §7.3

Ô "Needs a check" ở đầu Speaking report giữ đúng `counts()` của prototype (mọi thẻ uncertain/Parent check, kể cả thẻ người lớn đã chấm). Chỉ số §7.3 trong "All speaking measures" bỏ thẻ đã chấm, nên hai số có thể khác nhau dưới cùng một tên. Đổi nhãn chỉ số thành "Needs a check, not marked yet" (bảng chỉ số không có trong prototype, nên không lệch thiết kế); test `speakingMetrics.test.ts` › C04 khẳng định ô vẫn đếm còn chỉ số thì không.

### D11. `e2e/coach-release.spec.ts`

Dùng lại `coach-helpers.ts` (FAKE seam, micro tổng hợp, `openCoach`, `speak`) và `voice.ts` (`havePack`, `tiny`); thêm một init script đếm track micro (bọc micro tổng hợp), `Worker` tạo/kết thúc, object URL tạo/thu hồi. Ca 1 (Chromium + WebKit): 20 thẻ qua 4 trò, tắt Coach ở Setup khi đang thu thẻ 12 (track dừng, 0 worker, 11 lần nói và 2 vòng còn nguyên), bật lại, tiếp thẻ 12 từ bản nháp; báo cáo; xuất tệp gia đình; kiểm mạng (cùng origin, chỉ GET, không body, không URL có profileId/tên/chữ đã nghe, không request nào trong lúc thu/nhận dạng), localStorage (không giá trị > 64 KB, không `data:audio`/`blob:`/base64/chữ đã nghe, không `speak-text:`), Cache Storage (chỉ `le-shell-*`, `le-content`, `le-model-*`, `le-speaking-*`); heap Chromium ghi vào annotation, ngưỡng 64 MiB. Ca 2 (Chromium, model thật Tiny English từ `public/models`, bỏ qua nếu thiếu gói): tải → 3 thẻ thật (đúng 1 worker cho warm-up và mọi lần nói) → đổi sang Base (chưa tải: worker kết thúc, thẻ thành Speak together) → về Tiny, Remove offline model giữa vòng (cache `le-model-*` hết, 0 worker, thẻ tiếp bằng Speak together, lần nói cũ còn) + kiểm mạng/bộ nhớ như ca 1.

### D12. So ảnh thiết kế (task 2.4)

44 màn `p6-*` (preview + thật + Setup + Speaking report), 1280 và 390, `--probe`, trên dev server `?coach=1` ở `14f7867`. Mọi khác biệt probe thuộc lệch đã ghi: `.brand`/`.option` 48 px (L15), Setup và Speaking report trong panel Parent Hub (L2, HP D3), "Hear myself" tắt khi không có bản thu (L20), "I heard" chỉ ở thẻ an toàn (L8), chữ thật thay chữ giả lập (L6, L10–L12), thẻ theo bank (L17). Không có phần tử nào của prototype bị bỏ ngoài các lệch đó; không cần sửa. Bundle bản deploy (flag On): entry gzip 158.77 kB + css 15.79 kB, +9.85 kB so với mốc 6.0 (< 10 kB); change này không thêm gì vào entry nên không phải tải lười Backup.

### D13. Chủ dự án duyệt archive trước các kiểm tay (2026-12-20)

Coordinator chuyển lời chủ dự án ngày 2026-12-20: archive change này ngay, chủ dự án sẽ tự làm các kiểm tay sau rồi báo lỗi. (Lời dặn gọi mục này là "D12", nhưng D12 đã là so ảnh thiết kế nên ghi thành D13.) Các task thủ công 2.2, 3.1, 3.2, 4.2, 4.3, 4.4 vẫn **chưa tick**, mỗi task có dòng "manual — owner, after archive (2026-12-20 approval)". `acceptance.md` giữ nguyên Not run / Pilot insufficient cho mọi ô thủ công và giọng thật; nó nằm trong thư mục archive của change này (CLAUDE.md, `deploy/README.md` trỏ tới).

## Verify (2026-12-20, agent verify, trên `8950a89`)

Kiểm hoài nghi bản live (flag On) mà một bé 6 tuổi dùng. Bản so: `dist/` (deploy, `vite preview` :4174) và dev server `?coach=0` (flag Off, rollback).

### Lỗi tìm được và sửa

- **V1 (thật, bé/phụ huynh thấy với consent Off):** flag On làm *mọi* người chơi thấy "Answer checked by AI · 0" trong Practice progress (cả màn "For grown-ups · Progress" mở từ Learn, và Hub) và hai khối "Speaking to practise · 0" / "Needs a check · 0" trong Review plan, kể cả người chơi chưa bao giờ được bật Coach. Lệch so với PHASE-3/5 mà không có lý do: số đó chỉ có nghĩa khi người chơi có Coach. Sửa gốc ở `src/App.tsx` (`speakingTries`): các dòng đó chỉ hiện khi flag On **và** (người lớn đã bật Coach cho người chơi đó **hoặc** người chơi đã có lần nói nào), nên tắt consent sau khi dùng vẫn thấy lịch sử. Test: `speaking-history.spec.ts` › "flag On, consent Off: Practice progress and Review plan have no AI lines; consent On adds them" (đỏ trước khi sửa, Chromium + WebKit); `offline-prod.spec.ts` trên bản deploy: Practice progress không có dòng AI, thẻ Speaking không có nút "Speak with…".
- **V2 (acceptance không trung thực):** dòng D01 ghi fixture "Extra large" nhưng không test nào chạy Coach ở Extra large. Thêm ca `coach.spec.ts` › "9.3 390×844, Extra large…" (không tràn, nút ≥ 48 px, focus ring; Chromium báo outline theo đơn vị zoom 3/1.3 px, vẽ vẫn 3 px), cập nhật evidence D01.
- **V3 (rollback không đủ):** mô phỏng rollback trong một worktree tạm (không push): `policy.json` `enabled: false` + đúng các dòng test mà `deploy/README.md` "Release Phase 6" nêu → `npm run release-check` **đỏ** ngay ở Vitest: `contracts.test.ts` › "feature flag" còn khẳng định `enabled: true` lần thứ ba trong `toMatchObject` (README không nêu). Sửa: bỏ `enabled` khỏi `toMatchObject` (dòng `expect(policy.enabled)` ngay dưới vẫn khẳng định), README nêu rõ hai dòng của test đó (`policy.enabled`, `coachEnabled('')`). Chạy lại: mọi bước release-check PASS (build + Vitest 566, dist, CSP, Speaking release "enabled false, 5 cohorts", checksum docs), Playwright 586 passed / 1 failed / 33 skipped; ca đỏ `results.spec.ts` › "layout 768x1024…" (Chromium, lúc máy nặng) chạy lại 3/3 pass, không liên quan flag (màn Phase 2); bước OpenSpec không phụ thuộc flag. `coach-flag.spec.ts`, `offline-prod.spec.ts` (bản deploy flag Off: Hub không có mục Coach) và ca mới V1 đều xanh khi flag Off. Worktree đã xoá.
- **V4 (công cụ, không phải app):** OpenSpec CLI được nâng lên 2.4.1 lúc 21:26 (Homebrew); `--strict` giờ coi cảnh báo "Requirement text is very long (> 500 characters)" là lỗi, nên `openspec validate --all --strict` (bước cuối của release-check) đỏ ở 11 requirement của 10 main spec (attempt-session ×2, content-catalog, device-storage, garden-quest, parent-hub, practice-round, results-history, speaking-coach, test-start, voice-capture). Sửa không đổi nghĩa: tách mỗi requirement dài thành hai (results-history: năm) theo câu, chữ giữ nguyên, kịch bản chia theo câu nó kiểm, tên cũ giữ cho phần đầu; speaking-coach chuyển liệt kê H01–H12 vào kịch bản "Mở khu Coach"; voice-capture chuyển ghi chú ngưỡng thành kịch bản "Ngưỡng là seed"; test-start "cho tới khi" → "tới khi"; content-catalog phần hai mở bằng "Kiểm tra nội dung đó MUST cũng thất bại khi"; "Home và các màn bắt đầu" thêm MUST. Kết quả 53/53.
- Không phải lỗi, ghi lại: `fakeTranscribe` (Coach.tsx) còn trong chunk `Coach-*.js` của `dist/` dưới dạng code chết: `fakeAsr()` biên dịch thành `function(){return null}`, không có `__coachFakeAsr`, nên không đường nào tới được. Chuỗi `huggingface.co`/`cdn.jsdelivr.net` trong `asr.worker-*.js` là mặc định của Transformers.js; app đặt `allowRemoteModels = false` và mọi request trong `coach-release.spec.ts` cùng origin.

### Đã kiểm, đạt

- `dist/`: không có `VITE_COACH`, `VITE_COACH_FAKE`, `__coachFakeAsr`, `initial_prompt`, `"coach"` (nhánh `?coach=0`/`?coach=1` bị bỏ), không Web Speech recognition của app. Micro: `offline-prod` (bản deploy) 0 lời gọi qua Hub, Learn · Speaking, một đề; consent Off → không nút AI nào ở Learn/Today/chặng 7 (compare `quest-speaking` On = Off).
- `coach-release.spec.ts` khẳng định thật: track đếm bằng bọc `getUserMedia` (thẻ 12 có đúng 1 track sống rồi 0 sau khi tắt Coach), worker đếm bằng bọc `Worker`, object URL tạo/thu hồi (=1 khi có bản nghe lại, 0 sau mỗi thẻ), mạng có `own.length > 0` (không pass vì rỗng) và ca model thật khẳng định gói tải từ origin này; mic giả phát tiếng bíp nên worker thật thực sự nhận dạng (made = 1).
- Policy/benchmark: 5 cohort còn lại đúng bằng các họ "yes" ở **cả** Chromium và WebKit của model đó trong `benchmark.md` (base: language, number, picture; tiny: language, picture); base·colour (WebKit 3/5) và tiny·number (WebKit 4/6) bị bỏ; ngưỡng không đổi; mọi cohort `pilot`/`synthetic`, `allow` không có `retry`, `parsePolicy` chỉ nhận `evidence: "synthetic"` nên không thể có `family`. `tablet-wasm` và `phone-wasm` `autoEligible: false`; iPad nhận ra cả khi UA nói Macintosh (`formFactor`, touch > 1). Cohort thử của `coachController.test.ts` là hằng cục bộ trong tệp test, không import vào app.
- Bundle: entry gzip 158.79 + 15.79 kB = 174.58 kB, +9.87 kB so với mốc 6.0 (151.57 + 13.14) < 10 kB (V1 thêm 0.02 kB; còn 0.13 kB).

### So ảnh Phase 1–5 trên bản flag On (52 màn × 1280 `--probe` + 390)

`APP_URL=http://localhost:4174` (deploy `dist/`) và `APP_URL=http://localhost:4174/?coach=0` (dev, flag Off), so nửa "App" từng pixel và probe của app:

| Màn | On so với Off | Ghi chú |
|---|---|---|
| 38 màn: welcome, discovery, game-*, tests*, check-work, home*, players, practice*, quest, quest-guide, quest-lab, quest-seal, review, my-garden, test-*, result-*… | giống (0 px, probe giống) | — |
| practice-progress | trước sửa: khác (3 dòng "Answer checked by AI · 0"); sau V1: giống | V1 |
| hub-overview, hub-results, hub-settings, hub-backup, hub-device, hub-plan, report | side nav thêm "Local Speaking Coach" + "Speaking report"; Device check thêm dòng Speaking model; hub-plan trước V1 thêm hai khối Speaking | mục Hub được thiết kế cho phép (p6-local-inference D7, p6-history-parent-hub D3); hai khối Review plan: V1 |
| quest-stage, quest-tick, quest-yesno, quest-speaking | khác nội dung thẻ | seed Garden Quest ngẫu nhiên mỗi lần chạy, không phải flag; chặng 7 consent Off không có nút AI |
| gate, history, result-*, practice-result (≤ 210 px) | giờ/ngày, phép nhân của gate | không phải flag |

Probe app so prototype ("rows differ") bằng nhau giữa On và Off ở mọi màn không thuộc Hub: không có lệch thiết kế mới do flag. Ảnh: `test-results/visual/` (gitignored, không commit).
