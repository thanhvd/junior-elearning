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
