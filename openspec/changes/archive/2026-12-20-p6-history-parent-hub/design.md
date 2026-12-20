# Design

## Context

- Sau 6.5: `…:speak:{attemptId}` (`SpeakingAttemptV1`, ghi một lần), `…:draft:speak-{roundId}`, bản ghi vòng `…:attempt:{roundId}` `mode: 'speaking'` (thẻ `outcome: 'not-assessed'` + `ai`), chặng Quest có `ai` theo thẻ.
- App: review Phase 4 `…:review:{reviewId}` (ghi một lần, không ghi đè, là bằng chứng item), `src/evidence.ts`, `src/review.ts` (My review list, lịch 1–3–7 theo canonical id), `src/rewards.ts` (seed/flower/sticker dựng lại thuần, không lưu), `src/progress.ts` (Practice progress dựng lại), `src/report.ts` (Report), `src/backup.ts` (`schemaVersion: 1`, khôi phục không ghi đè, bản sao "(copy)" đổi id), Parent Hub có mục Overview/Results/Practice progress/Quest report/Review plan/Backup/Device check/Settings/About + Local Speaking Coach (6.3).
- Thiết kế: màn "For parents" của PHASE-6.html (inventory R01–R16): tag, tiêu đề, dòng phụ, "Speaking settings", 3 ô `.stat`, dòng tóm tắt, "Card results", hàng `.entry`, badge, ba nút mức, khối Privacy, nút cuối.

## Goals / Non-Goals

**Goals:** không lẫn hồ sơ, không thưởng đôi, không mất dữ liệu cũ; báo cáo không trộn nguồn thành một điểm; đúng thiết kế.

**Non-Goals:** đổi nhãn On my own/With help của chế độ thủ công; điểm phát âm; gửi báo cáo đi đâu.

## Decisions

### D1. Xác nhận của phụ huynh là review record

Bấm "On my own"/"With help"/"Needs practice" trên hàng (R11) → `…:review:{reviewId}` mới `{ kind: 'speaking-parent', attemptId (bản ghi vòng), itemId, level, at, aiVerdict (bản chụp) }`; không sửa bản ghi vòng hay `speak:`. Hàng hiện "Parent: {level}" từ review mới nhất (R09). Bấm lại = review mới (lịch sử giữ). Báo cáo: nhóm "Parent observations" dùng review; nhóm AI dùng `speak:`; không gộp thành một điểm (§6.2). Lý do: CLAUDE.md "Submitted attempts are immutable", review không bao giờ ghi đè.

### D2. Chỉ số §7.3 (thuần)

`selectSpeakingMetrics(records, reviews, range, filter)`: theo hồ sơ, khoảng ngày (giờ hiển thị, lưu UTC), deck, loại đánh giá.
- Attempted: số `itemId` duy nhất có lần nói được xử lý (không technical) hoặc phụ huynh xác nhận đã làm.
- Checked by AI: thẻ có verdict cuối ∈ {verified, partial, retry} với scope `answer`.
- Verified first try: thẻ mà lần có kết quả đầu tiên (trước hint) là verified/answer ÷ số thẻ có lần đầu AI kết luận được; ghi kèm số thẻ chưa giải quyết.
- Verified after practice: verified sau partial/retry; có hint → assistedByApp.
- Language-only, Needs a check (uncertain + parent-required chưa có review; không trộn lỗi âm), Pronunciation = "Not available in this version", Parent observations (tỉ lệ legacy người lớn, tách Self và AI), Tech reliability (lỗi thiết bị / lần nhấn nói, thời gian xử lý median, model/backend; không xếp hạng).
Ba ô thiết kế (S3/R05): "Verified by AI" = verified cuối, "To practise" = partial + retry cuối, "Needs a check" = uncertain + parent-required cuối; dòng tóm tắt "AI-verified answers: {v} of {a} checked · {s} skipped." (a = verified + partial + retry) như prototype `counts()`.

### D3. Màn Speaking report = mục Hub, đúng PHASE-6.html

