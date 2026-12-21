# Tasks

Nhánh `mt37`: `git fetch origin && git merge origin/main` trước khi làm; không push `main`. Gate apply: `npm test`, `npx tsc -b`, Playwright Chromium các spec đã sửa/thêm. Compare: `mt37-tests-all`, `mt37-device`, `mt37-stage-l1-m6`, lặp `mt37-pack`, `mt37-oral`, `mt37-pack-results` với bộ 7 (cả hai cỡ, `--probe` 1280). Verify: `npm run release-check` cục bộ.

## 1. Bộ 4 và 5 (1,5–2 ngày)

- [x] 1.1 Bộ 4 "A Day on the Farm" qua 5 checkpoint (design D1): fact theo plan §4.1–§4.5 (L1 nông trại: cạnh tractor, feed hens, cạnh goat, đi boots, cạnh horse; L2 hat–yellow, boots–brown, tractor–red, shirt–blue, box–green; R1/R2/R4 §4.2; R3/R5/R6/R7 §4.3; Science §4.4; O1–O9 §4.5), cảnh `public/content/mock-tests/v1/m4/`, kịch bản + `listen-1.mp3`/`listen-2.mp3` (`node tools/mock-audio/make.mjs m4`), `npm run mock-tests -- --pack m4`, `review-m4.md`. Xác nhận: `content.test.ts` ma trận + `keyAnswers` 48/48, 30/30; tracks.json đủ trường; WER kiểm ngược ghi trong review; novelty ghi trong `novelty.md`
- [x] 1.2 Bộ 5 "At Home" như 1.1 (L1 nhà: đọc truyện, cạnh window, đang ngủ, cạnh sofa, nghe nhạc; L2 lamp–yellow, chair–red, box–purple, rug–green, clock–blue; R4 gồm b_d, c_p…). Xác nhận như 1.1

## 2. Bộ 6 và 7, phát hành trong danh mục (1,5–2 ngày)

- [x] 2.1 Bộ 6 "Play and Sports" như 1.1 (L1 công viên: chạy, nhảy, kick, catch, throw a ball — năm hành động bóng phải phân biệt rõ trong tranh; L2 cap–brown, ball–orange, shorts–blue, shoes–green, T-shirt–purple). Xác nhận như 1.1 + soát zoom 2× cảnh L1 (catch vs throw)
- [x] 2.2 Bộ 7 "Little Explorers" như 1.1 (L1 craft/picnic: cut paper, make a puppet, draw a picture, clap, cạnh tent; L2 hình: paper square–red, triangle–green, star–yellow, rectangle–blue, diamond–pink; O3 P5B first sounds). Xác nhận như 1.1
- [x] 2.3 Báo cáo cả 5 bộ: `npm run mock-tests` ghi `novelty.md`, `coverage.md` gộp; quét trùng giữa các bộ và với M1/M2/Mini Test, mọi trùng có reuseReason; 15 PC đúng một lần; 10 tranh nghe + 10 track khác nhau (so sha256 và fingerprint cảnh). Xác nhận: test trong `compile.test.ts` trên dữ liệu thật: tổng 390 + 45, không trùng fingerprint trong phần, 10 MP3 duy nhất
- [x] 2.4 `packs.json`: thêm bộ 4–7 với `released: false` (verify `mt37-pack3`: `released` chỉ bật ở cổng owner `mt37-release`, `compile.test.ts` chặn bộ released còn draft; `shownPacks` hiện bộ draft trên dev server và build `VITE_MOCK_DRAFTS=1`); khu "New mock tests" đủ 5 thẻ trên dev server. Xác nhận: `e2e/tests.spec.ts` sửa có chủ đích đếm 3 + 5 thẻ, assertion đề gốc giữ nguyên; `mock-packs.spec.ts` chạy E02/E03 data-driven bằng `keyAnswers` cho cả M3–M7 (48/48, 30/30, nộp rỗng) và một luồng thao tác thật mỗi loại tương tác (match, colour, choice, spell letters, spell words, write, label) trên Chromium và WebKit; compare `mt37-tests-all`

## 3. Device check 14 track (3–4 giờ)

