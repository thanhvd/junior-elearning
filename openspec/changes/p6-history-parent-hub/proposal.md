# Proposal

## Why

Sau 6.5 bé nói được và mỗi lần nói được ghi lại, nhưng phụ huynh chưa thấy gì và dữ liệu chưa được cứng hoá: PHASE-6 §6.2, §7.2–§7.4 yêu cầu báo cáo tách nguồn đánh giá (AI verified, language-only, parent/self, uncertain, skipped, kỹ thuật) với mẫu số rõ, phụ huynh xác nhận khác AI mà vẫn giữ phán định AI gốc, lịch ôn 1–3–7 ngày và "Needs a check" riêng, thưởng không nhân đôi, backup/restore mang dữ liệu Speaking theo hồ sơ (không âm, không transcript thô), tùy chọn lưu chữ nói an toàn và xoá nó. Màn "For parents" của `docs/PHASE-6.html` (Speaking report) là thiết kế. Mốc 6.6 (§9), ca C01–C08.

Change 7/9. Phụ thuộc `p6-coach-ui-games` (bản ghi `…:speak:`, vòng `mode: 'speaking'`, adapter). Ước lượng 8–12 giờ (§9).

## What Changes

- **Cứng hoá dữ liệu**: commit idempotent theo `attemptId` và id thưởng; kiểm revision/epoch (hai tab, kết quả lặp, Next hai lần, đổi người); lỗi lưu giữ kết quả trong phiên, không xoá lịch sử.
- **Chỉ số thuần** `speakingMetrics.ts` theo bảng §7.3: Attempted speaking cards, Checked by AI, Verified first try (mẫu số + số âm chưa giải quyết), Verified after practice (assistedByApp), Language-only, Needs a check, Pronunciation "Not available in this version", Parent observations (tách Self và AI), Tech reliability.
- **Mục Hub "Speaking report"** (inventory R01–R16, trạng thái S19–S21): tag, "Speaking report", "{name} · {khoảng lọc}", "Speaking settings", 3 ô chỉ số + dòng tóm tắt, "Card results" với từng hàng (AI/Speaking together, "Example opened before success", "Parent: …", badge, "On my own" / "With help" / "Needs practice"), khối Privacy, "Clear saved speaking text"; thêm bộ lọc deck/ngày/loại đánh giá, bảng đủ chỉ số §7.3, phiên bản model/rubric từng hàng (§3.1, §3.2).
- **Phụ huynh xác nhận** = bản ghi review mới bất biến trỏ attempt gốc; báo cáo ưu tiên phán quyết phụ huynh trong nhóm parent-assessed nhưng giữ nhận xét AI riêng (§6.2, C04).
- **Ôn lại**: partial/retry đủ chắc → My review list; uncertain/parent-required → "Needs a check" riêng; verified không hint → bằng chứng "Answer checked by AI" riêng (không thành On my own); hai lần verified ở hai vòng → "Answer remembered" (§7.3).
- **Thưởng**: tham gia nói được khích lệ theo khóa idempotent; sticker "Brave Speaker", "Science Speaker", "Picture Detective" dựng lại từ bản ghi trong My garden (§3.6), không đụng điểm.
- **Backup schemaVersion 2**: thêm bản ghi `speak:` (đọc được v1; từ chối bản tương lai; khôi phục bản sao đổi mọi id hồ sơ/vòng/attempt, giữ item id; không âm, không transcript thô, không cài đặt Coach).
- **Riêng tư**: "Save speaking text" (Off; chỉ prompt đóng trong allowlist, lọc đủ mẫu), "Clear saved speaking text" (chỉ xoá chữ đã lưu), kiểm backup không có âm/model/tên trong text P1/dữ liệu bé khác.

## Capabilities

### New Capabilities
- `speaking-history`: bản ghi Speaking, chỉ số và báo cáo theo nguồn, phụ huynh xác nhận, ôn lại, thưởng, chữ nói an toàn.

### Modified Capabilities
- `data-backup`: schemaVersion 2 có bản ghi Speaking.
- `device-storage`: hợp đồng khóa `…:speak:{attemptId}`, `…:draft:speak-{roundId}`, `safeTranscript`.
- `parent-hub`: mục Speaking report.
- `review-queue`: mục Speaking cần ôn và "Needs a check".
- `quest-rewards`: sticker Speaking dựng lại từ bản ghi.
- `item-evidence`: bằng chứng "Answer checked by AI" tách khỏi đánh giá người lớn.

## Impact

- Mã: `src/speaking/reports/speakingMetrics.ts` (+ test), `src/speaking/storage/speakingAdapter.ts` (cứng hoá), `src/screens/SpeakingReport.tsx`, `src/screens/ParentHub.tsx`, `src/screens/CoachSetup.tsx` (hàng lưu chữ), `src/review.ts`, `src/evidence.ts`, `src/rewards.ts`, `src/screens/MyGarden.tsx`, `src/backup.ts`, `src/screens/Backup.tsx`, `src/progress.ts`, `scripts/compare-screens.mjs`, `e2e/speaking-history.spec.ts`, `e2e/backup.spec.ts`.
- Dữ liệu: bản ghi Speaking nhỏ (không âm), có thể có chữ ngắn khi phụ huynh bật.