Mục Hub "Speaking report" (emoji 🗣️, sau "Local Speaking Coach", chỉ khi flag bật). Nội dung theo R01–R14 (chữ chế độ thật: L12, L13): tag "For parents"; h1 "Speaking report"; "{name} · {khoảng}" ("Last 7 days" mặc định như Overview); "Speaking settings" → mục Local Speaking Coach; 3 ô + dòng tóm tắt; h3 "Card results"; hàng: "{group} · {itemId}", "AI: {status}" hoặc "Speaking together: {status}", " · Example opened before success", "Parent: {level|Not assessed}", badge lớp trạng thái, ba nút (không ở hàng Skipped); trống: "No cards yet. Complete a round to see the report."; khối "Privacy": "Your voice is processed on this device. Recordings are not saved." + "Results are kept separately for each player."; nút `.secondary` "Clear saved speaking text". Bổ sung theo spec dưới dòng tóm tắt, cùng kiểu `.subtle`/`.stat`: hàng bộ lọc (deck, khoảng ngày, loại đánh giá — `<select>` như prototype dùng select cho người chơi), bảng đủ chỉ số D2, dòng nhỏ mỗi hàng "Model {id} · Rubric {version}" (§3.2). Mỗi hàng là kết quả cuối của thẻ trong khoảng lọc (R15).

### D4. Ôn lại và bằng chứng

`review.ts`: thẻ Speaking có verdict cuối partial/retry (cohort cho phép) → vào My review list (lịch 1–3–7 theo canonical id có sẵn); uncertain/parent-required chưa review → danh sách "Needs a check" riêng trong Review plan của Hub (không vào điểm yếu); lỗi micro không vào đâu. `evidence.ts`: verified/answer không hint → bằng chứng loại `ai-checked` ("Answer checked by AI"), không bao giờ thành On my own; hai lần verified ở hai vòng khác ngày → "Answer remembered" chỉ khi `policy.json` `rememberedPolicy: true` (mặc định false tới khi chủ dự án duyệt). Skip/hủy không trừ gì.

### D5. Thưởng idempotent

Không thêm sổ thưởng lưu trữ: như `rewards.ts`, dựng lại từ bản ghi. "Tham gia nói" = vòng `mode: 'speaking'` có ≥ 1 thẻ không skipped (đếm theo `roundId`, nên Next hai lần/hai tab/restore bản sao không nhân đôi — bản sao có id mới nhưng là hồ sơ khác). Sticker trong My garden (cùng kệ sticker): "Brave Speaker" — 3 vòng Speaking đã xong có thẻ thực hiện; "Science Speaker" — đã nói ở cả PC1, PC2, PC3; "Picture Detective" — xong một vòng trò Picture Detective. Không đổi seed/flower/điểm. Lý do: §3.6 "chỉ thêm huy hiệu khi ledger hỗ trợ" — app không có ledger lưu, quy tắc dựng lại thuần của `rewards.ts` là cơ chế sẵn có và tự idempotent.

### D6. Backup schemaVersion 2

`exportBackup`: thêm khóa `speak:` của hồ sơ; `schemaVersion: 2`. `parseBackup`: chấp nhận 1 và 2; > 2 → "This backup is from a newer version of the app." (từ chối); kiểm `speak:` theo schema `SpeakingAttemptV1` (profileId khớp hồ sơ trong tệp, roundId trỏ bản ghi vòng có trong tệp hoặc nháp; sai → từ chối cả tệp, như luật hiện có). Khôi phục bản sao "(copy)": đổi profileId (đã có), roundId và attemptId mới (bản đồ id nhất quán giữa `attempt:`, `draft:`, `speak:`, `review:`), giữ itemId nguồn. Không xuất: âm, model, `…:coach`, transcript thô; `safeTranscript` chỉ có nếu đã lưu (D7). Tệp v1 cũ khôi phục như trước (C08).

### D7. Chữ nói an toàn

Hàng "Save speaking text" trong Setup (U18, `.setting` + `.switch`, Off): "Keep short answers for closed questions, like colours and numbers." Khi bật: `safeTranscript` chỉ ghi cho rubric trong allowlist (kind exact-concept/number/closed-polarity/ordered-slots có ảnh/concept-set; không P1, không personal-pattern, không manual-context, không picture-facts mở) và chỉ khi mọi token đã chuẩn hoá thuộc tập từ của rubric (khóa, alias, mẫu, từ chức năng); có từ lạ → không ghi. Tắt → dừng ghi mới. Chữ **không** nằm trong `speak:` (bản ghi bất biến, trường `safeTranscript` của `SpeakingAttemptV1` luôn trống) mà ở khóa riêng `…:speak-text:{attemptId}` (chỉ chữ). "Clear saved speaking text" (R14, U19) xoá các khóa `speak-text:` của hồ sơ đang chọn — một ngoại lệ `removeItem` mới, chỉ cho tiền tố này, ghi vào Storage contract — và báo "Saved speaking text cleared." Lý do: §7.3 đòi xoá được bản đã lưu, CLAUDE.md đòi attempt bất biến; tách khóa giữ cả hai. Backup mang `speak-text:` nếu có.