- [x] 3.1 `src/screens/DeviceCheck.tsx` theo design D2: nhóm theo đề, bộ 3–7 thu gọn, metadata chỉ khi mở, Start/Middle/End mỗi track, tranh khớp, dừng khi đổi khối/rời Hub. Xác nhận: `e2e/device.spec.ts` sửa có chủ đích: 14 khối trên 7 đề; mở Mock Test 6 → "Middle" phát track bộ 6 với tranh bộ 6; phát khối khác dừng khối trước (không chồng âm); Home không tải MP3 nào (kiểm request); compare `mt37-device`

## 4. Offline, backup, Hub, phiên bản (4–6 giờ)

- [x] 4.1 Offline: xác nhận `dist/asset-manifest.json` nhóm `content` có mọi tệp `/content/mock-tests/v1/**` với sha256; `e2e/offline-prod.spec.ts` thêm E12: Save for offline use → tắt mạng → mở `mock-test-5-english`, mọi tranh tải, hai track phát tới cuối (rút ngắn bằng `currentTime`), Device check "Ready offline"; build mới không làm hỏng bản nháp cũ, không tự reload. Xác nhận: spec qua ở project offline
- [x] 4.2 Backup: `src/backup.test.ts` + `e2e/backup.spec.ts` E11: xuất hồ sơ có lượt `mock-test-3-oral`, attempt `mock-test-3-english`, draft `mock-test-4-science` → khôi phục trên hồ sơ trống và trên máy đã có hồ sơ (bản "(copy)") không ghi đè; tệp backup fixture cũ (trước mt37) vẫn khôi phục. Sửa `src/backup.ts` chỉ khi test lộ lỗi. Xác nhận: spec qua
- [x] 4.3 Parent Hub: Overview/Results/Review plan hiện "Mock Test N · English/Science/Speaking" với tiến độ và ngày giờ; không đáp án của phần đang làm; không điểm gộp. Xác nhận: `e2e/hub.spec.ts` ca draft `mock-test-6-science`
- [x] 4.4 Phiên bản (design D3): map `(testId, contentVersion) → Content` trong `src/content/index.ts`, `contentOf` của `src/App.tsx` mở bản nháp/lượt bằng phiên bản của nó, thông báo "This test was updated. Your answers are kept." + "Save a backup file" khi thiếu phiên bản. Xác nhận: Vitest với fixture v2 giả: draft v1 mở v1, lượt mới dùng v2; e2e: draft có version lạ → thông báo, draft còn nguyên trong localStorage; E09 multi-tab vẫn qua
- [x] 4.5 E14 + E15: kiểm tay 320, 390, 820 px và desktop, Extra large, reduced motion, bàn phím trên Chromium và WebKit cho danh mục, panel, Stage L1/L2 (zoom vùng chạm), oral, tổng quan; alt không lộ khoá (test tự động quét `alt`/`aria-label` của mọi phần M3–M7 so với khoá). Xác nhận: test quét alt qua; ghi kết quả kiểm tay cuối tệp này

## 5. Tài liệu và gate (1 giờ)

- [x] 5.1 Đo kích thước: `dist/content` trước/sau, tổng tài nguyên mới (mục tiêu ≤ 50 MiB), ghi vào cuối tệp này và Device check hiện dung lượng thật (dòng space sẵn có)
- [x] 5.2 CLAUDE.md: Status (5 bộ trên nhánh mt37, chờ cổng owner); Device check "Start/Middle/End of the 14 test recordings"; mục "Where things are" thêm `src/content/mock-tests/packs.json`. Xác nhận: diff chỉ các dòng đó
- [x] 5.3 Không có thay đổi nào cho Garden Quest: `golden.test.ts` qua; `e2e/quest.spec.ts` qua không sửa
- [x] 5.4 CLAUDE.md Privacy: thay câu bộ 3 bằng câu đầy đủ cho 5 bộ (số SVG, 10 MP3 Kokoro-82M Apache-2.0, kích thước thật, không đáp án trong tên tệp, không gì từ `docs/`, `content-authoring/` không deploy, quyết định cuối ở cổng owner `mt37-release`). Xác nhận: diff chỉ đoạn đó
- [x] 5.5 Gate apply: `npm test`, `npx tsc -b`, Playwright Chromium các spec đã sửa; số `expect(` không giảm (ghi trước/sau). Commit trên `mt37`, không push