### D8. Hồ sơ bị xoá

App không có chức năng xoá hồ sơ (chỉ `discard` của restore). §7.4 "Xóa profile đi theo cơ chế có sẵn" → không có gì để làm; ghi trong Storage contract: khi app có xoá hồ sơ, xoá kèm `speak:`, `speak-text:`, `:coach`, `draft:speak-*`.

## Risks / Trade-offs

- [Báo cáo quá nhiều số với phụ huynh] → 3 ô và dòng tóm tắt như thiết kế ở trên; bảng §7.3 đầy đủ nằm dưới, gập được bằng `<details>` "All speaking measures" (mở sẵn trên desktop).
- [removeItem mới] → giới hạn đúng tiền tố `speak-text:` của một hồ sơ, test kiểm không khóa khác bị đụng.

## Quyết định khi áp

- `speakingAdapter` giữ ở `src/speaking/speakingAdapter.ts` (task 1.1 ghi `src/speaking/storage/`): file đã có từ 6.0 với test riêng, đổi chỗ không thêm gì. Thêm `attempts`, `rounds`, `marks`, `saveText`, `clearText`; `commitAttempt`/`finishRound` gặp khóa đã có → `ok` không ghi (C03); `StoredAttempt.processingMs` (median của Tech reliability, §7.3).
- `summaryOf` chuyển từ `coachController.ts` sang `src/speaking/reports/speakingMetrics.ts` (re-export giữ đường cũ) để Round finished, Speaking report và preview đếm cùng một hàm; `STATUS_NAMES` cũng ở đó.
- Speaking report là một mục trong panel Hub như Local Speaking Coach (L1: header Hub thay header Coach, panel hẹp hơn card prototype). Probe 1280 chỉ khác width/height: panel (L1), hàng cao hơn vì dòng "Model … · Rubric …" (D3), khối Privacy ngắn hơn vì chữ chế độ thật (L12), tag "For parents" không có " · demo" (L12).
- Khi chưa có thẻ nào: ẩn hàng bộ lọc và "All speaking measures" (màn trống đúng S19 của prototype); có thẻ → hiện, `<details>` mở sẵn từ 851 px (dưới đó gập).
- Hàng: tên + id lấy từ thẻ của vòng (`cards[].title`), thẻ Garden Quest stage 7 lấy tiêu đề stage; thẻ trong nháp stage Quest chưa xong không vào báo cáo (ponytail: vào khi stage xong).
- Review `kind: 'speaking-parent'` để ngoài `reviews()` của Garden Quest (My review list/Report của Quest không đổi); "My review list" của Speaking = vòng "Review speaking" của Coach (`speakingReview().round`: partial, retry, uncertain như spec today-plan; Review plan vẫn tách uncertain vào "Needs a check") + hai khối "Speaking to practise" / "Needs a check" trong Review plan, đếm ở Today.
- Practice progress: dòng "Answer checked by AI · {n}" chỉ khi flag bật; tách Parent/Self/AI của §7.3 nằm trong `speakingMetrics` (`parent`, `self`, `checkedByAi`), `src/report.ts` (Report của Quest) không đổi vì không có số Speaking.
- "Answer remembered" sau `policy.json` `rememberedPolicy: false` (validate trong `flag.ts`); hàng không hiện khi cờ tắt.
- "Save speaking text": hàng `.setting` ngay sau "Save recordings", nút `.secondary` "Clear saved speaking text" ngay dưới (L14); chữ đã lưu không hiện ở đâu trong app (chỉ có để xoá/backup). Chữ lưu = token đã chuẩn hoá nối bằng dấu cách, ≤ 80 ký tự; kiểm khi restore bằng `/^[a-z0-9' ]{1,80}$/`.
- Backup: khôi phục bản sao đổi id mọi `attempt:`/`review:`/`speak:`/`speak-text:` và `attemptId`/`roundId`/`draft:speak-{roundId}` theo một bản đồ, giữ item id và quest id (thay p5 D4 vốn chỉ đổi profileId). Preview thêm " · N speaking tries" khi có.
- Hợp đồng quay về (deploy/README, `e2e/release.spec.ts` "rollback contract"): bản ghi trên máy vẫn `v: 1`/`schemaVersion: 1`; tệp backup mới là `schemaVersion: 2` theo D6, nên bản ≤ 1.0.0-rc.1 từ chối tệp xuất sau change này ("newer version"). Ghi vào README phần Stop and roll back.
- Lỗi lưu (2.3): dùng thông báo + "Save a backup file" sẵn có của Coach (6.3); e2e chặn `setItem` cho `:speak:` và kiểm không khóa cũ nào đổi, kết quả vẫn trong vòng và báo cáo của trang.

- **So ảnh 3.4 + chạy lại toàn bộ p6 (build `VITE_COACH=1 VITE_COACH_FAKE=1` ở thư mục tạm, `vite preview` :4174, `APP_URL=http://localhost:4174 npm run compare -- … --probe`: 1280 có probe + 390, 44 màn, gồm p6-preview-report-marked/-setup/-setup-tiny/-alex ở cả 1280 và tất cả 15 màn `-real`):**

  | Màn | Dòng probe khác | Lý do |
  |---|---|---|
  | p6-report-empty | 10 | chỉ width/height: panel Hub (L1), tag không " · demo" + khối Privacy ngắn hơn (L12) |
  | p6-report, p6-report-marked | 11 | như trên + hàng cao hơn 21 px vì dòng "Model … · Rubric …" (D3); số và chữ trùng prototype (1/1/0, "1 of 2 checked · 1 skipped"; marked: "Parent: With help") |
  | p6-setup, -off, -ready | 18 | chỉ width/height: panel Hub (L1), chữ chế độ thật; thêm hàng U18 "Save speaking text" + nút U19 (L14) ở cuối |
  | p6-setup-tiny | 17 | như trên |
  | p6-home, p6-summary, p6-preview-report-empty/-report/-report-marked, p6-preview-setup/-setup-tiny, p6-preview-alex | 1 | brand `min-height` 48 (L15); p6-summary hết khác rộng select |
  | p6-ready … p6-together-done (14 màn preview) | 6 | brand + `.option` 48 px + `main` +20 px (L15) |
  | p6-home-real | 1 | ô Talk to Me + "All 27 speaking decks" (L5) |
  | p6-ready/-together/-setup-real, verified/-example, partial/-example, technical-real | 4 | `.option` (L15) |
  | p6-recording-real, p6-checking-real | 6 | `.option` + đồng hồ/chữ thật (L6, L7) |
  | p6-uncertain-real, p6-parent-check-real, p6-together-done-real | 6–7 | `.option`; "I heard" theo UI-D6 (L8); thẻ bank (L17); Hear myself tắt (L20) |
  | p6-summary-real | 0 | — |

  Không có hồi quy so với bảng của p6-coach-ui-games; ảnh 390 xem từng cặp (báo cáo xếp một cột, nút mức xuống dòng như prototype).
- **Bundle (`VITE_COACH=1 VITE_COACH_FAKE=1`):** entry `index-*.js` 554.93 kB, gzip 158.79 kB (mốc 6.0: 151.57 → +7.22 kB); css gzip 15.79 kB (mốc 13.14 → +2.65 kB); tổng +9.87 kB < 10 kB. Chunk lười: SpeakingReport 4.13 kB (gzip 1.76). Phần entry tăng từ `speakingReview`, `aiChecked`, sticker Speaking (Today, Review plan, Practice progress, My garden đọc lúc mở) và backup v2.

## Lệch so với design (cần user duyệt)

- Hàng Card results thêm " · Language only" sau trạng thái AI khi lần nói chỉ được kiểm ngôn ngữ (`scope: 'language'`): §7.3 tách Language-only khỏi Checked by AI, prototype không có trường hợp này. Chỉ thêm chữ, cùng dòng `small`.

## Verify (p6-history-parent-hub)