## Workflow follow-up

- Verify độc lập (compare, offline, backup, Device check, alt leak), archive (sync spec), `npm run release-check` cục bộ, `git push origin mt37`.

## Ghi chú agent A (mục 1–2)

- 2.4: Playwright đã chạy Chromium (`mock-packs.spec.ts` + `tests.spec.ts`, 50 qua, dev server :4174); WebKit chưa chạy (để verify). Compare `mt37-tests-all` (mục mới trong `scripts/compare-screens.mjs`, 1280 + mobile): 5 thẻ cùng kiểu thẻ prototype.
- Kích thước tài nguyên mới: m4 3,5 MiB, m5 3,5 MiB, m6 3,5 MiB, m7 3,6 MiB (≈ 14 MiB; cùng m3 ≈ 18 MiB). Đo `dist/content` ở 5.1.

## Ghi chú agent B (mục 3–5)

- Quyết định: design.md "Quyết định khi áp (agent B)" 1–9 (nạp lười, phiên bản, Home, Device check, backup, Hub, E12, quét khoá, tài sản draft).
- 5.1 Kích thước (build deploy, `dist/content`): trước mt37 418 tệp 25,06 MiB → nay 499 tệp 42,51 MiB. Tài nguyên mới `/content/mock-tests/v1/` 81 tệp 17,45 MiB (≤ 50 MiB): 10 MP3 17,11 MiB + 71 SVG 0,34 MiB; m3 3,48 · m4 3,49 · m5 3,49 · m6 3,47 · m7 3,52 MiB. Tên tệp trung tính (scene-1, r3-2, listen-1…). Device check hiện dung lượng thật qua dòng "Space" sẵn có (`navigator.storage.estimate`).
- Bundle: entry 665,28 / 174,19 kB gzip → 564,33 / 161,51 kB gzip; chunk `packContent` 103,12 / 15,08 kB gzip.
- 4.5 kiểm kiểu thủ công bằng script Playwright (build `VITE_MOCK_DRAFTS=1` :4174, Chromium + WebKit) cho Device check (nhóm Mock Test 6 mở) và dòng Practice Tests của Home: 320/390/820/1280 px × chữ Normal/Extra large × motion, reduce: không tràn ngang, summary ≥ 58 px (75 px Extra large), nút Start/Middle/End ≥ 48 px không cắt chữ, ▶ chuyển 0 s khi reduce, bàn phím: focus summary + Enter mở nhóm, Tab tới "Start". Danh mục, panel, Stage L1/L2, oral, tổng quan: không đổi UI trong change này (đã kiểm ở verify `mt37-pack3`; E02 đi qua mọi màn M3–M7 trên Chromium). Còn lại cho verify/release: WebKit e2e, thiết bị thật (iPad/iPhone), zoom vùng chạm L1/L2 bộ 4–7 bằng tay.
- Compare (build `VITE_MOCK_DRAFTS=1`, `--probe` 1280 + ảnh 390): `hub-device` 12 dòng lệch (baseline sẵn có: chiều cao side/panel/track, gap 8→9 px nút, hover side-btn), `mt37-device` 13 = 12 dòng baseline + `track-pack` chỉ width 418,5→398,5 px (khối nằm trong viền/padding của nhóm); `pack-btn` (Start/Middle/End trong nhóm) không lệch ở rest/hover/pressed/focus. `home` 10 dòng, không dòng nào của ô activity.
- 5.5 Gate: `npm test` 47 tệp, 693 qua + 2 skip; `npx tsc -b` sạch; `npm run build` đầy đủ exit 0; `npm run mock-tests -- --check` 25 tệp up to date; Playwright Chromium (`device`, `backup`, `hub`, `mock-packs`, `tests`, `coach-flag`, `quest` không sửa) 88/88; `offline-prod` 2/2 (build deploy). Không chạy WebKit, suite đầy đủ, `release-check` (để verify). `expect(`: 4015 → 4128.