- **So ảnh độc lập** (build `VITE_COACH=1 VITE_COACH_FAKE=1` ở thư mục tạm, `vite preview` :4174; 1280 có `--probe`, rồi `--mobile` 390; thêm ảnh toàn trang cả hai bên để xem phần dưới màn):

  | Màn | Dòng probe khác | Kết luận |
  |---|---|---|
  | p6-report-empty | 10 | chỉ width/height: panel Hub (L1), tag không " · demo" + Privacy ngắn hơn (L12) |
  | p6-report, p6-report-marked | 11 | như trên + hàng cao hơn vì dòng "Model … · Rubric …" (D3); badge, ba nút mức, nút Settings/Clear trùng prototype ở rest/hover/pressed |
  | p6-summary-real | 0 | không hồi quy |
  | p6-setup | 18 | như bảng apply (L1, L12, L14 + U18/U19) |
  | p6-verified-real, p6-ready-setup-real | 4 | `.option` (L15) |
  | p6-uncertain-real | 6 | như bảng apply (L8, L15, L17, L20) |
  | p6-preview-report-marked, hub-backup | — | ảnh xem từng cặp, không đổi |

  Hàng R01–R16, S19–S21 so từng chữ với `drawParent()`/`metrics()`/`counts()` của PHASE-6.html: tag, h1, "{name} · {khoảng}", "Speaking settings" (`.secondary`), 3 `.stat` (Verified by AI / To practise / Needs a check), dòng tóm tắt (kể cả "Not assessed"), h3 "Card results", hàng "{group} · {id}", "AI: …"/"Speaking together: …", " · Example opened before success", "Parent: …", badge theo lớp, ba nút `.plain.small` (không ở hàng Skipped), trống "No cards yet. Complete a round to see the report." (L12), Privacy, nút cuối (L13). Thứ tự hàng = chỗ đầu tiên, kết quả mới nhất như `counts()`. 850/470: lưới `.stats` một cột và `.entry` canh trên ở ≤ 470 như prototype; 390 xem từng cặp. Thẻ của vòng mẫu khác prototype (P6-01..03 thay P6-01/P2C-01/P5M-02) là do bước của compare chơi trò Picture Detective (L17), không phải lệch màn.
- **Lỗi tìm thấy và sửa:**
  1. Ba nút mức không báo trạng thái cho trình đọc màn hình (sau khi bấm, chỉ dòng "Parent: …" đổi). Sửa: `aria-pressed` = mức mới nhất của người lớn cho hàng đó (không CSS mới, nhìn như prototype); test trong `e2e/speaking-history.spec.ts`.
  2. Khôi phục bản sao chỉ được kiểm ở mức unit (liên kết id). Thêm e2e trong `e2e/backup.spec.ts`: cùng tệp v2 khôi phục lần hai → "Mây (copy)", mọi id vòng/review/try mới (không trùng của Mây), báo cáo của bản sao có đúng các hàng như trước.
- **Kiểm không thấy lỗi:** backup v2 (không `:coach`, `blob:`, base64, `data:audio`, chữ đã nghe, tên ngoài `profiles`; try trỏ vòng không có / text trỏ try không có → từ chối; v1 vẫn khôi phục; > 2 → "newer"; `discard` dùng chung cho khóa mới); `removeItem` trong `src/` chỉ ở `discard`, `probeStorage` và `clearSpeakText` (qua `discard`, đúng tiền tố `{profileId}:speak-text:`, id có `:` bị từ chối); `commitAttempt`/`saveText` cùng id → `ok`, không ghi; lưu bị từ chối → "Not saved…" + "Save a backup file", không xoá; `matchedConceptIds` chỉ là id của rubric (hoặc yes/no của closed-polarity), `safeTranscript` của `speak:` luôn trống (backup từ chối nếu có); flag Off: không mục Speaking report, không khóa Coach (`coach-flag`, C01); nhãn On my own/With help, điểm Quest, seed/flower không đổi (sticker Speaking dựng lại theo `roundId`). `deploy/README.md` (bản ≤ 1.0.0-rc.1 từ chối tệp v2) đúng.
- **Bundle sau verify:** entry gzip 158.81 kB (mốc 151.57 → +7.24), css 15.79 kB (13.14 → +2.65), tổng **+9.89 kB < 10 kB** — chỉ còn ≈ 0.1 kB. Sửa của verify nằm trong chunk lười SpeakingReport (gzip 1.77 kB). Change sau (`p6-verification-pilot`) nên tải lười màn Backup / `saveFamily` trước khi thêm gì vào entry.
- **Lệch còn chờ chủ dự án duyệt:** " · Language only" (mục trên) — giữ.
